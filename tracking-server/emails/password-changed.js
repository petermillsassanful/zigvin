const { escapeHtml, formatDateTimeEnGh, renderEmailLayout } = require('./layout');

function renderPasswordChangedEmail({ firstName, changedAt }) {
  const name = (firstName || 'there').trim();
  const when = formatDateTimeEnGh(changedAt || new Date());
  const subject = 'Your ZIGVIN password was changed';

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
    <p style="margin:0 0 16px;">Your ZIGVIN password was changed on ${escapeHtml(when)}.</p>
    <p style="margin:0;">If this was not you, reply to this email or contact support@zigvin.com straight away.</p>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml
  });

  const text = [
    `Hi ${name},`,
    '',
    `Your ZIGVIN password was changed on ${when}.`,
    'If this was not you, reply to this email or contact support@zigvin.com straight away.',
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].join('\n');

  return { subject, html, text };
}

module.exports = renderPasswordChangedEmail;
