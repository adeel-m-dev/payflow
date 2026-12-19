import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CircleCheck,
  CreditCard,
  Fingerprint,
  Lock,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Webhook,
  Zap,
} from 'lucide-react';
import type { PlanDefinition, User } from '../types';
import { Btn, FeatCheck, Logo } from '../components/ui';
import { EASE, Reveal, Segmented, Stagger, StaggerItem, WordReveal, scrollToId, spotlight } from '../components/motion';

interface LandingPageProps {
  plans: PlanDefinition[];
  user: User | null;
}

/* ---------------------------------------------------------------------------
   Hero product mock: checkout window, then the webhook log, then the toast.
   --------------------------------------------------------------------------- */
const HeroMock: React.FC<{ plan?: PlanDefinition }> = ({ plan }) => {
  const reduce = !!useReducedMotion();
  const price = plan ? (plan.monthlyCents / 100).toFixed(2) : '29.00';
  const pop = (delay: number, from: { x?: number; y?: number } = { y: 16 }) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3, delay } }
      : {
          initial: { opacity: 0, scale: 0.96, ...from },
          animate: { opacity: 1, scale: 1, x: 0, y: 0 },
          transition: { duration: 0.7, ease: EASE, delay },
        };

  return (
    <div className="mock" aria-hidden>
      <motion.div
        className="mock-window"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, rotateX: 8 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, ease: EASE, delay: 0.35 }}
        style={{ transformPerspective: 1200 }}
      >
        <div className="mock-bar">
          <i />
          <i />
          <i />
          <span className="url">checkout.payflow.dev/pay</span>
        </div>
        <div className="mock-body">
          <div className="mock-summary">
            <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: 10.5 }}>
              Subscribe to
            </div>
            <div style={{ fontWeight: 600, fontSize: 16, marginTop: 6, letterSpacing: '-0.02em' }}>
              {plan?.name || 'Pro SaaS'}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, margin: '14px 0 18px' }}>
              <span style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-0.04em' }}>${price}</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>/ month</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="mock-row">
                <span>Subtotal</span>
                <span>${price}</span>
              </div>
              <div className="mock-row">
                <span>Tax</span>
                <span>$0.00</span>
              </div>
              <hr />
              <div className="mock-row" style={{ color: 'var(--ink)', fontWeight: 500 }}>
                <span>Due today</span>
                <span>${price}</span>
              </div>
            </div>
          </div>
          <div className="mock-pay">
            <div className="mock-label">Email</div>
            <div className="mock-field" style={{ fontFamily: 'var(--font)' }}>
              alex@acme.co
            </div>
            <div className="mock-label">Card information</div>
            <div className="mock-field">
              4242 4242 4242 4242
              <CreditCard size={14} color="#9a9ea8" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div className="mock-field">12 / 28</div>
              <div className="mock-field">424</div>
            </div>
            <div className="mock-btn">
              <span className="mock-btn-shine" />
              <Lock size={12} style={{ marginRight: 6 }} /> Subscribe
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--subtle)', textAlign: 'center' }}>Powered by Stripe</div>
          </div>
        </div>
      </motion.div>

      <motion.div className="mock-log" {...pop(1.0, { x: 24 })}>
        <div className="mock-log-head">
          <span>webhooks</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="dot dot-pulse" /> live
          </span>
        </div>
        {[
          ['customer.created', '0.2s'],
          ['checkout.session.completed', '1.4s'],
          ['invoice.paid', '1.6s'],
        ].map(([evt, t], i) => (
          <motion.div
            className="mock-log-row"
            key={evt}
            initial={{ opacity: 0, x: reduce ? 0 : -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: 1.35 + i * 0.35 }}
          >
            <span className="ok">200</span>
            <span style={{ flex: 1, color: '#e7e9ee' }}>{evt}</span>
            <span style={{ color: '#5c606b' }}>{t}</span>
          </motion.div>
        ))}
      </motion.div>

      <motion.div className="mock-toast-pos" {...pop(2.5, { y: 20 })}>
        <div className="mock-toast">
          <span className="ico">
            <CircleCheck size={16} />
          </span>
          <div>
            <div style={{ fontWeight: 500 }}>Payment succeeded</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>Plan upgraded to Pro</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

/* A feature card: grid placement on the outer element, hover lift + spotlight on the inner. */
const Feature: React.FC<{ span: string; children: React.ReactNode }> = ({ span, children }) => (
  <StaggerItem className={span}>
    <div className="card card-hover spot feature" onMouseMove={spotlight}>
      {children}
    </div>
  </StaggerItem>
);

