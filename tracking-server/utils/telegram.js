function getTelegramConfig() {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();
  const enabled = Boolean(token && chatId);
  return { token, chatId, enabled };
}

function getDigestMinutes() {
  const raw = Number(process.env.TELEGRAM_DIGEST_MINUTES);
  if (Number.isFinite(raw) && raw >= 1 && raw <= 1440) {
    return Math.floor(raw);
  }
  return 5;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramMessage(text) {
  const { token, chatId, enabled } = getTelegramConfig();
  if (!enabled) {
    return { ok: false, skipped: true };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: String(text || '').slice(0, 4000),
        parse_mode: 'HTML',
        disable_web_page_preview: true
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!res.ok) {
      const snippet = (await res.text().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 160);
      console.warn(`[telegram] API error (${res.status})${snippet ? `: ${snippet}` : ''}`);
      return { ok: false, status: res.status };
    }

    return { ok: true };
  } catch (err) {
    console.warn(`[telegram] send failed: ${err.message}`);
    return { ok: false, error: err.message };
  }
}

function notifyTelegramOrderPlaced(order) {
  if (!order) return;
  const itemCount = Array.isArray(order.items)
    ? order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
    : 0;
  const lines = [
    `<b>New Order ${escapeHtml(order.orderNumber)}</b>`,
    `Tracking: <code>${escapeHtml(order.trackingNumber)}</code>`,
    `Customer: ${escapeHtml(order.customerName)} (${escapeHtml(order.shippingAddress?.region || order.shippingAddress?.country || '')})`,
    `Items: ${itemCount} | Total: <b>GHS ${Number(order.total || 0).toFixed(2)}</b>`,
    `Payment: ${escapeHtml(order.paymentMethod || 'unknown')}`
  ];
  sendTelegramMessage(lines.join('\n')).catch(() => {});
}

function notifyTelegramPaymentConfirmed(order) {
  if (!order) return;
  const lines = [
    `<b>Payment Confirmed: ${escapeHtml(order.orderNumber)}</b>`,
    `Tracking: <code>${escapeHtml(order.trackingNumber)}</code>`,
    `Customer: ${escapeHtml(order.customerName)}`,
    `Amount: <b>GHS ${Number(order.total || 0).toFixed(2)}</b>`
  ];
  sendTelegramMessage(lines.join('\n')).catch(() => {});
}

function notifyTelegramPaymentFailed(orderNumber, reason) {
  const lines = [
    `<b>Payment Failed${orderNumber ? `: ${escapeHtml(orderNumber)}` : ''}</b>`,
    `Reason: ${escapeHtml(reason || 'Declined or failed')}`
  ];
  sendTelegramMessage(lines.join('\n')).catch(() => {});
}

function notifyTelegramUserRegistered(user) {
  if (!user) return;
  const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Customer';
  const lines = [
    `<b>New Account Registered</b>`,
    `Name: ${escapeHtml(name)}`,
    `Email: ${escapeHtml(user.email)}`
  ];
  sendTelegramMessage(lines.join('\n')).catch(() => {});
}

function buildTrafficDigest(db, sinceIso, untilIso) {
  const totalEvents = db.prepare(
    `SELECT COUNT(*) AS cnt FROM analytics_events WHERE created_at >= ? AND created_at < ?`
  ).get(sinceIso, untilIso)?.cnt || 0;

  if (totalEvents === 0) {
    return null;
  }

  const visitors = db.prepare(
    `SELECT COUNT(DISTINCT visitor_id) AS cnt FROM analytics_events WHERE created_at >= ? AND created_at < ?`
  ).get(sinceIso, untilIso)?.cnt || 0;

  const byType = db.prepare(
    `SELECT event_type, COUNT(*) AS cnt
     FROM analytics_events
     WHERE created_at >= ? AND created_at < ?
     GROUP BY event_type`
  ).all(sinceIso, untilIso);

  const counts = Object.fromEntries(byType.map((r) => [r.event_type, r.cnt]));

  const topPages = db.prepare(
    `SELECT page, COUNT(*) AS cnt
     FROM analytics_events
     WHERE created_at >= ? AND created_at < ? AND event_type = 'page_view' AND page IS NOT NULL AND page != ''
     GROUP BY page
     ORDER BY cnt DESC
     LIMIT 5`
  ).all(sinceIso, untilIso);

  const topSearches = db.prepare(
    `SELECT search_query, COUNT(*) AS cnt
     FROM analytics_events
     WHERE created_at >= ? AND created_at < ? AND event_type = 'search' AND search_query IS NOT NULL AND search_query != ''
     GROUP BY search_query
     ORDER BY cnt DESC
     LIMIT 5`
  ).all(sinceIso, untilIso);

  const lines = [
    `<b>ZIGVIN Activity Summary</b>`,
    `Visitors: <b>${visitors}</b> | Events: <b>${totalEvents}</b>`,
    `Page views: ${counts.page_view || 0} | Product views: ${counts.product_view || 0}`,
    `Add to cart: ${counts.add_to_cart || 0} | Checkouts started: ${counts.checkout_start || 0}`
  ];

  if (topPages.length) {
    lines.push(`Top pages: ${topPages.map((p) => `${escapeHtml(p.page)} (${p.cnt})`).join(', ')}`);
  }
  if (topSearches.length) {
    lines.push(`Searches: ${topSearches.map((s) => `${escapeHtml(s.search_query)} (${s.cnt})`).join(', ')}`);
  }

  return lines.join('\n');
}

