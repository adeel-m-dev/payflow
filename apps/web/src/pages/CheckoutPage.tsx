import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { message } from 'antd';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Copy, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import type { Appearance } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { api } from '../api';
import type { PlanDefinition, StripeConfig, User } from '../types';
import { Btn, FeatCheck, Logo, money } from '../components/ui';
import { EASE, Segmented, Stagger, StaggerItem } from '../components/motion';

/* Stripe's Payment Element themed with the PayFlow tokens. */
const STRIPE_APPEARANCE: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#2b5bff',
    colorText: '#0b1437',
    colorTextSecondary: '#525d78',
    colorTextPlaceholder: '#8f97ad',
    colorDanger: '#c8322b',
    colorBackground: '#ffffff',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    fontSizeBase: '14px',
    borderRadius: '8px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': { border: '1px solid #d4d9e6', boxShadow: '0 1px 2px rgba(11,20,55,0.05)' },
    '.Input:hover': { border: '1px solid #b3bbd0' },
    '.Input:focus': { border: '1px solid #2b5bff', boxShadow: '0 0 0 3px rgba(43,91,255,0.16)' },
    '.Label': { fontWeight: '500', fontSize: '13px', color: '#283152' },
    '.Tab': { border: '1px solid #d4d9e6', boxShadow: 'none' },
    '.Tab--selected': { border: '1px solid #2b5bff', boxShadow: '0 0 0 1px #2b5bff' },
  },
};
const STRIPE_FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap' }];

const FormSkeleton: React.FC = () => (
  <div className="skeleton-form" aria-label="Preparing secure Stripe payment form">
    <div className="sk sk-label" />
    <div className="sk sk-input" />
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <div className="sk sk-input" />
      <div className="sk sk-input" />
    </div>
    <div className="sk sk-label" style={{ width: '30%' }} />
    <div className="sk sk-input" />
    <div className="sk sk-btn" />
  </div>
);

interface CheckoutPageProps {
  plans: PlanDefinition[];
  stripeConfig: StripeConfig | null;
  user: User | null;
  onUserUpdated: (user: User) => void;
}

