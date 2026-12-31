# ZIGVIN Tracking & Store API

Express + SQLite (`better-sqlite3`) backend handling authentication, orders, tracking, reviews, and newsletter subscriptions.

## Running Locally

```bash
cd tracking-server
npm install
cp .env.example .env
npm start
```

The server starts on `http://localhost:3001` and creates `data/zigvin.db` automatically on first boot.

Verify it is running:

```bash
curl http://localhost:3001/api/health
```

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | HTTP port to listen on (default `3001`). |
| `NODE_ENV` | `development` or `production`. Production enforces required secrets and secure cookies. |
| `DB_PATH` | Path to the SQLite database file (default `./data/zigvin.db`). |
| `JWT_SECRET` | Long random secret used to sign auth session cookies. Required in `production`. |
| `ADMIN_API_KEY` | Secret key expected in the `x-admin-key` header for admin order updates. Required in `production`. |
| `ALLOWED_ORIGINS` | Comma-separated list of frontend origins allowed for CORS with credentials. |
| `COOKIE_DOMAIN` | Optional cookie domain for cross-subdomain auth cookies. Leave blank for default host-only cookies. |
| `COOKIE_SAMESITE` | Cookie `SameSite` policy (`lax` locally, `none` in production when frontend and API sit on different domains). |
| `MAIL_MODE` | `console` (default, saves HTML files to `outbox/`) or `smtp` (sends real mail). |
| `MAIL_FROM` | Sender header, for example `"ZIGVIN <noreply@example.com>"`. |
| `MAIL_REPLY_TO` | Reply-to address shown in emails (default `support@zigvin.com`). |
| `APP_BASE_URL` | Storefront base URL used for links inside emails (`http://localhost:5504` locally or `https://zigvin.vercel.app` in production). Falls back to `SITE_URL` if unset. |
| `GMAIL_USER` | Gmail address used when `MAIL_MODE=smtp` and `SMTP_HOST` is blank. |
| `GMAIL_APP_PASSWORD` | 16-character Gmail App Password used with `GMAIL_USER`. |
| `SMTP_HOST` | Custom SMTP hostname (takes priority over Gmail when set). |
| `SMTP_PORT` | Custom SMTP port (default `587`; `465` enables implicit TLS). |
| `SMTP_USER` | Custom SMTP username. |
| `SMTP_PASS` | Custom SMTP password. |
| `TAX_RATE` | Decimal tax rate applied to discounted subtotal (default `0.10`). Confirm the exact rate and tax-inclusivity with an accountant before launch. |
| `FREE_SHIPPING_THRESHOLD` | Discounted subtotal in GHS required for free standard delivery (default `5000`). |
| `PAYMENTS_PROVIDER` | Active payment provider (`manual` or future `paystack`). |
| `ENABLED_PAYMENT_METHODS` | Comma-separated enabled methods shown at checkout (default `bank_transfer,pay_on_delivery`). |
| `HOLD_HOURS` | Hours an unpaid bank transfer order holds reserved stock (default `24`). |
| `BANK_NAME` | Bank name shown at checkout when `bank_transfer` is enabled. |
| `BANK_ACCOUNT_NAME` | Account holder name shown for bank transfers. |
| `BANK_ACCOUNT_NUMBER` | Account number shown for bank transfers. |
| `SMS_MODE` | `console` (default, writes `.txt` files to `sms-outbox/`), `arkesel`, or `hubtel`. |
| `SMS_SENDER_ID` | Sender ID shown on SMS messages (default `ZIGVIN`, max 11 characters). |
| `ARKESEL_API_KEY` | Arkesel API key, required when `SMS_MODE=arkesel`. |
| `HUBTEL_CLIENT_ID` | Hubtel client ID, required when `SMS_MODE=hubtel`. |
| `HUBTEL_CLIENT_SECRET` | Hubtel client secret, required when `SMS_MODE=hubtel`. |
| `SMS_DAILY_ENABLED` | Set to `false` to disable the automatic daily SMS digest (default `true`). |
| `SMS_DAILY_HOUR` | Hour (0-23, Ghana/UTC time) to send the daily SMS digest (default `9`). |
| `SMS_DAILY_MINUTE` | Minute (0-59) to send the daily SMS digest (default `0`). |
| `SMS_DAILY_CUSTOM_MESSAGE` | Optional fixed message for the daily digest. When blank, a product + promo code digest is generated automatically. |

## Scripts

Export product fields from the storefront `js/data/products.js` into `db/catalog.json` (run locally whenever storefront products change, then commit `db/catalog.json`):

```bash
npm run catalog:export
```

Seed or update server catalog products from `db/catalog.json` without overwriting server-managed prices or stock:

```bash
npm run seed:catalog
```

Import legacy orders from `orders-db.json` into SQLite (safe to run multiple times; skips existing orders):

```bash
npm run import:orders
```

Generate HTML previews of every email template into `outbox/preview/`:

```bash
npm run email:preview
```

Run the end-to-end API smoke tests against a temporary SQLite database (with `MAIL_MODE=console`):

```bash
npm run test:smoke
```

## Reading Emails Locally

