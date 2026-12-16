const express = require('express');
const { getFreeShippingThreshold } = require('../utils/delivery');
const { getTaxRate } = require('../utils/catalog');
const { getPublicPaymentConfig } = require('../utils/payments');

const router = express.Router();

router.get('/public', (req, res) => {
  const paymentConfig = getPublicPaymentConfig();
  res.json({
    success: true,
    freeShippingThreshold: getFreeShippingThreshold(),
    taxRate: getTaxRate(),
    enabledPaymentMethods: paymentConfig.enabledPaymentMethods,
    holdHours: paymentConfig.holdHours,
    bankDetails: paymentConfig.bankDetails
  });
});

module.exports = router;
