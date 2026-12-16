const { getAppBaseUrl, escapeHtml, renderEmailLayout } = require('./layout');

function renderWelcomeEmail({ email }) {
  const subject = 'Welcome to ZIGVIN - your 10% off code';
  const shopUrl = `${getAppBaseUrl()}/shop.html`;

  const bodyHtml = `
    <p style="margin:0 0 14px;">Hi there,</p>
    <p style="margin:0 0 16px;">Thanks for joining the ZIGVIN email list. We send updates when new stock arrives or prices drop.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;background-color:#f9fafb;border:1px dashed #E8192C;border-radius:6px;">
      <tr>
        <td style="padding:16px;text-align:center;">
          <div style="font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">Welcome code</div>
          <div style="margin-top:4px;font-size:24px;font-weight:bold;letter-spacing:0.08em;color:#E8192C;">ZIGVIN10</div>
          <div style="margin-top:4px;font-size:13px;color:#374151;">Use this at checkout for 10% off your first order.</div>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#6b7280;">Sent to ${escapeHtml(email)}</p>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml,
    buttonText: 'Shop now',
    buttonUrl: shopUrl
  });

  const text = [
    'Hi there,',
    '',
    'Thanks for joining the ZIGVIN email list. We send updates when new stock arrives or prices drop.',
    'Use code ZIGVIN10 at checkout for 10% off your first order.',
    '',
    `Shop now: ${shopUrl}`,
    '',
    `Sent to ${email}`,
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].join('\n');

  return { subject, html, text };
}

module.exports = renderWelcomeEmail;
