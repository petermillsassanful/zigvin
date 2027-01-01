const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.ADMIN_API_KEY = process.env.ADMIN_API_KEY || crypto.randomBytes(32).toString('hex');
process.env.MAIL_MODE = 'console';
process.env.SMS_MODE = 'console';
process.env.SMS_DAILY_ENABLED = 'false';
process.env.APP_BASE_URL = 'http://localhost:5504';

const { createApp } = require('../server');
const { getDb, closeDb } = require('../db');

function extractCookie(res) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

function listOutbox(outboxDir) {
  if (!fs.existsSync(outboxDir)) return [];
  return fs.readdirSync(outboxDir).filter((f) => f.endsWith('.html')).sort();
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zigvin-smoke-'));
  const dbPath = path.join(tempDir, 'smoke.db');
  const outboxDir = path.join(tempDir, 'outbox');
  const smsOutboxDir = path.join(tempDir, 'sms-outbox');
  process.env.OUTBOX_DIR = outboxDir;
  process.env.SMS_OUTBOX_DIR = smsOutboxDir;
  const app = createApp({ dbPath });

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });

  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  let failures = 0;
  let totalChecks = 0;

  async function check(name, fn) {
    totalChecks++;
    try {
      await fn();
      console.log(`PASS: ${name}`);
    } catch (err) {
      failures++;
      console.error(`FAIL: ${name} -> ${err.message}`);
    }
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  let userCookie = '';
  let loggedInOrderTracking = '';
  const testEmail = `smoke-${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  try {
    await check('1. register works and sets a cookie', async () => {
      const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Kwame',
          lastName: 'Mensah',
          email: testEmail,
          password: testPassword,
          newsletterOptIn: false
        })
      });
      const data = await res.json();
      assert(res.status === 201, `Expected 201, got ${res.status}: ${data.message}`);
      assert(data.user && data.user.email === testEmail, 'User not returned');
      userCookie = extractCookie(res);
      assert(userCookie.startsWith('zigvin_token='), 'Auth cookie was not set');
    });

    await check('2. duplicate email is rejected', async () => {
      const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Kwame',
          lastName: 'Mensah',
          email: testEmail,
          password: testPassword
        })
      });
      assert(res.status === 409, `Expected 409, got ${res.status}`);
    });

    await check('3. wrong password is rejected, right password works', async () => {
      const bad = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: 'WrongPassword1!' })
      });
      assert(bad.status === 401, `Expected 401 for wrong password, got ${bad.status}`);

      const good = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
      });
      const data = await good.json();
      assert(good.status === 200 && data.user?.email === testEmail, `Expected 200 login, got ${good.status}`);
      userCookie = extractCookie(good) || userCookie;
    });

    await check('4. a guest order can be placed and tracked with server pricing', async () => {
      const guestEmail = 'guest-buyer@example.com';
      const createRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Guest Buyer',
          customerEmail: guestEmail,
          items: [{ productId: 'zgv-003', name: 'JBL Tune 770NC', price: 5, quantity: 2 }],
          shippingAddress: {
            street: '10 Oxford Street',
            city: 'Accra Central',
            region: 'Greater Accra',
            country: 'Ghana',
            phone: '0550000000'
          },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer',
          shipping: 0,
          tax: 0
        })
      });
      const created = await createRes.json();
      assert(createRes.status === 201 && created.trackingNumber, `Guest order create failed: ${createRes.status} ${created.message || ''}`);
      assert(created.subtotal === 3350, `Expected server subtotal 3350 (ignoring tampered price 5), got ${created.subtotal}`);

      const trackRes = await fetch(
        `${base}/api/orders/track?trackingNumber=${encodeURIComponent(created.trackingNumber)}&email=${encodeURIComponent(guestEmail)}`
      );
      const tracked = await trackRes.json();
      assert(trackRes.status === 200 && tracked.order?.subtotal === 3350, 'Tracked order subtotal mismatch');
      assert(!('paymentMethod' in tracked.order), 'Payment method leaked in track response');
    });

    await check('5. a logged in order shows up in /api/orders/mine', async () => {
      const createRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': userCookie
        },
        body: JSON.stringify({
          customerName: 'Kwame Mensah',
          customerEmail: testEmail,
          items: [{ productId: 'zgv-002', name: 'Bose QuietComfort 45', price: 10, quantity: 1 }],
          shippingAddress: {
            street: '20 Cantonments Rd',
            city: 'East Legon',
            region: 'Greater Accra',
            country: 'Ghana',
            phone: '0551111111'
          },
          deliveryMethod: 'express',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const created = await createRes.json();
      assert(createRes.status === 201, `Logged-in order create failed: ${createRes.status} ${created.message || ''}`);
      loggedInOrderTracking = created.trackingNumber;

      const mineRes = await fetch(`${base}/api/orders/mine`, {
        headers: { 'Cookie': userCookie }
      });
      const mine = await mineRes.json();
      assert(mineRes.status === 200 && Array.isArray(mine.orders), 'Failed to fetch /api/orders/mine');
      assert(
        mine.orders.some((o) => o.trackingNumber === loggedInOrderTracking),
        'Logged-in order missing from /api/orders/mine'
      );
    });

    await check('6. status update without the admin key returns 401', async () => {
      const unauth = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber: loggedInOrderTracking, status: 'Shipped' })
      });
      assert(unauth.status === 401, `Expected 401 without admin key, got ${unauth.status}`);
    });

    await check('7. a review can be posted once, second one rejected', async () => {
      const first = await fetch(`${base}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': userCookie
        },
        body: JSON.stringify({
          productId: 'zgv-002',
          rating: 5,
          title: 'Great watch',
          body: 'Works cleanly and arrived quickly.'
        })
      });
      const firstData = await first.json();
      assert(first.status === 201, `First review failed: ${first.status} ${firstData.message}`);
      assert(firstData.review?.verifiedPurchase === true, 'Expected verifiedPurchase=true for buyer');

      const second = await fetch(`${base}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': userCookie
        },
        body: JSON.stringify({
          productId: 'zgv-002',
          rating: 4,
          body: 'Trying to post a second review.'
        })
      });
      assert(second.status === 409, `Expected 409 for duplicate review, got ${second.status}`);
    });

    await check('8. newsletter subscribe works twice without error', async () => {
      const subEmail = `news-${Date.now()}@example.com`;
      const r1 = await fetch(`${base}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: subEmail })
      });
      const d1 = await r1.json();
      assert(r1.status === 200 && d1.success, `First subscribe failed: ${r1.status}`);

      const r2 = await fetch(`${base}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: subEmail })
      });
      const d2 = await r2.json();
      assert(r2.status === 200 && d2.success, `Second subscribe failed: ${r2.status}`);
    });

    const preResetCookie = userCookie;
    let resetToken = '';
    const updatedPassword = 'UpdatedPassword456!';

    await check('9. forgot-password returns the same message for a known and an unknown email', async () => {
      const knownRes = await fetch(`${base}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail })
      });
      const knownData = await knownRes.json();

      const unknownRes = await fetch(`${base}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `unknown-${Date.now()}@example.com` })
      });
      const unknownData = await unknownRes.json();

      assert(knownRes.status === 200 && unknownRes.status === 200, 'Expected 200 for both known and unknown email');
      assert(
        knownData.message === unknownData.message,
        `Messages differed: "${knownData.message}" vs "${unknownData.message}"`
      );
    });

    await check('10. a reset email file appears in outbox for the known email only', async () => {
      const files = listOutbox(outboxDir);
      const resetFiles = files.filter((f) => {
        const html = fs.readFileSync(path.join(outboxDir, f), 'utf8');
        return html.includes('/reset-password.html?token=');
      });
      assert(resetFiles.length === 1, `Expected exactly 1 reset email file, found ${resetFiles.length}`);
      assert(resetFiles[0].includes(testEmail.replace(/[^a-z0-9._-]+/gi, '_')), 'Reset email file recipient mismatch');

      const resetHtml = fs.readFileSync(path.join(outboxDir, resetFiles[0]), 'utf8');
      const match = resetHtml.match(/reset-password\.html\?token=([a-f0-9]+)/i);
      assert(match && match[1], 'Reset token not found in reset email');
      resetToken = match[1];
    });

    await check('11. reset with a valid token works and the old password stops working', async () => {
      const resetRes = await fetch(`${base}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword: updatedPassword })
      });
      const resetData = await resetRes.json();
      assert(resetRes.status === 200 && resetData.success, `Reset failed: ${resetRes.status} ${resetData.message}`);

      const oldLogin = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
      });
      assert(oldLogin.status === 401, `Expected 401 for old password, got ${oldLogin.status}`);

      const newLogin = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: updatedPassword })
      });
      const newLoginData = await newLogin.json();
      assert(newLogin.status === 200 && newLoginData.user?.email === testEmail, 'New password login failed');
      userCookie = extractCookie(newLogin);
      assert(userCookie.startsWith('zigvin_token='), 'New login did not set cookie');
    });

    await check('12. the same token cannot be used twice', async () => {
      const reuseRes = await fetch(`${base}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword: 'AnotherPassword789!' })
      });
      assert(reuseRes.status === 400, `Expected 400 for reused token, got ${reuseRes.status}`);
    });

    await check('13. an expired token is rejected', async () => {
      const db = getDb();
      const userRow = db.prepare('SELECT id FROM users WHERE email = ?').get(testEmail);
      const rawExpired = crypto.randomBytes(32).toString('hex');
      const hashExpired = crypto.createHash('sha256').update(rawExpired).digest('hex');
      const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      db.prepare(
        `INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(crypto.randomUUID(), userRow.id, hashExpired, past, past);

      const expiredRes = await fetch(`${base}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: rawExpired, newPassword: 'AnotherPassword789!' })
      });
      assert(expiredRes.status === 400, `Expected 400 for expired token, got ${expiredRes.status}`);
    });

    await check('14. a session cookie from before the reset is rejected', async () => {
      const meRes = await fetch(`${base}/api/auth/me`, {
        headers: { 'Cookie': preResetCookie }
      });
      const meData = await meRes.json();
      assert(meRes.status === 200 && meData.user === null, 'Pre-reset cookie still returned a user on /api/auth/me');

      const mineRes = await fetch(`${base}/api/orders/mine`, {
        headers: { 'Cookie': preResetCookie }
      });
      assert(mineRes.status === 401, `Expected 401 on /api/orders/mine for pre-reset cookie, got ${mineRes.status}`);
    });

    await check('15. placing an order writes an order-confirmation email', async () => {
      const db = getDb();
      const logCountBefore = db.prepare("SELECT COUNT(*) AS cnt FROM email_log WHERE template = 'order-confirmation'").get().cnt;
      const outboxBefore = listOutbox(outboxDir).length;

      const orderRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cookie': userCookie },
        body: JSON.stringify({
          customerName: 'Kwame Mensah',
          customerEmail: testEmail,
          items: [{ productId: 'zgv-003', name: 'Sony WH-1000XM5', price: 2400, quantity: 1 }],
          shippingAddress: {
            street: '14 Independence Ave',
            city: 'Accra',
            region: 'Greater Accra',
            country: 'Ghana',
            phone: '0552222222'
          },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      const created = await orderRes.json();
      assert(orderRes.status === 201 && created.trackingNumber, `Order create failed: ${orderRes.status} ${created.message || ''}`);

      const logCountAfter = db.prepare("SELECT COUNT(*) AS cnt FROM email_log WHERE template = 'order-confirmation'").get().cnt;
      const outboxAfter = listOutbox(outboxDir);
      assert(logCountAfter === logCountBefore + 1, 'Expected 1 new order-confirmation row in email_log');
      assert(outboxAfter.length === outboxBefore + 1, 'Expected 1 new order-confirmation file in outbox');
      const newestHtml = fs.readFileSync(path.join(outboxDir, outboxAfter[outboxAfter.length - 1]), 'utf8');
      assert(newestHtml.includes(created.trackingNumber), 'Confirmation email missing tracking number');
    });

    await check('16. Shipped writes once without duplicate, plus Out for Delivery, Delivered and Cancelled each write one email', async () => {
      const adminHeaders = {
        'Content-Type': 'application/json',
        'x-admin-key': process.env.ADMIN_API_KEY
      };
      const outboxStart = listOutbox(outboxDir).length;

      const ship1 = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({ trackingNumber: loggedInOrderTracking, status: 'Shipped' })
      });
      assert(ship1.status === 200, `Shipped update 1 failed: ${ship1.status}`);
      assert(listOutbox(outboxDir).length === outboxStart + 1, 'Expected 1 email for Shipped');

      const ship2 = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({ trackingNumber: loggedInOrderTracking, status: 'Shipped' })
      });
      assert(ship2.status === 200, `Shipped update 2 failed: ${ship2.status}`);
      assert(listOutbox(outboxDir).length === outboxStart + 1, 'Duplicate Shipped email should not have been sent');

      for (const nextStatus of ['Out for Delivery', 'Delivered', 'Cancelled']) {
        const before = listOutbox(outboxDir).length;
        const r = await fetch(`${base}/api/orders/status`, {
          method: 'PUT',
          headers: adminHeaders,
          body: JSON.stringify({ trackingNumber: loggedInOrderTracking, status: nextStatus })
        });
        assert(r.status === 200, `Status ${nextStatus} failed: ${r.status}`);
        assert(listOutbox(outboxDir).length === before + 1, `Expected 1 email for ${nextStatus}`);
      }
    });

    await check('17. status Processing writes no email', async () => {
      const before = listOutbox(outboxDir).length;
      const res = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.ADMIN_API_KEY
        },
        body: JSON.stringify({ trackingNumber: loggedInOrderTracking, status: 'Processing' })
      });
      assert(res.status === 200, `Processing update failed: ${res.status}`);
      assert(listOutbox(outboxDir).length === before, 'Processing should not send an email');
    });

    await check('18. with orderUpdates turned off, Shipped sends nothing but a new order confirmation still sends', async () => {
      const prefRes = await fetch(`${base}/api/auth/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': userCookie
        },
        body: JSON.stringify({ orderUpdates: false })
      });
      const prefData = await prefRes.json();
      assert(prefRes.status === 200 && prefData.user?.notifyOrderUpdates === false, 'Failed to turn off orderUpdates');

      const beforeCreate = listOutbox(outboxDir).length;
      const createRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cookie': userCookie },
        body: JSON.stringify({
          customerName: 'Kwame Mensah',
          customerEmail: testEmail,
          items: [{ productId: 'zgv-004', name: 'JBL Charge 5', price: 1500, quantity: 1 }],
          shippingAddress: {
            street: '5 Liberation Rd',
            city: 'Accra',
            region: 'Greater Accra',
            country: 'Ghana',
            phone: '0553333333'
          },
          deliveryMethod: 'standard',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const newOrder = await createRes.json();
      assert(createRes.status === 201 && newOrder.trackingNumber, `New order failed: ${createRes.status} ${newOrder.message || ''}`);
      assert(listOutbox(outboxDir).length === beforeCreate + 1, 'Order confirmation should still send when orderUpdates is off');

      const beforeShip = listOutbox(outboxDir).length;
      const shipRes = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.ADMIN_API_KEY
        },
        body: JSON.stringify({ trackingNumber: newOrder.trackingNumber, status: 'Shipped' })
      });
      assert(shipRes.status === 200, `Shipped update failed: ${shipRes.status}`);
      assert(listOutbox(outboxDir).length === beforeShip, 'Shipped email should be skipped when orderUpdates is off');
    });

    await check('19. catalog seed skips existing stock/price edits and stock endpoint caps at 10', async () => {
      const db = getDb();
      const { seedCatalog } = require('../scripts/seed-catalog');
      db.prepare('UPDATE catalog_products SET stock = 25, price = 9999 WHERE product_id = ?').run('zgv-025');
      const reseed = seedCatalog(db);
      const after = db.prepare('SELECT stock, price FROM catalog_products WHERE product_id = ?').get('zgv-025');
      assert(after.stock === 25 && after.price === 9999, 'Seed overwrote server-managed price or stock');
      assert(reseed.added === 0, `Expected 0 newly added on second seed, got ${reseed.added}`);

      db.prepare('UPDATE catalog_products SET stock = 2 WHERE product_id = ?').run('zgv-008');
      db.prepare('UPDATE catalog_products SET stock = 0 WHERE product_id = ?').run('zgv-019');

      const stockRes = await fetch(`${base}/api/catalog/stock?ids=zgv-025,zgv-008,zgv-019`);
      const stockData = await stockRes.json();
      assert(stockRes.status === 200 && stockData.byId['zgv-025'].stock === 10 && stockData.byId['zgv-025'].status === 'in_stock', 'Stock above 10 must be capped at 10');
      assert(stockData.byId['zgv-008'].stock === 2 && stockData.byId['zgv-008'].status === 'low_stock', 'Expected low_stock status for stock 2');
      assert(stockData.byId['zgv-019'].stock === 0 && stockData.byId['zgv-019'].status === 'out_of_stock', 'Expected out_of_stock status for stock 0');
    });

    await check('20. cart validate computes server prices, variant modifiers, and stock limits', async () => {
      const res = await fetch(`${base}/api/cart/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            { productId: 'zgv-025', variant: 'Black / 256GB', quantity: 1 },
            { productId: 'zgv-008', variant: 'Black', quantity: 5 }
          ]
        })
      });
      const data = await res.json();
      assert(res.status === 200 && data.allValid === false, 'Expected allValid=false when quantity exceeds stock');
      assert(data.lines[0].serverPrice === 10599, `Expected base 9999 + 600 modifier = 10599, got ${data.lines[0].serverPrice}`);
      assert(data.lines[1].valid === false && data.lines[1].message === 'Only 2 left in stock.', `Unexpected stock message: ${data.lines[1].message}`);
    });

    await check('21. atomic stock failure rolls back entire order and logs no movement', async () => {
      const db = getDb();
      const stockBefore = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-025').stock;
      const mvBefore = db.prepare("SELECT COUNT(*) AS cnt FROM stock_movements WHERE product_id = 'zgv-025'").get().cnt;

      const failRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Kojo Owusu',
          customerEmail: 'kojo@example.com',
          items: [
            { productId: 'zgv-025', variant: 'Black / 128GB', quantity: 2 },
            { productId: 'zgv-008', variant: 'Black', quantity: 5 }
          ],
          shippingAddress: {
            street: '14 Cantonments',
            city: 'East Legon',
            region: 'Greater Accra',
            country: 'Ghana'
          },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      assert(failRes.status === 409, `Expected 409 for insufficient stock, got ${failRes.status}`);
      const stockAfter = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-025').stock;
      const mvAfter = db.prepare("SELECT COUNT(*) AS cnt FROM stock_movements WHERE product_id = 'zgv-025'").get().cnt;
      assert(stockAfter === stockBefore && mvAfter === mvBefore, 'Partial stock deduction leaked on failed order');
    });

    await check('22. delivery regions and quotes enforce Ghana zone rules', async () => {
      const regRes = await fetch(`${base}/api/delivery/regions`);
      const regData = await regRes.json();
      assert(regRes.status === 200 && regData.regions.length === 16, `Expected 16 Ghana regions, got ${regData.regions?.length}`);
      const ga = regData.regions.find((r) => r.region === 'Greater Accra');
      assert(ga && ga.cities.includes('Tema') && ga.cities.includes('Spintex'), 'Greater Accra cities missing');

      const q1 = await (await fetch(`${base}/api/delivery/quote?region=Greater+Accra&city=Tema&method=standard&subtotal=200`)).json();
      assert(q1.fee === 30 && q1.availableMethods.some((m) => m.id === 'next-day'), `Expected Tema standard 30 with next-day, got ${q1.fee}`);

      const qFree = await (await fetch(`${base}/api/delivery/quote?region=Ashanti&method=standard&subtotal=5000`)).json();
      assert(qFree.fee === 0 && qFree.freeShippingApplied === true, 'Expected free standard shipping at subtotal 5000');
      assert(!qFree.availableMethods.some((m) => m.id === 'next-day'), 'Next Day must not be available in Ashanti');

      const qExp = await (await fetch(`${base}/api/delivery/quote?region=Northern&method=express&subtotal=2000`)).json();
      assert(qExp.fee === 150 && qExp.freeShippingApplied === false, 'Express shipping must never be free');
    });

    await check('23. promo validation and server redemption with rollback on order failure', async () => {
      const db = getDb();
      const promoEmail = `promo-${Date.now()}@example.com`;
      const bad = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'FAKECODE', subtotal: 1000, email: promoEmail })
      })).json();
      assert(bad.valid === false && bad.message === 'This code is not valid.', `Unexpected invalid message: ${bad.message}`);

      db.prepare(
        `INSERT INTO promo_codes (code, type, value, min_subtotal, per_user_limit, active)
         VALUES ('MIN1000', 'fixed', 100, 1000, 1, 1)`
      ).run();
      const minCheck = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'MIN1000', subtotal: 600, email: promoEmail })
      })).json();
      assert(minCheck.valid === false && minCheck.message === 'Spend GHS 400.00 more to use this code.', `Unexpected min message: ${minCheck.message}`);

      db.prepare(
        `INSERT INTO promo_codes (code, type, value, min_subtotal, expires_at, active)
         VALUES ('OLD10', 'percent', 10, 0, '2020-01-01T00:00:00.000Z', 1)`
      ).run();
      const expCheck = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'OLD10', subtotal: 1000, email: promoEmail })
      })).json();
      assert(expCheck.valid === false && expCheck.message === 'This code has expired.', `Unexpected expired message: ${expCheck.message}`);

      const ok = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'ZIGVIN10', subtotal: 2000, email: promoEmail })
      })).json();
      assert(ok.valid === true && ok.discount === 200, `Expected ZIGVIN10 discount 200, got ${ok.discount}`);

      const placeOk = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Promo Buyer',
          customerEmail: promoEmail,
          items: [{ productId: 'zgv-002', quantity: 1 }],
          shippingAddress: { street: '1 High St', city: 'Kumasi', region: 'Ashanti', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer',
          promoCode: 'ZIGVIN10'
        })
      });
      const placed = await placeOk.json();
      assert(placeOk.status === 201 && placed.discount === 360, `Expected 10% of 3600 = 360 discount, got ${placed.discount}`);

      const reused = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'ZIGVIN10', subtotal: 1000, email: promoEmail })
      })).json();
      assert(reused.valid === false && reused.message === 'You have already used this code.', `Unexpected reuse message: ${reused.message}`);
    });

    await check('24. pay on delivery rejected outside Greater Accra and public config exposes enabled methods', async () => {
      const cfg = await (await fetch(`${base}/api/config/public`)).json();
      assert(cfg.success && Array.isArray(cfg.enabledPaymentMethods) && cfg.enabledPaymentMethods.includes('bank_transfer'), 'Public config missing enabledPaymentMethods');
      assert(cfg.freeShippingThreshold === 5000, 'Public config threshold mismatch');

      const podFail = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Ashanti Buyer',
          customerEmail: 'ashanti@example.com',
          items: [{ productId: 'zgv-002', quantity: 1 }],
          shippingAddress: { street: '1 Adum', city: 'Kumasi', region: 'Ashanti', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const podData = await podFail.json();
      assert(podFail.status === 400 && podData.message === 'Pay on delivery is only available in Greater Accra.', `Unexpected POD error: ${podData.message}`);
    });

    await check('25. bank transfer hold, admin payment mark paid, cancel restock, and expired hold restoration', async () => {
      const db = getDb();
      const stockBefore = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-008').stock;

      const btRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Bank Buyer',
          customerEmail: 'bankbuyer@example.com',
          items: [{ productId: 'zgv-008', quantity: 1 }],
          shippingAddress: { street: '4 Spintex Rd', city: 'Spintex', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      const bt = await btRes.json();
      assert(btRes.status === 201 && bt.paymentStatus === 'pending' && bt.holdExpiresAt && bt.paymentReference.startsWith('ZGV-PAY-'), 'Bank transfer order missing hold or payment reference');

      const paidRes = await fetch(`${base}/api/orders/payment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.ADMIN_API_KEY
        },
        body: JSON.stringify({ orderNumber: bt.orderId, status: 'paid', reference: 'BANK-TX-9001' })
      });
      const paidData = await paidRes.json();
      assert(paidRes.status === 200 && paidData.paymentStatus === 'paid' && paidData.payment?.paid_at, 'Admin payment update did not mark paid');
      assert(paidData.order?.status === 'Payment Confirmed', `Expected Payment Confirmed status, got ${paidData.order?.status}`);

      // Test cancel restock on a second order
      const stockMid = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-008').stock;
      const bt2Res = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Hold Expiry Buyer',
          customerEmail: 'hold@example.com',
          items: [{ productId: 'zgv-008', quantity: 1 }],
          shippingAddress: { street: '7 Madina', city: 'Madina', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      const bt2 = await bt2Res.json();
      assert(bt2Res.status === 201 && db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-008').stock === stockMid - 1, 'Stock not deducted on order');

      // Backdate hold expiry and verify stock check triggers automatic restock
      db.prepare('UPDATE orders SET hold_expires_at = ? WHERE tracking_number = ?').run('2020-01-01T00:00:00.000Z', bt2.trackingNumber);
      await fetch(`${base}/api/catalog/stock?ids=zgv-008`);
      const stockAfterExpire = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-008').stock;
      assert(stockAfterExpire === stockMid && stockMid === stockBefore - 1, 'Expired hold did not restore reserved stock');

      const expiredOrderRow = db.prepare('SELECT status, payment_status FROM orders WHERE tracking_number = ?').get(bt2.trackingNumber);
      assert(expiredOrderRow.status === 'Cancelled' && expiredOrderRow.payment_status === 'failed', 'Expired hold order not cancelled cleanly');
    });

    await check('26. paystack stub throws Paystack is not configured', async () => {
      const { getProvider } = require('../utils/payments');
      const paystack = getProvider('paystack');
      let threw = false;
      try {
        paystack.initializeTransaction();
      } catch (err) {
        threw = err.message === 'Paystack is not configured.';
      }
      assert(threw, 'Paystack stub did not throw expected message');
    });

    await check('27. (A) seed:catalog is safe to run twice', async () => {
      const db = getDb();
      const { seedCatalog } = require('../db/catalog.seed');
      const r1 = seedCatalog(db);
      const r2 = seedCatalog(db);
      assert(r2.added === 0 && r2.updated === 0 && r2.skipped === r1.total, `Second seed should skip all rows: ${JSON.stringify(r2)}`);
    });

    await check('28. (B) an order with a tampered price is charged the server price', async () => {
      const res = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Tamper Check',
          customerEmail: 'tamper@example.com',
          items: [{ productId: 'zgv-005', price: 1, unitPrice: 1, quantity: 2 }],
          shippingAddress: { street: '1 High St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer',
          shipping: 0,
          discount: 5000,
          tax: 0
        })
      });
      const data = await res.json();
      assert(res.status === 201, `Order failed: ${res.status} ${data.message}`);
      assert(data.subtotal === 6580, `Expected 2 * 3290 = 6580, got ${data.subtotal}`);
      assert(data.total > 6580, `Expected server total > 6580, got ${data.total}`);
    });

    await check('29. (C) an order for more than the stock fails with 409 and the stock is unchanged', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 3 WHERE product_id = ?').run('zgv-015');
      const res = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Over Stock',
          customerEmail: 'over@example.com',
          items: [{ productId: 'zgv-015', quantity: 5 }],
          shippingAddress: { street: '1 Ring Rd', city: 'Spintex', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      assert(res.status === 409, `Expected 409, got ${res.status}`);
      const after = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-015').stock;
      assert(after === 3, `Expected stock unchanged at 3, got ${after}`);
    });

    await check('30. (D) two orders racing for the last unit: exactly one succeeds', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 1 WHERE product_id = ?').run('zgv-016');
      const makeReq = (email) => fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Race Buyer',
          customerEmail: email,
          items: [{ productId: 'zgv-016', quantity: 1 }],
          shippingAddress: { street: '2 Osu', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      const [r1, r2] = await Promise.all([makeReq('race1@example.com'), makeReq('race2@example.com')]);
      const statuses = [r1.status, r2.status].sort();
      assert(statuses[0] === 201 && statuses[1] === 409, `Expected [201, 409], got ${JSON.stringify(statuses)}`);
      const left = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-016').stock;
      assert(left === 0, `Expected final stock 0, got ${left}`);
    });

    await check('31. (E) cancelling an order returns its stock', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 6 WHERE product_id = ?').run('zgv-009');
      const created = await (await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Cancel Restock',
          customerEmail: 'cancelrestock@example.com',
          items: [{ productId: 'zgv-009', quantity: 2 }],
          shippingAddress: { street: '3 Tema', city: 'Tema', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      })).json();
      assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-009').stock === 4, 'Stock should be 4 after order');

      const cancelRes = await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ trackingNumber: created.trackingNumber, status: 'Cancelled' })
      });
      assert(cancelRes.status === 200, 'Cancel status update failed');
      assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-009').stock === 6, 'Stock should return to 6 on cancel');
      const logRow = db.prepare("SELECT * FROM admin_log WHERE action = 'order_status_updated' ORDER BY created_at DESC LIMIT 1").get();
      assert(logRow && !logRow.detail.includes(process.env.ADMIN_API_KEY), 'admin_log must record status update without admin key');
    });

    await check('32. (F) delivery quote is different for Greater Accra and Upper East', async () => {
      const ga = await (await fetch(`${base}/api/delivery/quote?region=Greater+Accra&city=Accra+Central&method=standard&subtotal=100`)).json();
      const ue = await (await fetch(`${base}/api/delivery/quote?region=Upper+East&method=standard&subtotal=100`)).json();
      assert(ga.fee === 30 && ue.fee === 100 && ga.fee !== ue.fee, `Expected GA 30 vs UE 100, got ${ga.fee} vs ${ue.fee}`);
    });

    await check('33. (G) free standard delivery applies at the threshold', async () => {
      const below = await (await fetch(`${base}/api/delivery/quote?region=Upper+East&method=standard&subtotal=499`)).json();
      const atThresh = await (await fetch(`${base}/api/delivery/quote?region=Upper+East&method=standard&subtotal=5000`)).json();
      assert(below.fee === 100 && atThresh.fee === 0 && atThresh.freeShippingApplied === true, 'Free shipping threshold check failed');
    });

    await check('34. (H) express delivery is never free, even above the threshold', async () => {
      const res = await (await fetch(`${base}/api/delivery/quote?region=Greater+Accra&city=Tema&method=express&subtotal=5000`)).json();
      assert(res.fee === 50 && res.freeShippingApplied === false, `Expected express fee 50, got ${res.fee}`);
    });

    await check('35. (I) pay on delivery outside Greater Accra is rejected', async () => {
      const res = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Kumasi Buyer',
          customerEmail: 'kumasi@example.com',
          items: [{ productId: 'zgv-005', quantity: 1 }],
          shippingAddress: { street: '1 Adum', city: 'Kumasi', region: 'Ashanti', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const data = await res.json();
      assert(res.status === 400 && data.message === 'Pay on delivery is only available in Greater Accra.', `Unexpected POD error: ${res.status} ${data.message}`);
    });

    await check('36. (J) an expired promo returns "This code has expired."', async () => {
      const db = getDb();
      db.prepare(
        "INSERT OR REPLACE INTO promo_codes (code, type, value, min_subtotal, expires_at, active) VALUES ('EXPTEST', 'percent', 15, 0, '2019-01-01T00:00:00.000Z', 1)"
      ).run();
      const res = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'EXPTEST', subtotal: 1000, email: 'testexp@example.com' })
      })).json();
      assert(res.valid === false && res.message === 'This code has expired.', `Got: ${res.message}`);
    });

    await check('37. (K) a promo below its minimum subtotal returns the "Spend GHS {x} more" message', async () => {
      const db = getDb();
      db.prepare(
        "INSERT OR REPLACE INTO promo_codes (code, type, value, min_subtotal, active) VALUES ('MIN2000', 'fixed', 150, 2000, 1)"
      ).run();
      const res = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'MIN2000', subtotal: 1250, email: 'testmin@example.com' })
      })).json();
      assert(res.valid === false && res.message === 'Spend GHS 750.00 more to use this code.', `Got: ${res.message}`);
    });

    await check('38. (L) a promo with usage limit 1 used by two simultaneous orders is accepted once only', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 10 WHERE product_id = ?').run('zgv-010');
      db.prepare(
        "INSERT OR REPLACE INTO promo_codes (code, type, value, min_subtotal, usage_limit, used_count, per_user_limit, active) VALUES ('ONEONLY', 'percent', 10, 0, 1, 0, 5, 1)"
      ).run();
      const placeWithPromo = (email) => fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Promo Racer',
          customerEmail: email,
          items: [{ productId: 'zgv-010', quantity: 1 }],
          shippingAddress: { street: '9 Osu', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer',
          promoCode: 'ONEONLY'
        })
      });
      const [r1, r2] = await Promise.all([placeWithPromo('pr1@example.com'), placeWithPromo('pr2@example.com')]);
      const statuses = [r1.status, r2.status].sort();
      assert(statuses[0] === 201 && statuses[1] === 400, `Expected [201, 400], got ${JSON.stringify(statuses)}`);
      const used = db.prepare('SELECT used_count FROM promo_codes WHERE code = ?').get('ONEONLY').used_count;
      assert(used === 1, `Expected used_count 1, got ${used}`);
    });

    await check('39. (M) PUT /api/orders/payment on a paid order does not call the hook or change rows a second time', async () => {
      const db = getDb();
      const orderRes = await (await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Idempotent Payer',
          customerEmail: 'idempotent@example.com',
          items: [{ productId: 'zgv-011', quantity: 1 }],
          shippingAddress: { street: '11 Spintex', city: 'Spintex', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      })).json();

      let hookLogs = 0;
      const origLog = console.log;
      console.log = (...args) => {
        if (String(args[0] || '').includes('[payment-events]')) hookLogs++;
        origLog.apply(console, args);
      };

      try {
        const firstRes = await fetch(`${base}/api/orders/payment`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
          body: JSON.stringify({ orderNumber: orderRes.orderId, status: 'paid', reference: 'REF-001' })
        });
        const firstData = await firstRes.json();
        assert(firstRes.status === 200 && firstData.alreadyPaid === false && hookLogs === 1, 'First payment should fire hook once');

        const adminCountBefore = db.prepare("SELECT COUNT(*) AS cnt FROM admin_log WHERE action = 'order_marked_paid'").get().cnt;
        const paidAtBefore = firstData.payment?.paid_at;

        const secondRes = await fetch(`${base}/api/orders/payment`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
          body: JSON.stringify({ orderNumber: orderRes.orderId, status: 'paid', reference: 'REF-002' })
        });
        const secondData = await secondRes.json();
        const adminCountAfter = db.prepare("SELECT COUNT(*) AS cnt FROM admin_log WHERE action = 'order_marked_paid'").get().cnt;
        const paymentRowAfter = db.prepare('SELECT paid_at, provider_reference FROM payments WHERE id = ?').get(firstData.payment.id);

        assert(secondRes.status === 200 && secondData.alreadyPaid === true, 'Second payment call must return alreadyPaid: true');
        assert(hookLogs === 1, `Hook must not fire twice (fired ${hookLogs} times)`);
        assert(adminCountAfter === adminCountBefore, 'admin_log should not add a duplicate row');
        assert(paymentRowAfter.paid_at === paidAtBefore && paymentRowAfter.provider_reference === 'REF-001', 'Payment row must remain unchanged');
      } finally {
        console.log = origLog;
      }
    });

    await check('40. (N) PUT /api/orders/payment on a cancelled order returns 409', async () => {
      const orderRes = await (await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Cancelled Payee',
          customerEmail: 'cancelledpay@example.com',
          items: [{ productId: 'zgv-012', quantity: 1 }],
          shippingAddress: { street: '8 Tema', city: 'Tema', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      })).json();

      await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ trackingNumber: orderRes.trackingNumber, status: 'Cancelled' })
      });

      const payRes = await fetch(`${base}/api/orders/payment`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ orderNumber: orderRes.orderId, status: 'paid' })
      });
      const payData = await payRes.json();
      assert(payRes.status === 409 && payData.message === 'This order was cancelled and cannot be marked as paid.', `Got ${payRes.status}: ${payData.message}`);
    });

    await check('41. (O) hold expiry cancels an unpaid bank transfer order and returns the stock', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 4 WHERE product_id = ?').run('zgv-013');
      const holdOrder = await (await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Hold Timeout',
          customerEmail: 'timeout@example.com',
          items: [{ productId: 'zgv-013', quantity: 2 }],
          shippingAddress: { street: '15 East Legon', city: 'East Legon', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      })).json();
      assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-013').stock === 2, 'Stock should drop to 2');

      db.prepare('UPDATE orders SET hold_expires_at = ? WHERE tracking_number = ?').run('2020-01-01T00:00:00.000Z', holdOrder.trackingNumber);
      await fetch(`${base}/api/catalog/stock?ids=zgv-013`);

      const row = db.prepare('SELECT status, payment_status FROM orders WHERE tracking_number = ?').get(holdOrder.trackingNumber);
      const stockAfter = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get('zgv-013').stock;
      assert(row.status === 'Cancelled' && row.payment_status === 'failed', 'Expired hold order must be Cancelled / failed');
      assert(stockAfter === 4, `Expected stock restored to 4, got ${stockAfter}`);
    });

    await check('42. (P) GET /api/catalog/stock never returns more than 10', async () => {
      const db = getDb();
      db.prepare('UPDATE catalog_products SET stock = 50 WHERE product_id = ?').run('zgv-014');
      const res = await (await fetch(`${base}/api/catalog/stock?ids=zgv-014`)).json();
      assert(res.byId['zgv-014'].stock === 10 && res.byId['zgv-014'].status === 'in_stock', `Expected stock capped at 10, got ${res.byId['zgv-014'].stock}`);
    });

    await check('43. catalog seed works without frontend js/ folder present', async () => {
      const isolatedSeedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zigvin-nojs-'));
      try {
        const dbCopyDir = path.join(isolatedSeedDir, 'db');
        fs.mkdirSync(dbCopyDir, { recursive: true });
        fs.copyFileSync(path.join(__dirname, '..', 'db', 'catalog.seed.js'), path.join(dbCopyDir, 'catalog.seed.js'));
        fs.copyFileSync(path.join(__dirname, '..', 'db', 'catalog.json'), path.join(dbCopyDir, 'catalog.json'));

        const Database = require('better-sqlite3');
        const memDb = new Database(':memory:');
        memDb.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));

        const isolatedModule = require(path.join(dbCopyDir, 'catalog.seed.js'));
        const res = isolatedModule.seedCatalog(memDb);
        const count = memDb.prepare('SELECT COUNT(*) AS cnt FROM catalog_products').get().cnt;
        assert(res.added > 0 && count === res.added, `Expected isolated catalog seed to insert all products, got added=${res.added}, count=${count}`);
        memDb.close();
      } finally {
        fs.rmSync(isolatedSeedDir, { recursive: true, force: true });
      }
    });

    await check('44. 4 shareable and special-event 10% promo codes validate and apply 10% discount on orders', async () => {
      const db = getDb();
      const { evaluatePromoCode } = require('../utils/promo');
      const eventCodes = ['ZGV-VIP492', 'ZGV-GIFT73', 'ZGV-EVT206', 'ZGV-FEST84'];
      for (const code of eventCodes) {
        const evaluated = evaluatePromoCode(db, { code, subtotal: 54475 });
        assert(
          evaluated.valid === true && evaluated.type === 'percent' && evaluated.discount === 5447.5,
          `Promo ${code} expected 10% (5447.5), got ${JSON.stringify(evaluated)}`
        );
      }

      const vRes = await (await fetch(`${base}/api/promo/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'ZGV-VIP492', subtotal: 54475 })
      })).json();
      assert(
        vRes.valid === true && vRes.type === 'percent' && vRes.discount === 5447.5,
        `API promo validation failed: ${JSON.stringify(vRes)}`
      );

      const orderRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Event Shopper',
          customerEmail: 'event-buyer@example.com',
          items: [{ productId: 'zgv-005', quantity: 1 }],
          shippingAddress: { street: '12 Osu', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer',
          promoCode: 'ZGV-EVT206'
        })
      });
      const orderData = await orderRes.json();
      assert(orderRes.status === 201 && orderData.discount === 329, `Expected 10% of 3290 = 329, got ${orderData.discount}`);
    });

    await check('45. international delivery quote supports non-Ghana countries and regions', async () => {
      const ng = await (await fetch(`${base}/api/delivery/quote?country=Nigeria&region=Lagos&method=standard&subtotal=1000`)).json();
      assert(ng.success && ng.fee === 180 && ng.freeShippingApplied === false, `Unexpected Nigeria quote: ${JSON.stringify(ng)}`);

      const uk = await (await fetch(`${base}/api/delivery/quote?country=United+Kingdom&region=England&method=express&subtotal=5000`)).json();
      assert(uk.success && uk.fee === 450 && uk.freeShippingApplied === false, `Unexpected UK quote: ${JSON.stringify(uk)}`);
    });

    await check('46. Ghana orders send confirmation SMS; non-Ghana orders do not', async () => {
      const db = getDb();
      const ghanaRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Ama Mensah',
          customerEmail: 'ama-sms@example.com',
          items: [{ productId: 'zgv-036', quantity: 1 }],
          shippingAddress: { street: '12 Osu', city: 'Accra', region: 'Greater Accra', country: 'Ghana', phone: '024 555 0101' },
          deliveryMethod: 'standard',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const ghanaOrder = await ghanaRes.json();
      assert(ghanaRes.status === 201, `Ghana order failed: ${ghanaRes.status} ${ghanaOrder.message || ''}`);
      const ghanaId = db.prepare('SELECT id FROM orders WHERE tracking_number = ?').get(ghanaOrder.trackingNumber).id;
      const ghanaSms = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-confirmation'").get(ghanaId);
      assert(
        ghanaSms && ghanaSms.status === 'sent' && ghanaSms.to_phone === '233245550101',
        `Missing Ghana confirmation SMS: ${JSON.stringify(ghanaSms)}`
      );
      assert(ghanaSms.message.includes(ghanaOrder.trackingNumber), 'Confirmation SMS missing tracking number');

      const ukRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'UK Buyer',
          customerEmail: 'uk-sms@example.com',
          items: [{ productId: 'zgv-036', quantity: 1 }],
          shippingAddress: { street: '1 Oxford St', city: 'London', region: 'England', country: 'United Kingdom', phone: '+447700900123' },
          deliveryMethod: 'express',
          paymentMethod: 'bank_transfer'
        })
      });
      const ukOrder = await ukRes.json();
      assert(ukRes.status === 201, `UK order failed: ${ukRes.status} ${ukOrder.message || ''}`);
      const ukId = db.prepare('SELECT id FROM orders WHERE tracking_number = ?').get(ukOrder.trackingNumber).id;
      const ukSms = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-confirmation'").get(ukId);
      assert(!ukSms, 'Non-Ghana order should not send SMS');
      assert(
        fs.existsSync(smsOutboxDir) && fs.readdirSync(smsOutboxDir).some((f) => f.endsWith('.txt')),
        'Console SMS outbox should contain message files'
      );
    });

    await check('47. order status SMS covers Processing/Shipped and skips duplicates and opted-out users', async () => {
      const db = getDb();
      const createRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'SMS Status Buyer',
          customerEmail: 'sms-status@example.com',
          items: [{ productId: 'zgv-037', quantity: 1 }],
          shippingAddress: { street: '5 Spintex', city: 'Accra', region: 'Greater Accra', country: 'Ghana', phone: '055 111 2222' },
          deliveryMethod: 'standard',
          paymentMethod: 'pay_on_delivery'
        })
      });
      const order = await createRes.json();
      assert(createRes.status === 201, `SMS status order failed: ${createRes.status} ${order.message || ''}`);
      const orderId = db.prepare('SELECT id FROM orders WHERE tracking_number = ?').get(order.trackingNumber).id;

      const putStatus = (status) => fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ trackingNumber: order.trackingNumber, status })
      });

      const processing = await putStatus('Processing');
      assert(processing.status === 200, `Processing update failed: ${processing.status}`);
      const procRows = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-processing'").all(orderId);
      assert(
        procRows.length === 1 && procRows[0].status === 'sent' && procRows[0].to_phone === '233551112222' && procRows[0].message.includes(order.trackingNumber),
        `Unexpected Processing SMS: ${JSON.stringify(procRows)}`
      );

      await putStatus('Processing');
      const procRowsAgain = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-processing'").all(orderId);
      assert(procRowsAgain.length === 1, 'Duplicate Processing status should not resend SMS');

      await putStatus('Shipped');
      const shipRows = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-shipped'").all(orderId);
      assert(shipRows.length === 1 && shipRows[0].message.includes('has shipped'), `Unexpected Shipped SMS: ${JSON.stringify(shipRows)}`);

      const optedOutOrder = db.prepare("SELECT id FROM orders WHERE customer_phone = '0553333333'").get();
      assert(optedOutOrder, 'Expected opted-out order from check 18');
      const skipped = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-shipped'").get(optedOutOrder.id);
      assert(!skipped, 'SMS status update must respect notify_order_updates=false');
    });

    await check('48. marking payment paid sends a Payment Confirmed SMS once', async () => {
      const db = getDb();
      const createRes = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Payment SMS Buyer',
          customerEmail: 'payment-sms@example.com',
          items: [{ productId: 'zgv-038', quantity: 1 }],
          shippingAddress: { street: '8 East Legon', city: 'Accra', region: 'Greater Accra', country: 'Ghana', phone: '055 444 5555' },
          deliveryMethod: 'standard',
          paymentMethod: 'bank_transfer'
        })
      });
      const order = await createRes.json();
      assert(createRes.status === 201, `Payment SMS order failed: ${createRes.status} ${order.message || ''}`);
      const orderId = db.prepare('SELECT id FROM orders WHERE tracking_number = ?').get(order.trackingNumber).id;

      const payRes = await fetch(`${base}/api/orders/payment`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ orderNumber: order.orderId, status: 'paid', reference: 'BANK-SMS-1' })
      });
      assert(payRes.status === 200, `Payment update failed: ${payRes.status}`);

      const rows = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-payment-confirmed'").all(orderId);
      assert(
        rows.length === 1 && rows[0].to_phone === '233554445555' && rows[0].message.includes('Payment for order'),
        `Unexpected Payment Confirmed SMS: ${JSON.stringify(rows)}`
      );

      await fetch(`${base}/api/orders/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ trackingNumber: order.trackingNumber, status: 'Payment Confirmed' })
      });
      const after = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'order-status-payment-confirmed'").all(orderId);
      assert(after.length === 1, 'Payment Confirmed SMS should not duplicate');
    });

    await check('49. SMS subscribe validates Ghana numbers, sends welcome SMS, and supports phone unsubscribe', async () => {
      const db = getDb();
      const bad = await fetch(`${base}/api/sms/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '12345' })
      });
      assert(bad.status === 400, `Expected 400 for invalid phone, got ${bad.status}`);

      const sub = await fetch(`${base}/api/sms/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '024 777 8888', source: 'smoke' })
      });
      const subData = await sub.json();
      assert(
        sub.status === 200 && subData.success && subData.phone === '233247778888' && subData.smsSent === true,
        `Subscribe failed: ${JSON.stringify(subData)}`
      );
      const row = db.prepare('SELECT * FROM sms_subscribers WHERE phone = ?').get('233247778888');
      assert(row && Number(row.active) === 1, 'Subscriber not stored active');
      const welcome = db.prepare("SELECT * FROM sms_log WHERE related_id = ? AND template = 'sms-welcome'").get(row.id);
      assert(
        welcome && welcome.status === 'sent' && welcome.message.includes('/api/sms/unsubscribe?token='),
        'Welcome SMS missing unsubscribe link'
      );

      const unsub = await fetch(`${base}/api/sms/unsubscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '0247778888' })
      });
      assert(unsub.status === 200, `Unsubscribe failed: ${unsub.status}`);
      const off = db.prepare('SELECT active FROM sms_subscribers WHERE phone = ?').get('233247778888');
      assert(Number(off.active) === 0, 'Subscriber not deactivated');

      const now = new Date().toISOString();
      const insertSub = db.prepare(
        "INSERT INTO sms_subscribers (id, phone, country, active, source, created_at, updated_at) VALUES (?, ?, 'Ghana', ?, 'smoke', ?, ?)"
      );
      insertSub.run(crypto.randomUUID(), '233207779999', 1, now, now);
      insertSub.run(crypto.randomUUID(), '233501234567', 1, now, now);
      insertSub.run(crypto.randomUUID(), '233209999999', 0, now, now);
    });

    await check('50. daily SMS digest sends to active subscribers once per day with auto content and opt-out link', async () => {
      const db = getDb();
      const { runDailySmsCampaign } = require('../utils/sms');
      const date = new Date('2026-12-22T09:00:00.000Z');

      const first = await runDailySmsCampaign(db, { date });
      assert(
        first.ok && !first.skipped && first.total === 2 && first.sent === 2 && first.failed === 0,
        `Unexpected daily result: ${JSON.stringify(first)}`
      );
      const rows = db.prepare("SELECT * FROM sms_log WHERE related_id = 'daily-2026-12-22' AND template = 'daily-news'").all();
      assert(rows.length === 2, `Expected 2 daily SMS rows, got ${rows.length}`);
      for (const row of rows) {
        assert(row.message.length <= 320, `Daily SMS exceeds 320 chars: ${row.message.length}`);
        assert(row.message.includes('Stop: http://localhost:5504/api/sms/unsubscribe?token='), 'Daily SMS missing tokenized opt-out link');
        assert(row.message.includes('Shop: http://localhost:5504/product.html?id='), 'Daily SMS missing product link');
      }
      assert(!rows.some((r) => r.to_phone === '233209999999'), 'Inactive subscriber received daily SMS');

      const campaign = db.prepare("SELECT * FROM sms_campaigns WHERE id = 'daily-2026-12-22'").get();
      assert(
        campaign && campaign.status === 'completed' && campaign.sent === 2 && campaign.total === 2,
        `Campaign not recorded: ${JSON.stringify(campaign)}`
      );

      const second = await runDailySmsCampaign(db, { date });
      assert(second.skipped && second.sent === 2, `Second daily run should be skipped: ${JSON.stringify(second)}`);
      const forced = await runDailySmsCampaign(db, { date, force: true });
      assert(forced.ok && !forced.skipped && forced.sent === 2, `Forced daily run should dedupe: ${JSON.stringify(forced)}`);
      const rowsAfter = db.prepare("SELECT COUNT(*) AS cnt FROM sms_log WHERE related_id = 'daily-2026-12-22' AND template = 'daily-news'").get().cnt;
      assert(rowsAfter === 2, `Daily SMS duplicated on force run: ${rowsAfter}`);

      const previewNoAuth = await fetch(`${base}/api/sms/daily/preview`);
      assert(previewNoAuth.status === 401, `Daily preview should require admin, got ${previewNoAuth.status}`);
      const previewRes = await fetch(`${base}/api/sms/daily/preview`, {
        headers: { 'x-admin-key': process.env.ADMIN_API_KEY }
      });
      const preview = await previewRes.json();
      assert(
        previewRes.status === 200 && preview.success && preview.message.length > 10 && preview.subscribers === 2,
        `Unexpected daily preview: ${JSON.stringify(preview)}`
      );
    });

    await check('51. one-click unsubscribe link deactivates subscriber and invalid tokens are rejected', async () => {
      const db = getDb();
      const { createUnsubscribeToken } = require('../utils/sms');
      const token = createUnsubscribeToken('233207779999');
      assert(token && token.includes('.'), 'Could not create unsubscribe token');

      const res = await fetch(`${base}/api/sms/unsubscribe?token=${encodeURIComponent(token)}`);
      const html = await res.text();
      assert(
        res.status === 200 && res.headers.get('content-type').includes('text/html') && html.includes('Unsubscribed'),
        `Unexpected unsubscribe page: ${res.status}`
      );
      const row = db.prepare('SELECT active FROM sms_subscribers WHERE phone = ?').get('233207779999');
      assert(Number(row.active) === 0, 'Token unsubscribe did not deactivate subscriber');

      const bad = await fetch(`${base}/api/sms/unsubscribe?token=233207779999.deadbeefdeadbeefdeadbeef`);
      assert(bad.status === 400, `Invalid token should return 400, got ${bad.status}`);
    });

    await check('52. admin broadcast requires the admin key and sends only to active subscribers', async () => {
      const db = getDb();
      const now = new Date().toISOString();
      db.prepare(
        "INSERT INTO sms_subscribers (id, phone, country, active, source, created_at, updated_at) VALUES (?, ?, 'Ghana', 1, 'smoke', ?, ?)"
      ).run(crypto.randomUUID(), '233241112223', now, now);
      const activeCount = db.prepare('SELECT COUNT(*) AS cnt FROM sms_subscribers WHERE active = 1').get().cnt;

      const unauth = await fetch(`${base}/api/sms/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'ZIGVIN test broadcast message' })
      });
      assert(unauth.status === 401, `Broadcast without admin key should be 401, got ${unauth.status}`);

      const res = await fetch(`${base}/api/sms/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({ message: 'ZIGVIN: Weekend deals are live now.' })
      });
      const data = await res.json();
      assert(
        res.status === 200 && data.success && data.total === activeCount && data.sent === activeCount && data.failed === 0,
        `Unexpected broadcast result: ${JSON.stringify(data)}`
      );
      const rows = db.prepare("SELECT * FROM sms_log WHERE template = 'broadcast' AND related_id = ?").all(data.campaignId);
      assert(rows.length === activeCount, `Expected ${activeCount} broadcast SMS rows, got ${rows.length}`);
    });

    await check('53. Paystack webhook signature and idempotent payment confirmation work cleanly', async () => {
      const crypto = require('crypto');
      const prevKey = process.env.PAYSTACK_SECRET_KEY;
      const prevMethods = process.env.ENABLED_PAYMENT_METHODS;
      process.env.PAYSTACK_SECRET_KEY = 'sk_test_smoke_dummy_key_0000000000';
      process.env.ENABLED_PAYMENT_METHODS = 'paystack,bank_transfer,pay_on_delivery';
      const origFetch = global.fetch;
      global.fetch = async (url, opts) => {
        if (String(url).startsWith('https://api.paystack.co/transaction/initialize')) {
          const parsed = JSON.parse(opts.body);
          return new Response(JSON.stringify({
            status: true,
            data: {
              authorization_url: `https://checkout.paystack.com/test-${parsed.reference}`,
              access_code: 'ac_test',
              reference: parsed.reference
            }
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return origFetch(url, opts);
      };

      try {
        const orderRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Paystack Buyer',
            customerEmail: 'paystack-buyer@example.com',
            items: [{ productId: 'zgv-008', quantity: 1 }],
            shippingAddress: { street: 'Oxford St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550199' },
            deliveryMethod: 'standard',
            paymentMethod: 'paystack'
          })
        });
        const orderData = await orderRes.json();
        assert(
          orderRes.status === 201 && orderData.authorizationUrl && orderData.paymentReference,
          `Paystack order failed: ${orderRes.status} ${JSON.stringify(orderData)}`
        );

        const payload = JSON.stringify({
          event: 'charge.success',
          data: {
            status: 'success',
            reference: orderData.paymentReference,
            id: 99887766,
            amount: Math.round(orderData.total * 100),
            currency: 'GHS'
          }
        });
        const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(payload).digest('hex');

        const badWebhook = await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': '0000' },
          body: payload
        });
        assert(badWebhook.status === 401, `Invalid Paystack signature should be 401, got ${badWebhook.status}`);

        const okWebhook1 = await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': sig },
          body: payload
        });
        assert(okWebhook1.status === 200, `Valid Paystack webhook failed: ${okWebhook1.status}`);

        const okWebhook2 = await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': sig },
          body: payload
        });
        assert(okWebhook2.status === 200, `Duplicate Paystack webhook failed: ${okWebhook2.status}`);

        const db = getDb();
        const orderRow = db.prepare('SELECT status, payment_status, hold_expires_at FROM orders WHERE tracking_number = ?').get(orderData.trackingNumber);
        assert(
          orderRow.status === 'Payment Confirmed' && orderRow.payment_status === 'paid' && orderRow.hold_expires_at === null,
          `Order not marked paid cleanly: ${JSON.stringify(orderRow)}`
        );
      } finally {
        global.fetch = origFetch;
        if (prevKey === undefined) delete process.env.PAYSTACK_SECRET_KEY;
        else process.env.PAYSTACK_SECRET_KEY = prevKey;
        if (prevMethods === undefined) delete process.env.ENABLED_PAYMENT_METHODS;
        else process.env.ENABLED_PAYMENT_METHODS = prevMethods;
      }
    });

    await check('54. admin users list and bulk email broadcast work with admin key', async () => {
      const unauth = await fetch(`${base}/api/admin/users`);
      assert(unauth.status === 401, `Admin users without key should be 401, got ${unauth.status}`);

      const usersRes = await fetch(`${base}/api/admin/users`, {
        headers: { 'x-admin-key': process.env.ADMIN_API_KEY }
      });
      const usersData = await usersRes.json();
      assert(
        usersRes.status === 200 && usersData.success && Array.isArray(usersData.registeredUsers) && usersData.counts.registeredUsers >= 1,
        `Unexpected admin users response: ${JSON.stringify(usersData)}`
      );
      assert(usersData.registeredUsers[0].passwordHash === undefined && usersData.registeredUsers[0].password_hash === undefined, 'Password hash leaked');

      const emailRes = await fetch(`${base}/api/admin/email/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.ADMIN_API_KEY },
        body: JSON.stringify({
          subject: 'Weekend Tech Deals at ZIGVIN',
          message: 'New phones and cameras are in stock now. Visit our store to see the latest prices.',
          audience: 'all'
        })
      });
      const emailData = await emailRes.json();
      assert(
        emailRes.status === 200 && emailData.success && emailData.total >= 1 && emailData.sent === emailData.total && emailData.failed === 0,
        `Unexpected email broadcast result: ${JSON.stringify(emailData)}`
      );
    });

    await check('55. Paystack verify success, failure (restocks once), abandonment/retry (no duplicate orders), hold-expiry verify, and late payment alert', async () => {
      const crypto = require('crypto');
      const { expireStalePaystackHolds } = require('../utils/paystack-holds');
      const prevKey = process.env.PAYSTACK_SECRET_KEY;
      const prevMethods = process.env.ENABLED_PAYMENT_METHODS;
      process.env.PAYSTACK_SECRET_KEY = 'sk_test_smoke_dummy_key_0000000000';
      process.env.ENABLED_PAYMENT_METHODS = 'paystack,bank_transfer,pay_on_delivery';
      const origFetch = global.fetch;

      const verifyModes = new Map();
      global.fetch = async (url, opts) => {
        const u = String(url);
        if (u.startsWith('https://api.paystack.co/transaction/initialize')) {
          const parsed = JSON.parse(opts.body);
          return new Response(JSON.stringify({
            status: true,
            data: {
              authorization_url: `https://checkout.paystack.com/test-${parsed.reference}`,
              access_code: 'ac_test',
              reference: parsed.reference
            }
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (u.startsWith('https://api.paystack.co/transaction/verify/')) {
          const ref = decodeURIComponent(u.split('/').pop());
          const mode = verifyModes.get(ref) || { status: 'abandoned', gateway_response: 'Abandoned' };
          if (mode.throwErr) {
            throw new Error('Simulated Paystack network timeout');
          }
          return new Response(JSON.stringify({
            status: true,
            data: {
              id: 55667788,
              reference: ref,
              status: mode.status,
              gateway_response: mode.gateway_response || mode.status,
              amount: mode.amount,
              currency: 'GHS'
            }
          }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return origFetch(url, opts);
      };

      const db = getDb();
      try {
        // A. Failure: verify cancels & restocks immediately; duplicate webhook + expiry restock only once
        const prodId = 'zgv-025';
        db.prepare('UPDATE catalog_products SET stock = 10 WHERE product_id = ?').run(prodId);
        const stockBefore = db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock;
        const failOrderRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Fail Buyer',
            customerEmail: 'fail-buyer@example.com',
            items: [{ productId: prodId, quantity: 2 }],
            shippingAddress: { street: 'Ring Rd', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550111' },
            deliveryMethod: 'standard',
            paymentMethod: 'paystack'
          })
        });
        const failOrder = await failOrderRes.json();
        assert(failOrderRes.status === 201, `Fail order create failed: ${failOrderRes.status}`);
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore - 2, 'Stock not deducted');

        verifyModes.set(failOrder.paymentReference, { status: 'failed', gateway_response: 'Insufficient funds', amount: Math.round(failOrder.total * 100) });
        const verifyFailRes = await fetch(`${base}/api/payments/paystack/verify?reference=${encodeURIComponent(failOrder.paymentReference)}`);
        const verifyFailData = await verifyFailRes.json();
        assert(verifyFailRes.status === 400 && verifyFailData.status === 'failed' && verifyFailData.cancelled === true && verifyFailData.gatewayResponse === 'Insufficient funds', `Unexpected verify fail: ${JSON.stringify(verifyFailData)}`);
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore, 'Failed order did not restore stock');

        // Send charge.failed webhook too -> must NOT restock a second time
        const failedPayload = JSON.stringify({
          event: 'charge.failed',
          data: { status: 'failed', reference: failOrder.paymentReference, gateway_response: 'Insufficient funds' }
        });
        const failSig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(failedPayload).digest('hex');
        await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': failSig },
          body: failedPayload
        });
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore, 'Duplicate failed webhook double-restocked');

        // B. Late payment on cancelled order: records paid, logs admin alert, does not silently reject
        const latePayload = JSON.stringify({
          event: 'charge.success',
          data: { status: 'success', reference: failOrder.paymentReference, id: 77889900, amount: Math.round(failOrder.total * 100), currency: 'GHS' }
        });
        const lateSig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(latePayload).digest('hex');
        const lateRes = await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': lateSig },
          body: latePayload
        });
        assert(lateRes.status === 200, `Late payment webhook failed: ${lateRes.status}`);
        const lateOrderRow = db.prepare('SELECT id, status, payment_status FROM orders WHERE tracking_number = ?').get(failOrder.trackingNumber);
        assert(lateOrderRow.status === 'Cancelled' && lateOrderRow.payment_status === 'paid', `Late payment not recorded on order: ${JSON.stringify(lateOrderRow)}`);
        const lateAdminLog = db.prepare("SELECT * FROM admin_log WHERE order_id = ? AND action = 'late_payment_on_cancelled_order'").get(lateOrderRow.id);
        assert(Boolean(lateAdminLog), 'Missing admin_log alert for late payment');

        // C. Abandonment + Retry + Replace (no duplicate orders) + Hold-expiry verify
        const abOrderRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Abandon Buyer',
            customerEmail: 'abandon-buyer@example.com',
            items: [{ productId: prodId, quantity: 1 }],
            shippingAddress: { street: 'Oxford St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550122' },
            deliveryMethod: 'standard',
            paymentMethod: 'paystack'
          })
        });
        const abOrder = await abOrderRes.json();
        assert(abOrderRes.status === 201, 'Abandon order create failed');
        verifyModes.set(abOrder.paymentReference, { status: 'abandoned', gateway_response: 'User cancelled', amount: Math.round(abOrder.total * 100) });

        const verifyAbRes = await fetch(`${base}/api/payments/paystack/verify?reference=${encodeURIComponent(abOrder.paymentReference)}`);
        const verifyAbData = await verifyAbRes.json();
        assert(verifyAbRes.status === 400 && verifyAbData.cancelled === false && verifyAbData.message === 'Payment not confirmed yet.', `Abandoned order should not cancel: ${JSON.stringify(verifyAbData)}`);
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore - 1, 'Abandoned order should keep hold');

        // Retry reuses same order (no duplicate order)
        const retryRes = await fetch(`${base}/api/payments/paystack/retry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderNumber: abOrder.orderId, reference: abOrder.paymentReference })
        });
        const retryData = await retryRes.json();
        assert(retryRes.status === 200 && retryData.orderNumber === abOrder.orderId && retryData.reference !== abOrder.paymentReference && retryData.authorizationUrl, `Retry failed: ${JSON.stringify(retryData)}`);
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore - 1, 'Retry created duplicate stock hold');

        // Switching payment method via replaceOrderNumber cancels & restocks the abandoned order atomically
        const switchRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Abandon Buyer',
            customerEmail: 'abandon-buyer@example.com',
            items: [{ productId: prodId, quantity: 1 }],
            shippingAddress: { street: 'Oxford St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550122' },
            deliveryMethod: 'standard',
            paymentMethod: 'bank_transfer',
            replaceOrderNumber: abOrder.orderId
          })
        });
        assert(switchRes.status === 201, 'Replace order failed');
        const replacedOld = db.prepare('SELECT status FROM orders WHERE tracking_number = ?').get(abOrder.trackingNumber);
        assert(replacedOld.status === 'Cancelled', 'Old abandoned order was not cancelled when replaced');
        assert(db.prepare('SELECT stock FROM catalog_products WHERE product_id = ?').get(prodId).stock === stockBefore - 1, 'Replacing order left duplicate stock hold');

        // D. Hold-expiry verify: if verify throws or returns pending, do NOT cancel; if verify returns success, mark paid
        const expOrderRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Expiry Buyer',
            customerEmail: 'expiry-buyer@example.com',
            items: [{ productId: prodId, quantity: 1 }],
            shippingAddress: { street: 'Oxford St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550133' },
            deliveryMethod: 'standard',
            paymentMethod: 'paystack'
          })
        });
        const expOrder = await expOrderRes.json();
        db.prepare('UPDATE orders SET hold_expires_at = ? WHERE tracking_number = ?').run('2020-01-01T00:00:00.000Z', expOrder.trackingNumber);

        verifyModes.set(expOrder.paymentReference, { throwErr: true });
        const exp1 = await expireStalePaystackHolds(db);
        assert(exp1.kept >= 1 && db.prepare('SELECT status FROM orders WHERE tracking_number = ?').get(expOrder.trackingNumber).status === 'Order Placed', 'Hold expiry cancelled order when Paystack verify failed');

        verifyModes.set(expOrder.paymentReference, { status: 'success', gateway_response: 'Successful', amount: Math.round(expOrder.total * 100) });
        const exp2 = await expireStalePaystackHolds(db);
        const expRow = db.prepare('SELECT status, payment_status FROM orders WHERE tracking_number = ?').get(expOrder.trackingNumber);
        assert(exp2.paid === 1 && expRow.status === 'Payment Confirmed' && expRow.payment_status === 'paid', `Hold expiry did not mark paid on Paystack success: ${JSON.stringify(expRow)}`);
      } finally {
        global.fetch = origFetch;
        if (prevKey === undefined) delete process.env.PAYSTACK_SECRET_KEY;
        else process.env.PAYSTACK_SECRET_KEY = prevKey;
        if (prevMethods === undefined) delete process.env.ENABLED_PAYMENT_METHODS;
        else process.env.ENABLED_PAYMENT_METHODS = prevMethods;
      }
    });

    await check('56. Brevo HTTPS email mode sends over HTTPS, logs email_log, and never breaks orders on failure', async () => {
      const { sendMail } = require('../utils/mailer');
      const prevMode = process.env.MAIL_MODE;
      const prevBrevoKey = process.env.BREVO_API_KEY;
      const prevFrom = process.env.MAIL_FROM;
      const prevReplyTo = process.env.MAIL_REPLY_TO;
      const origFetch = global.fetch;

      const sentPayloads = [];
      let failBrevo = false;
      global.fetch = async (url, opts = {}) => {
        if (String(url) === 'https://api.brevo.com/v3/smtp/email') {
          if (failBrevo) {
            return {
              ok: false,
              status: 500,
              text: async () => 'Upstream Brevo error'
            };
          }
          sentPayloads.push({ headers: opts.headers || {}, body: JSON.parse(opts.body) });
          return {
            ok: true,
            status: 201,
            json: async () => ({ messageId: '<brevo-smoke-1>' })
          };
        }
        return origFetch(url, opts);
      };

      try {
        process.env.MAIL_MODE = 'brevo';
        process.env.BREVO_API_KEY = 'xkeysib-smoke-dummy-secret';
        process.env.MAIL_FROM = 'ZIGVIN <zigvin@gmail.com>';
        process.env.MAIL_REPLY_TO = 'zigvin@gmail.com';

        const okRes = await sendMail({
          to: 'brevo-customer@example.com',
          template: 'brevo-smoke',
          subject: 'Brevo Smoke Test',
          html: '<p>Hello</p>',
          text: 'Hello',
          retryOnFailure: false
        });
        assert(okRes.ok === true && okRes.mode === 'brevo', `Expected brevo success, got ${JSON.stringify(okRes)}`);
        assert(sentPayloads.length === 1, 'Expected 1 Brevo API call');
        assert(sentPayloads[0].headers['api-key'] === 'xkeysib-smoke-dummy-secret', 'Expected api-key header');
        assert(sentPayloads[0].body.sender.email === 'zigvin@gmail.com', 'Expected sender email zigvin@gmail.com');
        assert(sentPayloads[0].body.replyTo.email === 'zigvin@gmail.com', 'Expected replyTo zigvin@gmail.com');
        assert(sentPayloads[0].body.to[0].email === 'brevo-customer@example.com', 'Expected recipient email');

        // Failure case: Brevo returns 500; sendMail must not throw, and order placement must still succeed
        failBrevo = true;
        const failRes = await sendMail({
          to: 'brevo-fail@example.com',
          template: 'brevo-smoke-fail',
          subject: 'Brevo Fail Test',
          html: '<p>Fail</p>',
          retryOnFailure: false
        });
        assert(failRes.ok === false && failRes.mode === 'brevo', `Expected brevo failure return, got ${JSON.stringify(failRes)}`);

        const orderRes = await fetch(`${base}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Brevo Fail Safe Buyer',
            customerEmail: 'brevo-order@example.com',
            items: [{ productId: 'zgv-003', quantity: 1 }],
            shippingAddress: { street: 'Oxford St', city: 'Accra Central', region: 'Greater Accra', country: 'Ghana', phone: '0245550188' },
            deliveryMethod: 'standard',
            paymentMethod: 'pay_on_delivery'
          })
        });
        assert(orderRes.status === 201, `Order failed when Brevo failed: status=${orderRes.status}`);
      } finally {
        global.fetch = origFetch;
        if (prevMode === undefined) delete process.env.MAIL_MODE;
        else process.env.MAIL_MODE = prevMode;
        if (prevBrevoKey === undefined) delete process.env.BREVO_API_KEY;
        else process.env.BREVO_API_KEY = prevBrevoKey;
        if (prevFrom === undefined) delete process.env.MAIL_FROM;
        else process.env.MAIL_FROM = prevFrom;
        if (prevReplyTo === undefined) delete process.env.MAIL_REPLY_TO;
        else process.env.MAIL_REPLY_TO = prevReplyTo;
      }
    });

    await check('57. Analytics events record to SQLite and Telegram digest + alerts send over HTTPS without breaking orders', async () => {
      const { getDb } = require('../db');
      const { sendTelegramMessage, buildTrafficDigest, notifyTelegramOrderPlaced } = require('../utils/telegram');
      const db = getDb();
      const sinceIso = new Date(Date.now() - 60000).toISOString();

      const ev1 = await fetch(`${base}/api/analytics/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId: 'smoke-visitor-1',
          eventType: 'page_view',
          page: 'shop'
        })
      });
      assert(ev1.status === 200, `Expected 200 from analytics/event, got ${ev1.status}`);

      const ev2 = await fetch(`${base}/api/analytics/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId: 'smoke-visitor-1',
          eventType: 'search',
          page: 'shop',
          searchQuery: 'iphone 16'
        })
      });
      assert(ev2.status === 200, `Expected 200 from analytics/event search, got ${ev2.status}`);

      const untilIso = new Date(Date.now() + 60000).toISOString();
      const digest = buildTrafficDigest(db, sinceIso, untilIso);
      assert(digest && digest.includes('ZIGVIN Activity Summary') && digest.includes('iphone 16'), `Unexpected digest: ${digest}`);

      const prevToken = process.env.TELEGRAM_BOT_TOKEN;
      const prevChat = process.env.TELEGRAM_CHAT_ID;
      const origFetch = global.fetch;
      const tgMessages = [];

      global.fetch = async (url, opts = {}) => {
        if (String(url).includes('api.telegram.org/bot')) {
          tgMessages.push({ url: String(url), body: JSON.parse(opts.body) });
          return { ok: true, status: 200, json: async () => ({ ok: true }) };
        }
        return origFetch(url, opts);
      };

      try {
        process.env.TELEGRAM_BOT_TOKEN = '123456:SMOKE_DUMMY_TOKEN';
        process.env.TELEGRAM_CHAT_ID = '99887766';
        const res = await sendTelegramMessage(digest);
        assert(res.ok === true, `Expected Telegram send ok, got ${JSON.stringify(res)}`);
        notifyTelegramOrderPlaced({
          orderNumber: '#ZGV-TG1',
          trackingNumber: 'ZGV-20270101-TG1',
          customerName: 'TG Buyer',
          total: 2500,
          paymentMethod: 'paystack',
          items: [{ quantity: 1 }],
          shippingAddress: { region: 'Greater Accra' }
        });
        await new Promise((r) => setTimeout(r, 20));
        assert(tgMessages.length === 2, `Expected 2 Telegram messages, got ${tgMessages.length}`);
        assert(tgMessages[0].body.chat_id === '99887766', 'Chat ID mismatch');
      } finally {
        global.fetch = origFetch;
        if (prevToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
        else process.env.TELEGRAM_BOT_TOKEN = prevToken;
        if (prevChat === undefined) delete process.env.TELEGRAM_CHAT_ID;
        else process.env.TELEGRAM_CHAT_ID = prevChat;
      }
    });

    await check('58. Security monitor sends instant Telegram alerts on invalid admin key, webhook signature, and attack probes', async () => {
      const { resetSecurityAlertCooldowns } = require('../utils/telegram');
      resetSecurityAlertCooldowns();
      const prevToken = process.env.TELEGRAM_BOT_TOKEN;
      const prevChat = process.env.TELEGRAM_CHAT_ID;
      const prevPaystack = process.env.PAYSTACK_SECRET_KEY;
      const origFetch = global.fetch;
      const alerts = [];

      global.fetch = async (url, opts = {}) => {
        if (String(url).includes('api.telegram.org/bot')) {
          alerts.push(JSON.parse(opts.body).text);
          return { ok: true, status: 200, json: async () => ({ ok: true }) };
        }
        return origFetch(url, opts);
      };

      try {
        process.env.TELEGRAM_BOT_TOKEN = '123456:SMOKE_DUMMY_TOKEN';
        process.env.TELEGRAM_CHAT_ID = '99887766';
        process.env.PAYSTACK_SECRET_KEY = 'sk_test_smoke_dummy_key_0000000000';

        const adminAttempt = await fetch(`${base}/api/admin/users`, {
          headers: { 'x-admin-key': 'wrong-attacker-key' }
        });
        assert(adminAttempt.status === 401, `Expected 401 on wrong admin key, got ${adminAttempt.status}`);

        const probeAttempt = await fetch(`${base}/.env`);
        assert(probeAttempt.status === 404, `Expected 404 on /.env probe, got ${probeAttempt.status}`);

        const webhookAttempt = await fetch(`${base}/api/payments/paystack/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'bad-signature' },
          body: JSON.stringify({ event: 'charge.success' })
        });
        assert(webhookAttempt.status === 401, `Expected 401 on bad webhook signature, got ${webhookAttempt.status}`);

        await new Promise((r) => setTimeout(r, 20));
        const combined = alerts.join('\n');
        assert(combined.includes('Invalid Admin Key Attempt'), 'Missing admin key security alert');
        assert(combined.includes('Suspicious Probe / Exploit Attempt'), 'Missing probe security alert');
        assert(combined.includes('Invalid Paystack Webhook Signature'), 'Missing webhook signature security alert');
      } finally {
        global.fetch = origFetch;
        if (prevToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
        else process.env.TELEGRAM_BOT_TOKEN = prevToken;
        if (prevChat === undefined) delete process.env.TELEGRAM_CHAT_ID;
        else process.env.TELEGRAM_CHAT_ID = prevChat;
        if (prevPaystack === undefined) delete process.env.PAYSTACK_SECRET_KEY;
        else process.env.PAYSTACK_SECRET_KEY = prevPaystack;
      }
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  if (failures > 0) {
    console.error(`${failures} smoke check(s) failed.`);
    process.exit(1);
  }
  console.log(`All ${totalChecks} smoke checks passed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
