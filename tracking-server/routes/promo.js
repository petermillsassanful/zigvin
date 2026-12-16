const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const { getDb } = require('../db');
const { getOptionalUser } = require('../middleware/auth');
const { evaluatePromoCode } = require('../utils/promo');

const router = express.Router();

const promoLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many promo code attempts. Please wait a minute and try again.'
  }
});

const promoSchema = z.object({
  code: z.string().trim().min(1, 'This code is not valid.').max(64),
  subtotal: z.coerce.number().min(0).optional().default(0),
  email: z.string().trim().toLowerCase().optional().default('')
});

router.post('/validate', promoLimiter, (req, res, next) => {
  try {
    const parsed = promoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        valid: false,
        discount: 0,
        type: null,
        freeShipping: false,
        message: 'This code is not valid.'
      });
    }

    const authUser = getOptionalUser(req);
    const db = getDb();
    const evaluation = evaluatePromoCode(db, {
      code: parsed.data.code,
      subtotal: parsed.data.subtotal,
      email: parsed.data.email || authUser?.email || '',
      userId: authUser?.id || null
    });

    if (!evaluation.valid) {
      return res.status(200).json({
        valid: false,
        discount: 0,
        type: evaluation.type,
        freeShipping: false,
        message: evaluation.message
      });
    }

    return res.json({
      valid: true,
      code: evaluation.code,
      discount: evaluation.discount,
      type: evaluation.type,
      freeShipping: evaluation.freeShipping,
      message: evaluation.message
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
