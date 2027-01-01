const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getDb } = require('../db');
const { notifyTelegramSecurityAlert } = require('../utils/telegram');

const COOKIE_NAME = 'zigvin_token';
const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is not configured.');
  }
  return DEV_EPHEMERAL_SECRET;
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
  const options = {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/'
  };
  if (process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }
  return options;
}

function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone || '',
    newsletterOptIn: Boolean(row.newsletter_opt_in),
    notifyOrderUpdates: row.notify_order_updates === undefined || row.notify_order_updates === null
      ? true
      : Boolean(row.notify_order_updates),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function setAuthCookie(res, user, issuedAtMs = Date.now()) {
  const token = jwt.sign(
    { sub: user.id, email: user.email, iatMs: issuedAtMs },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
  res.cookie(COOKIE_NAME, token, getCookieOptions());
}

function clearAuthCookie(res) {
  const options = getCookieOptions();
  delete options.maxAge;
  res.clearCookie(COOKIE_NAME, options);
}

function getOptionalUser(req) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (!payload || !payload.sub) return null;
    const db = getDb();
    const user = db.prepare(
      `SELECT id, first_name, last_name, email, phone, newsletter_opt_in,
              notify_order_updates, password_changed_at, created_at, updated_at
       FROM users WHERE id = ?`
    ).get(payload.sub);
    if (!user) return null;

    if (user.password_changed_at) {
      const changedMs = Date.parse(user.password_changed_at);
      const tokenIssuedMs = typeof payload.iatMs === 'number'
        ? payload.iatMs
        : (typeof payload.iat === 'number' ? payload.iat * 1000 : 0);
      if (Number.isFinite(changedMs) && tokenIssuedMs < changedMs) {
        return null;
      }
    }

    return user;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getOptionalUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Please sign in to continue.'
    });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_API_KEY;
  const provided = req.headers['x-admin-key'];
  if (!expected || typeof provided !== 'string') {
    notifyTelegramSecurityAlert({
      type: 'Unauthorized Admin Access Attempt',
      req,
      detail: 'Missing or invalid x-admin-key header'
    });
    return res.status(401).json({
      success: false,
      message: 'Unauthorized.'
    });
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    notifyTelegramSecurityAlert({
      type: 'Invalid Admin Key Attempt',
      req,
      detail: 'Rejected x-admin-key mismatch'
    });
    return res.status(401).json({
      success: false,
      message: 'Unauthorized.'
    });
  }
  next();
}

module.exports = {
  COOKIE_NAME,
  formatUser,
  setAuthCookie,
  clearAuthCookie,
  getOptionalUser,
  requireAuth,
  requireAdmin
};
