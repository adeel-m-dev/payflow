import Stripe from 'stripe';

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

export interface RuntimeEnv {
  APP_URL?: string;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_PUBLISHABLE_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_STARTER_MONTHLY?: string;
  STRIPE_PRICE_PRO_MONTHLY?: string;
  STRIPE_PRICE_PRO_YEARLY?: string;
  STRIPE_PRICE_ENTERPRISE_MONTHLY?: string;
}

export const PLANS: Record<string, PlanDefinition> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    type: 'subscription',
    monthlyCents: 1500,
    yearlyCents: 14400,
    description: 'Essential website setup & single Stripe checkout flow.',
    features: [
      'Up to 1,000 monthly transactions',
      'Hosted Stripe Checkout',
      'Basic webhook notifications',
      'Email support',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro SaaS',
    type: 'subscription',
    monthlyCents: 2900,
    yearlyCents: 27800,
    description: 'Full subscription billing, embedded Elements & Customer Portal.',
    popular: true,
    features: [
      'Unlimited transactions',
      'Embedded Payment Element + Checkout',
      'Stripe Customer Billing Portal',
      'Real-time signature-verified webhooks',
      'Priority support',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    type: 'subscription',
    monthlyCents: 7900,
    yearlyCents: 75800,
    description: 'Multi-gateway routing, custom invoicing & dedicated SLA.',
    features: [
      'Everything in Pro SaaS',
      'Custom invoice branding',
      'Multi-currency & tax automation',
      'Dedicated Slack channel',
    ],
  },
  setup_package: {
    id: 'setup_package',
    name: 'Done-For-You Setup',
    type: 'one_time',
    monthlyCents: 7000,
    yearlyCents: 7000,
    description: 'One-time complete website setup, signup & Stripe integration.',
    features: [
      'Full signup & auth flow',
      'Stripe Checkout + Webhooks setup',
      'Live test-card & production QA',
      '24-hour fast turnaround',
    ],
  },
};

const stripeClientCache = new Map<string, Stripe>();

export function getStripeClient(env: RuntimeEnv): Stripe | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim() || '';
  if (!secretKey) return null;

  let client = stripeClientCache.get(secretKey);
  if (!client) {
    client = new Stripe(secretKey, {
      apiVersion: '2025-01-27.acacia' as Stripe.LatestApiVersion,
      httpClient: Stripe.createFetchHttpClient(),
    });
    stripeClientCache.set(secretKey, client);
  }
  return client;
}

export function isLiveStripeConfigured(env: RuntimeEnv): boolean {
  return Boolean(env.STRIPE_SECRET_KEY?.trim() && env.STRIPE_PUBLISHABLE_KEY?.trim());
}

export function getStripePublicConfig(env: RuntimeEnv) {
  return {
    mode: isLiveStripeConfigured(env) ? ('live_test' as const) : ('sandbox_demo' as const),
    publishableKey: env.STRIPE_PUBLISHABLE_KEY?.trim() || null,
    webhookConfigured: Boolean(env.STRIPE_WEBHOOK_SECRET?.trim()),
  };
}

export function generateDemoCustomerId(): string {
  return `cus_demo_${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Resolves an optional pre-configured Stripe Price ID from env,
 * or creates/reuses a Stripe Product for inline price_data subscriptions.
 */
export async function resolveSubscriptionItem(
  stripe: Stripe,
  env: RuntimeEnv,
  plan: PlanDefinition,
  interval: 'month' | 'year',
  amountCents: number
): Promise<Stripe.SubscriptionCreateParams.Item> {
  if (plan.id === 'starter' && interval === 'month' && env.STRIPE_PRICE_STARTER_MONTHLY?.trim()) {
    return { price: env.STRIPE_PRICE_STARTER_MONTHLY.trim() };
  }
  if (plan.id === 'pro' && interval === 'month' && env.STRIPE_PRICE_PRO_MONTHLY?.trim()) {
    return { price: env.STRIPE_PRICE_PRO_MONTHLY.trim() };
  }
  if (plan.id === 'pro' && interval === 'year' && env.STRIPE_PRICE_PRO_YEARLY?.trim()) {
    return { price: env.STRIPE_PRICE_PRO_YEARLY.trim() };
  }
  if (plan.id === 'enterprise' && interval === 'month' && env.STRIPE_PRICE_ENTERPRISE_MONTHLY?.trim()) {
    return { price: env.STRIPE_PRICE_ENTERPRISE_MONTHLY.trim() };
  }

  // Reuse an existing Product by metadata lookup, or create one
  const existing = await stripe.products.search({
    query: `metadata['payflow_plan_id']:'${plan.id}' AND active:'true'`,
    limit: 1,
  });

  const productId =
    existing.data[0]?.id ||
    (
      await stripe.products.create({
        name: `PayFlow — ${plan.name}`,
        description: plan.description,
        metadata: { payflow_plan_id: plan.id },
      })
    ).id;

  return {
    price_data: {
      currency: 'usd',
      product: productId,
      unit_amount: amountCents,
      recurring: { interval },
    },
  };
}
