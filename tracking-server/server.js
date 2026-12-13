const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const tls = require('tls');
const net = require('net');

// ─── Load .env file (no dotenv dependency needed) ───────────────────────────
(function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 1) return;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  });
})();

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = process.env.VERCEL ? '/tmp' : __dirname;
const DB_FILE = path.join(DATA_DIR, 'orders-db.json');

// ─── Newsletter subscribers DB ───────────────────────────────────────────────
const SUBSCRIBERS_FILE = path.join(DATA_DIR, 'subscribers-db.json');

function readSubscribers() {
  try {
    if (!fs.existsSync(SUBSCRIBERS_FILE)) return { subscribers: [] };
    return JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
  } catch { return { subscribers: [] }; }
}

function saveSubscriber(email) {
  const db = readSubscribers();
  const exists = db.subscribers.some(s => s.email.toLowerCase() === email.toLowerCase());
  if (!exists) {
    db.subscribers.push({ email, subscribedAt: new Date().toISOString() });
    fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(db, null, 2));
  }
  return !exists; // true = new, false = already existed
}

app.use(cors());
app.use(express.json());

// Initialize DB file if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ orders: [] }, null, 2));
}

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    return { orders: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Generate tracking number
// Format: ZGV-YYYYMMDD-XXXXXX (e.g. ZGV-20241115-A3F9K2)
function generateTrackingNumber() {
  const date = new Date();
  const dateStr = date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const random = crypto.randomBytes(3)
    .toString('hex').toUpperCase();
  return `ZGV-${dateStr}-${random}`;
}

// Generate Order ID
// Format: #ZGV-XXXXXX (e.g. #ZGV-4A9F2C)
function generateOrderId() {
  return '#ZGV-' + crypto.randomBytes(3)
    .toString('hex').toUpperCase();
}

// Order status flow with realistic timestamps
function generateStatusHistory(createdAt) {
  const created = new Date(createdAt);
  const history = [
    {
      status: 'Order Placed',
      description: 'Your order has been received and is being reviewed.',
      timestamp: created.toISOString(),
      completed: true
    },
    {
      status: 'Payment Confirmed',
      description: 'Payment has been verified and your order is confirmed.',
      timestamp: new Date(created.getTime() + 15 * 60 * 1000).toISOString(), // +15 mins
      completed: true
    },
    {
      status: 'Processing',
      description: 'Your items are being picked and packed at our warehouse.',
      timestamp: new Date(created.getTime() + 2 * 60 * 60 * 1000).toISOString(), // +2 hours
      completed: false,
      current: true
    },
    {
      status: 'Shipped',
      description: 'Your order is on its way.',
      timestamp: null,
      completed: false
    },
    {
      status: 'Out for Delivery',
      description: 'Your order is with the delivery agent.',
      timestamp: null,
      completed: false
    },
    {
      status: 'Delivered',
      description: 'Order delivered successfully.',
      timestamp: null,
      completed: false
    }
  ];
  return history;
}

function calculateEstimatedDelivery(deliveryMethod) {
  const today = new Date();
  let days = 5; // default standard
  if (deliveryMethod === 'express') days = 2;
  if (deliveryMethod === 'nextday' || deliveryMethod === 'next-day') days = 1;
  if (deliveryMethod === 'standard') days = 5;
  
  // Skip weekends
  let count = 0;
  let date = new Date(today);
  while (count < days) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) count++;
  }
  
  return date.toLocaleDateString('en-GH', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

// POST /api/orders — Create new order
app.post('/api/orders', (req, res) => {
  const { 
    customerName, 
    customerEmail, 
    items, 
    shippingAddress, 
    deliveryMethod, 
    paymentMethod,
    subtotal,
    shipping,
    tax,
    total 
  } = req.body;

  const orderId = generateOrderId();
  const trackingNumber = generateTrackingNumber();
  const createdAt = new Date().toISOString();

  const order = {
    orderId,
    trackingNumber,
    customerName: customerName || '',
    customerEmail: customerEmail || '',
    items: Array.isArray(items) ? items : [],
    shippingAddress: shippingAddress || {},
    deliveryMethod: deliveryMethod || 'standard',
    paymentMethod: paymentMethod || 'card',
    subtotal: Number(subtotal) || 0,
    shipping: Number(shipping) || 0,
    tax: Number(tax) || 0,
    total: Number(total) || 0,
    status: 'Processing',
    createdAt,
    updatedAt: createdAt,
    estimatedDelivery: calculateEstimatedDelivery(deliveryMethod),
    statusHistory: generateStatusHistory(createdAt)
  };

  const db = readDB();
  db.orders.unshift(order);
  writeDB(db);

  res.json({ 
    success: true, 
    orderId, 
    trackingNumber,
    estimatedDelivery: order.estimatedDelivery
  });
});

// GET /api/orders/track — Track by tracking number
app.get('/api/orders/track', (req, res) => {
  const { trackingNumber, email } = req.query;
  
  if (!trackingNumber) {
    return res.status(400).json({ 
      success: false, 
      message: 'Tracking number is required' 
    });
  }

  const db = readDB();
  const order = db.orders.find(o => 
    o.trackingNumber === trackingNumber.trim().toUpperCase() &&
    (email ? o.customerEmail.toLowerCase() === email.trim().toLowerCase() : true)
  );

  if (!order) {
    return res.status(404).json({ 
      success: false, 
      message: 'No order found with that tracking number. Check your confirmation email and try again.' 
    });
  }

  // Return order without sensitive payment data
  const { paymentMethod, ...safeOrder } = order;
  res.json({ success: true, order: safeOrder });
});

// GET /api/orders/id — Get by order ID
app.get('/api/orders/id', (req, res) => {
  const { orderId, email } = req.query;
  const db = readDB();
  const order = db.orders.find(o => 
    o.orderId === orderId &&
    (email ? o.customerEmail.toLowerCase() === email.trim().toLowerCase() : true)
  );
  if (!order) {
    return res.status(404).json({ 
      success: false, 
      message: 'Order not found' 
    });
  }
  const { paymentMethod, ...safeOrder } = order;
  res.json({ success: true, order: safeOrder });
});

// PUT /api/orders/status — Update order status
// (Internal use — for admin or simulation)
app.put('/api/orders/status', (req, res) => {
  const { trackingNumber, status, adminKey } = req.body;
  
  // Simple admin key protection
  const validAdminKey = process.env.ZIGVIN_ADMIN_KEY || 'zigvin-admin-2024';
  if (adminKey !== validAdminKey) {
    return res.status(401).json({ 
      success: false, 
      message: 'Unauthorized' 
    });
  }

  const validStatuses = [
    'Order Placed', 'Payment Confirmed', 
    'Processing', 'Shipped', 
    'Out for Delivery', 'Delivered', 'Cancelled'
  ];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ 
      success: false, 
      message: 'Invalid status' 
    });
  }

  const db = readDB();
  const orderIndex = db.orders.findIndex(o => 
    o.trackingNumber === (trackingNumber || '').trim().toUpperCase()
  );

  if (orderIndex === -1) {
    return res.status(404).json({ 
      success: false, 
      message: 'Order not found' 
    });
  }

  const now = new Date().toISOString();
  db.orders[orderIndex].status = status;
  db.orders[orderIndex].updatedAt = now;
  
  // Update status history
  const history = db.orders[orderIndex].statusHistory;
  const stepIndex = history.findIndex(
    h => h.status === status
  );
  
  if (stepIndex !== -1) {
    // Mark all previous steps complete
    for (let i = 0; i <= stepIndex; i++) {
      history[i].completed = true;
      history[i].current = false;
      if (!history[i].timestamp) {
        history[i].timestamp = now;
      }
    }
    // Set current step
    history[stepIndex].current = true;
    
    // Mark future steps incomplete
    for (let i = stepIndex + 1; i < history.length; i++) {
      history[i].completed = false;
      history[i].current = false;
    }
  }
  
  writeDB(db);
  const { paymentMethod, ...safeOrder } = db.orders[orderIndex];
  res.json({ 
    success: true, 
    message: `Order updated to: ${status}`,
    order: safeOrder
  });
});

