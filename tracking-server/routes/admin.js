const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const { getDb } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');
const renderBroadcastEmail = require('../emails/broadcast');

const router = express.Router();

const emailBroadcastSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(5000),
  audience: z.enum(['all', 'users', 'newsletter']).optional().default('all'),
  ctaText: z.string().trim().max(40).optional().default('Shop now'),
  ctaUrl: z.string().trim().url().optional()
});

router.get('/users', requireAdmin, (req, res, next) => {
  try {
    const db = getDb();
    const registeredUsers = db.prepare(
      `SELECT id, first_name AS firstName, last_name AS lastName, email, phone,
              newsletter_opt_in AS newsletterOptIn, notify_order_updates AS notifyOrderUpdates,
              created_at AS createdAt
       FROM users
       ORDER BY created_at DESC`
    ).all();

    const newsletterSubscribers = db.prepare(
      `SELECT id, email, source, created_at AS createdAt
       FROM newsletter_subscribers
       ORDER BY created_at DESC`
    ).all();

    const smsSubscribers = db.prepare(
      `SELECT id, phone, country, active, source, created_at AS createdAt
       FROM sms_subscribers
       ORDER BY created_at DESC`
    ).all();

    return res.json({
      success: true,
      counts: {
        registeredUsers: registeredUsers.length,
        newsletterSubscribers: newsletterSubscribers.length,
        smsSubscribers: smsSubscribers.length,
        activeSmsSubscribers: smsSubscribers.filter((s) => Number(s.active) === 1).length
      },
      registeredUsers,
      newsletterSubscribers,
      smsSubscribers
    });
  } catch (err) {
    next(err);
  }
});

router.post('/email/broadcast', requireAdmin, async (req, res, next) => {
  try {
    const parsed = emailBroadcastSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid subject and message.'
      });
    }

    const { subject, message, audience, ctaText, ctaUrl } = parsed.data;
    const db = getDb();
    const recipients = new Set();

    if (audience === 'all' || audience === 'users') {
      const users = db.prepare('SELECT email FROM users').all();
      for (const u of users) {
        const clean = String(u.email || '').trim().toLowerCase();
        if (clean) recipients.add(clean);
      }
    }

    if (audience === 'all' || audience === 'newsletter') {
      const subs = db.prepare('SELECT email FROM newsletter_subscribers').all();
      for (const s of subs) {
        const clean = String(s.email || '').trim().toLowerCase();
        if (clean) recipients.add(clean);
      }
    }

    const campaignId = `email-broadcast-${crypto.randomUUID()}`;
    const emailContent = renderBroadcastEmail({ subject, message, ctaText, ctaUrl });
    let sent = 0;
    let failed = 0;

    for (const email of recipients) {
      const result = await sendMail({
        to: email,
        template: 'admin-broadcast',
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        relatedId: campaignId
      });
      if (result.ok) sent++;
      else failed++;
    }

    return res.json({
      success: true,
      campaignId,
      audience,
      total: recipients.size,
      sent,
      failed
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
