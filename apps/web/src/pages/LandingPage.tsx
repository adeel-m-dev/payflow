import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

interface LandingPageProps {
  plans: PlanDefinition[];
  user: User | null;
}

const HeroMock: React.FC<{ plan?: PlanDefinition }> = ({ plan }) => {
  const price = plan ? (plan.monthlyCents / 100).toFixed(2) : '29.00';
  return (
    <div className="mock" aria-hidden>
      <div className="mock-window">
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
              <Lock size={12} style={{ marginRight: 6 }} /> Subscribe
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--subtle)', textAlign: 'center' }}>Powered by Stripe</div>
          </div>
        </div>
      </div>

      <div className="mock-toast">
        <span className="ico">
          <CircleCheck size={16} />
        </span>
        <div>
          <div style={{ fontWeight: 500 }}>Payment succeeded</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>Plan upgraded to Pro</div>
        </div>
      </div>

      <div className="mock-log">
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
        ].map(([evt, t]) => (
          <div className="mock-log-row" key={evt}>
            <span className="ok">200</span>
            <span style={{ flex: 1, color: '#e7e9ee' }}>{evt}</span>
            <span style={{ color: '#5c606b' }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ plans, user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [interval, setInterval] = useState<'month' | 'year'>('month');

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50);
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

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="pill" style={{ alignSelf: 'flex-start' }}>
              <span className="badge badge-success" style={{ height: 18, fontSize: 11, padding: '0 6px' }}>
                New
              </span>
              Hosted Checkout + Elements, one codebase
            </span>
            <h1 className="h-display">
              Signups and Stripe billing, <span style={{ color: 'var(--muted)' }}>wired up in a day.</span>
            </h1>
            <p className="lead" style={{ maxWidth: 520 }}>
              A production-ready starter: secure auth, automatic Stripe customers, subscriptions and one-time
              payments, a billing portal, and webhooks you can trust.
            </p>
            <div className="hero-cta">
              <Btn
                size="lg"
                variant="primary"
                onClick={() => navigate(user ? '/dashboard' : '/auth?tab=signup')}
              >
                {user ? 'Open dashboard' : 'Try the live demo'}
                <ArrowRight size={16} />
              </Btn>
              <Btn size="lg" variant="secondary" onClick={() => scrollTo('pricing')}>
                View pricing
              </Btn>
            </div>
            <div className="hero-meta">
              <span>
                <Check size={14} color="var(--accent)" /> Test card 4242 ready
              </span>
              <span>
                <Check size={14} color="var(--accent)" /> No Stripe keys needed
              </span>
              <span>
                <Check size={14} color="var(--accent)" /> Verified webhooks
              </span>
            </div>
          </div>
          <HeroMock plan={featured} />
        </div>
      </section>

      {/* ---------- Stack strip ---------- */}
      <div className="strip">
        <div className="container strip-inner" style={{ padding: '18px 24px' }}>
          <span className="strip-label">Every Stripe surface, already integrated</span>
          <div className="strip-items">
            <span>
              <CreditCard size={14} /> Checkout
            </span>
            <span>
              <Lock size={14} /> Payment Element
            </span>
            <span>
              <Receipt size={14} /> Billing Portal
            </span>
            <span>
              <RefreshCw size={14} /> Subscriptions
            </span>
            <span>
              <Webhook size={14} /> Webhooks
            </span>
          </div>
        </div>
      </div>

      {/* ---------- Features ---------- */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Features</span>
            <h2 className="h-section">The boring payment plumbing, done properly.</h2>
            <p className="lead" style={{ fontSize: 17 }}>
              The parts that usually take weeks to get right, built and tested so you can focus on the product.
            </p>
          </div>

          <div className="bento">
            <div className="card span-4">
              <div className="icon-tile">
                <Webhook size={18} />
              </div>
              <h3 className="h-card">Signature-verified, idempotent webhooks</h3>
              <p className="muted" style={{ margin: 0, maxWidth: 480 }}>
                Every event is checked against <code>stripe-signature</code>, de-duplicated, logged, and
                synced to the user&apos;s plan, so retries never double-charge your logic.
              </p>
              <pre className="code">
                <span className="c">// POST /api/webhooks/stripe</span>
                {'\n'}
                <span className="k">const</span> event = stripe.webhooks.<span className="f">constructEvent</span>(body, sig, secret);
                {'\n'}
                <span className="k">if</span> (<span className="k">await</span> <span className="f">alreadyProcessed</span>(event.id)) <span className="k">return</span>;
                {'\n'}
                <span className="k">switch</span> (event.type) {'{'} <span className="k">case</span>{' '}
                <span className="s">&apos;checkout.session.completed&apos;</span>: <span className="f">upgradePlan</span>(); {'}'}
              </pre>
            </div>

            <div className="card span-2">
              <div className="icon-tile">
                <Fingerprint size={18} />
              </div>
              <h3 className="h-card">Auth that syncs to Stripe</h3>
              <p className="muted" style={{ margin: 0 }}>
                Bcrypt-hashed passwords, HttpOnly sessions, and a Stripe Customer created on every signup.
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
            </div>

            <div className="card span-3">
              <div className="icon-tile">
                <CreditCard size={18} />
              </div>
              <h3 className="h-card">Two checkout flows</h3>
              <p className="muted" style={{ margin: 0 }}>
                Redirect to Stripe&apos;s hosted page with Apple Pay and Google Pay, or keep users on your site
                with the embedded Payment Element.
              </p>
            </div>

            <div className="card span-3">
              <div className="icon-tile">
                <Receipt size={18} />
              </div>
              <h3 className="h-card">Self-serve billing</h3>
              <p className="muted" style={{ margin: 0 }}>
                Customers update cards, switch plans, and download invoices in the Stripe Billing Portal. No
                support tickets.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section" id="how" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 className="h-section">From signup to paid in four steps.</h2>
          </div>
          <div className="steps">
            {[
              ['User signs up', 'Credentials are hashed and a session cookie is issued.'],
              ['Customer created', 'A Stripe Customer is created and linked to the account.'],
              ['Checkout', 'Hosted Checkout or the embedded Payment Element takes the payment.'],
              ['Webhook syncs', 'The verified event upgrades the plan and records the invoice.'],
            ].map(([title, desc], i) => (
              <div className="step" key={title}>
                <span className="step-num">0{i + 1}</span>
                <h3 className="h-card">{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section className="section" id="pricing" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">Pricing</span>
            <h2 className="h-section">Simple, predictable pricing.</h2>
            <p className="lead" style={{ fontSize: 17 }}>
              Pick a plan to run a real test checkout. Nothing is charged in sandbox mode.
            </p>
            <div className="toggle" role="tablist" style={{ marginTop: 10 }}>
              <button className={interval === 'month' ? 'on' : ''} onClick={() => setInterval('month')}>
                Monthly
              </button>
              <button className={interval === 'year' ? 'on' : ''} onClick={() => setInterval('year')}>
                Yearly <span className="badge badge-success" style={{ height: 18, fontSize: 11 }}>−20%</span>
              </button>
            </div>
          </div>

          <div className="pricing">
            {subscriptionPlans.map((plan) => {
              const perMonth = interval === 'year' ? plan.yearlyCents / 12 : plan.monthlyCents;
              const isCurrent = user?.planTier === plan.id;
              const featuredPlan = !!plan.popular;

              return (
                <div key={plan.id} className={`card plan ${featuredPlan ? 'featured' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 className="h-card">{plan.name}</h3>
                    {featuredPlan && (
                      <span className="badge" style={{ background: 'rgba(52,211,153,0.15)', color: '#34d399' }}>
                        Most popular
                      </span>
                    )}
                  </div>
                  <p className="muted" style={{ margin: '-8px 0 0', fontSize: 14, minHeight: 44 }}>
                    {plan.description}
                  </p>
                  <div>
                    <div className="price">
                      <span className="price-num">${Math.round(perMonth / 100)}</span>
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
                    {!isCurrent && <ArrowRight size={15} />}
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
              );
            })}
          </div>

          {oneTimePlan && (
            <div className="setup">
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
                <ArrowRight size={15} />
              </Btn>
            </div>
          )}
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="container">
        <div className="cta-band">
          <ShieldCheck size={28} color="#34d399" />
          <h2 className="h-section" style={{ maxWidth: 640 }}>
            See the whole flow in under a minute.
          </h2>
          <p style={{ color: '#a3a6ae', margin: 0, maxWidth: 480, fontSize: 16 }}>
            Create an account, pay with a test card, and watch the webhook upgrade your plan in real time.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Btn size="lg" variant="on-dark" onClick={() => navigate(user ? '/dashboard' : '/auth?tab=signup')}>
              {user ? 'Open dashboard' : 'Start the demo'}
              <ArrowRight size={16} />
            </Btn>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <span className="brand" style={{ fontSize: 15, color: 'var(--ink)' }}>
            <Logo size={22} /> PayFlow
          </span>
          <span>Stripe sandbox demo · No real charges are made</span>
        </div>
      </footer>
    </>
  );
};
