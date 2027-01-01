const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db');
const { getOptionalUser, requireAuth, requireAdmin } = require('../middleware/auth');
const { sendMail, hasSentEmail } = require('../utils/mailer');
const {
  isGhanaCountry,
  normalizeGhanaPhone,
  sendSms,
  sendOrderStatusSms,
  buildOrderConfirmationSms
} = require('../utils/sms');
const { getTaxRate, resolveVariantSelection } = require('../utils/catalog');
const { normalizeDeliveryMethod, getDeliveryQuote } = require('../utils/delivery');
const { evaluatePromoCode } = require('../utils/promo');
const { restoreOrderStock, cancelUnpaidOrderAndRestock, expireStaleHolds } = require('../utils/holds');
const { getProvider, getProviderForMethod, isPaystackMethod, getEnabledPaymentMethods, getHoldHours } = require('../utils/payments');
const { getPaystackHoldMinutes } = require('../utils/payments/paystack');
const { onPaymentConfirmed } = require('../utils/payment-events');
const { notifyTelegramOrderPlaced } = require('../utils/telegram');
const renderOrderConfirmationEmail = require('../emails/order-confirmation');
const renderOrderStatusEmail = require('../emails/order-status');
const {
  STATUS_DESCRIPTIONS,
  VALID_STATUSES,
  generateTrackingNumber,
  generateOrderNumber,
  formatOrderResponse
} = require('../utils/order-helpers');

const router = express.Router();

const SHIPPING_EMAIL_STATUSES = new Set(['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled']);

function createHttpError(status, message, extra = {}) {
  const err = new Error(message);
  err.status = status;
  if (extra && typeof extra === 'object') {
    Object.assign(err, extra);
  }
  return err;
}

