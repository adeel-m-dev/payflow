export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  stripe_customer_id: string | null;
  plan_tier: string;
  subscription_status: string;
  created_at: string;
}

export interface TransactionRow {
  id: number;
  user_id: number;
  stripe_id: string;
  type: 'subscription' | 'one_time';
  plan_id: string;
  amount_cents: number;
  currency: string;
  status: string;
  receipt_url: string | null;
  created_at: string;
}

export interface WebhookEventRow {
  id: number;
  stripe_event_id: string;
  event_type: string;
  payload_summary: string;
  processed_at: string;
}

export interface DbAdapter {
  findUserByEmail(email: string): Promise<UserRow | null>;
  findUserById(id: number): Promise<UserRow | null>;
  findUserByCustomerId(customerId: string): Promise<UserRow | null>;
  createUser(params: {
    name: string;
    email: string;
    passwordHash: string;
    stripeCustomerId: string | null;
  }): Promise<UserRow>;
  updateUserBilling(params: {
    userId: number;
    planTier: string;
    subscriptionStatus: string;
    stripeCustomerId?: string | null;
  }): Promise<void>;
  recordTransaction(params: {
    userId: number;
    stripeId: string;
    type: 'subscription' | 'one_time';
    planId: string;
    amountCents: number;
    currency?: string;
    status: string;
    receiptUrl?: string | null;
  }): Promise<void>;
  listUserTransactions(userId: number): Promise<TransactionRow[]>;
  hasProcessedWebhook(eventId: string): Promise<boolean>;
  recordWebhookEvent(params: {
    stripeEventId: string;
    eventType: string;
    payloadSummary: string;
  }): Promise<void>;
  listRecentWebhooks(): Promise<WebhookEventRow[]>;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta?: { last_row_id?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export function createD1Adapter(d1: D1DatabaseLike): DbAdapter {
  return {
    async findUserByEmail(email) {
      return d1
        .prepare('SELECT * FROM users WHERE email = ?')
        .bind(email.toLowerCase().trim())
        .first<UserRow>();
    },

    async findUserById(id) {
      return d1.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();
    },

    async findUserByCustomerId(customerId) {
      return d1
        .prepare('SELECT * FROM users WHERE stripe_customer_id = ?')
        .bind(customerId)
        .first<UserRow>();
    },

    async createUser(params) {
      const res = await d1
        .prepare(
          `INSERT INTO users (name, email, password_hash, stripe_customer_id)
           VALUES (?, ?, ?, ?)`
        )
        .bind(
          params.name.trim(),
          params.email.toLowerCase().trim(),
          params.passwordHash,
          params.stripeCustomerId
        )
        .run();
      const id = Number(res.meta?.last_row_id);
      const user = await this.findUserById(id);
      if (!user) throw new Error('Failed to load created user');
      return user;
    },

    async updateUserBilling(params) {
      if (params.stripeCustomerId) {
        await d1
          .prepare(
            `UPDATE users SET plan_tier = ?, subscription_status = ?, stripe_customer_id = ? WHERE id = ?`
          )
          .bind(params.planTier, params.subscriptionStatus, params.stripeCustomerId, params.userId)
          .run();
      } else {
        await d1
          .prepare(`UPDATE users SET plan_tier = ?, subscription_status = ? WHERE id = ?`)
          .bind(params.planTier, params.subscriptionStatus, params.userId)
          .run();
      }
    },

    async recordTransaction(params) {
      await d1
        .prepare(
          `INSERT OR IGNORE INTO transactions (user_id, stripe_id, type, plan_id, amount_cents, currency, status, receipt_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          params.userId,
          params.stripeId,
          params.type,
          params.planId,
          params.amountCents,
          params.currency || 'usd',
          params.status,
          params.receiptUrl || null
        )
        .run();
    },

    async listUserTransactions(userId) {
      const res = await d1
        .prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50')
        .bind(userId)
        .all<TransactionRow>();
      return res.results || [];
    },

    async hasProcessedWebhook(eventId) {
      const row = await d1
        .prepare('SELECT id FROM webhook_events WHERE stripe_event_id = ?')
        .bind(eventId)
        .first<{ id: number }>();
      return !!row;
    },

    async recordWebhookEvent(params) {
      await d1
        .prepare(
          `INSERT OR IGNORE INTO webhook_events (stripe_event_id, event_type, payload_summary)
           VALUES (?, ?, ?)`
        )
        .bind(params.stripeEventId, params.eventType, params.payloadSummary)
        .run();
    },

    async listRecentWebhooks() {
      const res = await d1
        .prepare('SELECT * FROM webhook_events ORDER BY id DESC LIMIT 30')
        .all<WebhookEventRow>();
      return res.results || [];
    },
  };
}
