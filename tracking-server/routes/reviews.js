const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const createReviewSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required.').max(64),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5.').max(5, 'Rating must be between 1 and 5.'),
  title: z.string().trim().max(140).optional().default(''),
  body: z.string().trim().min(1, 'Please enter your review text.').max(2000)
});

router.get('/:productId', (req, res, next) => {
  try {
    const productId = String(req.params.productId || '').trim();
    const db = getDb();

    const rows = db.prepare(
      `SELECT id, product_id, author_name, rating, title, body, verified_purchase, created_at
       FROM reviews
       WHERE product_id = ?
       ORDER BY created_at DESC`
    ).all(productId);

    const stats = db.prepare(
      `SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS average
       FROM reviews
       WHERE product_id = ?`
    ).get(productId);

    return res.json({
      success: true,
      productId,
      count: Number(stats.count) || 0,
      average: stats.count ? Number(Number(stats.average).toFixed(1)) : 0,
      reviews: rows.map((row) => ({
        id: row.id,
        productId: row.product_id,
        authorName: row.author_name,
        rating: Number(row.rating),
        title: row.title || '',
        body: row.body,
        verifiedPurchase: Boolean(row.verified_purchase),
        createdAt: row.created_at
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, (req, res, next) => {
  try {
    const parsed = createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your review details.'
      });
    }

    const { productId, rating, title, body } = parsed.data;
    const db = getDb();

    const existing = db.prepare(
      'SELECT id FROM reviews WHERE product_id = ? AND user_id = ?'
    ).get(productId, req.user.id);

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this product.'
      });
    }

    const purchased = db.prepare(
      `SELECT 1
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ?
         AND oi.product_id = ?
         AND o.status != 'Cancelled'
       LIMIT 1`
    ).get(req.user.id, productId);

    const verifiedPurchase = purchased ? 1 : 0;
    const authorName = `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim() || 'ZIGVIN Customer';
    const reviewId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO reviews (id, product_id, user_id, author_name, rating, title, body, verified_purchase, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(reviewId, productId, req.user.id, authorName, rating, title, body, verifiedPurchase, createdAt);

    return res.status(201).json({
      success: true,
      review: {
        id: reviewId,
        productId,
        authorName,
        rating,
        title,
        body,
        verifiedPurchase: Boolean(verifiedPurchase),
        createdAt
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
