export interface User {
  id: number;
  name: string;
  email: string;
  stripeCustomerId: string | null;
  planTier: string;
  subscriptionStatus: string;
  createdAt: string;
}

export interface PlanDefinition {
  id: 'starter' | 'pro' | 'enterprise' | 'setup_package';
  name: string;
  type: 'subscription' | 'one_time';
  monthlyCents: number;
  yearlyCents: number;
  description: string;
  features: string[];
  popular?: boolean;
}

export interface StripeConfig {
  mode: 'live_test' | 'sandbox_demo';
  publishableKey: string | null;
  webhookConfigured: boolean;
  plans: PlanDefinition[];
}

export interface Transaction {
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

export interface WebhookEvent {
  id: number;
  stripe_event_id: string;
  event_type: string;
  payload_summary: string;
  processed_at: string;
}
