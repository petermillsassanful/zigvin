const { getAppBaseUrl, escapeHtml, renderEmailLayout } = require('./layout');

const STATUS_COPY = {
  'Shipped': {
    subject: (orderNumber) => `Your order ${orderNumber} has shipped`,
    body: 'Your order left our warehouse today. You can follow it with the tracking number below.'
  },
  'Out for Delivery': {
    subject: (orderNumber) => `Your order ${orderNumber} is out for delivery`,
    body: 'A delivery agent has your order and should reach you today. Please keep your phone on.'
  },
  'Delivered': {
    subject: (orderNumber) => `Your order ${orderNumber} was delivered`,
    body: 'Your order was marked as delivered. If something is wrong, contact us within 7 days and we will sort it out.'
  },
  'Cancelled': {
    subject: (orderNumber) => `Your order ${orderNumber} was cancelled`,
    body: 'Your order was cancelled. If you already paid, we will refund you to the original payment method. Contact support if you have questions.'
  }
};

function getFirstName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  return parts[0] || 'there';
}

function renderOrderStatusEmail(order) {
  const copy = STATUS_COPY[order.status];
  if (!copy) return null;

  const firstName = getFirstName(order.customerName);
  const subject = copy.subject(order.orderNumber);
  const trackUrl = `${getAppBaseUrl()}/track-order.html?tracking=${encodeURIComponent(order.trackingNumber)}`;

  const bodyHtml = `
    <p style="margin:0 0 14px;">Hi ${escapeHtml(firstName)},</p>
    <p style="margin:0 0 16px;">${escapeHtml(copy.body)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;">
      <tr>
        <td style="padding:14px 16px;font-size:14px;line-height:1.6;">
          <div><strong>Order number:</strong> ${escapeHtml(order.orderNumber)}</div>
          <div><strong>Tracking number:</strong> ${escapeHtml(order.trackingNumber)}</div>
        </td>
      </tr>
    </table>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml,
    buttonText: 'Track your order',
    buttonUrl: trackUrl
  });

  const text = [
    `Hi ${firstName},`,
    '',
    copy.body,
    '',
    `Order number: ${order.orderNumber}`,
    `Tracking number: ${order.trackingNumber}`,
    `Track your order: ${trackUrl}`,
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].join('\n');

  return { subject, html, text };
}

module.exports = renderOrderStatusEmail;
