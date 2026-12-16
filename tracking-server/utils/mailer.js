const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { getDb } = require('../db');

function getMailMode() {
  if (process.env.MAIL_MODE) {
    return process.env.MAIL_MODE.trim().toLowerCase();
  }
  return process.env.NODE_ENV === 'production' ? 'smtp' : 'console';
}

function getOutboxDir() {
  return process.env.OUTBOX_DIR
    ? path.resolve(process.env.OUTBOX_DIR)
    : path.join(__dirname, '..', 'outbox');
}

function hasSmtpConfig() {
  if (process.env.SMTP_HOST) return true;
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return true;
  return false;
}

function validateMailConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  const mode = getMailMode();

  if (isProd && mode === 'console') {
    if (process.env.ALLOW_CONSOLE_MAIL_IN_PROD === 'true') {
      console.warn('WARNING: MAIL_MODE=console is active in production (ALLOW_CONSOLE_MAIL_IN_PROD=true). No real emails are being sent.');
      return;
    }
    console.error('Fatal startup error: console mail mode is not allowed in production without ALLOW_CONSOLE_MAIL_IN_PROD=true.');
    process.exit(1);
  }

  if (mode === 'smtp' && isProd && !hasSmtpConfig()) {
    console.error('Fatal startup error: MAIL_MODE=smtp in production requires SMTP_HOST or GMAIL_USER and GMAIL_APP_PASSWORD.');
    process.exit(1);
  }
}

function createTransporter() {
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transportConfig = {
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000
    };
    if (process.env.SMTP_USER) {
      transportConfig.auth = {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || ''
      };
    }
    return nodemailer.createTransport(transportConfig);
  }

  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
      }
    });
  }

  throw new Error('No SMTP transport configured.');
}

function logEmailAttempt({ toEmail, template, subject, status, error = null, relatedId = null }) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO email_log (id, to_email, template, subject, status, error, related_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      toEmail,
      template,
      subject,
      status,
      error,
      relatedId,
      new Date().toISOString()
    );
  } catch (dbErr) {
    console.error('Failed to write email_log:', dbErr.message);
  }
}

function hasSentEmail(relatedId, template) {
  if (!relatedId || !template) return false;
  const db = getDb();
  const row = db.prepare(
    `SELECT 1 FROM email_log WHERE related_id = ? AND template = ? AND status = 'sent' LIMIT 1`
  ).get(relatedId, template);
  return Boolean(row);
}

function writeOutboxFile(toEmail, template, html) {
  const outboxDir = getOutboxDir();
  if (!fs.existsSync(outboxDir)) {
    fs.mkdirSync(outboxDir, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeRecipient = String(toEmail || 'unknown')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_');
  const safeTemplate = String(template || 'email').replace(/[^a-z0-9._-]+/g, '_');
  const filename = `${timestamp}_${safeRecipient}_${safeTemplate}.html`;
  const filePath = path.join(outboxDir, filename);
  fs.writeFileSync(filePath, html, 'utf8');
  return filePath;
}

async function deliverSmtp({ to, subject, html, text }) {
  const transporter = createTransporter();
  const defaultFrom = process.env.GMAIL_USER
    ? `"ZIGVIN" <${process.env.GMAIL_USER}>`
    : 'ZIGVIN <support@zigvin.com>';
  const from = process.env.MAIL_FROM || defaultFrom;
  const replyTo = process.env.MAIL_REPLY_TO || 'support@zigvin.com';

  return transporter.sendMail({
    from,
    replyTo,
    to,
    subject,
    html,
    text
  });
}

async function sendMail({ to, template, subject, html, text, relatedId = null, retryOnFailure = true }) {
  const mode = getMailMode();

  if (mode !== 'smtp') {
    try {
      const filePath = writeOutboxFile(to, template, html);
      logEmailAttempt({ toEmail: to, template, subject, status: 'sent', relatedId });
      console.log(`[mail:console] ${template} -> ${to} (${path.basename(filePath)})`);
      return { ok: true, mode: 'console', filePath };
    } catch (err) {
      logEmailAttempt({ toEmail: to, template, subject, status: 'failed', error: err.message, relatedId });
      console.error(`[mail:console] failed ${template} -> ${to}: ${err.message}`);
      return { ok: false, mode: 'console', error: err.message };
    }
  }

  try {
    await deliverSmtp({ to, subject, html, text });
    logEmailAttempt({ toEmail: to, template, subject, status: 'sent', relatedId });
    console.log(`[mail:smtp] sent ${template} -> ${to}`);
    return { ok: true, mode: 'smtp' };
  } catch (err) {
    logEmailAttempt({ toEmail: to, template, subject, status: 'failed', error: err.message, relatedId });
    console.warn(`[mail:smtp] failed ${template} -> ${to}: ${err.message}`);

    if (retryOnFailure) {
      const timer = setTimeout(async () => {
        try {
          await deliverSmtp({ to, subject, html, text });
          logEmailAttempt({ toEmail: to, template, subject, status: 'sent', relatedId });
          console.log(`[mail:smtp] retry sent ${template} -> ${to}`);
        } catch (retryErr) {
          logEmailAttempt({ toEmail: to, template, subject, status: 'failed', error: retryErr.message, relatedId });
          console.warn(`[mail:smtp] retry failed ${template} -> ${to}: ${retryErr.message}`);
        }
      }, 30000);
      if (typeof timer.unref === 'function') timer.unref();
    }

    return { ok: false, mode: 'smtp', error: err.message };
  }
}

module.exports = {
  getMailMode,
  getOutboxDir,
  validateMailConfig,
  sendMail,
  hasSentEmail
};
