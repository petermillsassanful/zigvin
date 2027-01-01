const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db');
const { getProvider } = require('../utils/payments');
const { getPaystackHoldMinutes } = require('../utils/payments/paystack');
const { cancelUnpaidOrderAndRestock } = require('../utils/holds');
const { onPaymentConfirmed, alertAdminLatePayment } = require('../utils/payment-events');
const { notifyTelegramPaymentFailed, notifyTelegramSecurityAlert } = require('../utils/telegram');
const { formatOrderResponse } = require('../utils/order-helpers');

const router = express.Router();

const retrySchema = z.object({
  orderNumber: z.string().trim().min(1, 'Order number is required.'),
  reference: z.string().trim().optional().default(''),
  method: z.string().trim().optional().default('paystack')
});

function loadFormattedOrder(db, orderRow) {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  const history = db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  return formatOrderResponse(orderRow, items, history);
}

router.get('/paystack/verify', async (req, res, next) => {
  try {
    const reference = String(req.query.reference || req.query.trxref || '').trim();
    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Payment reference is required.'
      });
    }

    const db = getDb();
    const paystack = getProvider('paystack');
    const txData = await paystack.verifyTransaction(reference);
    const txStatus = String(txData.status || '').toLowerCase();
    const gatewayResponse = String(txData.gateway_response || '').trim();

    if (txStatus === 'success') {
      const result = paystack.markOrderPaidFromPaystack(db, {
        reference: txData.reference || reference,
        providerReference: txData.id ? String(txData.id) : (txData.reference || reference),
        paidAmountPesewas: txData.amount,
        currency: txData.currency || 'GHS'
      });

      const formattedOrder = loadFormattedOrder(db, result.orderRow);
      if (result.latePayment) {
        if (!result.alreadyPaid) {
          await alertAdminLatePayment(formattedOrder, result.paymentRow);
        }
        return res.json({
          success: true,
          alreadyPaid: result.alreadyPaid,
          latePayment: true,
          requiresAdminReview: true,
          paymentStatus: 'paid',
          message: 'Your payment arrived after this order was cancelled. Our team has been alerted to reinstate your order or issue a refund.',
          order: formattedOrder
        });
      }

      if (!result.alreadyPaid) {
        onPaymentConfirmed(formattedOrder);
      }

      return res.json({
        success: true,
        alreadyPaid: result.alreadyPaid,
        latePayment: false,
        paymentStatus: result.orderRow.payment_status,
        order: formattedOrder
      });
    }

    const paymentRow = db.prepare(
      'SELECT * FROM payments WHERE reference = ? OR provider_reference = ? LIMIT 1'
    ).get(reference, reference);
    const orderRow = paymentRow
      ? db.prepare('SELECT * FROM orders WHERE id = ?').get(paymentRow.order_id)
      : null;

    if (txStatus === 'failed') {
      let cancelled = false;
      if (orderRow) {
        cancelled = cancelUnpaidOrderAndRestock(db, orderRow.id, {
          reason: 'cancel',
          description: `Paystack payment failed${gatewayResponse ? ` (${gatewayResponse})` : ''} and the order was cancelled.`
        });
      }
      notifyTelegramPaymentFailed(orderRow?.order_number || reference, gatewayResponse);
      return res.status(400).json({
        success: false,
        status: 'failed',
        cancelled: cancelled || orderRow?.status === 'Cancelled',
        orderNumber: orderRow?.order_number || '',
        trackingNumber: orderRow?.tracking_number || '',
        gatewayResponse,
        message: gatewayResponse || 'Payment failed.'
      });
    }

    return res.status(400).json({
      success: false,
      status: txStatus || 'pending',
      cancelled: false,
      orderNumber: orderRow?.order_number || '',
      trackingNumber: orderRow?.tracking_number || '',
      gatewayResponse,
      message: 'Payment not confirmed yet.'
    });
  } catch (err) {
    if (err.message === 'Paystack is not configured.') {
      return res.status(503).json({
        success: false,
        message: 'Paystack is not configured.'
      });
    }
    next(err);
  }
});

