const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { getDb } = require('../db');
const { getDeliveryRegions, getDeliveryQuote } = require('../utils/delivery');

const router = express.Router();

const deliveryLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many delivery lookups. Please wait a moment and try again.'
  }
});

router.get('/regions', deliveryLimiter, (req, res, next) => {
  try {
    const db = getDb();
    const regions = getDeliveryRegions(db);
    return res.json({
      success: true,
      regions
    });
  } catch (err) {
    next(err);
  }
});

router.get('/quote', deliveryLimiter, (req, res, next) => {
  try {
    const country = String(req.query.country || 'Ghana').trim();
    const region = String(req.query.region || '').trim();
    const city = String(req.query.city || '').trim();
    const method = String(req.query.method || 'standard').trim();
    const subtotal = Number(req.query.subtotal || 0);
    const promoCode = String(req.query.promoCode || '').trim().toUpperCase();

    if (!region) {
      return res.status(400).json({
        success: false,
        message: 'Region is required to calculate delivery.'
      });
    }

    const db = getDb();
    const freeShippingPromo = promoCode === 'FREESHIP';
    const quote = getDeliveryQuote(db, {
      country,
      region,
      city,
      method,
      subtotal: Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0,
      freeShippingPromo
    });

    if (!quote) {
      return res.status(400).json({
        success: false,
        message: 'Delivery is not available for the selected region.'
      });
    }

    const fallbackMethod = quote.availableMethods[0];
    return res.json({
      success: true,
      region: quote.region,
      city: quote.city,
      methodSupported: quote.methodSupported,
      fee: quote.methodSupported ? quote.fee : fallbackMethod.fee,
      freeShippingApplied: quote.methodSupported ? quote.freeShippingApplied : fallbackMethod.freeShippingApplied,
      estimatedDays: quote.methodSupported ? quote.estimatedDays : fallbackMethod.estimatedDays,
      freeShippingThreshold: quote.freeShippingThreshold,
      availableMethods: quote.availableMethods
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
