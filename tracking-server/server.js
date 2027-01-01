require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const { initDb, getDb, checkpointAndCloseDb } = require('./db');
const { validateMailConfig } = require('./utils/mailer');
const { validateSmsConfig, startDailySmsScheduler } = require('./utils/sms');
const { startTelegramDigestScheduler, notifyTelegramSecurityAlert } = require('./utils/telegram');
const { expireStaleHolds } = require('./utils/holds');
const { expireStalePaystackHolds } = require('./utils/paystack-holds');
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');
const newsletterRoutes = require('./routes/newsletter');
const catalogRoutes = require('./routes/catalog');
const cartRoutes = require('./routes/cart');
const deliveryRoutes = require('./routes/delivery');
const promoRoutes = require('./routes/promo');
const configRoutes = require('./routes/config');
const smsRoutes = require('./routes/sms');
const { router: paymentRoutes, handlePaystackWebhook } = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const analyticsRoutes = require('./routes/analytics');

function validateStartupEnv() {
  if (process.env.NODE_ENV === 'production') {
    const missing = [];
    if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
    if (!process.env.ADMIN_API_KEY) missing.push('ADMIN_API_KEY');
    if (!process.env.DB_PATH) missing.push('DB_PATH');
    if (!process.env.ALLOWED_ORIGINS) missing.push('ALLOWED_ORIGINS');
    if (missing.length) {
      console.error(`Fatal startup error: missing required environment variable(s): ${missing.join(', ')}`);
      process.exit(1);
    }
  }
  validateMailConfig();
  validateSmsConfig();
}

function getAllowedOrigins() {
  const isProd = process.env.NODE_ENV === 'production';
  const raw = isProd
    ? (process.env.ALLOWED_ORIGINS || '')
    : (process.env.ALLOWED_ORIGINS || 'http://localhost:5504,http://127.0.0.1:5504,http://localhost:5500,http://127.0.0.1:5500');
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (!isProd) {
    for (const devOrigin of ['http://localhost:5504', 'http://127.0.0.1:5504', 'http://localhost:5500', 'http://127.0.0.1:5500']) {
      if (!origins.includes(devOrigin)) origins.push(devOrigin);
    }
  }
  return origins;
}

function createApp(options = {}) {
  initDb(options.dbPath);

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = getAllowedOrigins();

  app.use(helmet());
  app.use((req, res, next) => {
    const rawUrl = String(req.originalUrl || req.url || '');
    const probePattern = /(\/\.env|\/\.git|\/wp-admin|\/wp-login|\/phpmyadmin|\/etc\/passwd|\.\.\/|<script|union\s+select|information_schema|eval\()/i;
    if (probePattern.test(rawUrl)) {
      notifyTelegramSecurityAlert({
        type: 'Suspicious Probe / Exploit Attempt',
        req,
        detail: 'Blocked suspicious URL or payload pattern'
      });
    }
    res.on('finish', () => {
      if (res.statusCode === 429) {
        notifyTelegramSecurityAlert({
          type: 'Rate Limit / Brute-Force Triggered (429)',
          req,
          detail: 'Client exceeded request rate limit'
        });
      }
    });
    next();
  });
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      notifyTelegramSecurityAlert({
        type: 'Blocked Cross-Origin Request (CORS)',
        detail: `Origin: ${origin}`
      });
      const err = new Error('Origin not allowed by CORS.');
      err.status = 403;
      return callback(err);
    },
    credentials: true
  }));
  app.post('/api/payments/paystack/webhook', express.raw({ type: 'application/json', limit: '100kb' }), handlePaystackWebhook);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/newsletter', newsletterRoutes);
  app.use('/api/catalog', catalogRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/delivery', deliveryRoutes);
  app.use('/api/promo', promoRoutes);
  app.use('/api/config', configRoutes);
  app.use('/api/sms', smsRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/analytics', analyticsRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: 'Endpoint not found.'
    });
  });

  app.use((err, req, res, next) => {
    const status = Number(err.status) || 500;
    const isProd = process.env.NODE_ENV === 'production';
    if (!isProd && status >= 500) {
      console.error(err);
    }
    const message = status >= 500 && isProd
      ? 'An internal server error occurred.'
      : (err.message || 'Request failed.');

    res.status(status).json({
      success: false,
      message
    });
  });

  return app;
}

if (require.main === module) {
  validateStartupEnv();
  const PORT = Number(process.env.PORT) || 3001;
  const app = createApp();

  try {
    expireStaleHolds(getDb());
    expireStalePaystackHolds(getDb()).catch((err) => {
      console.error('Initial Paystack hold expiry pass failed:', err.message);
    });
  } catch (err) {
    console.error('Initial hold expiry pass failed:', err.message);
  }

  const holdExpiryTimer = setInterval(() => {
    try {
      expireStaleHolds(getDb());
      expireStalePaystackHolds(getDb()).catch((err) => {
        console.error('Scheduled Paystack hold expiry pass failed:', err.message);
      });
    } catch (err) {
      console.error('Scheduled hold expiry pass failed:', err.message);
    }
  }, 5 * 60 * 1000);
  holdExpiryTimer.unref();

  const dailySmsTimer = startDailySmsScheduler(getDb());
  const telegramDigestTimer = startTelegramDigestScheduler(getDb());

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZIGVIN API server listening on 0.0.0.0:${PORT}`);
  });

  let shuttingDown = false;
  function handleShutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}. Stopping timers and closing database...`);
    clearInterval(holdExpiryTimer);
    if (dailySmsTimer) clearInterval(dailySmsTimer);
    if (telegramDigestTimer) clearInterval(telegramDigestTimer);

    const forceTimer = setTimeout(() => {
      checkpointAndCloseDb();
      process.exit(0);
    }, 5000);
    forceTimer.unref();

    server.close(() => {
      clearTimeout(forceTimer);
      checkpointAndCloseDb();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
}

module.exports = {
  createApp,
  validateStartupEnv
};
