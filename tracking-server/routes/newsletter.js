const express = require('express');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const { getDb } = require('../db');
const { sendMail } = require('../utils/mailer');
const renderWelcomeEmail = require('../emails/welcome');

const router = express.Router();

const newsletterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many subscription attempts. Please try again later.'
  }
});

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160),
  source: z.string().trim().max(40).optional().default('website')
});

router.post('/subscribe', newsletterLimiter, async (req, res, next) => {
  try {
    const parsed = subscribeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid email address.'
      });
    }

    const { email, source } = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();
    const subId = crypto.randomUUID();

    const result = db.prepare(
      `INSERT OR IGNORE INTO newsletter_subscribers (id, email, created_at, source)
       VALUES (?, ?, ?, ?)`
    ).run(subId, email, now, source);

    let emailSent = false;
    if (result.changes > 0) {
      const welcome = renderWelcomeEmail({ email });
      const sentResult = await sendMail({
        to: email,
        template: 'welcome',
        subject: welcome.subject,
        html: welcome.html,
        text: welcome.text,
        relatedId: subId
      });
      emailSent = Boolean(sentResult.ok);
    }

    return res.json({
      success: true,
      email,
      promoCode: 'ZIGVIN10',
      emailSent
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
