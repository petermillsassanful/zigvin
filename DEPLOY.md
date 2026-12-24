# ZIGVIN Deployment Guide

Frontend is hosted on Vercel (`https://zigvin.vercel.app`) and the API (`tracking-server/`) runs on Railway with a persistent volume for SQLite.

Vercel rewrites all `/api/*` requests to Railway so the browser communicates with a single origin (`https://zigvin.vercel.app`) and login cookies remain first-party in Safari and Brave.

Note: `RAILWAY_URL_HERE` inside `vercel.json` is a placeholder and must be replaced with your generated Railway domain right after the first Railway deploy.

---

## a) Deploy the Backend to Railway

1. Sign in to Railway and create a **New Project -> Deploy from GitHub repo**.
2. Select your ZIGVIN repository.
3. Open **Settings** for the service and set **Root Directory** to `tracking-server`.
4. Open **Volumes** (or Service Storage) and add a **Volume**:
   - Mount path: `/data`
   - Do not skip this step: without a volume mounted at `/data`, the SQLite database resets on every deploy.
5. Open **Variables** and add all required production variables listed in section (b) below.
6. Open **Settings -> Networking** and click **Generate Domain** to create your Railway public domain (for example `zigvin-api-production.up.railway.app`).
7. Trigger or verify the first deploy and inspect logs to confirm startup prints:
   - `Database path: /data/zigvin.db (folder writable: true)`
   - `ZIGVIN API server listening on 0.0.0.0:<PORT>`

---

## b) Production Environment Variables (Railway)

Generate fresh, unique random secrets for production (for example with `openssl rand -hex 32`). Never reuse your local `.env` secrets.

| Variable | Recommended Value | Purpose |
|---|---|---|
| `NODE_ENV` | `production` | Enables strict startup checks, secure cookies, and hides internal stack traces. |
| `DB_PATH` | `/data/zigvin.db` | SQLite database file path on the Railway persistent volume. |
| `JWT_SECRET` | New random 64-char hex string | Signs `zigvin_token` login session cookies. |
| `ADMIN_API_KEY` | New random 64-char hex string | Required in `x-admin-key` header for admin order status and payment updates. |
| `ALLOWED_ORIGINS` | `https://zigvin.vercel.app` | Comma-separated origins allowed by CORS. Required in production. |
| `APP_BASE_URL` | `https://zigvin.vercel.app` | Public storefront URL used for password reset and order tracking links in emails. |
| `MAIL_MODE` | `smtp` (or `console` initially) | Production defaults to `smtp`. Set to `console` only with `ALLOW_CONSOLE_MAIL_IN_PROD=true` until SMTP is configured. |
| `ALLOW_CONSOLE_MAIL_IN_PROD` | `false` (`true` for first deploy only) | Allows console mail mode in production before real email credentials are set. |
| `PAYMENTS_PROVIDER` | `manual` | Active payment handler (`manual`). |
| `ENABLED_PAYMENT_METHODS` | `bank_transfer,pay_on_delivery` | Comma-separated payment methods shown on checkout. |
| `HOLD_HOURS` | `24` | Hours unpaid bank transfer orders hold inventory before expiring. |
| `FREE_SHIPPING_THRESHOLD` | `500` | Discounted order subtotal (GHS) required for free standard shipping. |
| `BANK_NAME` | Your bank name | Displayed to bank transfer customers at checkout. |
| `BANK_ACCOUNT_NAME` | Your business account name | Displayed to bank transfer customers at checkout. |
| `BANK_ACCOUNT_NUMBER` | Your bank account number | Displayed to bank transfer customers at checkout. |
| `COOKIE_SAMESITE` | `lax` | Keeps session cookies first-party through the Vercel `/api` rewrite. |
| `SMS_MODE` | `arkesel` or `hubtel` | Live SMS provider. Leave `console` only for staging (messages are not delivered). |
| `SMS_SENDER_ID` | `ZIGVIN` | Sender ID shown on customer SMS (max 11 characters). |
| `ARKESEL_API_KEY` | Your Arkesel API key | Required when `SMS_MODE=arkesel`. |
| `HUBTEL_CLIENT_ID` | Your Hubtel client ID | Required when `SMS_MODE=hubtel`. |
| `HUBTEL_CLIENT_SECRET` | Your Hubtel client secret | Required when `SMS_MODE=hubtel`. |
| `SMS_DAILY_ENABLED` | `true` | Enables the automatic daily deals/news SMS digest. Set `false` to pause it. |
| `SMS_DAILY_HOUR` | `9` | Ghana time (UTC) hour for the daily digest. |
| `SMS_DAILY_MINUTE` | `0` | Minute for the daily digest. |
| `SMS_DAILY_CUSTOM_MESSAGE` | blank | Optional fixed daily message; blank auto-generates a product + promo digest. |

When enabling real email delivery (`MAIL_MODE=smtp` and `ALLOW_CONSOLE_MAIL_IN_PROD=false`), also set `MAIL_FROM`, `MAIL_REPLY_TO`, and either `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS` or `GMAIL_USER`/`GMAIL_APP_PASSWORD`. Confirm `TAX_RATE` (default `0.10`) and tax exclusivity with your accountant before launch.

Ghana orders send transactional SMS automatically once `SMS_MODE` is set to a live provider. Daily news SMS only goes to customers who opted in through the storefront footer or `POST /api/sms/subscribe`. Use `console` mode locally to inspect messages in `tracking-server/sms-outbox/` before enabling live sends.

---

## c) Connect Vercel Rewrite to Railway

1. Copy your generated Railway hostname (without `https://`, for example `zigvin-api-production.up.railway.app`).
2. Edit `vercel.json` at the repository root and replace `RAILWAY_URL_HERE`:

   ```json
   "destination": "https://your-railway-domain.up.railway.app/api/:path*"
   ```

3. Commit `vercel.json` and push to `main`:

   ```bash
   git add vercel.json
   git commit -m "Point Vercel API rewrite to Railway backend"
   git push origin main
   ```

4. Wait for Vercel to finish deploying `https://zigvin.vercel.app`.

---

## d) Live Site Test Checklist

Run every check below against `https://zigvin.vercel.app` after deploying:

1. **Read-only health and API rewrite check**:
   ```bash
   node scripts/live-check.js https://zigvin.vercel.app
   ```
   Verify all four endpoints print `PASS` and report coming through the Vercel rewrite.
2. **Product stock & cart validation**:
   - Open `shop.html` and a `product.html?id=...` page and confirm stock loads without browser console errors.
   - Add an item to cart on `cart.html`, verify quantity limits work and Checkout is enabled.
3. **Promo validation & Ghana delivery quotes**:
   - Test a promo code on `cart.html` and proceed to `checkout.html`.
   - Switch regions (e.g. Greater Accra vs Ashanti) and verify shipping fee, delivery methods, and Pay on Delivery availability update dynamically.
4. **First-party auth cookie persistence (Safari / Brave)**:
   - Register or sign in on `login.html`.
   - Refresh the page and open DevTools -> Application/Storage -> Cookies for `https://zigvin.vercel.app` to confirm `zigvin_token` persists as a first-party `HttpOnly`, `Secure`, `SameSite=Lax` cookie.
5. **Order placement & admin status/payment flow**:
   - Place a test bank transfer order, verify the order confirmation page and `account.html#orders`, then mark it paid/cancelled using your `ADMIN_API_KEY` or test cancellation restock.
6. **Password reset flow**:
   - Request a reset on `login.html` (`#forgot`), confirm the reset email arrives (or appears in Railway logs/outbox if testing with console mode), and complete password update on `reset-password.html`.