const orderItemSchema = z.object({
  id: z.string().optional(),
  productId: z.string().optional(),
  name: z.string().trim().optional().default(''),
  variantId: z.string().optional(),
  variant: z.string().optional().default(''),
  price: z.coerce.number().optional(),
  unitPrice: z.coerce.number().optional(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.').max(10, 'Maximum quantity per item is 10.'),
  image: z.string().optional(),
  thumbnail: z.string().optional()
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(1, 'Customer name is required.').max(160),
  customerEmail: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  items: z.array(orderItemSchema).min(1, 'Your order must include at least one item.'),
  shippingAddress: z.object({
    street: z.string().trim().min(1, 'Street address is required.'),
    city: z.string().trim().min(1, 'City is required.'),
    region: z.string().trim().min(1, 'Region is required.'),
    country: z.string().trim().min(1, 'Country is required.'),
    phone: z.string().trim().optional().default('')
  }),
  deliveryMethod: z.string().trim().optional().default('standard'),
  paymentMethod: z.string().trim().optional().default('bank_transfer'),
  promoCode: z.string().trim().nullable().optional(),
  replaceOrderNumber: z.string().trim().nullable().optional()
});

const statusUpdateSchema = z.object({
  trackingNumber: z.string().trim().min(1, 'Tracking number is required.'),
  status: z.enum(VALID_STATUSES)
});

const paymentUpdateSchema = z.object({
  orderNumber: z.string().trim().min(1, 'Order number is required.'),
  status: z.enum(['paid', 'failed', 'refunded']).optional().default('paid'),
  reference: z.string().trim().nullable().optional()
});

function loadOrderDetails(db, orderRow) {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  const history = db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  return formatOrderResponse(orderRow, items, history);
}

router.post('/', async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your order details.'
      });
    }

    const data = parsed.data;
    const authUser = getOptionalUser(req);
    const db = getDb();
    const customerPhone = String(data.shippingAddress.phone || authUser?.phone || '').trim();

    const enabledMethods = getEnabledPaymentMethods();
    const paymentMethod = String(data.paymentMethod || enabledMethods[0] || 'bank_transfer').trim().toLowerCase();
    if (!enabledMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Selected payment method is not currently available.'
      });
    }

    const countryNormalized = data.shippingAddress.country.trim().toLowerCase();
    const regionNormalized = data.shippingAddress.region.trim().toLowerCase();
    if (paymentMethod === 'pay_on_delivery' && (countryNormalized !== 'ghana' || regionNormalized !== 'greater accra')) {
      return res.status(400).json({
        success: false,
        message: 'Pay on delivery is only available in Greater Accra.'
      });
    }

    const orderId = crypto.randomUUID();
    const orderNumber = generateOrderNumber();
    const trackingNumber = generateTrackingNumber();
    const createdAt = new Date().toISOString();

    let serverSubtotal = 0;
    let discount = 0;
    let shippingCost = 0;
    let tax = 0;
    let serverTotal = 0;
    let estimatedDelivery = '';
    let appliedPromoCode = null;
    let resolvedItems = [];
    let holdExpiresAt = null;
    let paymentRecord = null;
    const orderStatus = 'Order Placed';
    const paymentStatus = 'pending';

    const insertTx = db.transaction(() => {
      expireStaleHolds(db);

      const replaceRaw = data.replaceOrderNumber ? String(data.replaceOrderNumber).trim() : '';
      if (replaceRaw) {
        const oldOrder = db.prepare(
          `SELECT * FROM orders
           WHERE (UPPER(order_number) = UPPER(?) OR UPPER(REPLACE(order_number, '#', '')) = UPPER(REPLACE(?, '#', '')))
             AND status = 'Order Placed'
             AND payment_status = 'pending'
           LIMIT 1`
        ).get(replaceRaw, replaceRaw);
        if (oldOrder) {
          const sameUser = authUser && oldOrder.user_id && oldOrder.user_id === authUser.id;
          const sameEmail = String(oldOrder.customer_email || '').toLowerCase() === data.customerEmail;
          if (sameUser || sameEmail) {
            cancelUnpaidOrderAndRestock(db, oldOrder.id, {
              reason: 'cancel',
              description: `Replaced by new order ${orderNumber}.`
            });
          }
        }
      }

      const selectProduct = db.prepare('SELECT * FROM catalog_products WHERE product_id = ?');
      const requestedTotalsByProduct = new Map();
      const productRows = new Map();
      resolvedItems = [];

      for (const item of data.items) {
        const productId = String(item.productId || item.id || '').trim();
        if (!productId) {
          throw createHttpError(400, 'Each order item must specify a valid product.');
        }

        const row = productRows.get(productId) || selectProduct.get(productId);
        if (!row || Number(row.active) !== 1) {
          throw createHttpError(400, `${item.name || productId} is no longer available.`);
        }
        productRows.set(productId, row);

        const variantCheck = resolveVariantSelection(row.variants_json, {
          variantId: item.variantId,
          variant: item.variant
        });
        if (!variantCheck.valid) {
          throw createHttpError(400, variantCheck.message || 'Selected product option is not available.');
        }

        const prevQty = requestedTotalsByProduct.get(productId) || 0;
        const combinedQty = prevQty + item.quantity;
        const availableStock = Math.max(0, Number(row.stock) || 0);

        if (availableStock <= 0) {
          const msg = `${row.name} is out of stock.`;
          throw createHttpError(409, msg, {
            stockIssues: [{ productId: row.product_id, name: row.name, available: 0, requested: combinedQty, message: msg }]
          });
        }
        if (combinedQty > availableStock) {
          const msg = `Only ${availableStock} left in stock for ${row.name}.`;
          throw createHttpError(409, msg, {
            stockIssues: [{ productId: row.product_id, name: row.name, available: availableStock, requested: combinedQty, message: msg }]
          });
        }

        requestedTotalsByProduct.set(productId, combinedQty);

        const unitPrice = Number(Math.max(0, Number(row.price) + variantCheck.priceModifier).toFixed(2));
        resolvedItems.push({
          productId: row.product_id,
          name: row.name,
          variant: variantCheck.canonicalLabel,
          unitPrice,
          quantity: item.quantity,
          image: item.image || item.thumbnail || ''
        });
      }

      serverSubtotal = Number(
        resolvedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)
      );

      let freeShippingPromo = false;
      const rawPromo = data.promoCode ? String(data.promoCode).trim() : '';
      if (rawPromo) {
        const promoResult = evaluatePromoCode(db, {
          code: rawPromo,
          subtotal: serverSubtotal,
          email: data.customerEmail,
          userId: authUser?.id || null
        });
        if (!promoResult.valid) {
          throw createHttpError(400, promoResult.message);
        }
        appliedPromoCode = promoResult.code;
        discount = promoResult.discount;
        freeShippingPromo = promoResult.freeShipping;
      }

      const discountedSubtotal = Number(Math.max(0, serverSubtotal - discount).toFixed(2));
      const deliveryMethod = normalizeDeliveryMethod(data.deliveryMethod);
      const quote = getDeliveryQuote(db, {
        country: data.shippingAddress.country,
        region: data.shippingAddress.region,
        city: data.shippingAddress.city,
        method: deliveryMethod,
        subtotal: discountedSubtotal,
        freeShippingPromo
      });

      if (!quote) {
        throw createHttpError(400, 'Delivery is not available for the selected region.');
      }
      if (!quote.methodSupported) {
        throw createHttpError(400, 'The selected delivery method is not available for your region.');
      }

      shippingCost = Number(quote.fee.toFixed(2));
      estimatedDelivery = quote.estimatedDays;

      const taxRate = getTaxRate();
      tax = Number((discountedSubtotal * taxRate).toFixed(2));
      serverTotal = Number((discountedSubtotal + tax + shippingCost).toFixed(2));

      if (isPaystackMethod(paymentMethod)) {
        const holdMs = getPaystackHoldMinutes() * 60 * 1000;
        holdExpiresAt = new Date(Date.now() + holdMs).toISOString();
      } else if (paymentMethod === 'bank_transfer') {
        const holdMs = getHoldHours() * 60 * 60 * 1000;
        holdExpiresAt = new Date(Date.now() + holdMs).toISOString();
      }

      // Deduct stock atomically inside the transaction
      const deductStmt = db.prepare(
        `UPDATE catalog_products
         SET stock = stock - ?, updated_at = ?
         WHERE product_id = ? AND stock >= ?`
      );
      const movementStmt = db.prepare(
        `INSERT INTO stock_movements (id, product_id, change, reason, order_id, created_at)
         VALUES (?, ?, ?, 'order', ?, ?)`
      );

      for (const [productId, totalQty] of requestedTotalsByProduct.entries()) {
        const info = deductStmt.run(totalQty, createdAt, productId, totalQty);
        if (info.changes === 0) {
          const row = productRows.get(productId);
          const avail = row ? Math.max(0, Number(row.stock) || 0) : 0;
          const msg = `Only ${avail} left in stock for ${row ? row.name : productId}.`;
          throw createHttpError(409, msg, {
            stockIssues: [{ productId, name: row ? row.name : productId, available: avail, requested: totalQty, message: msg }]
          });
        }
        movementStmt.run(crypto.randomUUID(), productId, -totalQty, orderId, createdAt);
      }

      db.prepare(
        `INSERT INTO orders (
          id, order_number, tracking_number, user_id,
          customer_name, customer_email, customer_phone,
          shipping_street, shipping_city, shipping_region, shipping_country,
          delivery_method, payment_method, payment_status, hold_expires_at,
          subtotal, shipping_cost, tax, discount, total, promo_code,
          status, estimated_delivery, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        orderId,
        orderNumber,
        trackingNumber,
        authUser ? authUser.id : null,
        data.customerName,
        data.customerEmail,
        customerPhone,
        data.shippingAddress.street,
        data.shippingAddress.city,
        quote.region,
        data.shippingAddress.country,
        deliveryMethod,
        paymentMethod,
        paymentStatus,
        holdExpiresAt,
        serverSubtotal,
        shippingCost,
        tax,
        discount,
        serverTotal,
        appliedPromoCode,
        orderStatus,
        estimatedDelivery,
        createdAt,
        createdAt
      );

      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, name, variant, unit_price, quantity, image)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const item of resolvedItems) {
        insertItem.run(orderId, item.productId, item.name, item.variant, item.unitPrice, item.quantity, item.image);
      }

      if (appliedPromoCode) {
        db.prepare(
          `INSERT INTO promo_redemptions (id, code, order_id, user_id, email, amount, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          appliedPromoCode,
          orderId,
          authUser ? authUser.id : null,
          data.customerEmail,
          discount,
          createdAt
        );
        const promoInfo = db.prepare(
          'UPDATE promo_codes SET used_count = used_count + 1 WHERE code = ? AND (usage_limit IS NULL OR used_count < usage_limit)'
        ).run(appliedPromoCode);
        if (promoInfo.changes === 0) {
          throw createHttpError(400, 'This code has expired.');
        }
      }

      const provider = getProviderForMethod(paymentMethod);
      paymentRecord = provider.createPaymentRecord({
        orderId,
        method: paymentMethod,
        amount: serverTotal,
        currency: 'GHS'
      });

      db.prepare(
        `INSERT INTO payments (
          id, order_id, provider, method, amount, currency, status,
          reference, provider_reference, paid_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        paymentRecord.id,
        orderId,
        paymentRecord.provider,
        paymentRecord.method,
        paymentRecord.amount,
        paymentRecord.currency,
        paymentRecord.status,
        paymentRecord.reference,
        paymentRecord.providerReference,
        paymentRecord.paidAt,
        paymentRecord.createdAt
      );

      const initialNote = paymentMethod === 'bank_transfer'
        ? `Order received. Awaiting bank transfer using reference ${orderNumber}.`
        : isPaystackMethod(paymentMethod)
          ? `Order received. Awaiting Paystack payment (${paymentRecord.reference}).`
          : 'Order received for pay on delivery.';

      db.prepare(
        `INSERT INTO order_status_history (order_id, status, description, created_at)
         VALUES (?, 'Order Placed', ?, ?)`
      ).run(orderId, initialNote, createdAt);
    });

    insertTx();

    let authorizationUrl = null;
    if (isPaystackMethod(paymentMethod)) {
      const paystackProvider = getProvider('paystack');
      const baseUrl = String(process.env.APP_BASE_URL || process.env.SITE_URL || 'http://localhost:5504').replace(/\/+$/, '');
      const callbackUrl = `${baseUrl}/order-success.html?order=${encodeURIComponent(orderNumber)}&tracking=${encodeURIComponent(trackingNumber)}&delivery=${encodeURIComponent(estimatedDelivery)}&payment=${encodeURIComponent(paymentMethod)}&reference=${encodeURIComponent(paymentRecord.reference)}`;
      try {
        const initRes = await paystackProvider.initializeTransaction({
          email: data.customerEmail,
          amount: serverTotal,
          reference: paymentRecord.reference,
          callbackUrl,
          method: paymentMethod,
          metadata: {
            orderId,
            orderNumber,
            trackingNumber
          }
        });
        authorizationUrl = initRes.authorizationUrl;
      } catch (payErr) {
        db.transaction(() => {
          restoreOrderStock(db, orderId, 'cancel');
          const failTime = new Date().toISOString();
          db.prepare("UPDATE orders SET status = 'Cancelled', payment_status = 'failed', hold_expires_at = NULL, updated_at = ? WHERE id = ?")
            .run(failTime, orderId);
          db.prepare("UPDATE payments SET status = 'failed' WHERE order_id = ?")
            .run(orderId);
          db.prepare("INSERT INTO order_status_history (order_id, status, description, created_at) VALUES (?, 'Cancelled', 'Paystack payment could not be initialized.', ?)")
            .run(orderId, failTime);
        })();
        return res.status(502).json({
          success: false,
          message: payErr.message || 'Unable to initialize Paystack payment.'
        });
      }
    }

    try {
      const confirmationEmail = renderOrderConfirmationEmail({
        orderNumber,
        trackingNumber,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        estimatedDelivery,
        paymentMethod,
        subtotal: serverSubtotal,
        discount,
        shippingCost,
        tax,
        total: serverTotal,
        shippingAddress: data.shippingAddress,
        items: resolvedItems
      });

      await sendMail({
        to: data.customerEmail,
        template: 'order-confirmation',
        subject: confirmationEmail.subject,
        html: confirmationEmail.html,
        text: confirmationEmail.text,
        relatedId: orderId
      });
    } catch (emailErr) {
      console.warn('Order confirmation email skipped:', emailErr.message);
    }

    try {
      if (isGhanaCountry(data.shippingAddress.country)) {
        const ghanaPhone = normalizeGhanaPhone(customerPhone);
        if (ghanaPhone) {
          await sendSms({
            toPhone: ghanaPhone,
            template: 'order-confirmation',
            message: buildOrderConfirmationSms({
              orderNumber,
              trackingNumber,
              total: serverTotal
            }),
            relatedId: orderId
          });
        }
      }
    } catch (smsErr) {
      console.warn('Order confirmation SMS skipped:', smsErr.message);
    }

    notifyTelegramOrderPlaced({
      orderNumber,
      trackingNumber,
      customerName: data.customerName,
      shippingAddress: data.shippingAddress,
      items: resolvedItems,
      total: serverTotal,
      paymentMethod
    });

    return res.status(201).json({
      success: true,
      orderId: orderNumber,
      trackingNumber,
      estimatedDelivery,
      paymentMethod,
      paymentStatus,
      holdExpiresAt,
      paymentReference: paymentRecord.reference,
      authorizationUrl,
      subtotal: serverSubtotal,
      discount,
      shippingCost,
      shipping: shippingCost,
      tax,
      total: serverTotal,
      promoCode: appliedPromoCode
    });
  } catch (err) {
    if (err.status && err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({
        success: false,
        message: err.message,
        ...(err.stockIssues ? { stockIssues: err.stockIssues } : {})
      });
    }
    next(err);
  }
});

router.get('/mine', requireAuth, (req, res, next) => {
  try {
    const db = getDb();
    expireStaleHolds(db);
    const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    const orders = rows.map((row) => loadOrderDetails(db, row));
    return res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

router.get('/track', (req, res, next) => {
  try {
    const trackingNumber = String(req.query.trackingNumber || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();

    if (!trackingNumber) {
      return res.status(400).json({
        success: false,
        message: 'Tracking number is required.'
      });
    }

    const db = getDb();
    expireStaleHolds(db);
    let orderRow;
    if (email) {
      orderRow = db.prepare(
        'SELECT * FROM orders WHERE UPPER(tracking_number) = ? AND LOWER(customer_email) = ?'
      ).get(trackingNumber, email);
    } else {
      orderRow = db.prepare(
        'SELECT * FROM orders WHERE UPPER(tracking_number) = ?'
      ).get(trackingNumber);
    }

    if (!orderRow) {
      return res.status(404).json({
        success: false,
        message: 'No order found with that tracking number. Check your confirmation email and try again.'
      });
    }

    return res.json({
      success: true,
      order: loadOrderDetails(db, orderRow)
    });
  } catch (err) {
    next(err);
  }
});

router.put('/payment', requireAdmin, async (req, res, next) => {
  try {
    const parsed = paymentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid payment update request.'
      });
    }

    const { orderNumber, status, reference } = parsed.data;
    const db = getDb();

    const orderRow = db.prepare(
      "SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) OR UPPER(REPLACE(order_number, '#', '')) = UPPER(REPLACE(?, '#', ''))"
    ).get(orderNumber, orderNumber);

    if (!orderRow) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    if (orderRow.status === 'Cancelled') {
      return res.status(409).json({
        success: false,
        message: 'This order was cancelled and cannot be marked as paid.'
      });
    }

    if (orderRow.payment_status === 'paid' && status === 'paid') {
      return res.status(200).json({
        success: true,
        alreadyPaid: true
      });
    }

    const wasUnpaid = orderRow.payment_status !== 'paid';
    const existingPayment = db.prepare(
      'SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1'
    ).get(orderRow.id);

    const provider = getProvider(existingPayment?.provider || 'manual');
    const updatedPayment = db.transaction(() =>
      provider.updatePaymentStatus(db, {
        orderRow,
        status,
        reference: reference || null
      })
    )();

    const refreshedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
    const formattedOrder = loadOrderDetails(db, refreshedOrder);

    if (wasUnpaid && status === 'paid' && refreshedOrder.payment_status === 'paid') {
      onPaymentConfirmed(formattedOrder);
      try {
        await sendOrderStatusSms(db, refreshedOrder, 'Payment Confirmed');
      } catch (smsErr) {
        console.warn('Order payment SMS skipped:', smsErr.message);
      }
    }

    return res.json({
      success: true,
      alreadyPaid: false,
      paymentStatus: refreshedOrder.payment_status,
      payment: updatedPayment,
      order: formattedOrder
    });
  } catch (err) {
    next(err);
  }
});

router.put('/status', requireAdmin, async (req, res, next) => {
  try {
    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid status update request.'
      });
    }

    const trackingNumber = parsed.data.trackingNumber.toUpperCase();
    const { status } = parsed.data;
    const db = getDb();

    const orderRow = db.prepare('SELECT * FROM orders WHERE UPPER(tracking_number) = ?').get(trackingNumber);
    if (!orderRow) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    const now = new Date().toISOString();
    const updateTx = db.transaction(() => {
      if (status === 'Cancelled' && orderRow.status !== 'Cancelled') {
        restoreOrderStock(db, orderRow.id, 'cancel');
        if (orderRow.payment_status === 'pending') {
          db.prepare("UPDATE orders SET payment_status = 'failed' WHERE id = ?").run(orderRow.id);
          db.prepare("UPDATE payments SET status = 'failed' WHERE order_id = ? AND status = 'pending'").run(orderRow.id);
        }
      }

      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, now, orderRow.id);
      db.prepare(
        'INSERT INTO order_status_history (order_id, status, description, created_at) VALUES (?, ?, ?, ?)'
      ).run(orderRow.id, status, STATUS_DESCRIPTIONS[status] || '', now);
      db.prepare(
        `INSERT INTO admin_log (id, action, order_id, detail, created_at)
         VALUES (?, 'order_status_updated', ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        orderRow.id,
        JSON.stringify({
          orderNumber: orderRow.order_number,
          trackingNumber: orderRow.tracking_number,
          from: orderRow.status,
          to: status
        }),
        now
      );
    });
    updateTx();

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
    const formattedOrder = loadOrderDetails(db, updated);

    if (SHIPPING_EMAIL_STATUSES.has(status)) {
      try {
        let shouldSend = true;
        if (updated.user_id) {
          const owner = db.prepare('SELECT notify_order_updates FROM users WHERE id = ?').get(updated.user_id);
          if (owner && Number(owner.notify_order_updates) === 0) {
            shouldSend = false;
          }
        }

        const templateName = `order-status-${status.toLowerCase().replace(/\s+/g, '-')}`;
        if (shouldSend && !hasSentEmail(updated.id, templateName)) {
          const emailContent = renderOrderStatusEmail(formattedOrder);
          if (emailContent) {
            await sendMail({
              to: updated.customer_email,
              template: templateName,
              subject: emailContent.subject,
              html: emailContent.html,
              text: emailContent.text,
              relatedId: updated.id
            });
          }
        }
      } catch (emailErr) {
        console.warn('Order status email skipped:', emailErr.message);
      }
    }

    try {
      await sendOrderStatusSms(db, updated, status);
    } catch (smsErr) {
      console.warn('Order status SMS skipped:', smsErr.message);
    }

    return res.json({
      success: true,
      message: `Order updated to: ${status}`,
      order: formattedOrder
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