function startTelegramDigestScheduler(db) {
  const { enabled } = getTelegramConfig();
  if (!enabled) return null;

  const minutes = getDigestMinutes();
  let lastWindowEnd = new Date().toISOString();
  console.log(`[telegram] digest scheduler started (every ${minutes}m)`);
  sendTelegramMessage(`<b>ZIGVIN Store Monitor online</b>\nReporting activity every ${minutes} min.`).catch(() => {});

  const timer = setInterval(() => {
    const nowIso = new Date().toISOString();
    try {
      const digest = buildTrafficDigest(db, lastWindowEnd, nowIso);
      lastWindowEnd = nowIso;
      if (digest) {
        sendTelegramMessage(digest).catch(() => {});
      }
    } catch (err) {
      console.warn('[telegram] digest failed:', err.message);
    }
  }, minutes * 60 * 1000);

  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

const recentSecurityAlerts = new Map();
const SECURITY_ALERT_COOLDOWN_MS = 60 * 1000;

function getClientIp(req) {
  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req?.ip || req?.socket?.remoteAddress || 'unknown';
}

function notifyTelegramSecurityAlert({ type, req = null, ip = '', path = '', method = '', detail = '' }) {
  const resolvedIp = ip || (req ? getClientIp(req) : 'unknown');
  const resolvedPath = path || req?.originalUrl || req?.url || '';
  const resolvedMethod = method || req?.method || '';
  const dedupeKey = `${type}:${resolvedIp}:${resolvedPath.slice(0, 60)}`;

  const now = Date.now();
  const lastSent = recentSecurityAlerts.get(dedupeKey) || 0;
  if (now - lastSent < SECURITY_ALERT_COOLDOWN_MS) {
    return false;
  }
  recentSecurityAlerts.set(dedupeKey, now);
  if (recentSecurityAlerts.size > 500) {
    for (const [k, ts] of recentSecurityAlerts.entries()) {
      if (now - ts > SECURITY_ALERT_COOLDOWN_MS) recentSecurityAlerts.delete(k);
    }
  }

  const lines = [
    `<b>SECURITY ALERT: ${escapeHtml(type)}</b>`,
    `IP: <code>${escapeHtml(resolvedIp)}</code>`,
    resolvedMethod || resolvedPath ? `Request: <code>${escapeHtml(`${resolvedMethod} ${resolvedPath}`.trim())}</code>` : '',
    detail ? `Detail: ${escapeHtml(detail)}` : ''
  ].filter(Boolean);

  console.warn(`[security] ${type} ip=${resolvedIp} ${resolvedMethod} ${resolvedPath} ${detail}`.trim());
  sendTelegramMessage(lines.join('\n')).catch(() => {});
  return true;
}

function resetSecurityAlertCooldowns() {
  recentSecurityAlerts.clear();
}

module.exports = {
  getTelegramConfig,
  getDigestMinutes,
  sendTelegramMessage,
  notifyTelegramOrderPlaced,
  notifyTelegramPaymentConfirmed,
  notifyTelegramPaymentFailed,
  notifyTelegramUserRegistered,
  notifyTelegramSecurityAlert,
  resetSecurityAlertCooldowns,
  buildTrafficDigest,
  startTelegramDigestScheduler
};
