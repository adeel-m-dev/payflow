# PayFlow — Full-Stack Website Setup, Signup & Stripe Payment Gateway

A production-ready SaaS starter built with **React 18 + TypeScript + Ant Design**, **Hono**, **Stripe**, and dual-runtime support for **Bun + SQLite** (local) and **Cloudflare Workers + D1** (edge deployment).

Works out of the box in **Sandbox Demo** mode with zero keys, or in **Stripe Test Mode** as soon as you add your Stripe `sk_test_...` and `pk_test_...` keys.

---

## Features

- **User Signup & Authentication:**
  - PBKDF2-SHA256 password hashing and HMAC-SHA256 `HttpOnly` session cookies (100% Web Crypto API — zero native Node dependencies).
  - Automatically creates and links a Stripe Customer (`cus_...`) on signup.
- **Complete Stripe Payment Flows:**
  - **Embedded Payment Element (Default):** Creates real recurring Subscriptions (`stripe.subscriptions.create` with `default_incomplete` + `latest_invoice.payment_intent`) as well as one-time `PaymentIntent`s.
  - **Hosted Stripe Checkout:** Redirects to Stripe's hosted checkout page for subscriptions or one-time packages.
  - **Stripe Customer Billing Portal:** Logged-in users can manage billing, payment methods, and invoices.
- **Signature-Verified & Idempotent Webhooks:**
  - `POST /api/webhooks/stripe` verifies `stripe-signature` using `Stripe.createSubtleCryptoProvider()`, prevents duplicate event processing via `webhook_events`, and handles:
    - `checkout.session.completed`
    - `payment_intent.succeeded`
    - `invoice.paid`
    - `invoice.payment_failed`
    - `customer.subscription.updated` / `customer.subscription.deleted`
- **Customer Billing Dashboard:**
  - Displays active plan tier, Stripe Customer ID, payment/invoice history, and live webhook event logs.

---

## Project Structure

```text
payflow/
├── apps/
│   ├── api/src/
│   │   ├── app.ts       # Shared Hono API routes (Bun + Workers)
│   │   ├── auth.ts      # Web Crypto PBKDF2 + HMAC-SHA256 session cookies
│   │   ├── db.ts        # DbAdapter interface + Cloudflare D1 adapter
│   │   ├── stripe.ts    # Stripe Fetch client, plan catalog & product resolver
│   │   ├── bun.ts       # Local Bun + SQLite entrypoint
│   │   └── worker.ts    # Cloudflare Workers entrypoint
│   └── web/             # React 18 + Vite + Ant Design + @stripe/react-stripe-js
├── migrations/
│   └── 0001_init.sql    # SQLite / Cloudflare D1 schema
├── .env.example         # Environment variable template (safe, no secrets)
└── wrangler.toml        # Cloudflare Workers + D1 + Static Assets config
```

---

## 1. Run Locally (Bun + SQLite)

### Prerequisites
- [Bun](https://bun.sh) v1.1+
- Optional: [Stripe CLI](https://stripe.com/docs/stripe-cli) for testing local webhooks

### Setup
```bash
git clone https://github.com/adeel-m-dev/payflow.git
cd payflow
bun install
cp .env.example .env
```

Edit `.env` if you want to use real **Stripe Test Keys** (optional — leave empty to use Sandbox Demo mode):
```env
PORT=3999
APP_URL=http://localhost:3999
SESSION_SECRET=replace-with-a-random-32-char-secret

STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Build the frontend and start the server:
```bash
bun run build
./run.sh
# or: bun run start
```
Open `http://localhost:3999`.

### Testing Webhooks Locally with Stripe CLI
```bash
stripe listen --forward-to http://localhost:3999/api/webhooks/stripe
```
Copy the `whsec_...` secret printed by the CLI into `.env` as `STRIPE_WEBHOOK_SECRET` and restart the server.

### Stripe Test Card
Use Stripe's official test card in Test Mode:
- **Card:** `4242 4242 4242 4242`
- **Expiry:** Any future date (e.g. `12/28`)
- **CVC:** Any 3 digits (e.g. `424`)

---

## 2. Deploy to Cloudflare Workers + D1 (Free Tier)

1. Authenticate with Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Create a D1 database and copy the returned `database_id` into `wrangler.toml`:
   ```bash
   npx wrangler d1 create payflow
   ```
3. Apply the database schema migration:
   ```bash
   npx wrangler d1 migrations apply payflow --remote
   ```
4. Set your secrets in Cloudflare (never commit secrets to git):
   ```bash
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_PUBLISHABLE_KEY
   npx wrangler secret put SESSION_SECRET
   ```
5. Build the frontend and deploy:
   ```bash
   bun run build
   npx wrangler deploy
   ```
6. Update `APP_URL` in `wrangler.toml` to your deployed `https://payflow.<subdomain>.workers.dev` URL and redeploy.
7. In **Stripe Dashboard → Developers → Webhooks**, add an endpoint pointing to:
   ```text
   https://<your-worker-url>/api/webhooks/stripe
   ```
   Select events: `checkout.session.completed`, `payment_intent.succeeded`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
   Then save its signing secret:
   ```bash
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```

---

## License
MIT
