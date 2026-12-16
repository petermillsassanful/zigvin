require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { initDb, closeDb } = require('../db');
const { STATUS_DESCRIPTIONS } = require('../utils/order-helpers');

function run() {
  const jsonPath = path.join(__dirname, '..', 'orders-db.json');
  if (!fs.existsSync(jsonPath)) {
    console.log('No orders-db.json file found. Nothing to import.');
    return;
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const legacyOrders = Array.isArray(raw.orders) ? raw.orders : [];

  const db = initDb();
  let imported = 0;
  let skipped = 0;

  const findExisting = db.prepare(
    'SELECT id FROM orders WHERE tracking_number = ? OR order_number = ?'
  );

  const insertOrder = db.prepare(
    `INSERT INTO orders (
      id, order_number, tracking_number, user_id,
      customer_name, customer_email, customer_phone,
      shipping_street, shipping_city, shipping_region, shipping_country,
      delivery_method, payment_method,
      subtotal, shipping_cost, tax, discount, total, promo_code,
      status, estimated_delivery, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, name, variant, unit_price, quantity, image)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const insertHistory = db.prepare(
    `INSERT INTO order_status_history (order_id, status, description, created_at)
     VALUES (?, ?, ?, ?)`
  );

  const importAll = db.transaction(() => {
    for (const o of legacyOrders) {
      const trackingNumber = String(o.trackingNumber || '').trim().toUpperCase();
      const orderNumber = String(o.orderId || o.orderNumber || '').trim();
      if (!trackingNumber && !orderNumber) {
        skipped++;
        continue;
      }

      const exists = findExisting.get(trackingNumber, orderNumber);
      if (exists) {
        skipped++;
        continue;
      }

      const id = crypto.randomUUID();
      const addr = o.shippingAddress || {};
      const createdAt = o.createdAt || new Date().toISOString();
      const updatedAt = o.updatedAt || createdAt;

      insertOrder.run(
        id,
        orderNumber || null,
        trackingNumber || null,
        null,
        o.customerName || 'Guest Customer',
        String(o.customerEmail || 'guest@zigvin.com').trim().toLowerCase(),
        addr.phone || o.customerPhone || '',
        addr.street || '',
        addr.city || '',
        addr.region || '',
        addr.country || 'Ghana',
        o.deliveryMethod || 'standard',
        o.paymentMethod || 'card',
        Number(o.subtotal) || 0,
        Number(o.shipping ?? o.shippingCost ?? 0),
        Number(o.tax) || 0,
        Number(o.discount) || 0,
        Number(o.total) || 0,
        o.promoCode || null,
        o.status || 'Processing',
        o.estimatedDelivery || '',
        createdAt,
        updatedAt
      );

      for (const item of (Array.isArray(o.items) ? o.items : [])) {
        insertItem.run(
          id,
          item.id || item.productId || null,
          item.name || 'Item',
          item.variant || '',
          Number(item.price ?? item.unitPrice ?? 0),
          Math.max(1, Number(item.quantity) || 1),
          item.image || item.thumbnail || ''
        );
      }

      const history = Array.isArray(o.statusHistory) ? o.statusHistory : [];
      for (const step of history) {
        if (step.completed || step.timestamp || step.current) {
          insertHistory.run(
            id,
            step.status,
            step.description || STATUS_DESCRIPTIONS[step.status] || '',
            step.timestamp || createdAt
          );
        }
      }

      imported++;
    }
  });

  importAll();
  closeDb();
  console.log(`Imported: ${imported}, Skipped: ${skipped}`);
}

run();
