const express = require('express');
const { getDb } = require('../db');
const { getStockStatus } = require('../utils/catalog');
const { expireStaleHolds } = require('../utils/holds');

const router = express.Router();

router.get('/stock', (req, res, next) => {
  try {
    const db = getDb();
    expireStaleHolds(db);

    const rawIds = String(req.query.ids || '').trim();
    if (!rawIds) {
      return res.json({ success: true, items: [], byId: {} });
    }

    const ids = [...new Set(
      rawIds
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    )].slice(0, 100);

    if (ids.length === 0) {
      return res.json({ success: true, items: [], byId: {} });
    }

    const placeholders = ids.map(() => '?').join(', ');
    const rows = db.prepare(
      `SELECT product_id, stock, low_stock_threshold, active
       FROM catalog_products
       WHERE product_id IN (${placeholders})`
    ).all(...ids);

    const rowMap = new Map(rows.map((r) => [r.product_id, r]));
    const items = [];
    const byId = {};

    for (const id of ids) {
      const row = rowMap.get(id);
      const result = row
        ? { id, ...getStockStatus(row.stock, row.low_stock_threshold, row.active) }
        : { id, stock: 0, status: 'out_of_stock' };
      items.push(result);
      byId[id] = result;
    }

    return res.json({ success: true, items, byId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
