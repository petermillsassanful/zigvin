const { sendMail } = require('./mailer');
const { notifyTelegramPaymentConfirmed } = require('./telegram');

function onPaymentConfirmed(order) {
  console.log(`[payment-events] Payment confirmed for order ${order.orderNumber} (${order.trackingNumber})`);
  notifyTelegramPaymentConfirmed(order);
}

async function alertAdminLatePayment(order, payment) {
  const adminTo = String(
    process.env.ADMIN_ALERT_EMAIL || process.env.GMAIL_USER || process.env.MAIL_REPLY_TO || 'zigvin@gmail.com'
  ).trim();
  const ref = payment?.provider_reference || payment?.reference || '';
  const total = Number(order?.total || payment?.amount || 0).toFixed(2);

  console.warn(
    `[payment-events] LATE PAYMENT ON CANCELLED ORDER ${order.orderNumber} (${order.trackingNumber}) ref=${ref} amount=GHS ${total}. Admin action required: reinstate or refund.`
  );

  try {
    const subject = `Action required: Late Paystack payment on cancelled order ${order.orderNumber}`;
    const text = [
      `A successful Paystack payment was received for cancelled order ${order.orderNumber} (${order.trackingNumber}).`,
      `Customer: ${order.customerName} (${order.customerEmail})`,
      `Amount: GHS ${total}`,
      `Reference: ${ref}`,
      '',
      'Please review stock availability and either reinstate the order or refund the customer in Paystack.'
    ].join('\n');

    await sendMail({
      to: adminTo,
      template: 'admin-late-payment-alert',
      subject,
      html: `<p>${text.replace(/\n/g, '<br>')}</p>`,
      text,
      relatedId: order.id
    });
  } catch (err) {
    console.warn('Late payment admin email failed:', err.message);
  }
}

module.exports = {
  onPaymentConfirmed,
  alertAdminLatePayment
};
