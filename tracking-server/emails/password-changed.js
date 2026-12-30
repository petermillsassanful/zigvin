const { escapeHtml, formatDateTimeEnGh, renderEmailLayout } = require('./layout');

function renderPasswordChangedEmail({ firstName, changedAt }) {
  const name = (firstName || 'there').trim();
  const when = formatDateTimeEnGh(changedAt || new Date());
  const subject = 'Your ZIGVIN password was changed';

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${escapeHtml(name)},</p>
    <p style="margin:0 0 16px;">Your ZIGVIN password was changed on ${escapeHtml(when)}.</p>
    <p style="margin:0;">If this was not you, reply to this email or contact zigvin@gmail.com straight away.</p>
  `;

  const html = renderEmailLayout({
    title: subject,
    bodyHtml
  });

  const text = [
    `Hi ${name},`,
    '',
    `Your ZIGVIN password was changed on ${when}.`,
    'If this was not you, reply to this email or contact zigvin@gmail.com straight away.',
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'zigvin@gmail.com | +233 55 957 7236'
  ].join('\n');

  return { subject, html, text };
}

module.exports = renderPasswordChangedEmail;
