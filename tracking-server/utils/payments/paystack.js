const crypto = require('crypto');

const PAYSTACK_API_BASE = 'https://api.paystack.co';

function getSecretKey() {
  const key = String(process.env.PAYSTACK_SECRET_KEY || '').trim();
  if (!key) {
    throw new Error('Paystack is not configured.');
  }
  return key;
}

function isPaystackConfigured() {
  return Boolean(String(process.env.PAYSTACK_SECRET_KEY || '').trim());
}

function generatePaymentReference() {
  return `ZGV-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function getPaystackHoldMinutes() {
  const raw = Number(process.env.PAYSTACK_HOLD_MINUTES);
  return Number.isFinite(raw) && raw > 0 ? raw : 30;
}

function createPaymentRecord({ orderId, method, amount, currency = 'GHS' }) {
  return {
    id: crypto.randomUUID(),
    orderId,
    provider: 'paystack',
    method,
    amount: Number(Number(amount || 0).toFixed(2)),
    currency,
    status: 'pending',
    reference: generatePaymentReference(),
    providerReference: null,
    paidAt: null,
    createdAt: new Date().toISOString()
  };
}

function channelsForMethod(method) {
  const m = String(method || '').trim().toLowerCase();
  if (m === 'card') return ['card'];
  if (m === 'momo') return ['mobile_money'];
  return ['card', 'mobile_money', 'bank'];
}

function initializeTransaction({ email, amount, reference, callbackUrl, method = 'paystack', metadata = {} } = {}) {
  const secretKey = getSecretKey();
  const amountPesewas = Math.round(Number(amount || 0) * 100);
  if (!Number.isFinite(amountPesewas) || amountPesewas <= 0) {
    throw new Error('Invalid payment amount.');
  }

  return (async () => {
    const res = await fetch(`${PAYSTACK_API_BASE}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email,
        amount: amountPesewas,
        currency: 'GHS',
        reference,
        callback_url: callbackUrl,
        channels: channelsForMethod(method),
        metadata
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.status || !data.data?.authorization_url) {
      throw new Error(data.message || 'Unable to start Paystack checkout.');
    }

    return {
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference || reference
    };
  })();
}

