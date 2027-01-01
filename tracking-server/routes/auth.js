const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const { getDb } = require('../db');
const { notifyTelegramUserRegistered } = require('../utils/telegram');
const {
  formatUser,
  setAuthCookie,
  clearAuthCookie,
  getOptionalUser,
  requireAuth
} = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');
const { getAppBaseUrl } = require('../emails/layout');
const renderPasswordResetEmail = require('../emails/password-reset');
const renderPasswordChangedEmail = require('../emails/password-changed');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please wait 15 minutes and try again.'
  }
});

const forgotIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many reset requests. Please try again later.'
  }
});

const forgotEmailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
  keyGenerator: (req) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    return email ? `reset-email:${email}` : `reset-ip:${req.ip}`;
  },
  message: {
    success: false,
    message: 'Too many reset requests for this email. Please try again later.'
  }
});

const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(80),
  lastName: z.string().trim().min(1, 'Last name is required.').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  newsletterOptIn: z.boolean().optional().default(false)
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.')
});

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.').max(80),
  lastName: z.string().trim().min(1, 'Last name is required.').max(80),
  phone: z.string().trim().max(40).optional().default('')
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(128)
});

const preferencesSchema = z.object({
  orderUpdates: z.boolean()
});

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160)
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required.'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(128)
});

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your registration details.'
      });
    }

    const { firstName, lastName, email, password, newsletterOptIn } = parsed.data;
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date().toISOString();
    const userId = crypto.randomUUID();

    const createUserTx = db.transaction(() => {
      db.prepare(
        `INSERT INTO users (id, first_name, last_name, email, password_hash, phone, newsletter_opt_in, notify_order_updates, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)`
      ).run(userId, firstName, lastName, email, passwordHash, newsletterOptIn ? 1 : 0, now, now);

      if (newsletterOptIn) {
        db.prepare(
          `INSERT OR IGNORE INTO newsletter_subscribers (id, email, created_at, source)
           VALUES (?, ?, ?, 'register')`
        ).run(crypto.randomUUID(), email, now);
      }
    });
    createUserTx();

    const userRow = db.prepare(
      `SELECT id, first_name, last_name, email, phone, newsletter_opt_in, notify_order_updates, created_at, updated_at
       FROM users WHERE id = ?`
    ).get(userId);

    const formattedUser = formatUser(userRow);
    setAuthCookie(res, userRow);
    notifyTelegramUserRegistered(formattedUser);
    return res.status(201).json({
      success: true,
      user: formattedUser
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid email and password.'
      });
    }

    const { email, password } = parsed.data;
    const db = getDb();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!userRow) {
      return res.status(401).json({
        success: false,
        message: 'That email or password is incorrect.'
      });
    }

    const matches = await bcrypt.compare(password, userRow.password_hash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'That email or password is incorrect.'
      });
    }

    setAuthCookie(res, userRow);
    return res.json({
      success: true,
      user: formatUser(userRow)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  return res.json({ success: true });
});

router.get('/me', (req, res) => {
  const user = getOptionalUser(req);
  return res.json({
    success: true,
    user: user ? formatUser(user) : null
  });
});

router.put('/profile', requireAuth, (req, res, next) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your profile details.'
      });
    }

    const { firstName, lastName, phone } = parsed.data;
    const now = new Date().toISOString();
    const db = getDb();

    db.prepare(
      'UPDATE users SET first_name = ?, last_name = ?, phone = ?, updated_at = ? WHERE id = ?'
    ).run(firstName, lastName, phone || '', now, req.user.id);

    const updated = db.prepare(
      `SELECT id, first_name, last_name, email, phone, newsletter_opt_in, notify_order_updates, created_at, updated_at
       FROM users WHERE id = ?`
    ).get(req.user.id);

    return res.json({
      success: true,
      user: formatUser(updated)
    });
  } catch (err) {
    next(err);
  }
});