router.post('/paystack/retry', async (req, res, next) => {
  try {
    const parsed = retrySchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Order number is required.'
      });
    }

    const { orderNumber, method } = parsed.data;
    const db = getDb();
    const orderRow = db.prepare(
      `SELECT * FROM orders
       WHERE UPPER(order_number) = UPPER(?) OR UPPER(REPLACE(order_number, '#', '')) = UPPER(REPLACE(?, '#', ''))
       LIMIT 1`
    ).get(orderNumber, orderNumber);

    if (!orderRow) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    if (orderRow.payment_status === 'paid') {
      return res.json({
        success: true,
        alreadyPaid: true,
        order: loadFormattedOrder(db, orderRow)
      });
    }

    if (orderRow.status === 'Cancelled') {
      return res.status(409).json({
        success: false,
        cancelled: true,
        message: 'This order was cancelled. Please place your order again from checkout.'
      });
    }

    const paystack = getProvider('paystack');
    const newRecord = paystack.createPaymentRecord({
      orderId: orderRow.id,
      method: method || orderRow.payment_method || 'paystack',
      amount: orderRow.total,
      currency: 'GHS'
    });
    const newHoldExpiresAt = new Date(Date.now() + getPaystackHoldMinutes() * 60 * 1000).toISOString();

    db.transaction(() => {
      db.prepare("UPDATE payments SET status = 'failed' WHERE order_id = ? AND status = 'pending'")
        .run(orderRow.id);
      db.prepare(
        `INSERT INTO payments (
          id, order_id, provider, method, amount, currency, status,
          reference, provider_reference, paid_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        newRecord.id,
        orderRow.id,
        newRecord.provider,
        newRecord.method,
        newRecord.amount,
        newRecord.currency,
        newRecord.status,
        newRecord.reference,
        newRecord.providerReference,
        newRecord.paidAt,
        newRecord.createdAt
      );
      db.prepare('UPDATE orders SET hold_expires_at = ?, updated_at = ? WHERE id = ?')
        .run(newHoldExpiresAt, newRecord.createdAt, orderRow.id);
    })();

    const baseUrl = String(process.env.APP_BASE_URL || process.env.SITE_URL || 'http://localhost:5504').replace(/\/+$/, '');
    const callbackUrl = `${baseUrl}/order-success.html?order=${encodeURIComponent(orderRow.order_number)}&tracking=${encodeURIComponent(orderRow.tracking_number)}&delivery=${encodeURIComponent(orderRow.estimated_delivery || '')}&payment=${encodeURIComponent(newRecord.method)}&reference=${encodeURIComponent(newRecord.reference)}`;

    const initRes = await paystack.initializeTransaction({
      email: orderRow.customer_email,
      amount: orderRow.total,
      reference: newRecord.reference,
      callbackUrl,
      method: newRecord.method,
      metadata: {
        orderId: orderRow.id,
        orderNumber: orderRow.order_number,
        trackingNumber: orderRow.tracking_number
      }
    });

    return res.json({
      success: true,
      orderNumber: orderRow.order_number,
      trackingNumber: orderRow.tracking_number,
      reference: newRecord.reference,
      authorizationUrl: initRes.authorizationUrl
    });
  } catch (err) {
    if (err.message === 'Paystack is not configured.') {
      return res.status(503).json({
        success: false,
        message: 'Paystack is not configured.'
      });
    }
    next(err);
  }
});

async function handlePaystackWebhook(req, res) {
  try {
    const paystack = getProvider('paystack');
    if (!paystack.isPaystackConfigured()) {
      return res.status(503).json({ success: false, message: 'Paystack is not configured.' });
    }

    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || req.body;
    if (!paystack.verifyWebhookSignature(rawBody, signature)) {
      notifyTelegramSecurityAlert({
        type: 'Invalid Paystack Webhook Signature',
        req,
        detail: 'Rejected spoofed or invalid x-paystack-signature'
      });
      return res.status(401).json({ success: false, message: 'Invalid webhook signature.' });
    }

    let event = null;
    try {
      const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
      event = JSON.parse(text);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
    }

    const db = getDb();
    if (event && event.event === 'charge.success' && event.data) {
      const txData = event.data;
      if (String(txData.status || '').toLowerCase() === 'success' && txData.reference) {
        try {
          const result = paystack.markOrderPaidFromPaystack(db, {
            reference: txData.reference,
            providerReference: txData.id ? String(txData.id) : txData.reference,
            paidAmountPesewas: txData.amount,
            currency: txData.currency || 'GHS'
          });
          if (!result.alreadyPaid) {
            const formatted = loadFormattedOrder(db, result.orderRow);
            if (result.latePayment) {
              await alertAdminLatePayment(formatted, result.paymentRow);
            } else {
              onPaymentConfirmed(formatted);
            }
          }
        } catch (err) {
          if (err.status !== 404) {
            console.error('Paystack webhook processing error:', err.message);
          }
        }
      }
    } else if (event && event.event === 'charge.failed' && event.data?.reference) {
      const paymentRow = db.prepare(
        'SELECT * FROM payments WHERE reference = ? OR provider_reference = ? LIMIT 1'
      ).get(event.data.reference, event.data.reference);
      if (paymentRow) {
        const reasonText = String(event.data.gateway_response || '').trim();
        cancelUnpaidOrderAndRestock(db, paymentRow.order_id, {
          reason: 'cancel',
          description: `Paystack payment failed${reasonText ? ` (${reasonText})` : ''} and the order was cancelled.`
        });
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Paystack webhook error:', err.message);
    return res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
}

module.exports = {
  router,
  handlePaystackWebhook
};
