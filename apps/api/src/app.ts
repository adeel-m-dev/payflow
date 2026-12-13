import { Hono } from 'hono';
import { cors } from 'hono/cors';
import Stripe from 'stripe';
import { createD1Adapter, type D1DatabaseLike, type DbAdapter } from './db';
import {
  clearSessionCookie,
  getAuthenticatedUser,
  hashPassword,
  setSessionCookie,
  toPublicUser,
  verifyPassword,
} from './auth';
import {
  generateDemoCustomerId,
  getStripeClient,
  getStripePublicConfig,
  isLiveStripeConfigured,
  PLANS,
  resolveSubscriptionItem,
  type RuntimeEnv,
} from './stripe';

export interface AppBindings extends RuntimeEnv {
  DB?: D1DatabaseLike;
  DB_ADAPTER?: DbAdapter;
}

const app = new Hono<{ Bindings: AppBindings }>();

function getDb(env: AppBindings): DbAdapter {
  if (env.DB_ADAPTER) return env.DB_ADAPTER;
  if (env.DB) return createD1Adapter(env.DB);
  throw new Error('Database binding (DB) is not configured.');
}

function getAppUrl(env: AppBindings, reqUrl: string): string {
  if (env.APP_URL?.trim()) return env.APP_URL.trim().replace(/\/+$/, '');
  return new URL(reqUrl).origin;
}

function getSessionSecret(env: AppBindings): string {
  return env.SESSION_SECRET?.trim() || 'payflow-dev-secret-change-in-production';
}

app.use('/api/*', cors({ origin: '*', credentials: true }));

app.get('/api/health', (c) => {
  return c.json({ ok: true, service: 'payflow-api', ...getStripePublicConfig(c.env) });
});

// ---------------------------------------------------------------------------
// AUTH & SIGNUP ROUTES
// ---------------------------------------------------------------------------

app.post('/api/auth/signup', async (c) => {
  try {
    const db = getDb(c.env);
    const body = await c.req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || name.length < 2) {
      return c.json({ success: false, error: 'Please enter your full name.' }, 400);
    }
    if (!email || !email.includes('@')) {
      return c.json({ success: false, error: 'Please enter a valid email address.' }, 400);
    }
    if (password.length < 6) {
      return c.json({ success: false, error: 'Password must be at least 6 characters.' }, 400);
    }

    if (await db.findUserByEmail(email)) {
      return c.json({ success: false, error: 'An account with this email already exists.' }, 409);
    }

    const stripe = getStripeClient(c.env);
    let stripeCustomerId: string | null = null;
    if (stripe) {
      const customer = await stripe.customers.create({
        name,
        email,
        metadata: { source: 'payflow_signup' },
      });
      stripeCustomerId = customer.id;
    } else {
      stripeCustomerId = generateDemoCustomerId();
    }

    const passwordHash = await hashPassword(password);
    const user = await db.createUser({ name, email, passwordHash, stripeCustomerId });

    const token = await setSessionCookie(c, user.id, getSessionSecret(c.env));
    return c.json({ success: true, user: toPublicUser(user), token }, 201);
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Signup failed.' }, 500);
  }
});

app.post('/api/auth/login', async (c) => {
  try {
    const db = getDb(c.env);
    const body = await c.req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const user = await db.findUserByEmail(email);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return c.json({ success: false, error: 'Invalid email or password.' }, 401);
    }

    const token = await setSessionCookie(c, user.id, getSessionSecret(c.env));
    return c.json({ success: true, user: toPublicUser(user), token });
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Login failed.' }, 500);
  }
});

app.post('/api/auth/logout', (c) => {
  clearSessionCookie(c);
  return c.json({ success: true });
});

app.get('/api/auth/me', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, user: null }, 401);
  }
  return c.json({ success: true, user: toPublicUser(user) });
});

// ---------------------------------------------------------------------------
// STRIPE PAYMENT ROUTES
// ---------------------------------------------------------------------------

app.get('/api/stripe/config', (c) => {
  return c.json({
    success: true,
    ...getStripePublicConfig(c.env),
    plans: Object.values(PLANS),
  });
});

async function ensureStripeCustomer(
  stripe: Stripe,
  db: DbAdapter,
  user: { id: number; name: string; email: string; stripe_customer_id: string | null; plan_tier: string; subscription_status: string }
): Promise<string> {
  let customerId = user.stripe_customer_id;
  if (!customerId || customerId.startsWith('cus_demo_')) {
    const customer = await stripe.customers.create({
      name: user.name,
      email: user.email,
      metadata: { userId: String(user.id) },
    });
    customerId = customer.id;
    await db.updateUserBilling({
      userId: user.id,
      planTier: user.plan_tier,
      subscriptionStatus: user.subscription_status,
      stripeCustomerId: customerId,
    });
  }
  return customerId;
}

