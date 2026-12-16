const { escapeHtml, renderEmailLayout } = require('./layout');

function renderPasswordResetEmail({ firstName, resetUrl }) {
  const name = (firstName || 'there').trim();
  const subject = 'Reset your ZIGVIN password';

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(name)}, we received a request to reset the password on your account. Use the button below to choose a new one. The link works for 30 minutes and can only be used once. If you did not ask for this, you can ignore this email and your password will stay the same.</p>
  `;

  const extraHtml = `
    <p style="margin:20px 0 6px;font-size:13px;color:#4b5563;">If the button does not open, copy and paste this link into your browser:</p>
    <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;color:#111111;">${escapeHtml(resetUrl)}</p>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml,
    buttonText: 'Choose a new password',
    buttonUrl: resetUrl,
    extraHtml
  });

  const text = [
    `Hi ${name},`,
    '',
    'We received a request to reset the password on your account. Use the link below to choose a new one.',
    'The link works for 30 minutes and can only be used once.',
    'If you did not ask for this, you can ignore this email and your password will stay the same.',
    '',
    `Choose a new password: ${resetUrl}`,
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].join('\n');

  return { subject, html, text };
}

module.exports = renderPasswordResetEmail;
