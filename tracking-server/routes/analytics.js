const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { rateLimit } = require('express-rate-limit');
const { getDb } = require('../db');

const router = express.Router();

const analyticsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many analytics events.'
  }
});

const eventSchema = z.object({
  visitorId: z.string().trim().min(4).max(80),
  eventType: z.enum(['page_view', 'product_view', 'search', 'add_to_cart', 'checkout_start']),
  page: z.string().trim().max(120).optional().default(''),
  productId: z.string().trim().max(80).optional().default(''),
  searchQuery: z.string().trim().max(120).optional().default(''),
  meta: z.record(z.string(), z.unknown()).optional()
});

router.post('/event', analyticsLimiter, (req, res, next) => {
  try {
    const parsed = eventSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analytics event.'
      });
    }

    const { visitorId, eventType, page, productId, searchQuery, meta } = parsed.data;
    const db = getDb();
    db.prepare(
      `INSERT INTO analytics_events (id, visitor_id, event_type, page, product_id, search_query, meta_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      visitorId,
      eventType,
      page || null,
      productId || null,
      searchQuery || null,
      meta ? JSON.stringify(meta).slice(0, 500) : null,
      new Date().toISOString()
    );

    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
