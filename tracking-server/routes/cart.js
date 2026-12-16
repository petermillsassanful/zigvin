const express = require('express');
const { z } = require('zod');
const { getDb } = require('../db');
const { validateCartLines } = require('../utils/catalog');
const { expireStaleHolds } = require('../utils/holds');

const router = express.Router();

const cartValidateSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().optional(),
      productId: z.string().optional(),
      variantId: z.string().optional(),
      variant: z.string().optional(),
      quantity: z.coerce.number().int().min(1).max(100)
    })
  ).max(50)
});

router.post('/validate', (req, res, next) => {
  try {
    const parsed = cartValidateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid cart items.'
      });
    }

    const db = getDb();
    expireStaleHolds(db);

    const result = validateCartLines(db, parsed.data.items);
    return res.json({
      success: true,
      ...result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
