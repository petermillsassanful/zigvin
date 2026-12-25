const express = require('express');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const { getDb } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const {
  getAppBaseUrl,
  normalizeGhanaPhone,
  sendSms,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
  buildDailyNewsSms,
  runDailySmsCampaign,
  getDailySmsConfig,
  getGhanaDateKey
} = require('../utils/sms');

const router = express.Router();

const smsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many SMS subscription attempts. Please try again later.'
  }
});

const subscribeSchema = z.object({
  phone: z.string().trim().min(7, 'Enter a valid Ghana phone number (e.g. 024 000 0000).').max(30),
  source: z.string().trim().max(40).optional().default('website')
});

const unsubscribeSchema = z.object({
  phone: z.string().trim().min(7, 'Enter a valid Ghana phone number.').max(30)
});

const broadcastSchema = z.object({
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(320, 'Message must be 320 characters or fewer.'),
  includeRegisteredUsers: z.boolean().optional().default(false)
});

const dailySendSchema = z.object({
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(320, 'Message must be 320 characters or fewer.').optional()
});

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderUnsubscribePage(ok, phone) {
  const baseUrl = getAppBaseUrl();
  const title = ok ? 'Unsubscribed' : 'Invalid unsubscribe link';
  const message = ok
    ? `You have been unsubscribed from ZIGVIN daily SMS updates${phone ? ` for +${phone}` : ''}. You will still receive order delivery updates for your purchases.`
    : 'This unsubscribe link is invalid. Contact support@zigvin.com and we will remove your number.';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} | ZIGVIN</title>
<style>body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#f6f6f7;color:#111;display:grid;place-items:center;min-height:100vh;padding:24px}main{max-width:460px;background:#fff;border-radius:16px;padding:36px;box-shadow:0 12px 40px rgba(0,0,0,.08);text-align:center}h1{font-size:1.5rem;margin:0 0 12px}p{color:#555;line-height:1.6}a{display:inline-block;margin-top:20px;padding:12px 22px;border-radius:999px;background:#e8192c;color:#fff;text-decoration:none;font-weight:600}</style>
</head><body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a href="${escapeHtml(baseUrl)}/index.html">Back to ZIGVIN</a></main></body></html>`;
}

router.post('/subscribe', smsLimiter, async (req, res, next) => {
  try {
    const parsed = subscribeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid Ghana phone number (e.g. 024 000 0000).'
      });
    }

    const normalized = normalizeGhanaPhone(parsed.data.phone);
    if (!normalized) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid Ghana phone number (e.g. 024 000 0000).'
      });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT id, active FROM sms_subscribers WHERE phone = ?').get(normalized);

    let subId;
    let shouldSendWelcome = false;
    if (!existing) {
      subId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO sms_subscribers (id, phone, country, active, source, created_at, updated_at)
         VALUES (?, ?, 'Ghana', 1, ?, ?, ?)`
      ).run(subId, normalized, parsed.data.source, now, now);
      shouldSendWelcome = true;
    } else {
      subId = existing.id;
      if (Number(existing.active) === 0) {
        db.prepare('UPDATE sms_subscribers SET active = 1, updated_at = ? WHERE id = ?').run(now, subId);
        shouldSendWelcome = true;
      }
    }

    let smsSent = false;
    if (shouldSendWelcome) {
      const result = await sendSms({
        toPhone: normalized,
        template: 'sms-welcome',
        message: `ZIGVIN: You are subscribed to daily tech deals and news. Shop: ${getAppBaseUrl()}/shop.html Stop: ${buildUnsubscribeUrl(normalized)}`,
        relatedId: subId
      });
      smsSent = Boolean(result.ok);
    }

    return res.json({
      success: true,
      phone: normalized,
      smsSent
    });
  } catch (err) {
    next(err);
  }
});

router.post('/unsubscribe', (req, res, next) => {
  try {
    const parsed = unsubscribeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid Ghana phone number.'
      });
    }

    const normalized = normalizeGhanaPhone(parsed.data.phone);
    if (!normalized) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid Ghana phone number.'
      });
    }

    const db = getDb();
    db.prepare('UPDATE sms_subscribers SET active = 0, updated_at = ? WHERE phone = ?')
      .run(new Date().toISOString(), normalized);

    return res.json({
      success: true,
      message: 'You have been unsubscribed from daily SMS updates.'
    });
  } catch (err) {
    next(err);
  }
});

router.get('/unsubscribe', (req, res, next) => {
  try {
    const phone = verifyUnsubscribeToken(req.query.token);
    if (!phone) {
      return res.status(400).type('html').send(renderUnsubscribePage(false, null));
    }

    const db = getDb();
    db.prepare('UPDATE sms_subscribers SET active = 0, updated_at = ? WHERE phone = ?')
      .run(new Date().toISOString(), phone);

    return res.type('html').send(renderUnsubscribePage(true, phone));
  } catch (err) {
    next(err);
  }
});

router.post('/broadcast', requireAdmin, async (req, res, next) => {
  try {
    const parsed = broadcastSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid SMS message.'
      });
    }

    const db = getDb();
    const subscribers = db.prepare('SELECT id, phone FROM sms_subscribers WHERE active = 1').all();
    const phoneSet = new Set(subscribers.map((s) => s.phone));
    if (parsed.data.includeRegisteredUsers) {
      const users = db.prepare('SELECT phone FROM users WHERE phone IS NOT NULL').all();
      for (const u of users) {
        const normalized = normalizeGhanaPhone(u.phone);
        if (normalized) phoneSet.add(normalized);
      }
    }
    const campaignId = `broadcast-${crypto.randomUUID()}`;
    let sent = 0;
    let failed = 0;

    for (const phone of phoneSet) {
      const result = await sendSms({
        toPhone: phone,
        template: 'broadcast',
        message: parsed.data.message,
        relatedId: campaignId
      });
      if (result.ok) sent++;
      else failed++;
    }

    return res.json({
      success: true,
      campaignId,
      total: phoneSet.size,
      sent,
      failed
    });
  } catch (err) {
    next(err);
  }
});

router.get('/daily/preview', requireAdmin, (req, res, next) => {
  try {
    const db = getDb();
    const now = new Date();
    const dateKey = getGhanaDateKey(now);
    const config = getDailySmsConfig();
    const campaign = db.prepare('SELECT * FROM sms_campaigns WHERE id = ?').get(`daily-${dateKey}`);
    const subscribers = db.prepare('SELECT COUNT(*) AS cnt FROM sms_subscribers WHERE active = 1').get().cnt;

    return res.json({
      success: true,
      date: dateKey,
      message: buildDailyNewsSms(db, now),
      subscribers,
      enabled: config.enabled,
      hour: config.hour,
      minute: config.minute,
      todayCampaign: campaign || null
    });
  } catch (err) {
    next(err);
  }
});

router.post('/daily/send', requireAdmin, async (req, res, next) => {
  try {
    const parsed = dailySendSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid SMS message.'
      });
    }

    const result = await runDailySmsCampaign(getDb(), {
      force: true,
      message: parsed.data.message || null
    });
    if (!result.ok) {
      return res.status(400).json({
        success: false,
        message: result.reason || 'Daily SMS could not be sent.'
      });
    }

    return res.json({
      success: true,
      ...result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