export const LandingPage: React.FC<LandingPageProps> = ({ plans, user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = !!useReducedMotion();
  const [interval, setInterval] = useState<'month' | 'year'>('month');

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      setTimeout(() => scrollToId(id), 50);
    }
  }, [location.hash]);

  const subscriptionPlans = plans.filter((p) => p.type === 'subscription');
  const oneTimePlan = plans.find((p) => p.type === 'one_time');
  const featured = plans.find((p) => p.popular);

  const handleSelectPlan = (plan: PlanDefinition) => {
    const target = `/checkout?plan=${plan.id}&interval=${interval}`;
    if (!user) navigate(`/auth?tab=signup&redirect=${encodeURIComponent(target)}`);
    else navigate(target);
  };

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-glow hero-glow-a" aria-hidden />
        <div className="hero-glow hero-glow-b" aria-hidden />
        <div className="container hero-grid">
          <div className="hero-copy">
            <Stagger onMount gap={0.1} style={{ display: 'contents' }}>
              <StaggerItem style={{ alignSelf: 'flex-start' }}>
                <span className="pill pill-glow">
                  <span className="badge badge-success" style={{ height: 18, fontSize: 11, padding: '0 6px' }}>
                    New
                  </span>
                  Hosted Checkout + Elements, one codebase
                </span>
              </StaggerItem>
            </Stagger>

            <WordReveal
              className="h-display"
              text="Signups and Stripe billing, wired up in a day."
              mutedFrom={4}
              delay={0.15}
            />

            <Stagger onMount gap={0.1} delay={0.65} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <StaggerItem>
                <p className="lead" style={{ maxWidth: 520 }}>
                  A production-ready starter: secure auth, automatic Stripe customers, subscriptions and one-time
                  payments, a billing portal, and webhooks you can trust.
                </p>
              </StaggerItem>
              <StaggerItem className="hero-cta">
                <Btn
                  size="lg"
                  variant="primary"
                  className="btn-shine"
                  onClick={() => navigate(user ? '/dashboard' : '/auth?tab=signup')}
                >
                  {user ? 'Open dashboard' : 'Try the live demo'}
                  <ArrowRight size={16} className="arrow-nudge" />
                </Btn>
                <Btn size="lg" variant="secondary" onClick={() => scrollToId('pricing')}>
                  View pricing
                </Btn>
              </StaggerItem>
              <StaggerItem className="hero-meta">
                <span>
                  <Check size={14} color="var(--accent)" /> Test card 4242 ready
                </span>
                <span>
                  <Check size={14} color="var(--accent)" /> No Stripe keys needed
                </span>
                <span>
                  <Check size={14} color="var(--accent)" /> Verified webhooks
                </span>
              </StaggerItem>
            </Stagger>
          </div>
          <HeroMock plan={featured} />
        </div>
      </section>

      {/* ---------- Stack strip ---------- */}
      <div className="strip">
        <Stagger className="container strip-inner" gap={0.06}>
          <StaggerItem y={8} className="strip-label">
            Every Stripe surface, already integrated
          </StaggerItem>
          <div className="strip-items">
            {[
              [CreditCard, 'Checkout'],
              [Lock, 'Payment Element'],
              [Receipt, 'Billing Portal'],
              [RefreshCw, 'Subscriptions'],
              [Webhook, 'Webhooks'],
            ].map(([Icon, label]) => {
              const I = Icon as typeof CreditCard;
              return (
                <StaggerItem y={8} key={label as string}>
                  <span>
                    <I size={14} /> {label as string}
                  </span>
                </StaggerItem>
              );
            })}
          </div>
        </Stagger>
      </div>

      {/* ---------- Features ---------- */}
      <section className="section" id="features">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Features</span>
            <h2 className="h-section">The boring payment plumbing, done properly.</h2>
            <p className="lead lead-sm">
              The parts that usually take weeks to get right, built and tested so you can focus on the product.
            </p>
          </Reveal>

          <Stagger className="bento" gap={0.1}>
            <Feature span="span-4">
              <div className="icon-tile">
                <Webhook size={18} />
              </div>
              <h3 className="h-card">Signature-verified, idempotent webhooks</h3>
              <p className="muted" style={{ margin: 0, maxWidth: 480 }}>
                Every event is checked against <code>stripe-signature</code>, de-duplicated, logged, and synced to
                the user&apos;s plan, so retries never double-charge your logic.
              </p>
              <pre className="code">
                <span className="c">// POST /api/webhooks/stripe</span>
                {'\n'}
                <span className="k">const</span> event = <span className="k">await</span> stripe.webhooks.
                <span className="f">constructEventAsync</span>(body, sig, secret);
                {'\n'}
                <span className="k">if</span> (<span className="k">await</span> <span className="f">alreadyProcessed</span>(event.id)){' '}
                <span className="k">return</span>;
                {'\n'}
                <span className="k">switch</span> (event.type) {'{'} <span className="k">case</span>{' '}
                <span className="s">&apos;invoice.paid&apos;</span>: <span className="f">renewPlan</span>(); {'}'}
              </pre>
            </Feature>

            <Feature span="span-2">
              <div className="icon-tile">
                <Fingerprint size={18} />
              </div>
              <h3 className="h-card">Auth that syncs to Stripe</h3>
              <p className="muted" style={{ margin: 0 }}>
                PBKDF2-hashed passwords, HttpOnly sessions, and a Stripe Customer created on every signup.
              </p>
              <div className="flow-list">
                <div className="flow-item">
                  <span>alex@acme.co</span>
                  <span className="badge badge-success">signed up</span>
                </div>
                <div className="flow-item">
                  <code style={{ fontSize: 12 }}>cus_Q8x2…Lm4</code>
                  <span className="badge">linked</span>
                </div>
              </div>
            </Feature>

            <Feature span="span-3">
              <div className="icon-tile">
                <CreditCard size={18} />
              </div>
              <h3 className="h-card">Two checkout flows</h3>
              <p className="muted" style={{ margin: 0 }}>
                Keep users on your site with the embedded Payment Element, or redirect to Stripe&apos;s hosted page
                with Apple Pay and Google Pay.
              </p>
            </Feature>

            <Feature span="span-3">
              <div className="icon-tile">
                <Receipt size={18} />
              </div>
              <h3 className="h-card">Self-serve billing</h3>
              <p className="muted" style={{ margin: 0 }}>
                Customers update cards, switch plans, and download invoices in the Stripe Billing Portal. No support
                tickets.
              </p>
            </Feature>
          </Stagger>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section section-tight" id="how">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 className="h-section">From signup to paid in four steps.</h2>
          </Reveal>
          <Stagger className="steps" gap={0.12}>
            <motion.div
              className="steps-progress"
              aria-hidden
              variants={{
                hidden: { scaleX: 0 },
                show: { scaleX: 1, transition: { duration: reduce ? 0 : 1.4, ease: EASE } },
              }}
            />
            {[
              ['User signs up', 'Credentials are hashed and a session cookie is issued.'],
              ['Customer created', 'A Stripe Customer is created and linked to the account.'],
              ['Checkout', 'The embedded Payment Element or Hosted Checkout takes the payment.'],
              ['Webhook syncs', 'The verified event upgrades the plan and records the invoice.'],
            ].map(([title, desc], i) => (
              <StaggerItem className="step" key={title}>
                <span className="step-num">0{i + 1}</span>
                <h3 className="h-card">{title}</h3>
                <p>{desc}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section className="section section-tight" id="pricing">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">Pricing</span>
            <h2 className="h-section">Simple, predictable pricing.</h2>
            <p className="lead lead-sm">Pick a plan to run a real test checkout. No real card is ever charged.</p>
            <div style={{ marginTop: 10 }}>
              <Segmented
                id="pricing-interval"
                value={interval}
                onChange={setInterval}
                options={[
                  { value: 'month', label: 'Monthly' },
                  {
                    value: 'year',
                    label: (
                      <>
                        Yearly <span className="badge badge-success" style={{ height: 18, fontSize: 11 }}>−20%</span>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          </Reveal>

          <Stagger className="pricing" gap={0.1}>
            {subscriptionPlans.map((plan) => {
              const perMonth = interval === 'year' ? plan.yearlyCents / 12 : plan.monthlyCents;
              const isCurrent = user?.planTier === plan.id;
              const featuredPlan = !!plan.popular;

              return (
                <StaggerItem key={plan.id} style={{ display: 'flex' }}>
                  <div
                    className={`card card-hover spot plan ${featuredPlan ? 'featured' : ''}`}
                    onMouseMove={spotlight}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 className="h-card">{plan.name}</h3>
                      {featuredPlan && <span className="badge badge-popular">Most popular</span>}
                    </div>
                    <p className="muted" style={{ margin: '-8px 0 0', fontSize: 14, minHeight: 44 }}>
                      {plan.description}
                    </p>
                    <div>
                      <div className="price">
                        <span className="price-num">
                          $
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={Math.round(perMonth / 100)}
                              style={{ display: 'inline-block' }}
                              initial={{ opacity: 0, y: reduce ? 0 : -14, filter: reduce ? 'none' : 'blur(4px)' }}
                              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                              exit={{ opacity: 0, y: reduce ? 0 : 14, filter: reduce ? 'none' : 'blur(4px)' }}
                              transition={{ duration: 0.35, ease: EASE }}
                            >
                              {Math.round(perMonth / 100)}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        <span className="muted" style={{ fontSize: 14 }}>
                          / month
                        </span>
                      </div>
                      <div className="muted" style={{ fontSize: 13, marginTop: 8, minHeight: 20 }}>
                        {interval === 'year' ? `$${Math.round(plan.yearlyCents / 100)} billed yearly` : 'Billed monthly'}
                      </div>
                    </div>
                    <Btn
                      block
                      size="lg"
                      variant={featuredPlan ? 'on-dark' : 'secondary'}
                      disabled={isCurrent}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {isCurrent ? 'Current plan' : `Get ${plan.name}`}
                      {!isCurrent && <ArrowRight size={15} className="arrow-nudge" />}
                    </Btn>
                    <hr />
                    <ul className="feats">
                      {plan.features.map((f) => (
                        <li key={f}>
                          <FeatCheck />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>

          {oneTimePlan && (
            <Reveal>
              <div className="setup card-hover">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', zIndex: 1 }}>
                  <span className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>
                    <Zap size={12} /> One-time payment
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                    <h3 className="h-section" style={{ fontSize: 26 }}>
                      {oneTimePlan.name}
                    </h3>
                    <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--muted)' }}>
                      ${(oneTimePlan.monthlyCents / 100).toFixed(0)}
                    </span>
                  </div>
                  <p className="muted" style={{ margin: 0 }}>
                    {oneTimePlan.description}
                  </p>
                  <div className="setup-feats">
                    {oneTimePlan.features.map((f) => (
                      <span key={f}>
                        <Check size={14} color="var(--accent)" />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <Btn
                  size="lg"
                  variant="primary"
                  onClick={() => handleSelectPlan(oneTimePlan)}
                  style={{ position: 'relative', zIndex: 1 }}
                >
                  Book setup · ${(oneTimePlan.monthlyCents / 100).toFixed(0)}
                  <ArrowRight size={15} className="arrow-nudge" />
                </Btn>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="container">
        <Reveal y={28}>
          <div className="cta-band">
            <motion.div
              initial={{ scale: reduce ? 1 : 0.6, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.25 }}
              className="cta-icon"
            >
              <ShieldCheck size={26} color="#34d399" />
            </motion.div>
            <h2 className="h-section" style={{ maxWidth: 640 }}>
              See the whole flow in under a minute.
            </h2>
            <p style={{ color: '#a3a6ae', margin: 0, maxWidth: 480, fontSize: 16 }}>
              Create an account, pay with a test card, and watch the webhook upgrade your plan in real time.
            </p>
            <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Btn
                size="lg"
                variant="on-dark"
                className="btn-shine"
                onClick={() => navigate(user ? '/dashboard' : '/auth?tab=signup')}
              >
                {user ? 'Open dashboard' : 'Start the demo'}
                <ArrowRight size={16} className="arrow-nudge" />
              </Btn>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <span className="brand" style={{ fontSize: 15 }}>
                <Logo size={22} /> PayFlow
              </span>
              <p className="muted" style={{ margin: 0, fontSize: 13.5, maxWidth: 280 }}>
                Signup, subscriptions and webhooks on Stripe, ready to ship.
              </p>
            </div>
            <div className="footer-cols">
              <div className="footer-col">
                <span className="footer-head">Product</span>
                <button onClick={() => scrollToId('features')}>Features</button>
                <button onClick={() => scrollToId('how')}>How it works</button>
                <button onClick={() => scrollToId('pricing')}>Pricing</button>
              </div>
              <div className="footer-col">
                <span className="footer-head">Account</span>
                {user ? (
                  <button onClick={() => navigate('/dashboard')}>Dashboard</button>
                ) : (
                  <>
                    <button onClick={() => navigate('/auth?tab=signup')}>Sign up</button>
                    <button onClick={() => navigate('/auth?tab=login')}>Log in</button>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} PayFlow</span>
            <span>Stripe test mode · No real charges are made</span>
          </div>
        </div>
      </footer>
    </>
  );
};