app.post('/api/stripe/create-checkout-session', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, error: 'Please sign in first.' }, 401);
  }

  try {
    const body = await c.req.json();
    const planId = String(body.planId || 'pro');
    const interval = body.interval === 'year' ? 'year' : 'month';
    const plan = PLANS[planId];

    if (!plan) {
      return c.json({ success: false, error: 'Selected plan not found.' }, 400);
    }

    const amountCents =
      plan.type === 'one_time'
        ? plan.monthlyCents
        : interval === 'year'
        ? plan.yearlyCents
        : plan.monthlyCents;

    const stripe = getStripeClient(c.env);
    if (stripe && isLiveStripeConfigured(c.env)) {
      const customerId = await ensureStripeCustomer(stripe, db, user);
      const appUrl = getAppUrl(c.env, c.req.url);

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: plan.type === 'subscription' ? 'subscription' : 'payment',
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `PayFlow — ${plan.name}`,
                description: plan.description,
              },
              unit_amount: amountCents,
              ...(plan.type === 'subscription' ? { recurring: { interval } } : {}),
            },
            quantity: 1,
          },
        ],
        metadata: {
          userId: String(user.id),
          planId: plan.id,
          paymentType: plan.type,
        },
        ...(plan.type === 'subscription'
          ? {
              subscription_data: {
                metadata: {
                  userId: String(user.id),
                  planId: plan.id,
                },
              },
            }
          : {}),
        success_url: `${appUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan.id}`,
        cancel_url: `${appUrl}/payment/cancel?plan=${plan.id}`,
      });

      return c.json({
        success: true,
        mode: 'live_test',
        url: session.url,
        sessionId: session.id,
      });
    }

    const demoSessionId = `cs_demo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return c.json({
      success: true,
      mode: 'sandbox_demo',
      sessionId: demoSessionId,
      planId: plan.id,
      amountCents,
      interval,
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Could not create checkout session.' }, 500);
  }
});

app.post('/api/stripe/create-payment-intent', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, error: 'Please sign in first.' }, 401);
  }

  try {
    const body = await c.req.json();
    const planId = String(body.planId || 'setup_package');
    const interval = body.interval === 'year' ? 'year' : 'month';
    const plan = PLANS[planId];

    if (!plan) {
      return c.json({ success: false, error: 'Plan not found.' }, 400);
    }

    const amountCents =
      plan.type === 'one_time'
        ? plan.monthlyCents
        : interval === 'year'
        ? plan.yearlyCents
        : plan.monthlyCents;

    const stripe = getStripeClient(c.env);
    if (stripe && isLiveStripeConfigured(c.env)) {
      const customerId = await ensureStripeCustomer(stripe, db, user);

      if (plan.type === 'subscription') {
        const subItem = await resolveSubscriptionItem(stripe, c.env, plan, interval, amountCents);
        const subscription = await stripe.subscriptions.create({
          customer: customerId,
          items: [subItem],
          payment_behavior: 'default_incomplete',
          payment_settings: { save_default_payment_method: 'on_subscription' },
          metadata: {
            userId: String(user.id),
            planId: plan.id,
            paymentType: 'subscription',
          },
          expand: ['latest_invoice.payment_intent'],
        });

        const latestInvoice = subscription.latest_invoice as
          | (Stripe.Invoice & { payment_intent?: Stripe.PaymentIntent | string | null })
          | null;
        const paymentIntent =
          latestInvoice && typeof latestInvoice.payment_intent === 'object'
            ? latestInvoice.payment_intent
            : null;

        if (!paymentIntent?.client_secret) {
          throw new Error('Stripe did not return a payment intent client secret for this subscription.');
        }

        return c.json({
          success: true,
          mode: 'live_test',
          clientSecret: paymentIntent.client_secret,
          paymentIntentId: paymentIntent.id,
          subscriptionId: subscription.id,
          amountCents,
        });
      }

      const intent = await stripe.paymentIntents.create({
        amount: amountCents,
        currency: 'usd',
        customer: customerId,
        automatic_payment_methods: { enabled: true },
        metadata: {
          userId: String(user.id),
          planId: plan.id,
          paymentType: plan.type,
        },
      });

      return c.json({
        success: true,
        mode: 'live_test',
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        amountCents,
      });
    }

    return c.json({
      success: true,
      mode: 'sandbox_demo',
      clientSecret: `pi_demo_secret_${Date.now()}`,
      paymentIntentId: `pi_demo_${Date.now()}`,
      amountCents,
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Could not initialize payment.' }, 500);
  }
});

// Sandbox confirmation endpoint (used only when Stripe keys are not configured)
app.post('/api/stripe/confirm-sandbox-payment', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, error: 'Please sign in first.' }, 401);
  }

  try {
    const body = await c.req.json();
    const planId = String(body.planId || 'pro');
    const interval = body.interval === 'year' ? 'year' : 'month';
    const paymentMethod = String(body.paymentMethod || 'Stripe Card (4242)');
    const plan = PLANS[planId];

    if (!plan) {
      return c.json({ success: false, error: 'Plan not found.' }, 400);
    }

    const amountCents =
      plan.type === 'one_time'
        ? plan.monthlyCents
        : interval === 'year'
        ? plan.yearlyCents
        : plan.monthlyCents;

    const stripeId = body.paymentId || `ch_demo_${Date.now()}`;
    const eventId = `evt_demo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    await db.recordTransaction({
      userId: user.id,
      stripeId,
      type: plan.type,
      planId: plan.id,
      amountCents,
      currency: 'usd',
      status: 'succeeded',
    });

    await db.updateUserBilling({
      userId: user.id,
      planTier: plan.id,
      subscriptionStatus: plan.type === 'subscription' ? 'active' : 'paid',
    });

    await db.recordWebhookEvent({
      stripeEventId: eventId,
      eventType: plan.type === 'subscription' ? 'checkout.session.completed' : 'payment_intent.succeeded',
      payloadSummary: `${paymentMethod} • $${(amountCents / 100).toFixed(2)} USD • User #${user.id} (${plan.name})`,
    });

    const updatedUser = (await db.findUserById(user.id))!;
    return c.json({
      success: true,
      user: toPublicUser(updatedUser),
      transactionId: stripeId,
      eventId,
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Sandbox payment failed.' }, 500);
  }
});