By default, `.env.example` sets `MAIL_MODE=console`. Instead of sending real mail, the server writes each outgoing email as an `.html` file inside `tracking-server/outbox/` and logs one line to the console. Open any file in `outbox/` directly in your browser to inspect the rendered email and test links such as password resets and order tracking.

To generate sample previews of every template at once, run `npm run email:preview` and open the files in `tracking-server/outbox/preview/`. Both `outbox/` and `.env` are ignored by Git.

## Connecting Email Providers

### Option A: Gmail (Testing and Low Volume)

1. Enable **2-Step Verification** on the Google account you want to send from.
2. Create a 16-character **App Password** in Google Account Security settings (select Mail).
3. Set in `tracking-server/.env`:

```env
MAIL_MODE=smtp
MAIL_FROM="ZIGVIN <your-address@gmail.com>"
MAIL_REPLY_TO=support@zigvin.com
GMAIL_USER=your-address@gmail.com
GMAIL_APP_PASSWORD=your16charapppass
```

Leave `SMTP_HOST` blank when using Gmail. Gmail connects over `smtp.gmail.com` port `465` with TLS.

### Option B: Dedicated SMTP Provider (Production / Volume)

Gmail is fine for local testing and low volume, but sending to many customers from a generic Gmail address is likely to land in spam. For production traffic, use a dedicated transactional email provider (such as Resend, Postmark, SendGrid, Mailgun, or Amazon SES) with a verified sending domain configured with **SPF** and **DKIM** DNS records.

Set your provider's SMTP credentials in `.env`:

```env
MAIL_MODE=smtp
MAIL_FROM="ZIGVIN <orders@yourdomain.com>"
MAIL_REPLY_TO=support@zigvin.com
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
```

## Admin Order Status Update Example

```bash
curl -X PUT http://localhost:3001/api/orders/status \
  -H "Content-Type: application/json" \
  -H "x-admin-key: YOUR_ADMIN_API_KEY" \
  -d '{"trackingNumber":"ZGV-20261102-63CF58","status":"Shipped"}'
```

## SMS Notifications

### Order updates (Ghana)

Orders shipped to Ghana with a valid Ghana phone number automatically receive SMS updates:

- Order confirmation (with tracking link) when the order is placed.
- Payment Confirmed, Processing, Shipped, Out for Delivery, Delivered and Cancelled updates when staff change the order status or mark payment as paid.

Status SMS messages respect the customer account's `notify_order_updates` preference. Customers outside Ghana are skipped. Order SMS failures are logged and never block an order or status update.

### Daily news digest

Customers can opt in to daily deals and news with `POST /api/sms/subscribe` (the storefront footer has a Ghana phone form). Subscribers receive a welcome SMS and a daily digest at `SMS_DAILY_HOUR:SMS_DAILY_MINUTE` Ghana time (UTC). Each day's digest includes a rotating in-stock product, an active promo code, a shop link and a one-click unsubscribe link.

Daily sends are deduplicated per subscriber per day in `sms_campaigns` and `sms_log`, so restarts do not resend the same digest. Set `SMS_DAILY_ENABLED=false` to turn the scheduler off, or `SMS_DAILY_CUSTOM_MESSAGE` to send a fixed daily message.

Useful endpoints (admin endpoints require `x-admin-key`):

```bash
# Subscribe / unsubscribe a Ghana number
curl -X POST http://localhost:3001/api/sms/subscribe \
  -H "Content-Type: application/json" \
  -d '{"phone":"024 000 0000","source":"footer"}'

curl -X POST http://localhost:3001/api/sms/unsubscribe \
  -H "Content-Type: application/json" \
  -d '{"phone":"024 000 0000"}'

# Preview today's automatic digest
curl http://localhost:3001/api/sms/daily/preview -H "x-admin-key: YOUR_ADMIN_API_KEY"

# Send today's digest now (optional custom message)
curl -X POST http://localhost:3001/api/sms/daily/send \
  -H "Content-Type: application/json" \
  -H "x-admin-key: YOUR_ADMIN_API_KEY" \
  -d '{"message":"ZIGVIN Daily: Flash sale on iPhone and Samsung accessories today only. Shop zigvin.vercel.app"}'

# One-off broadcast to all active SMS subscribers
curl -X POST http://localhost:3001/api/sms/broadcast \
  -H "Content-Type: application/json" \
  -H "x-admin-key: YOUR_ADMIN_API_KEY" \
  -d '{"message":"ZIGVIN: Weekend deals are live. Up to 20% off selected audio."}'
```

### SMS providers

For local testing keep `SMS_MODE=console`; messages are written to `tracking-server/sms-outbox/` so you can inspect the exact text without spending credits. For production, set `SMS_MODE=arkesel` with `ARKESEL_API_KEY`, or `SMS_MODE=hubtel` with `HUBTEL_CLIENT_ID` and `HUBTEL_CLIENT_SECRET`.

## Deploying to Railway

1. Set the service root directory to `tracking-server`.
2. Add a Railway **Volume** and mount it at `/data`.
3. Set `DB_PATH=/data/zigvin.db`, `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_API_KEY`, `ALLOWED_ORIGINS`, and `COOKIE_SAMESITE=none`.

Without a mounted volume and `DB_PATH=/data/zigvin.db`, the SQLite database is wiped on every deploy.
