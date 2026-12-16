const crypto = require('crypto');

function restoreOrderStock(db, orderId, reason) {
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
}

function expireStaleHolds(db) {
  const now = new Date().toISOString();
  const expiredOrders = db.prepare(
    `SELECT * FROM orders
     WHERE payment_status = 'pending'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at <= ?
       AND status != 'Cancelled'`
  ).all(now);

  if (expiredOrders.length === 0) return [];

  const tx = db.transaction(() => {
    for (const order of expiredOrders) {
      restoreOrderStock(db, order.id, 'expired_hold');
      db.prepare(
        `UPDATE orders
         SET status = 'Cancelled',
             payment_status = 'failed',
             updated_at = ?
         WHERE id = ?`
      ).run(now, order.id);

      db.prepare(
        `UPDATE payments
         SET status = 'failed'
         WHERE order_id = ? AND status = 'pending'`
      ).run(order.id);

      db.prepare(
        `INSERT INTO order_status_history (order_id, status, description, created_at)
         VALUES (?, 'Cancelled', 'Payment hold expired and the order was cancelled.', ?)`
      ).run(order.id, now);
    }
  });

  tx();
  return expiredOrders;
}

module.exports = {
  restoreOrderStock,
  expireStaleHolds
};