const LiveStripeElementForm: React.FC<{
  plan: PlanDefinition;
  amountCents: number;
  onSuccess: () => void;
}> = ({ plan, amountCents, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/payment/success?plan=${plan.id}`,
      },
      redirect: 'if_required',
    });

    if (error) {
      message.error(error.message || 'Payment failed');
      setSubmitting(false);
    } else {
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <Btn type="submit" variant="primary" size="lg" block loading={submitting} disabled={!stripe} style={{ marginTop: 20 }}>
        {!submitting && <Lock size={14} />} {submitting ? 'Processing…' : `Pay ${money(amountCents)}`}
      </Btn>
    </form>
  );
};

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ plans, stripeConfig, user, onUserUpdated }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const planId = searchParams.get('plan') || 'pro';
  const interval = searchParams.get('interval') === 'year' ? 'year' : 'month';
  const plan = plans.find((p) => p.id === planId) || plans[0];

  const reduce = !!useReducedMotion();
  const [checkoutMode, setCheckoutMode] = useState<'hosted' | 'embedded'>('embedded');
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [initializingEmbedded, setInitializingEmbedded] = useState(false);

  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12 / 28');
  const [cvc, setCvc] = useState('424');

  const stripePromise = useMemo(() => {
    if (stripeConfig?.mode === 'live_test' && stripeConfig.publishableKey) {
      return loadStripe(stripeConfig.publishableKey);
    }
    return null;
  }, [stripeConfig]);

  useEffect(() => {
    if (!user) {
      navigate(`/auth?tab=signup&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }, [user, navigate]);

  useEffect(() => {
    if (checkoutMode === 'embedded' && stripeConfig?.mode === 'live_test' && plan && user) {
      setInitializingEmbedded(true);
      setClientSecret(null);
      api
        .post<{ success: boolean; clientSecret?: string }>('/api/stripe/create-payment-intent', {
          planId: plan.id,
          interval,
        })
        .then((res) => {
          if (res.clientSecret) setClientSecret(res.clientSecret);
        })
        .catch((err) => message.error(err.message))
        .finally(() => setInitializingEmbedded(false));
    }
  }, [checkoutMode, stripeConfig, plan, interval, user]);

  if (!plan || !user) return null;

  const live = stripeConfig?.mode === 'live_test';
  const isSub = plan.type === 'subscription';
  const amountCents = !isSub ? plan.monthlyCents : interval === 'year' ? plan.yearlyCents : plan.monthlyCents;
  const yearlySavings = isSub && interval === 'year' ? plan.monthlyCents * 12 - plan.yearlyCents : 0;

  const handleHostedCheckout = async () => {
    setLoading(true);
    try {
      const res = await api.post<{
        success: boolean;
        mode: 'live_test' | 'sandbox_demo';
        url?: string;
        sessionId: string;
      }>('/api/stripe/create-checkout-session', { planId: plan.id, interval });

      if (res.mode === 'live_test' && res.url) {
        window.location.href = res.url;
        return;
      }

      const confirm = await api.post<{ success: boolean; user: User; transactionId: string }>(
        '/api/stripe/confirm-sandbox-payment',
        { planId: plan.id, interval, paymentId: res.sessionId, paymentMethod: 'Stripe Hosted Checkout (Demo)' }
      );
      onUserUpdated(confirm.user);
      navigate(`/payment/success?plan=${plan.id}&tx=${confirm.transactionId}`);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxCardPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const confirm = await api.post<{ success: boolean; user: User; transactionId: string }>(
        '/api/stripe/confirm-sandbox-payment',
        { planId: plan.id, interval, paymentMethod: `Card ending ${cardNumber.slice(-4)}` }
      );
      onUserUpdated(confirm.user);
      navigate(`/payment/success?plan=${plan.id}&tx=${confirm.transactionId}`);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyCard = () => {
    navigator.clipboard?.writeText('4242424242424242');
    message.success('Test card number copied');
  };

  return (
    <main className="checkout">
      {/* ---------- Summary ---------- */}
      <section className="checkout-summary" aria-label="Order summary">
        <Stagger onMount gap={0.06} className="checkout-col">
          <StaggerItem y={6}>
            <button className="nav-link back-link" onClick={() => navigate('/#pricing')}>
              <ArrowLeft size={15} className="back-arrow" /> Back to plans
            </button>
          </StaggerItem>

          <StaggerItem style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="muted" style={{ fontSize: 14 }}>
              {isSub ? `Subscribe to ${plan.name}` : plan.name}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <span className="checkout-amount">{money(amountCents)}</span>
              <span className="muted" style={{ fontSize: 14 }}>
                {isSub ? `per ${interval}` : 'one time'}
              </span>
            </div>
          </StaggerItem>

          <StaggerItem className="card order">
            <div className="line-item">
              <div>
                <div style={{ fontWeight: 600 }}>{plan.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {isSub ? `Billed ${interval === 'year' ? 'yearly' : 'monthly'}` : 'Single payment'}
                </div>
              </div>
              <span className="mono">{money(isSub && interval === 'year' ? plan.monthlyCents * 12 : amountCents)}</span>
            </div>
            {yearlySavings > 0 && (
              <div className="line-item">
                <span className="muted">Yearly discount</span>
                <span className="mono" style={{ color: 'var(--success)' }}>−{money(yearlySavings)}</span>
              </div>
            )}
            <div className="line-item">
              <span className="muted">Tax</span>
              <span className="mono muted">$0.00</span>
            </div>
            <hr />
            <div className="line-item" style={{ fontWeight: 600 }}>
              <span>Total due today</span>
              <span className="mono">{money(amountCents)}</span>
            </div>
          </StaggerItem>

          <StaggerItem>
            <ul className="feats" style={{ fontSize: 13.5 }}>
              {plan.features.map((f) => (
                <li key={f}>
                  <FeatCheck />
                  {f}
                </li>
              ))}
            </ul>
          </StaggerItem>

          <StaggerItem className="customer-line">
            <Logo size={16} /> Stripe customer <code>{user.stripeCustomerId || 'pending'}</code>
          </StaggerItem>
        </Stagger>
      </section>

      {/* ---------- Payment ---------- */}
      <section className="checkout-pay" aria-label="Payment">
        <motion.div
          className="checkout-col"
          initial={{ opacity: 0, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE, delay: 0.1 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h1 className="h-sub" style={{ fontSize: 22 }}>
              Payment details
            </h1>
            <span className={`badge ${live ? 'badge-accent' : 'badge-warn'}`}>{live ? 'Test mode' : 'Sandbox'}</span>
          </div>

          <div>
            <span className="field-label">Email</span>
            <div className="readonly-field">{user.email}</div>
          </div>

          <div>
            <span className="field-label">Checkout flow</span>
            <Segmented
              id="checkout-flow"
              block
              value={checkoutMode}
              onChange={setCheckoutMode}
              options={[
                { value: 'embedded', label: (<><Lock size={14} /> Embedded form</>) },
                { value: 'hosted', label: (<><ExternalLink size={14} /> Hosted page</>) },
              ]}
            />
          </div>

          <div className="test-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 12, color: 'var(--accent-ink)', fontWeight: 500 }}>
                Test card
              </span>
              <span className="mono">
                4242 4242 4242 4242 <span style={{ whiteSpace: 'nowrap' }}>· 12/28 · 424</span>
              </span>
            </div>
            <Btn variant="secondary" size="sm" onClick={copyCard} type="button" aria-label="Copy test card number">
              <Copy size={14} /> Copy
            </Btn>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={checkoutMode}
            initial={{ opacity: 0, y: reduce ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
          {checkoutMode === 'hosted' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                You&apos;ll be redirected to Stripe&apos;s secure checkout page. Cards, Apple Pay and Google Pay are
                supported. Your plan updates through the <code>checkout.session.completed</code> webhook.
              </p>
              <Btn variant="primary" size="lg" block loading={loading} onClick={handleHostedCheckout}>
                {!loading && <ExternalLink size={14} />}
                {live ? `Continue to Stripe · ${money(amountCents)}` : `Simulate checkout · ${money(amountCents)}`}
              </Btn>
            </div>
          ) : live ? (
            stripePromise && clientSecret ? (
              <Elements stripe={stripePromise} options={{ clientSecret, appearance: STRIPE_APPEARANCE, fonts: STRIPE_FONTS }}>
                <LiveStripeElementForm
                  plan={plan}
                  amountCents={amountCents}
                  onSuccess={() => navigate(`/payment/success?plan=${plan.id}`)}
                />
              </Elements>
            ) : (
              initializingEmbedded ? (
                <FormSkeleton />
              ) : (
                <div className="form-error">
                  <span>
                    <b>The payment form couldn’t load.</b> Check your connection, or continue on Stripe’s hosted page.
                  </span>
                  <Btn variant="secondary" size="sm" onClick={() => setCheckoutMode('hosted')}>
                    Use hosted page instead
                  </Btn>
                </div>
              )
            )
          ) : (
            <form onSubmit={handleSandboxCardPay} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <span className="field-label">Card information</span>
                <div className="card-group">
                  <input
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="1234 1234 1234 1234"
                    aria-label="Card number"
                    required
                  />
                  <div className="row">
                    <input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="MM / YY" aria-label="Expiry" required />
                    <input value={cvc} onChange={(e) => setCvc(e.target.value)} placeholder="CVC" aria-label="CVC" required />
                  </div>
                </div>
              </div>
              <Btn type="submit" variant="primary" size="lg" block loading={loading}>
                <Lock size={14} /> Pay {money(amountCents)}
              </Btn>
            </form>
          )}
          </motion.div>
          </AnimatePresence>

          <div className="trust-row">
            <span>
              <ShieldCheck size={15} /> {live ? 'Payments processed by Stripe in test mode' : 'Sandbox mode, no real card is charged'}
            </span>
            <span>
              <Lock size={15} /> Card details go straight to Stripe, never to our servers
            </span>
          </div>
        </motion.div>
      </section>
    </main>
  );
};
