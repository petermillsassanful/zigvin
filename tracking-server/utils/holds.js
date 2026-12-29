const crypto = require('crypto');

const RESTOCK_REASONS = ['cancel', 'expired_hold', 'payment_failed'];

function restoreOrderStock(db, orderId, reason) {
  const alreadyRestocked = db.prepare(
    `SELECT id FROM stock_movements
     WHERE order_id = ? AND reason IN ('cancel', 'expired_hold')
     LIMIT 1`
  ).get(orderId);
  if (alreadyRestocked) {
    return false;
  }

  const items = db.prepare(
    'SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL'
  ).all(orderId);

  const now = new Date().toISOString();
  const restockStmt = db.prepare(
    'UPDATE catalog_products SET stock = stock + ?, updated_at = ? WHERE product_id = ?'
  );
  const movementStmt = db.prepare(
    `INSERT INTO stock_movements (id, product_id, change, reason, order_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    if (qty <= 0 || !item.product_id) continue;
    const info = restockStmt.run(qty, now, item.product_id);
    if (info.changes > 0) {
      movementStmt.run(crypto.randomUUID(), item.product_id, qty, reason, orderId, now);
    }
  }
  return true;
}

function cancelUnpaidOrderAndRestock(db, orderId, { reason = 'cancel', description = 'Order cancelled and stock restored.' } = {}) {
  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    const cancelInfo = db.prepare(
      `UPDATE orders
       SET status = 'Cancelled',
           payment_status = 'failed',
           hold_expires_at = NULL,
           updated_at = ?
       WHERE id = ? AND status != 'Cancelled' AND payment_status != 'paid'`
    ).run(now, orderId);

    if (cancelInfo.changes === 0) {
      return false;
    }

    restoreOrderStock(db, orderId, reason);

    db.prepare(
      `UPDATE payments
       SET status = 'failed'
       WHERE order_id = ? AND status = 'pending'`
    ).run(orderId);

    db.prepare(
      `INSERT INTO order_status_history (order_id, status, description, created_at)
       VALUES (?, 'Cancelled', ?, ?)`
    ).run(orderId, description, now);

    return true;
  });

  return tx();
}

function expireStaleHolds(db) {
  const now = new Date().toISOString();
  const expiredOrders = db.prepare(
    `SELECT * FROM orders
     WHERE payment_status = 'pending'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at <= ?
       AND status != 'Cancelled'
       AND LOWER(COALESCE(payment_method, '')) NOT IN ('paystack', 'card', 'momo')`
  ).all(now);

  if (expiredOrders.length === 0) return [];

  const cancelled = [];
  for (const order of expiredOrders) {
    const didCancel = cancelUnpaidOrderAndRestock(db, order.id, {
      reason: 'expired_hold',
      description: 'Payment hold expired and the order was cancelled.'
    });
    if (didCancel) {
      cancelled.push(order);
    }
  }
  return cancelled;
}

module.exports = {
  RESTOCK_REASONS,
  restoreOrderStock,
  cancelUnpaidOrderAndRestock,
  expireStaleHolds
};
