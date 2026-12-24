const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { getDb } = require('../db');

function getSmsMode() {
  if (process.env.SMS_MODE) {
    return process.env.SMS_MODE.trim().toLowerCase();
  }
  return 'console';
}

function getSmsOutboxDir() {
  return process.env.SMS_OUTBOX_DIR
    ? path.resolve(process.env.SMS_OUTBOX_DIR)
    : path.join(__dirname, '..', 'sms-outbox');
}

function getSenderId() {
  const raw = String(process.env.SMS_SENDER_ID || 'ZIGVIN').trim();
  return (raw || 'ZIGVIN').slice(0, 11);
}

function getAppBaseUrl() {
  return String(process.env.APP_BASE_URL || process.env.SITE_URL || 'http://localhost:5504').replace(/\/+$/, '');
}

function isGhanaCountry(country) {
  return String(country || '').trim().toLowerCase() === 'ghana';
}

function normalizeGhanaPhone(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[\s\-().]/g, '');
  if (!cleaned) return null;

  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.startsWith('00233')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `233${digits.slice(1)}`;
  }
  if (/^233\d{9}$/.test(digits)) {
    return digits;
  }
  return null;
}

function validateSmsConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  const mode = getSmsMode();

  if (mode === 'arkesel' && !process.env.ARKESEL_API_KEY) {
    console.warn('WARNING: SMS_MODE=arkesel is set without ARKESEL_API_KEY. SMS sends will fail until configured.');
  }
  if (mode === 'hubtel' && (!process.env.HUBTEL_CLIENT_ID || !process.env.HUBTEL_CLIENT_SECRET)) {
    console.warn('WARNING: SMS_MODE=hubtel is set without HUBTEL_CLIENT_ID and HUBTEL_CLIENT_SECRET.');
  }
  if (isProd && mode === 'console') {
    console.warn('WARNING: SMS_MODE=console is active in production. No real SMS messages are being sent.');
  }
}

function logSmsAttempt({ toPhone, template, message, status, error = null, relatedId = null }) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO sms_log (id, to_phone, template, message, status, error, related_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      toPhone,
      template,
      message,
      status,
      error ? String(error) : null,
      relatedId || null,
      new Date().toISOString()
    );
  } catch (err) {
    console.error('Failed to write sms_log:', err.message);
  }
}

function hasSentSms(relatedId, template) {
  if (!relatedId || !template) return false;
  try {
    const db = getDb();
    const row = db.prepare(
      "SELECT id FROM sms_log WHERE related_id = ? AND template = ? AND status = 'sent' LIMIT 1"
    ).get(relatedId, template);
    return Boolean(row);
  } catch {
    return false;
  }
}

