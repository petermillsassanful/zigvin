const express = require('express');
const { getDb } = require('../db');
const { getProvider } = require('../utils/payments');
const { onPaymentConfirmed } = require('../utils/payment-events');
const { formatOrderResponse } = require('../utils/order-helpers');

const router = express.Router();

function loadFormattedOrder(db, orderRow) {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  const history = db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  return formatOrderResponse(orderRow, items, history);
}

router.get('/paystack/verify', async (req, res, next) => {
  try {
    const reference = String(req.query.reference || req.query.trxref || '').trim();
    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Payment reference is required.'
      });
    }

    const paystack = getProvider('paystack');
    const txData = await paystack.verifyTransaction(reference);

    if (String(txData.status || '').toLowerCase() !== 'success') {
      return res.status(400).json({
        success: false,
        status: String(txData.status || 'failed').toLowerCase(),
        message: 'Payment has not been completed yet.'
      });
    }

    const db = getDb();
    const result = paystack.markOrderPaidFromPaystack(db, {
      reference: txData.reference || reference,
      providerReference: txData.id ? String(txData.id) : (txData.reference || reference),
      paidAmountPesewas: txData.amount,
      currency: txData.currency || 'GHS'
    });

    const formattedOrder = loadFormattedOrder(db, result.orderRow);
    if (!result.alreadyPaid) {
      onPaymentConfirmed(formattedOrder);
    }

    return res.json({
      success: true,
      alreadyPaid: result.alreadyPaid,
      paymentStatus: result.orderRow.payment_status,
      order: formattedOrder
    });
  } catch (err) {
    if (err.message === 'Paystack is not configured.') {
      return res.status(503).json({
        success: false,
        message: 'Paystack is not configured.'
      });
    }
    next(err);
  }
});

function handlePaystackWebhook(req, res) {
  try {
    const paystack = getProvider('paystack');
    if (!paystack.isPaystackConfigured()) {
      return res.status(503).json({ success: false, message: 'Paystack is not configured.' });
    }

    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || req.body;
    if (!paystack.verifyWebhookSignature(rawBody, signature)) {
      return res.status(401).json({ success: false, message: 'Invalid webhook signature.' });
    }

    let event = null;
    try {
      const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
      event = JSON.parse(text);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
    }

    if (event && event.event === 'charge.success' && event.data) {
      const txData = event.data;
      if (String(txData.status || '').toLowerCase() === 'success' && txData.reference) {
        const db = getDb();
        try {
          const result = paystack.markOrderPaidFromPaystack(db, {
            reference: txData.reference,
            providerReference: txData.id ? String(txData.id) : txData.reference,
            paidAmountPesewas: txData.amount,
            currency: txData.currency || 'GHS'
          });
          if (!result.alreadyPaid) {
            onPaymentConfirmed(loadFormattedOrder(db, result.orderRow));
          }
        } catch (err) {
          if (err.status !== 404 && err.status !== 409) {
            console.error('Paystack webhook processing error:', err.message);
          }
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Paystack webhook error:', err.message);
    return res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
}

module.exports = {
  router,
  handlePaystackWebhook
};