router.put('/preferences', requireAuth, (req, res, next) => {
  try {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid notification preference.'
      });
    }

    const { orderUpdates } = parsed.data;
    const now = new Date().toISOString();
    const db = getDb();

    db.prepare(
      'UPDATE users SET notify_order_updates = ?, updated_at = ? WHERE id = ?'
    ).run(orderUpdates ? 1 : 0, now, req.user.id);

    const updated = db.prepare(
      `SELECT id, first_name, last_name, email, phone, newsletter_opt_in, notify_order_updates, created_at, updated_at
       FROM users WHERE id = ?`
    ).get(req.user.id);

    return res.json({
      success: true,
      preferences: { orderUpdates },
      user: formatUser(updated)
    });
  } catch (err) {
    next(err);
  }
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const parsed = passwordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your password fields.'
      });
    }

    const { currentPassword, newPassword } = parsed.data;
    const db = getDb();
    const userRow = db.prepare('SELECT id, first_name, email, password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!userRow) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    const matches = await bcrypt.compare(currentPassword, userRow.password_hash);
    if (!matches) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.'
      });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    db.prepare(
      'UPDATE users SET password_hash = ?, password_changed_at = ?, updated_at = ? WHERE id = ?'
    ).run(newHash, nowIso, nowIso, req.user.id);

    setAuthCookie(res, userRow, nowMs);

    const emailContent = renderPasswordChangedEmail({
      firstName: userRow.first_name,
      changedAt: nowIso
    });
    await sendMail({
      to: userRow.email,
      template: 'password-changed',
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
      relatedId: userRow.id
    });

    return res.json({
      success: true,
      message: 'Password updated.'
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', forgotIpLimiter, forgotEmailLimiter, async (req, res, next) => {
  try {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Enter a valid email address.'
      });
    }

    const { email } = parsed.data;
    const db = getDb();
    const userRow = db.prepare('SELECT id, first_name, email FROM users WHERE email = ?').get(email);

    if (userRow) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256Hex(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
      const resetId = crypto.randomUUID();

      const saveTokenTx = db.transaction(() => {
        db.prepare('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL').run(userRow.id);
        db.prepare(
          `INSERT INTO password_resets (id, user_id, token_hash, expires_at, used_at, created_at)
           VALUES (?, ?, ?, ?, NULL, ?)`
        ).run(resetId, userRow.id, tokenHash, expiresAt, now.toISOString());
      });
      saveTokenTx();

      const resetUrl = `${getAppBaseUrl()}/reset-password.html?token=${encodeURIComponent(rawToken)}`;
      const emailContent = renderPasswordResetEmail({
        firstName: userRow.first_name,
        resetUrl
      });

      await sendMail({
        to: userRow.email,
        template: 'password-reset',
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        relatedId: userRow.id
      });
    }

    return res.json({
      success: true,
      message: 'If an account exists for that email, we have sent a reset link.'
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check your password reset details.'
      });
    }

    const { token, newPassword } = parsed.data;
    const tokenHash = sha256Hex(token);
    const db = getDb();

    const resetRow = db.prepare(
      `SELECT pr.*, u.first_name, u.email
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token_hash = ?`
    ).get(tokenHash);

    const isExpired = !resetRow || Boolean(resetRow.used_at) || Date.parse(resetRow.expires_at) <= Date.now();
    if (isExpired) {
      return res.status(400).json({
        success: false,
        message: 'This link has expired or has already been used. Request a new one.'
      });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const applyResetTx = db.transaction(() => {
      db.prepare(
        'UPDATE users SET password_hash = ?, password_changed_at = ?, updated_at = ? WHERE id = ?'
      ).run(newHash, nowIso, nowIso, resetRow.user_id);

      db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(nowIso, resetRow.id);
      db.prepare('DELETE FROM password_resets WHERE user_id = ? AND id != ?').run(resetRow.user_id, resetRow.id);
    });
    applyResetTx();

    const emailContent = renderPasswordChangedEmail({
      firstName: resetRow.first_name,
      changedAt: nowIso
    });
    await sendMail({
      to: resetRow.email,
      template: 'password-changed',
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
      relatedId: resetRow.user_id
    });

    return res.json({
      success: true,
      message: 'Your password has been changed. You can now sign in.'
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/account', requireAuth, (req, res, next) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
    clearAuthCookie(res);
    return res.json({ success: true, message: 'Account deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