// GET /api/orders/all — List all orders (admin)
app.get('/api/orders/all', (req, res) => {
  const { adminKey } = req.query;
  const validAdminKey = process.env.ZIGVIN_ADMIN_KEY || 'zigvin-admin-2024';
  if (adminKey !== validAdminKey) {
    return res.status(401).json({ 
      success: false, message: 'Unauthorized' 
    });
  }
  const db = readDB();
  res.json({ 
    success: true, 
    orders: db.orders,
    total: db.orders.length
  });
});

// ─── Welcome email HTML template ────────────────────────────────────────────
function getWelcomeEmailHtml(email) {
  const siteUrl = (process.env.SITE_URL || 'https://zigvin.vercel.app').replace(/\/+$/, '');
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Welcome to ZIGVIN</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr><td style="background:#E8192C;padding:36px 48px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:32px;font-weight:900;letter-spacing:-0.03em;">ZIGVIN</h1>
          <p style="margin:6px 0 0;color:rgba(255,255,255,0.85);font-size:13px;letter-spacing:0.08em;text-transform:uppercase;">Your Shop Partner</p>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:48px 48px 36px;">
          <h2 style="margin:0 0 16px;color:#111;font-size:26px;font-weight:800;">Welcome aboard! 🎉</h2>
          <p style="margin:0 0 20px;color:#555;font-size:16px;line-height:1.6;">
            You've joined thousands of smart shoppers getting the best tech deals first.
            Here's your exclusive welcome gift:
          </p>
          <!-- Promo badge -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
            <tr><td style="background:#FFF5F5;border:2px dashed #E8192C;border-radius:12px;padding:28px;text-align:center;">
              <p style="margin:0 0 8px;color:#888;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">Your Exclusive Voucher</p>
              <p style="margin:0;color:#E8192C;font-size:36px;font-weight:900;letter-spacing:0.08em;">ZIGVIN10</p>
              <p style="margin:8px 0 0;color:#555;font-size:13px;">10% off your first order — applied at checkout</p>
            </td></tr>
          </table>
          <!-- Benefits -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
            <tr><td style="padding:12px 0;border-bottom:1px solid #f0f0f0;">
              <span style="font-size:18px;">⚡</span>
              <span style="margin-left:10px;color:#333;font-size:15px;font-weight:600;">Daily Flash Deals</span>
            </td></tr>
            <tr><td style="padding:12px 0;border-bottom:1px solid #f0f0f0;">
              <span style="font-size:18px;">🎧</span>
              <span style="margin-left:10px;color:#333;font-size:15px;font-weight:600;">New Tech Releases — first to know</span>
            </td></tr>
            <tr><td style="padding:12px 0;">
              <span style="font-size:18px;">🏷️</span>
              <span style="margin-left:10px;color:#333;font-size:15px;font-weight:600;">VIP Member-Only Pricing</span>
            </td></tr>
          </table>
          <!-- CTA -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;">
            <tr><td align="center">
              <a href="${siteUrl}/shop.html" style="display:inline-block;padding:16px 48px;background:#E8192C;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:50px;">
                Start Shopping with 10% Off →
              </a>
            </td></tr>
          </table>
          <p style="margin:28px 0 0;color:#aaa;font-size:12px;text-align:center;">
            This email was sent to <strong>${email}</strong>.<br>
            No spam — only deals, new arrivals, and nothing else.
          </p>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#111;padding:24px 48px;text-align:center;">
          <p style="margin:0;color:#666;font-size:12px;">© ${new Date().getFullYear()} ZIGVIN. All rights reserved.</p>
          <p style="margin:6px 0 0;color:#555;font-size:11px;">support@zigvin.com · +233 (0) 55 944 8461</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

// ─── Send email via native TLS SMTP (no nodemailer needed) ──────────────────
function sendGmailSmtp(to, subject, htmlBody) {
  return new Promise((resolve, reject) => {
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;
    if (!gmailUser || !gmailPass) {
      return reject(new Error('GMAIL_USER or GMAIL_APP_PASSWORD not set in .env'));
    }

    // Try nodemailer first if installed
    let nodemailer;
    try { nodemailer = require('nodemailer'); } catch {}

    if (nodemailer) {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com', port: 465, secure: true,
        auth: { user: gmailUser, pass: gmailPass }
      });
      return transporter.sendMail({
        from: `"ZIGVIN" <${gmailUser}>`, to, subject,
        html: htmlBody
      }).then(resolve).catch(reject);
    }

    // ── Fallback: raw SMTP over TLS ──────────────────────────────────────
    const b64user = Buffer.from(gmailUser).toString('base64');
    const b64pass = Buffer.from(gmailPass).toString('base64');
    const boundary = 'zigvin_' + crypto.randomBytes(8).toString('hex');
    const dateStr = new Date().toUTCString();
    const msgId = `<${Date.now()}.${crypto.randomBytes(4).toString('hex')}@zigvin.com>`;

    const rawMessage = [
      `Date: ${dateStr}`,
      `Message-ID: ${msgId}`,
      `From: "ZIGVIN" <${gmailUser}>`,
      `To: ${to}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      '',
      'Welcome to ZIGVIN! Use code ZIGVIN10 for 10% off your first order.',
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(htmlBody).toString('base64').replace(/.{76}/g, '$&\r\n'),
      '',
      `--${boundary}--`
    ].join('\r\n');

    const socket = tls.connect(465, 'smtp.gmail.com', { servername: 'smtp.gmail.com' }, () => {});
    let step = 0;
    let buffer = '';

    socket.on('data', chunk => {
      buffer += chunk.toString();
      if (!buffer.endsWith('\r\n') && !buffer.endsWith('\n')) return;
      const response = buffer.trim();
      buffer = '';

      const code = parseInt(response.slice(0, 3));

      if (step === 0 && code === 220) { step = 1; socket.write('EHLO zigvin.local\r\n'); }
      else if (step === 1 && code === 250) { step = 2; socket.write('AUTH LOGIN\r\n'); }
      else if (step === 2 && code === 334) { step = 3; socket.write(b64user + '\r\n'); }
      else if (step === 3 && code === 334) { step = 4; socket.write(b64pass + '\r\n'); }
      else if (step === 4 && code === 235) { step = 5; socket.write(`MAIL FROM:<${gmailUser}>\r\n`); }
      else if (step === 5 && code === 250) { step = 6; socket.write(`RCPT TO:<${to}>\r\n`); }
      else if (step === 6 && code === 250) { step = 7; socket.write('DATA\r\n'); }
      else if (step === 7 && code === 354) { step = 8; socket.write(rawMessage + '\r\n.\r\n'); }
      else if (step === 8 && code === 250) { step = 9; socket.write('QUIT\r\n'); socket.end(); resolve({ messageId: msgId }); }
      else if (code >= 400) {
        socket.destroy();
        reject(new Error(`SMTP error ${code}: ${response}`));
      }
    });

    socket.on('error', reject);
    socket.setTimeout(15000, () => { socket.destroy(); reject(new Error('SMTP timeout')); });
  });
}

// ─── POST /api/newsletter/subscribe ─────────────────────────────────────────
app.post('/api/newsletter/subscribe', async (req, res) => {
  const { email } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid email address.' });
  }

  const isNew = saveSubscriber(email);

  let emailSent = false;
  let emailError = null;

  try {
    await sendGmailSmtp(
      email,
      'Welcome to ZIGVIN — Your 10% Off Code is Inside',
      getWelcomeEmailHtml(email)
    );
    emailSent = true;
    console.log(`✅ Welcome email sent to ${email}`);
  } catch (err) {
    emailError = err.message;
    console.warn(`⚠️  Could not send email to ${email}:`, err.message);
  }

  res.json({
    success: true,
    email,
    isNew,
    promoCode: 'ZIGVIN10',
    emailSent,
    emailError: emailSent ? null : (emailError || 'Email not configured')
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ZIGVIN Tracking Server running on port ${PORT}`);
    console.log(`Track orders at: http://localhost:${PORT}/api/orders/track`);
    console.log(`Newsletter subscribe at: http://localhost:${PORT}/api/newsletter/subscribe`);
  });
}

module.exports = app;
