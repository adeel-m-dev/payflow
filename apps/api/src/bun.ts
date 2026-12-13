import { Database } from 'bun:sqlite';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import app, { type AppBindings } from './app';
import type { DbAdapter, TransactionRow, UserRow, WebhookEventRow } from './db';
import { isLiveStripeConfigured } from './stripe';

const rootDir = join(import.meta.dir, '..', '..', '..');
const dbPath = join(rootDir, 'payflow.db');
const sqlite = new Database(dbPath, { create: true });

sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');
sqlite.exec(readFileSync(join(rootDir, 'migrations', '0001_init.sql'), 'utf-8'));

const bunDbAdapter: DbAdapter = {
  async findUserByEmail(email) {
    return sqlite
      .query<UserRow, [string]>('SELECT * FROM users WHERE email = ?')
      .get(email.toLowerCase().trim());
  },
  async findUserById(id) {
    return sqlite.query<UserRow, [number]>('SELECT * FROM users WHERE id = ?').get(id);
  },
  async findUserByCustomerId(customerId) {
    return sqlite
      .query<UserRow, [string]>('SELECT * FROM users WHERE stripe_customer_id = ?')
      .get(customerId);
  },
  async createUser(params) {
    const result = sqlite
      .query(
        `INSERT INTO users (name, email, password_hash, stripe_customer_id)
         VALUES (?, ?, ?, ?)`
      )
      .run(
        params.name.trim(),
        params.email.toLowerCase().trim(),
        params.passwordHash,
        params.stripeCustomerId
      );
    return (await this.findUserById(Number(result.lastInsertRowid)))!;
  },
  async updateUserBilling(params) {
    if (params.stripeCustomerId) {
      sqlite
        .query(
          `UPDATE users SET plan_tier = ?, subscription_status = ?, stripe_customer_id = ? WHERE id = ?`
        )
        .run(params.planTier, params.subscriptionStatus, params.stripeCustomerId, params.userId);
    } else {
      sqlite
        .query(`UPDATE users SET plan_tier = ?, subscription_status = ? WHERE id = ?`)
        .run(params.planTier, params.subscriptionStatus, params.userId);
    }
  },
  async recordTransaction(params) {
    sqlite
      .query(
        `INSERT OR IGNORE INTO transactions (user_id, stripe_id, type, plan_id, amount_cents, currency, status, receipt_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        params.userId,
        params.stripeId,
        params.type,
        params.planId,
        params.amountCents,
        params.currency || 'usd',
        params.status,
        params.receiptUrl || null
      );
  },
  async listUserTransactions(userId) {
    return sqlite
      .query<TransactionRow, [number]>(
        'SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50'
      )
      .all(userId);
  },
  async hasProcessedWebhook(eventId) {
    const row = sqlite
      .query<{ id: number }, [string]>('SELECT id FROM webhook_events WHERE stripe_event_id = ?')
      .get(eventId);
    return !!row;
  },
  async recordWebhookEvent(params) {
    sqlite
      .query(
        `INSERT OR IGNORE INTO webhook_events (stripe_event_id, event_type, payload_summary)
         VALUES (?, ?, ?)`
      )
      .run(params.stripeEventId, params.eventType, params.payloadSummary);
  },
  async listRecentWebhooks() {
    return sqlite
      .query<WebhookEventRow, []>('SELECT * FROM webhook_events ORDER BY id DESC LIMIT 30')
      .all();
  },
};

function getMimeType(filePath: string): string {
  if (filePath.endsWith('.js') || filePath.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.json')) return 'application/json';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) return 'image/jpeg';
  if (filePath.endsWith('.ico')) return 'image/x-icon';
  if (filePath.endsWith('.woff2')) return 'font/woff2';
  return 'text/plain; charset=utf-8';
}

const clientDistPath = join(rootDir, 'apps', 'web', 'dist');

const localEnv: AppBindings = {
  DB_ADAPTER: bunDbAdapter,
  APP_URL: process.env.APP_URL,
  SESSION_SECRET: process.env.SESSION_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  STRIPE_PRICE_STARTER_MONTHLY: process.env.STRIPE_PRICE_STARTER_MONTHLY,
  STRIPE_PRICE_PRO_MONTHLY: process.env.STRIPE_PRICE_PRO_MONTHLY,
  STRIPE_PRICE_PRO_YEARLY: process.env.STRIPE_PRICE_PRO_YEARLY,
  STRIPE_PRICE_ENTERPRISE_MONTHLY: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY,
};

const PORT = Number(process.env.PORT || 3999);
console.log(
  `⚡ PayFlow server running at http://localhost:${PORT} (Mode: ${
    isLiveStripeConfigured(localEnv) ? 'Live Test Keys' : 'Sandbox Demo'
  })`
);

export default {
  port: PORT,
  fetch(req: Request) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/') && existsSync(clientDistPath)) {
      const reqPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
      let filePath = join(clientDistPath, reqPath);
      if (!existsSync(filePath)) {
        filePath = join(clientDistPath, 'index.html');
      }
      return new Response(Bun.file(filePath), {
        headers: { 'Content-Type': getMimeType(filePath) },
      });
    }
    return app.fetch(req, localEnv);
  },
};
