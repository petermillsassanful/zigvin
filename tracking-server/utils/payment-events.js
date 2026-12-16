function onPaymentConfirmed(order) {
  console.log(`[payment-events] Payment confirmed for order ${order.orderNumber} (${order.trackingNumber})`);
}

module.exports = {
  onPaymentConfirmed
};
