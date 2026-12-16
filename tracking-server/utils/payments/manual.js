const crypto = require('crypto');

function generatePaymentReference() {
  return `ZGV-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function createPaymentRecord({ orderId, method, amount, currency = 'GHS' }) {
  return {
    id: crypto.randomUUID(),
    orderId,
    provider: 'manual',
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
  } else {
    db.prepare(
      `INSERT INTO payments (
        id, order_id, provider, method, amount, currency, status,
        reference, provider_reference, paid_at, created_at
      ) VALUES (?, ?, 'manual', ?, ?, 'GHS', ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      orderRow.id,
      orderRow.payment_method || 'bank_transfer',
      Number(orderRow.total) || 0,
      status,
      generatePaymentReference(),
      normalizedRef,
      paidAt,
      now
    );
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

    if (orderRow.status === 'Order Placed' && nextOrderStatus === 'Payment Confirmed') {
      db.prepare(
        `INSERT INTO order_status_history (order_id, status, description, created_at)
         VALUES (?, 'Payment Confirmed', 'Payment has been verified and your order is confirmed.', ?)`
      ).run(orderRow.id, now);
    }

    db.prepare(
      `INSERT INTO admin_log (id, action, order_id, detail, created_at)
       VALUES (?, 'order_marked_paid', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      orderRow.id,
      JSON.stringify({
        orderNumber: orderRow.order_number,
        reference: normalizedRef || paymentRow?.reference || null
      }),
      now
    );
  } else {
    db.prepare(
      `UPDATE orders
       SET payment_status = ?,
           updated_at = ?
       WHERE id = ?`
    ).run(status, now, orderRow.id);
  }

  return db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1').get(orderRow.id);
}

module.exports = {
  name: 'manual',
  generatePaymentReference,
  createPaymentRecord,
  updatePaymentStatus
};
