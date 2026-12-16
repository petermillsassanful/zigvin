function getAppBaseUrl() {
  const raw = process.env.APP_BASE_URL || process.env.SITE_URL || 'http://localhost:5504';
  return String(raw).replace(/\/+$/, '');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function formatGhs(amount) {
  const value = Number(amount) || 0;
  return 'GH\u20B5 ' + value.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDateEnGh(input) {
  const date = input instanceof Date ? input : new Date(input || Date.now());
  if (Number.isNaN(date.getTime())) return String(input || '');
  return new Intl.DateTimeFormat('en-GH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function formatDateTimeEnGh(input) {
  const date = input instanceof Date ? input : new Date(input || Date.now());
  if (Number.isNaN(date.getTime())) return String(input || '');
  const datePart = formatDateEnGh(date);
  const timePart = new Intl.DateTimeFormat('en-GH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(date);
  return `${datePart} at ${timePart}`;
}

function renderEmailLayout({ title, bodyHtml, buttonText, buttonUrl, extraHtml = '' }) {
  const safeTitle = escapeHtml(title);
  const buttonBlock = buttonText && buttonUrl
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;">
        <tr>
          <td bgcolor="#E8192C" style="border-radius:6px;background-color:#E8192C;">
            <a href="${escapeHtml(buttonUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px;">${escapeHtml(buttonText)}</a>
          </td>
        </tr>
      </table>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:8px;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #e5e7eb;">
              <span style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:900;letter-spacing:-0.02em;color:#111111;"><span style="color:#E8192C;">Z</span>IGVIN</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222222;">
              ${bodyHtml}
              ${buttonBlock}
              ${extraHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 28px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#6b7280;">
              <div>ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana</div>
              <div style="margin-top:4px;">support@zigvin.com | +233 55 000 0000</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = {
  getAppBaseUrl,
  escapeHtml,
  formatGhs,
  formatDateEnGh,
  formatDateTimeEnGh,
  renderEmailLayout
};
