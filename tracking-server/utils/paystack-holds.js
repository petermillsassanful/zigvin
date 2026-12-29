const { cancelUnpaidOrderAndRestock } = require('./holds');
const { getProvider } = require('./payments');
const { onPaymentConfirmed, alertAdminLatePayment } = require('./payment-events');
const { formatOrderResponse } = require('./order-helpers');

function loadFormattedOrder(db, orderRow) {
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  const history = db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(orderRow.id);
  return formatOrderResponse(orderRow, items, history);
}

async function expireStalePaystackHolds(db) {
  const paystack = getProvider('paystack');
  if (!paystack.isPaystackConfigured()) {
    return { checked: 0, paid: 0, cancelled: 0, kept: 0 };
  }

  const now = new Date().toISOString();
  const expiredPaystackOrders = db.prepare(
    `SELECT * FROM orders
     WHERE payment_status = 'pending'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at <= ?
       AND status != 'Cancelled'
       AND LOWER(COALESCE(payment_method, '')) IN ('paystack', 'card', 'momo')`
  ).all(now);

  let paid = 0;
  let cancelled = 0;
  let kept = 0;

  for (const order of expiredPaystackOrders) {
    const paymentRow = db.prepare(
      `SELECT * FROM payments
       WHERE order_id = ?
       ORDER BY created_at DESC LIMIT 1`
    ).get(order.id);

    if (!paymentRow || !paymentRow.reference) {
      kept++;
      continue;
    }

    let txData;
    try {
      txData = await paystack.verifyTransaction(paymentRow.reference);
    } catch {
      // If Paystack cannot be reached, do not cancel the order yet.
      kept++;
      continue;
    }

    const txStatus = String(txData?.status || '').toLowerCase();
    if (txStatus === 'success') {
      const result = paystack.markOrderPaidFromPaystack(db, {
        reference: txData.reference || paymentRow.reference,
        providerReference: txData.id ? String(txData.id) : (txData.reference || paymentRow.reference),
        paidAmountPesewas: txData.amount,
        currency: txData.currency || 'GHS'
      });
      if (!result.alreadyPaid) {
        const formatted = loadFormattedOrder(db, result.orderRow);
        if (result.latePayment) {
          await alertAdminLatePayment(formatted, result.paymentRow);
        } else {
          onPaymentConfirmed(formatted);
        }
      }
      paid++;
    } else if (txStatus === 'failed' || txStatus === 'abandoned') {
      const didCancel = cancelUnpaidOrderAndRestock(db, order.id, {
        reason: 'expired_hold',
        description: `Paystack payment hold expired (${txStatus}) and the order was cancelled.`
      });
      if (didCancel) cancelled++;
      else kept++;
    } else {
      // Still pending / ongoing: keep the hold until Paystack settles or fails.
      kept++;
    }
  }

  return {
    checked: expiredPaystackOrders.length,
    paid,
    cancelled,
    kept
  };
}

module.exports = {
  expireStalePaystackHolds
};