async function sendViaProvider({ toPhone, message }) {
  const mode = getSmsMode();
  const sender = getSenderId();

  if (mode === 'console') {
    const dir = getSmsOutboxDir();
    fs.mkdirSync(dir, { recursive: true });
    const safeTs = new Date().toISOString().replace(/[:.]/g, '-');
    const safeRecipient = toPhone.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${safeTs}_${safeRecipient}.txt`;
    fs.writeFileSync(path.join(dir, fileName), `To: +${toPhone}\nFrom: ${sender}\n\n${message}\n`, 'utf8');
    console.log(`[sms:console] -> +${toPhone} (${fileName})`);
    return { ok: true, mode: 'console', fileName };
  }

  if (mode === 'arkesel') {
    const apiKey = process.env.ARKESEL_API_KEY;
    if (!apiKey) throw new Error('ARKESEL_API_KEY is not configured.');
    const res = await fetch('https://sms.arkesel.com/api/v2/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey
      },
      body: JSON.stringify({
        sender,
        message,
        recipients: [toPhone]
      })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.status === 'error') {
      throw new Error(body.message || `Arkesel SMS failed (${res.status})`);
    }
    return { ok: true, mode: 'arkesel' };
  }

  if (mode === 'hubtel') {
    const clientId = process.env.HUBTEL_CLIENT_ID;
    const clientSecret = process.env.HUBTEL_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error('HUBTEL_CLIENT_ID and HUBTEL_CLIENT_SECRET are not configured.');
    }
    const url = new URL('https://smsc.hubtel.com/v1/messages/send');
    url.searchParams.set('clientsecret', clientSecret);
    url.searchParams.set('clientid', clientId);
    url.searchParams.set('from', sender);
    url.searchParams.set('to', toPhone);
    url.searchParams.set('content', message);

    const res = await fetch(url.toString(), { method: 'GET' });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(text || `Hubtel SMS failed (${res.status})`);
    }
    return { ok: true, mode: 'hubtel' };
  }

  throw new Error(`Unsupported SMS_MODE: ${mode}`);
}

async function sendSms({ toPhone, template, message, relatedId = null }) {
  const normalized = normalizeGhanaPhone(toPhone);
  if (!normalized) {
    return { ok: false, skipped: true, reason: 'Invalid or non-Ghana phone number.' };
  }

  try {
    const result = await sendViaProvider({ toPhone: normalized, message });
    logSmsAttempt({
      toPhone: normalized,
      template,
      message,
      status: 'sent',
      relatedId
    });
    return { ok: true, ...result };
  } catch (err) {
    console.error(`SMS send failed (${template} -> +${normalized}):`, err.message);
    logSmsAttempt({
      toPhone: normalized,
      template,
      message,
      status: 'failed',
      error: err.message,
      relatedId
    });
    return { ok: false, error: err.message };
  }
}

function buildOrderConfirmationSms({ orderNumber, trackingNumber, total }) {
  const baseUrl = getAppBaseUrl();
  const formattedTotal = Number(total || 0).toFixed(2);
  return `ZIGVIN: Order ${orderNumber} confirmed. Total: GHS ${formattedTotal}. Track ${trackingNumber} at ${baseUrl}/track-order.html?tracking=${encodeURIComponent(trackingNumber)}.`;
}

function buildOrderStatusSms({ orderNumber, trackingNumber, status }) {
  const baseUrl = getAppBaseUrl();
  const trackUrl = `${baseUrl}/track-order.html?tracking=${encodeURIComponent(trackingNumber)}`;
  switch (status) {
    case 'Payment Confirmed':
      return `ZIGVIN: Payment for order ${orderNumber} is confirmed. We are preparing it for dispatch. Track ${trackingNumber} at ${trackUrl}.`;
    case 'Processing':
      return `ZIGVIN: Order ${orderNumber} is being packed and will be dispatched soon. Track ${trackingNumber} at ${trackUrl}.`;
    case 'Shipped':
      return `ZIGVIN: Order ${orderNumber} has shipped. Track ${trackingNumber} at ${trackUrl}.`;
    case 'Out for Delivery':
      return `ZIGVIN: Order ${orderNumber} is out for delivery today. Keep your phone on. Track: ${trackingNumber}.`;
    case 'Delivered':
      return `ZIGVIN: Order ${orderNumber} was delivered. Contact support@zigvin.com within 7 days if anything is wrong.`;
    case 'Cancelled':
      return `ZIGVIN: Order ${orderNumber} was cancelled. Contact support@zigvin.com if you have questions.`;
    default:
      return null;
  }
}

async function sendOrderStatusSms(db, orderRow, status) {
  if (!orderRow || !isGhanaCountry(orderRow.shipping_country)) {
    return { ok: false, skipped: true, reason: 'Not a Ghana order.' };
  }

  let owner = null;
  if (orderRow.user_id) {
    owner = db.prepare('SELECT phone, notify_order_updates FROM users WHERE id = ?').get(orderRow.user_id);
    if (owner && Number(owner.notify_order_updates) === 0) {
      return { ok: false, skipped: true, reason: 'Order updates disabled.' };
    }
  }

  const ghanaPhone = normalizeGhanaPhone(orderRow.customer_phone || owner?.phone || '');
  const message = buildOrderStatusSms({
    orderNumber: orderRow.order_number,
    trackingNumber: orderRow.tracking_number,
    status
  });
  if (!ghanaPhone || !message) {
    return { ok: false, skipped: true, reason: 'No Ghana phone or SMS message for this status.' };
  }

  const template = `order-status-${status.toLowerCase().replace(/\s+/g, '-')}`;
  if (hasSentSms(orderRow.id, template)) {
    return { ok: true, skipped: true, reason: 'SMS already sent.' };
  }

  return sendSms({
    toPhone: ghanaPhone,
    template,
    message,
    relatedId: orderRow.id
  });
}

function getDailySmsConfig() {
  const rawHour = Number(process.env.SMS_DAILY_HOUR);
  const rawMinute = Number(process.env.SMS_DAILY_MINUTE);
  return {
    enabled: String(process.env.SMS_DAILY_ENABLED || 'true').trim().toLowerCase() !== 'false',
    hour: Number.isInteger(rawHour) && rawHour >= 0 && rawHour <= 23 ? rawHour : 9,
    minute: Number.isInteger(rawMinute) && rawMinute >= 0 && rawMinute <= 59 ? rawMinute : 0,
    customMessage: String(process.env.SMS_DAILY_CUSTOM_MESSAGE || '').trim()
  };
}

function getGhanaDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function formatGhsAmount(value) {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function formatDailyDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });
}

function truncateSms(value, maxLength) {
  const text = String(value || '').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

function getUnsubscribeSecret() {
  return process.env.JWT_SECRET || 'zigvin-local-sms-unsubscribe';
}

function signUnsubscribePhone(phone) {
  return crypto
    .createHmac('sha256', getUnsubscribeSecret())
    .update(`sms-unsubscribe:${phone}`)
    .digest('hex')
    .slice(0, 24);
}

function createUnsubscribeToken(phone) {
  const normalized = normalizeGhanaPhone(phone);
  if (!normalized) return '';
  return `${normalized}.${signUnsubscribePhone(normalized)}`;
}

function verifyUnsubscribeToken(token) {
  const raw = String(token || '');
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return null;

  const phone = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  if (!/^233\d{9}$/.test(phone) || !/^[a-f0-9]{24}$/.test(signature)) return null;

  const expected = signUnsubscribePhone(phone);
  const providedBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;
  return phone;
}

function buildUnsubscribeUrl(phone) {
  const token = createUnsubscribeToken(phone);
  if (!token) return `${getAppBaseUrl()}/index.html`;
  return `${getAppBaseUrl()}/api/sms/unsubscribe?token=${encodeURIComponent(token)}`;
}

function buildDailyNewsSms(db, date = new Date()) {
  const config = getDailySmsConfig();
  if (config.customMessage) {
    return truncateSms(config.customMessage, 240);
  }

  const baseUrl = getAppBaseUrl();
  const iso = date.toISOString();
  const promo = db.prepare(
    `SELECT code, type, value FROM promo_codes
     WHERE active = 1
       AND code NOT LIKE 'ZGV-%'
       AND (starts_at IS NULL OR starts_at <= ?)
       AND (expires_at IS NULL OR expires_at > ?)
     ORDER BY CASE WHEN code = 'ZIGVIN10' THEN 0 ELSE 1 END, code ASC
     LIMIT 1`
  ).get(iso, iso);
  const promoText = promo && promo.type === 'percent' && Number(promo.value) > 0
    ? ` Use ${promo.code} for ${promo.value}% off.`
    : '';

  const products = db.prepare(
    `SELECT product_id, name, price FROM catalog_products
     WHERE active = 1 AND stock > 0
     ORDER BY product_id ASC`
  ).all();

  if (!products.length) {
    return `ZIGVIN Daily: Fresh tech deals are live at ${baseUrl}/shop.html.${promoText}`;
  }

  const dayNumber = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  const product = products[dayNumber % products.length];
  const prefix = `ZIGVIN Daily (${formatDailyDate(date)}): `;
  const tail = ` at GHS ${formatGhsAmount(product.price)}.${promoText} Shop: ${baseUrl}/product.html?id=${encodeURIComponent(product.product_id)}`;
  const nameMax = Math.max(12, 240 - prefix.length - tail.length);
  return `${prefix}${truncateSms(product.name, nameMax)}${tail}`;
}

function buildDailySmsForPhone(coreMessage, phone) {
  const suffix = ` Stop: ${buildUnsubscribeUrl(phone)}`;
  const maxCore = Math.max(20, 320 - suffix.length);
  return `${truncateSms(coreMessage, maxCore)}${suffix}`;
}

async function runDailySmsCampaign(db, options = {}) {
  const { date = new Date(), force = false, message = null } = options;
  const dateKey = getGhanaDateKey(date);
  const campaignId = `daily-${dateKey}`;
  const existing = db.prepare('SELECT * FROM sms_campaigns WHERE id = ?').get(campaignId);

  if (existing && existing.status === 'completed' && !force) {
    return {
      ok: true,
      skipped: true,
      reason: 'Daily SMS already sent.',
      campaignId,
      date: dateKey,
      total: existing.total,
      sent: existing.sent,
      failed: existing.failed
    };
  }

  const coreMessage = String(
    message || getDailySmsConfig().customMessage || buildDailyNewsSms(db, date)
  ).trim();
  if (!coreMessage) {
    return { ok: false, skipped: true, reason: 'No daily SMS content available.', campaignId, date: dateKey };
  }

  const subscribers = db.prepare(
    'SELECT id, phone FROM sms_subscribers WHERE active = 1 ORDER BY created_at ASC'
  ).all();
  const now = new Date().toISOString();

  if (existing) {
    db.prepare(
      `UPDATE sms_campaigns
       SET message = ?, status = 'sending', total = ?, sent = 0, failed = 0, completed_at = NULL
       WHERE id = ?`
    ).run(coreMessage, subscribers.length, campaignId);
  } else {
    db.prepare(
      `INSERT INTO sms_campaigns (id, campaign_date, template, message, status, total, sent, failed, created_at)
       VALUES (?, ?, 'daily-news', ?, 'sending', ?, 0, 0, ?)`
    ).run(campaignId, dateKey, coreMessage, subscribers.length, now);
  }

  let sent = 0;
  let failed = 0;
  for (const subscriber of subscribers) {
    const alreadySent = db.prepare(
      `SELECT id FROM sms_log
       WHERE related_id = ? AND template = 'daily-news' AND to_phone = ? AND status = 'sent'
       LIMIT 1`
    ).get(campaignId, subscriber.phone);
    if (alreadySent) {
      sent++;
      continue;
    }

    const result = await sendSms({
      toPhone: subscriber.phone,
      template: 'daily-news',
      message: buildDailySmsForPhone(coreMessage, subscriber.phone),
      relatedId: campaignId
    });
    if (result.ok) sent++;
    else if (!result.skipped) failed++;
  }

  db.prepare(
    `UPDATE sms_campaigns
     SET status = 'completed', total = ?, sent = ?, failed = ?, completed_at = ?
     WHERE id = ?`
  ).run(subscribers.length, sent, failed, new Date().toISOString(), campaignId);

  return {
    ok: true,
    skipped: false,
    campaignId,
    date: dateKey,
    message: coreMessage,
    total: subscribers.length,
    sent,
    failed
  };
}

function startDailySmsScheduler(db) {
  const config = getDailySmsConfig();
  if (!config.enabled) {
    console.log('Daily SMS scheduler is disabled (SMS_DAILY_ENABLED=false).');
    return null;
  }

  let running = false;
  const check = async () => {
    if (running) return;
    const now = new Date();
    const minutesNow = now.getUTCHours() * 60 + now.getUTCMinutes();
    const targetMinutes = config.hour * 60 + config.minute;
    if (minutesNow < targetMinutes) return;

    running = true;
    try {
      const result = await runDailySmsCampaign(db, { date: now });
      if (!result.skipped) {
        console.log(`[sms:daily] ${result.campaignId}: sent ${result.sent}/${result.total} (failed ${result.failed})`);
      }
    } catch (err) {
      console.error('Daily SMS campaign failed:', err.message);
    } finally {
      running = false;
    }
  };

  check();
  const timer = setInterval(check, 60 * 1000);
  timer.unref();
  return timer;
}

module.exports = {
  getSmsMode,
  getSmsOutboxDir,
  getAppBaseUrl,
  isGhanaCountry,
  normalizeGhanaPhone,
  validateSmsConfig,
  hasSentSms,
  sendSms,
  sendOrderStatusSms,
  buildOrderConfirmationSms,
  buildOrderStatusSms,
  getDailySmsConfig,
  getGhanaDateKey,
  createUnsubscribeToken,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
  buildDailyNewsSms,
  runDailySmsCampaign,
  startDailySmsScheduler
};
