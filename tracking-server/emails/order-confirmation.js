const {
  getAppBaseUrl,
  escapeHtml,
  formatGhs,
  renderEmailLayout
} = require('./layout');

function formatPaymentLabel(method) {
  const normalized = String(method || '').trim().toLowerCase();
  if (normalized === 'bank_transfer' || normalized === 'bank' || normalized === 'bank transfer') {
    return 'Bank Transfer';
  }
  if (normalized === 'pay_on_delivery' || normalized === 'pay on delivery' || normalized === 'cod') {
    return 'Pay on Delivery';
  }
  if (normalized === 'momo' || normalized === 'mobile money') return 'Mobile Money';
  if (normalized === 'card') return 'Card';
  return normalized || 'Bank Transfer';
}

function getFirstName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  return parts[0] || 'there';
}

function renderOrderConfirmationEmail(order) {
  const firstName = getFirstName(order.customerName);
  const subject = `Order ${order.orderNumber} confirmed`;
  const trackUrl = `${getAppBaseUrl()}/track-order.html?tracking=${encodeURIComponent(order.trackingNumber)}`;
  const items = Array.isArray(order.items) ? order.items : [];
  const addr = order.shippingAddress || {};
  const addressLine = [addr.street, addr.city, addr.region, addr.country].filter(Boolean).join(', ');
  const paymentName = formatPaymentLabel(order.paymentMethod);

  const itemRowsHtml = items.map((item) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const lineTotal = unitPrice * qty;
    const variant = item.variant ? `<div style="font-size:12px;color:#6b7280;">${escapeHtml(item.variant)}</div>` : '';
    return `
      <tr>
        <td style="padding:10px 8px 10px 0;border-bottom:1px solid #f0f0f0;vertical-align:top;">
          <div style="font-weight:bold;color:#111111;">${escapeHtml(item.name)}</div>
          ${variant}
        </td>
        <td align="center" style="padding:10px 8px;border-bottom:1px solid #f0f0f0;vertical-align:top;white-space:nowrap;">${qty}</td>
        <td align="right" style="padding:10px 0 10px 8px;border-bottom:1px solid #f0f0f0;vertical-align:top;white-space:nowrap;">${escapeHtml(formatGhs(lineTotal))}</td>
      </tr>
    `;
  }).join('');

  const discountRow = Number(order.discount) > 0
    ? `<tr>
        <td style="padding:4px 0;color:#4b5563;">Discount</td>
        <td align="right" style="padding:4px 0;color:#111111;">-${escapeHtml(formatGhs(order.discount))}</td>
      </tr>`
    : '';

  const shippingValue = Number(order.shippingCost ?? order.shipping ?? 0);
  const shippingText = shippingValue > 0 ? formatGhs(shippingValue) : 'Free';

  const bodyHtml = `
    <p style="margin:0 0 14px;">Hi ${escapeHtml(firstName)}, we have received your order and are getting it ready.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;">
      <tr>
        <td style="padding:14px 16px;font-size:14px;line-height:1.6;">
          <div><strong>Order number:</strong> ${escapeHtml(order.orderNumber)}</div>
          <div><strong>Tracking number:</strong> ${escapeHtml(order.trackingNumber)}</div>
          ${order.estimatedDelivery ? `<div><strong>Estimated delivery:</strong> ${escapeHtml(order.estimatedDelivery)}</div>` : ''}
        </td>
      </tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:14px;border-collapse:collapse;">
      <thead>
        <tr>
          <th align="left" style="padding:0 8px 8px 0;border-bottom:2px solid #e5e7eb;font-size:12px;text-transform:uppercase;color:#6b7280;">Item</th>
          <th align="center" style="padding:0 8px 8px;border-bottom:2px solid #e5e7eb;font-size:12px;text-transform:uppercase;color:#6b7280;">Qty</th>
          <th align="right" style="padding:0 0 8px 8px;border-bottom:2px solid #e5e7eb;font-size:12px;text-transform:uppercase;color:#6b7280;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px;font-size:14px;">
      <tr>
        <td style="padding:4px 0;color:#4b5563;">Subtotal</td>
        <td align="right" style="padding:4px 0;color:#111111;">${escapeHtml(formatGhs(order.subtotal))}</td>
      </tr>
      ${discountRow}
      <tr>
        <td style="padding:4px 0;color:#4b5563;">Shipping</td>
        <td align="right" style="padding:4px 0;color:#111111;">${escapeHtml(shippingText)}</td>
      </tr>
      ${Number(order.tax) > 0 ? `<tr><td style="padding:4px 0;color:#4b5563;">Tax</td><td align="right" style="padding:4px 0;color:#111111;">${escapeHtml(formatGhs(order.tax))}</td></tr>` : ''}
      <tr>
        <td style="padding:10px 0 0;border-top:2px solid #e5e7eb;font-weight:bold;font-size:15px;color:#111111;">Total</td>
        <td align="right" style="padding:10px 0 0;border-top:2px solid #e5e7eb;font-weight:bold;font-size:15px;color:#111111;">${escapeHtml(formatGhs(order.total))}</td>
      </tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;font-size:14px;color:#374151;">
      <tr>
        <td style="padding:0 0 8px;"><strong>Delivery address:</strong> ${escapeHtml(addressLine)}</td>
      </tr>
      <tr>
        <td><strong>Payment method:</strong> ${escapeHtml(paymentName)}</td>
      </tr>
    </table>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml,
    buttonText: 'Track your order',
    buttonUrl: trackUrl
  });

  const itemLines = items.map((item) => {
    const qty = Number(item.quantity) || 1;
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const variant = item.variant ? ` (${item.variant})` : '';
    return `- ${item.name}${variant} x ${qty}: ${formatGhs(unitPrice * qty)}`;
  });

  const text = [
    `Hi ${firstName}, we have received your order and are getting it ready.`,
    '',
    `Order number: ${order.orderNumber}`,
    `Tracking number: ${order.trackingNumber}`,
    order.estimatedDelivery ? `Estimated delivery: ${order.estimatedDelivery}` : '',
    '',
    'Items:',
    ...itemLines,
    '',
    `Subtotal: ${formatGhs(order.subtotal)}`,
    Number(order.discount) > 0 ? `Discount: -${formatGhs(order.discount)}` : '',
    `Shipping: ${shippingText}`,
    Number(order.tax) > 0 ? `Tax: ${formatGhs(order.tax)}` : '',
    `Total: ${formatGhs(order.total)}`,
    '',
    `Delivery address: ${addressLine}`,
    `Payment method: ${paymentName}`,
    '',
    `Track your order: ${trackUrl}`,
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');

  return { subject, html, text };
}

module.exports = renderOrderConfirmationEmail;
