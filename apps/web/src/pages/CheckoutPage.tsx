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

/* Make Stripe's Payment Element look like the rest of PayFlow. */
const STRIPE_APPEARANCE: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#0c0d10',
    colorText: '#0c0d10',
    colorTextSecondary: '#6b6f7a',
    colorDanger: '#d92d20',
    colorBackground: '#ffffff',
    fontFamily: "'Geist', -apple-system, BlinkMacSystemFont, sans-serif",
    borderRadius: '10px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': { border: '1px solid #e7e7e4', boxShadow: '0 1px 2px rgba(12,13,16,0.04)' },
    '.Input:focus': { border: '1px solid #0c0d10', boxShadow: '0 0 0 3px rgba(12,13,16,0.06)' },
    '.Label': { fontWeight: '500', fontSize: '13px', color: '#2a2c33' },
    '.Tab': { border: '1px solid #e7e7e4' },
    '.Tab--selected': { border: '1px solid #0c0d10' },
  },
};
const STRIPE_FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap' }];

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
        <Lock size={14} /> Pay {money(amountCents)}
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
    <div className="checkout">
      {/* ---------- Summary ---------- */}
      <div className="checkout-summary">
        <Stagger onMount gap={0.07} className="checkout-col">
          <StaggerItem y={8}>
            <button
              className="nav-link back-link"
              style={{ marginLeft: -12, gap: 6 }}
              onClick={() => navigate('/#pricing')}
            >
              <ArrowLeft size={15} className="back-arrow" /> Back to plans
            </button>
          </StaggerItem>

          <StaggerItem style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="muted" style={{ fontSize: 14 }}>
              {isSub ? `Subscribe to ${plan.name}` : plan.name}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                {money(amountCents)}
              </span>
              <span className="muted" style={{ fontSize: 14 }}>
                {isSub ? `per ${interval}` : 'one time'}
              </span>
            </div>
          </StaggerItem>

          <StaggerItem className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="line-item">
              <div>
                <div style={{ fontWeight: 500 }}>{plan.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {isSub ? `Billed ${interval === 'year' ? 'yearly' : 'monthly'}` : 'Single payment'}
                </div>
              </div>
              <span>{money(isSub && interval === 'year' ? plan.monthlyCents * 12 : amountCents)}</span>
            </div>
            {yearlySavings > 0 && (
              <div className="line-item">
                <span className="muted">Yearly discount</span>
                <span style={{ color: 'var(--accent-ink)' }}>−{money(yearlySavings)}</span>
              </div>
            )}
            <hr />
            <div className="line-item" style={{ fontWeight: 600 }}>
              <span>Total due today</span>
              <span>{money(amountCents)}</span>
            </div>
          </StaggerItem>

          <StaggerItem>
          <ul className="feats" style={{ fontSize: 13.5, flex: 'none' }}>
            {plan.features.map((f) => (
              <li key={f}>
                <FeatCheck />
                {f}
              </li>
            ))}
          </ul>
          </StaggerItem>

          <StaggerItem
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: 'var(--subtle)',
              marginTop: 'auto',
              minWidth: 0,
            }}
          >
            <Logo size={16} /> Customer{' '}
            <code style={{ color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user.stripeCustomerId || 'pending'}
            </code>
          </StaggerItem>
        </Stagger>
      </div>

      {/* ---------- Payment ---------- */}
      <div className="checkout-pay">
        <motion.div
          className="checkout-col"
          initial={{ opacity: 0, y: reduce ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.15 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h2 className="h-card" style={{ fontSize: 20 }}>
              Payment
            </h2>
            <span className="badge badge-mono">{live ? 'test mode' : 'sandbox'}</span>
          </div>

          <div>
            <span className="field-label">Email</span>
            <div
              style={{
                height: 44,
                borderRadius: 12,
                border: '1px solid var(--line)',
                background: 'var(--surface-2)',
                display: 'flex',
                alignItems: 'center',
                padding: '0 14px',
                fontSize: 14,
                color: 'var(--ink-2)',
              }}
            >
              {user.email}
            </div>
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
              <span className="muted" style={{ fontSize: 12 }}>
                Test card
              </span>
              <span className="mono" style={{ fontSize: 13 }}>
                4242 4242 4242 4242 · 12/28 · 424
              </span>
            </div>
            <Btn variant="ghost" size="sm" onClick={copyCard} type="button" aria-label="Copy test card">
              <Copy size={14} />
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
                <Lock size={14} />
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
                  <span>Unable to load the payment form.</span>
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
              <ShieldCheck size={14} /> {live ? 'Secured by Stripe · test mode' : 'Sandbox mode · no real card is charged'}
            </span>
            <span>
              <Lock size={13} /> Card details never touch our servers
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