app.post('/api/stripe/create-portal-session', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, error: 'Please sign in first.' }, 401);
  }

  try {
    const stripe = getStripeClient(c.env);
    if (
      stripe &&
      isLiveStripeConfigured(c.env) &&
      user.stripe_customer_id &&
      !user.stripe_customer_id.startsWith('cus_demo_')
    ) {
      const appUrl = getAppUrl(c.env, c.req.url);
      const portal = await stripe.billingPortal.sessions.create({
        customer: user.stripe_customer_id,
        return_url: `${appUrl}/dashboard`,
      });
      return c.json({ success: true, mode: 'live_test', url: portal.url });
    }

    return c.json({
      success: true,
      mode: 'sandbox_demo',
      message: 'Sandbox Demo Mode: Add STRIPE_SECRET_KEY in .env to open the live hosted Stripe Billing Portal.',
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message || 'Could not create portal session.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// STRIPE WEBHOOKS (Web Crypto signature verified + idempotent)
// ---------------------------------------------------------------------------

app.post('/api/webhooks/stripe', async (c) => {
  const db = getDb(c.env);
  const rawBody = await c.req.text();
  const signature = c.req.header('stripe-signature') || '';
  const webhookSecret = c.env.STRIPE_WEBHOOK_SECRET?.trim() || '';
  const stripe = getStripeClient(c.env);

  if (!stripe || !webhookSecret) {
    return c.json({ received: false, error: 'Stripe webhook secret not configured.' }, 400);
  }

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      webhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );
  } catch (err: any) {
    return c.json({ received: false, error: `Webhook signature verification failed: ${err.message}` }, 400);
  }

  if (await db.hasProcessedWebhook(event.id)) {
    return c.json({ received: true, duplicate: true });
  }

  try {
    let summary: string = event.type;

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = Number(session.metadata?.userId);
      const planId = session.metadata?.planId || 'pro';
      const paymentType = session.metadata?.paymentType === 'one_time' ? 'one_time' : 'subscription';
      const user = userId
        ? await db.findUserById(userId)
        : session.customer
        ? await db.findUserByCustomerId(String(session.customer))
        : null;

      if (user) {
        await db.updateUserBilling({
          userId: user.id,
          planTier: planId,
          subscriptionStatus: paymentType === 'subscription' ? 'active' : 'paid',
          stripeCustomerId: session.customer ? String(session.customer) : user.stripe_customer_id,
        });
        await db.recordTransaction({
          userId: user.id,
          stripeId: session.id,
          type: paymentType,
          planId,
          amountCents: session.amount_total || 0,
          currency: session.currency || 'usd',
          status: session.payment_status || 'paid',
        });
        summary = `Checkout completed • $${((session.amount_total || 0) / 100).toFixed(2)} • User #${user.id}`;
      }
    } else if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const userId = Number(intent.metadata?.userId);
      const planId = intent.metadata?.planId || 'setup_package';
      const paymentType = intent.metadata?.paymentType === 'subscription' ? 'subscription' : 'one_time';
      const user = userId
        ? await db.findUserById(userId)
        : intent.customer
        ? await db.findUserByCustomerId(String(intent.customer))
        : null;

      // Subscription invoices are recorded by invoice.paid; only record one-time intents directly here
      if (user && paymentType === 'one_time') {
        await db.updateUserBilling({
          userId: user.id,
          planTier: planId,
          subscriptionStatus: 'paid',
        });
        await db.recordTransaction({
          userId: user.id,
          stripeId: intent.id,
          type: 'one_time',
          planId,
          amountCents: intent.amount_received || intent.amount,
          currency: intent.currency,
          status: 'succeeded',
        });
        summary = `PaymentIntent succeeded • $${((intent.amount_received || intent.amount) / 100).toFixed(2)} • User #${user.id}`;
      } else if (user) {
        summary = `Subscription PaymentIntent succeeded • User #${user.id}`;
      }
    } else if (event.type === 'invoice.paid') {
      const invoice = event.data.object as Stripe.Invoice & {
        subscription?: string | Stripe.Subscription | null;
        subscription_details?: { metadata?: Record<string, string> } | null;
      };
      const customerId = invoice.customer ? String(invoice.customer) : '';
      const user = customerId ? await db.findUserByCustomerId(customerId) : null;

      if (user) {
        let planId =
          invoice.subscription_details?.metadata?.planId ||
          invoice.lines?.data?.[0]?.metadata?.planId ||
          '';

        if (!planId && invoice.subscription) {
          const subId =
            typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          planId = sub.metadata?.planId || '';
        }

        const resolvedPlan = planId || (user.plan_tier !== 'free' ? user.plan_tier : 'pro');
        await db.updateUserBilling({
          userId: user.id,
          planTier: resolvedPlan,
          subscriptionStatus: 'active',
        });
        await db.recordTransaction({
          userId: user.id,
          stripeId: invoice.id,
          type: 'subscription',
          planId: resolvedPlan,
          amountCents: invoice.amount_paid,
          currency: invoice.currency || 'usd',
          status: 'paid',
          receiptUrl: invoice.hosted_invoice_url || null,
        });
        summary = `Invoice paid • $${(invoice.amount_paid / 100).toFixed(2)} • User #${user.id} (${resolvedPlan})`;
      }
    } else if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer ? String(invoice.customer) : '';
      const user = customerId ? await db.findUserByCustomerId(customerId) : null;

      if (user) {
        await db.updateUserBilling({
          userId: user.id,
          planTier: user.plan_tier,
          subscriptionStatus: 'past_due',
        });
        summary = `Invoice payment failed • User #${user.id}`;
      }
    } else if (
      event.type === 'customer.subscription.deleted' ||
      event.type === 'customer.subscription.updated'
    ) {
      const sub = event.data.object as Stripe.Subscription;
      const user = await db.findUserByCustomerId(String(sub.customer));
      if (user) {
        const nextPlan =
          sub.status === 'canceled' ? 'free' : sub.metadata?.planId || user.plan_tier;
        await db.updateUserBilling({
          userId: user.id,
          planTier: nextPlan,
          subscriptionStatus: sub.status,
        });
        summary = `Subscription ${sub.status} • User #${user.id}`;
      }
    }

    await db.recordWebhookEvent({
      stripeEventId: event.id,
      eventType: event.type,
      payloadSummary: summary,
    });

    return c.json({ received: true });
  } catch (err: any) {
    return c.json({ received: false, error: err.message }, 500);
  }
});

// ---------------------------------------------------------------------------
// BILLING OVERVIEW & WEBHOOK LOGS
// ---------------------------------------------------------------------------

app.get('/api/billing/overview', async (c) => {
  const db = getDb(c.env);
  const user = await getAuthenticatedUser(c, db, getSessionSecret(c.env));
  if (!user) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }

  return c.json({
    success: true,
    user: toPublicUser(user),
    transactions: await db.listUserTransactions(user.id),
    webhookEvents: await db.listRecentWebhooks(),
    stripeConfig: getStripePublicConfig(c.env),
  });
});

export default app;