function verifyTransaction(reference) {
  const secretKey = getSecretKey();
  const cleanRef = String(reference || '').trim();
  if (!cleanRef) {
    throw new Error('Payment reference is required.');
  }

  return (async () => {
    const res = await fetch(`${PAYSTACK_API_BASE}/transaction/verify/${encodeURIComponent(cleanRef)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`
      }
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.status || !data.data) {
      throw new Error(data.message || 'Unable to verify Paystack transaction.');
    }
    return data.data;
  })();
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  const secretKey = getSecretKey();
  const signature = String(signatureHeader || '').trim().toLowerCase();
  if (!signature || !/^[0-9a-f]+$/.test(signature)) {
    return false;
  }

  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8');
  const expected = crypto.createHmac('sha512', secretKey).update(payload).digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function markOrderPaidFromPaystack(db, { reference, providerReference = null, paidAmountPesewas = null, currency = 'GHS' }) {
  const cleanRef = String(reference || '').trim();
  if (!cleanRef) {
    const err = new Error('Payment reference is required.');
    err.status = 400;
    throw err;
  }

  return db.transaction(() => {
    const paymentRow = db.prepare(
      'SELECT * FROM payments WHERE reference = ? OR provider_reference = ? LIMIT 1'
    ).get(cleanRef, cleanRef);

    if (!paymentRow) {
      const err = new Error('Payment record not found.');
      err.status = 404;
      throw err;
    }

    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(paymentRow.order_id);
    if (!orderRow) {
      const err = new Error('Order not found.');
      err.status = 404;
      throw err;
    }

    if (orderRow.payment_status === 'paid' && paymentRow.status === 'paid') {
      return {
        alreadyPaid: true,
        latePayment: orderRow.status === 'Cancelled',
        requiresAdminReview: orderRow.status === 'Cancelled',
        orderRow,
        paymentRow
      };
    }

    if (String(currency || 'GHS').toUpperCase() !== 'GHS') {
      const err = new Error('Currency mismatch.');
      err.status = 400;
      throw err;
    }

    const expectedPesewas = Math.round(Number(orderRow.total || 0) * 100);
    if (paidAmountPesewas !== null && Number(paidAmountPesewas) < expectedPesewas) {
      const err = new Error('Paid amount is less than the order total.');
      err.status = 400;
      throw err;
    }

    const now = new Date().toISOString();
    const provRef = providerReference ? String(providerReference).trim() : cleanRef;

    if (orderRow.status === 'Cancelled') {
      db.prepare(
        `UPDATE payments
         SET status = 'paid',
             paid_at = COALESCE(paid_at, ?),
             provider_reference = COALESCE(?, provider_reference)
         WHERE id = ?`
      ).run(now, provRef, paymentRow.id);

      db.prepare(
        `UPDATE orders
         SET payment_status = 'paid',
             hold_expires_at = NULL,
             updated_at = ?
         WHERE id = ?`
      ).run(now, orderRow.id);

      db.prepare(
        `INSERT INTO order_status_history (order_id, status, description, created_at)
         VALUES (?, 'Cancelled', ?, ?)`
      ).run(
        orderRow.id,
        `Late Paystack payment (${provRef}) received after order cancellation. Admin alerted to reinstate or refund.`,
        now
      );

      db.prepare(
        `INSERT INTO admin_log (id, action, order_id, detail, created_at)
         VALUES (?, 'late_payment_on_cancelled_order', ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        orderRow.id,
        JSON.stringify({
          orderNumber: orderRow.order_number,
          trackingNumber: orderRow.tracking_number,
          reference: cleanRef,
          providerReference: provRef,
          amount: Number(orderRow.total || 0),
          currency
        }),
        now
      );

      const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
      const updatedPayment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentRow.id);
      return {
        alreadyPaid: false,
        latePayment: true,
        requiresAdminReview: true,
        orderRow: updatedOrder,
        paymentRow: updatedPayment
      };
    }

    db.prepare(
      `UPDATE payments
       SET status = 'paid',
           paid_at = COALESCE(paid_at, ?),
           provider_reference = COALESCE(?, provider_reference)
       WHERE id = ?`
    ).run(now, provRef, paymentRow.id);

    const nextOrderStatus = orderRow.status === 'Order Placed' ? 'Payment Confirmed' : orderRow.status;
    db.prepare(
      `UPDATE orders
       SET payment_status = 'paid',
           hold_expires_at = NULL,
           status = ?,
           updated_at = ?
       WHERE id = ?`
    ).run(nextOrderStatus, now, orderRow.id);

    if (orderRow.status === 'Order Placed' && nextOrderStatus === 'Payment Confirmed') {
      db.prepare(
        `INSERT INTO order_status_history (order_id, status, description, created_at)
         VALUES (?, 'Payment Confirmed', 'Paystack payment verified and your order is confirmed.', ?)`
      ).run(orderRow.id, now);
    }

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderRow.id);
    const updatedPayment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentRow.id);
    return {
      alreadyPaid: false,
      orderRow: updatedOrder,
      paymentRow: updatedPayment
    };
  })();
}

function updatePaymentStatus(db, { orderRow, status, reference = null }) {
  const now = new Date().toISOString();
  const paidAt = status === 'paid' ? now : null;
  const normalizedRef = reference ? String(reference).trim() : null;

  const paymentRow = db.prepare(
    'SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1'
  ).get(orderRow.id);

  if (paymentRow) {
    db.prepare(
      `UPDATE payments
       SET status = ?,
           paid_at = COALESCE(?, paid_at),
           provider_reference = COALESCE(?, provider_reference)
       WHERE id = ?`
    ).run(status, paidAt, normalizedRef, paymentRow.id);
  }

  if (status === 'paid') {
    const nextOrderStatus = orderRow.status === 'Order Placed' ? 'Payment Confirmed' : orderRow.status;
    db.prepare(
      `UPDATE orders
       SET payment_status = 'paid',
           hold_expires_at = NULL,
           status = ?,
           updated_at = ?
       WHERE id = ?`
    ).run(nextOrderStatus, now, orderRow.id);
  } else {
    db.prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, orderRow.id);
  }

  return db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1').get(orderRow.id);
}

module.exports = {
  name: 'paystack',
  isPaystackConfigured,
  getPaystackHoldMinutes,
  generatePaymentReference,
  createPaymentRecord,
  initializeTransaction,
  verifyTransaction,
  verifyWebhookSignature,
  markOrderPaidFromPaystack,
  updatePaymentStatus
};
