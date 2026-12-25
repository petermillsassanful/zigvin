const { getAppBaseUrl, escapeHtml, renderEmailLayout } = require('./layout');

function renderBroadcastEmail({ subject, message, ctaText = 'Shop now', ctaUrl = null }) {
  const cleanSubject = String(subject || 'Update from ZIGVIN').trim();
  const cleanMessage = String(message || '').trim();
  const targetUrl = ctaUrl || `${getAppBaseUrl()}/shop.html`;

  const paragraphsHtml = cleanMessage
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p style="margin:0 0 14px;">${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const html = renderEmailLayout({
    title: cleanSubject,
    bodyHtml: paragraphsHtml || '<p style="margin:0 0 14px;">We have an update from ZIGVIN.</p>',
    buttonText: ctaText,
    buttonUrl: targetUrl
  });

  const text = [
    cleanMessage,
    '',
    `${ctaText}: ${targetUrl}`,
    '',
    'ZIGVIN Electronics Ltd, Accra Mall, Spintex Road, Accra, Ghana',
    'support@zigvin.com | +233 55 000 0000'
  ].join('\n');

  return { subject: cleanSubject, html, text };
}

module.exports = renderBroadcastEmail;
