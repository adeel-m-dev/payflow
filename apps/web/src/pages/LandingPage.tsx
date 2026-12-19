import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CreditCard,
  Database,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Repeat,
  ShieldCheck,
  UserPlus,
  Webhook,
  Zap,
} from 'lucide-react';
import type { PlanDefinition, User } from '../types';
import { Btn, FeatCheck, Logo, money } from '../components/ui';
import { FlowDiagram } from '../components/FlowDiagram';
import { EASE, Reveal, Segmented, Stagger, StaggerItem, WordReveal, scrollToId } from '../components/motion';

interface LandingPageProps {
  plans: PlanDefinition[];
  user: User | null;
}

/* ---------------------------------------------------------------------------
   Product snippets: small, real-looking pieces of the PayFlow UI.
   --------------------------------------------------------------------------- */

const SnipAccounts: React.FC = () => (
  <div className="snip" aria-hidden>
    <div className="snip-head">
      <b>New signup</b>
      <span className="badge badge-success">
        <span className="dot" /> Customer linked
      </span>
    </div>
    <div className="snip-body">
      <div className="snip-person">
        <span className="snip-avatar">AM</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Alex Morgan</div>
          <div className="muted" style={{ fontSize: 13 }}>
            alex@company.com
          </div>
        </div>
      </div>
      <div className="snip-link">creates</div>
      <div className="snip-row">
        <span className="snip-key">Stripe customer</span>
        <code>cus_Q8x2Lm4Tz</code>
      </div>
      <div className="snip-row">
        <span className="snip-key">Password</span>
        <code>pbkdf2 · 100k rounds</code>
      </div>
      <div className="snip-row">
        <span className="snip-key">Session</span>
        <code>HttpOnly · SameSite</code>
      </div>
    </div>
  </div>
);

const SnipCheckout: React.FC<{ amount: string }> = ({ amount }) => (
  <div className="snip" aria-hidden>
    <div className="snip-head">
      <b>Checkout</b>
      <span className="mono">{amount} / month</span>
    </div>
    <div className="snip-body">
      <div className="snip-tabs">
        <span className="on">
          <Lock size={12} /> Embedded form
        </span>
        <span>
          <ExternalLink size={12} /> Hosted page
        </span>
      </div>
      <div className="snip-label">Card information</div>
      <div className="snip-field">
        4242 4242 4242 4242 <CreditCard size={14} className="subtle" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
        <div className="snip-field">12 / 28</div>
        <div className="snip-field">424</div>
      </div>
      <div className="snip-btn">
        <Lock size={13} /> Pay {amount}
      </div>
    </div>
  </div>
);

const SnipWebhooks: React.FC = () => (
  <div className="snip" aria-hidden>
    <div className="snip-head">
      <b>Webhook events</b>
      <span className="mono">POST /api/webhooks/stripe</span>
    </div>
    <div className="snip-body">
      {[
        ['checkout.session.completed', '14:02:11'],
        ['payment_intent.succeeded', '14:02:11'],
        ['invoice.paid', '14:02:12'],
        ['customer.subscription.updated', '14:02:12'],
      ].map(([evt, t]) => (
        <div className="snip-evt" key={evt}>
          <span className="badge badge-success badge-mono">200</span>
          <span>{evt}</span>
          <time>{t}</time>
        </div>
      ))}
      <div className="snip-evt">
        <span className="badge badge-mono">skip</span>
        <span className="muted">invoice.paid · duplicate ignored</span>
        <time>14:02:40</time>
      </div>
    </div>
  </div>
);

const SnipBilling: React.FC<{ plan: string; amount: string }> = ({ plan, amount }) => (
  <div className="snip" aria-hidden>
    <div className="snip-head">
      <b>Billing</b>
      <span>Self-serve</span>
    </div>
    <div className="snip-body">
      <div className="snip-plan">
        <div>
          <div className="muted" style={{ fontSize: 12.5 }}>
            Current plan
          </div>
          <div className="snip-plan-name">{plan}</div>
        </div>
        <span className="badge badge-success">
          <span className="dot" /> Active
        </span>
      </div>
      <div className="snip-row">
        <span>
          {amount} <span className="subtle">· Subscription</span>
        </span>
        <span className="badge badge-success">Paid</span>
      </div>
      <div className="snip-row">
        <span>
          {amount} <span className="subtle">· Subscription</span>
        </span>
        <span className="badge badge-success">Paid</span>
      </div>
      <div className="snip-row">
        <span className="snip-key">Update card, switch plan, cancel</span>
        <span className="link-btn" style={{ fontSize: 13 }}>
          Billing portal →
        </span>
      </div>
    </div>
  </div>
);

/* ---------------------------------------------------------------------------
   FAQ
   --------------------------------------------------------------------------- */
const FAQS: [string, string][] = [
  [
    'Is any real money charged?',
    'No. PayFlow runs on Stripe test mode. Use the test card 4242 4242 4242 4242 with any future date and any CVC, and every payment shows up in your Stripe test dashboard without charging anyone.',
  ],
  [
    'Does card data ever reach my server?',
    'Never. Card details are entered in Stripe’s Payment Element or on Stripe’s hosted checkout page. Your server only receives IDs such as a customer or payment intent, which keeps you out of PCI scope.',
  ],
  [
    'Which payment types are supported?',
    'Monthly and yearly subscriptions plus one-time payments, through either the embedded Payment Element or Stripe Hosted Checkout. Both flows share the same backend.',
  ],
  [
    'How do upgrades and cancellations work?',
    'Customers manage their plan in the Stripe Billing Portal. Stripe sends a webhook for every change and PayFlow updates the account automatically.',
  ],
  [
    'What happens if Stripe sends the same webhook twice?',
    'Every event is verified with its stripe-signature header and its ID is stored. A repeated event is acknowledged and skipped, so a plan is never updated twice.',
  ],
  [
    'Where can I deploy it?',
    'Locally or on any server with Bun and SQLite, or on Cloudflare Workers with a D1 database. The same API code runs on both.',
  ],
];

const FaqItem: React.FC<{ q: string; a: string; open: boolean; onToggle: () => void; id: string }> = ({
  q,
  a,
  open,
  onToggle,
  id,
}) => {
  const reduce = !!useReducedMotion();
  return (
    <div className={`faq-item ${open ? 'open' : ''}`}>
      <h3 style={{ margin: 0 }}>
        <button className="faq-q" aria-expanded={open} aria-controls={`${id}-a`} id={`${id}-q`} onClick={onToggle}>
          {q}
          <Plus size={18} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-a`}
            role="region"
            aria-labelledby={`${id}-q`}
            className="faq-a"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          >
            <p>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* Decorative flow line used in the closing CTA. */
const FlowLine: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 420 160" fill="none" aria-hidden>
    <path d="M10 140 C 120 140, 120 60, 210 60 S 300 20, 410 20" stroke="#2b5bff" strokeWidth="2" strokeDasharray="4 6" />
    {[
      [10, 140],
      [130, 96],
      [210, 60],
      [300, 34],
      [410, 20],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={i === 4 ? 6 : 4} fill={i === 4 ? '#2b5bff' : '#0b1437'} stroke="#2b5bff" strokeWidth="2" />
    ))}
  </svg>
);

export const LandingPage: React.FC<LandingPageProps> = ({ plans, user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = !!useReducedMotion();
  const [interval, setInterval] = useState<'month' | 'year'>('month');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      setTimeout(() => scrollToId(id), 50);
    }
  }, [location.hash]);

  const subscriptionPlans = plans.filter((p) => p.type === 'subscription');
  const oneTimePlan = plans.find((p) => p.type === 'one_time');
  const featured = plans.find((p) => p.popular) || subscriptionPlans[0];
  const featuredAmount = featured ? money(featured.monthlyCents) : '$29.00';
  const featuredName = featured?.name || 'Pro';

  const startPath = user ? '/dashboard' : '/auth?tab=signup';

  const handleSelectPlan = (plan: PlanDefinition) => {
    const target = `/checkout?plan=${plan.id}&interval=${interval}`;
    if (!user) navigate(`/auth?tab=signup&redirect=${encodeURIComponent(target)}`);
    else navigate(target);
  };

  const rows = [
    {
      icon: UserPlus,
      tone: 'blue',
      label: 'Accounts',
      title: 'Every signup becomes a Stripe customer.',
      body: 'Secure accounts out of the box. The moment someone signs up, a matching Stripe customer is created and linked, so billing is ready before the first payment.',
      points: ['PBKDF2 password hashing', 'HttpOnly, SameSite session cookies', 'Stripe customer created on signup'],
      snip: <SnipAccounts />,
    },
    {
      icon: CreditCard,
      tone: 'violet',
      label: 'Checkout',
      title: 'Two checkout flows, one backend.',
      body: 'Keep customers on your site with the embedded Payment Element, or send them to Stripe’s hosted page with Apple Pay and Google Pay. Switch per plan, not per codebase.',
      points: ['Embedded Payment Element', 'Stripe Hosted Checkout', 'Subscriptions and one-time payments'],
      snip: <SnipCheckout amount={featuredAmount} />,
    },
    {
      icon: Webhook,
      tone: 'sky',
      label: 'Webhooks',
      title: 'Webhooks you can actually trust.',
      body: 'Every event is checked against its signature, stored by ID and applied once. Retries from Stripe never double-update a plan.',
      points: ['Signature verification on every event', 'Idempotent: duplicates are skipped', 'Every event logged in the dashboard'],
      snip: <SnipWebhooks />,
    },
    {
      icon: Repeat,
      tone: 'rose',
      label: 'Billing',
      title: 'Self-serve billing for your customers.',
      body: 'Customers see their plan and payment history, and manage cards, upgrades and cancellations in the Stripe Billing Portal. No support tickets.',
      points: ['Plan and payment history', 'Stripe Billing Portal built in', 'Monthly and yearly intervals'],
      snip: <SnipBilling plan={featuredName} amount={featuredAmount} />,
    },
  ];

  return (
    <main>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-bg" aria-hidden />
        <div className="container hero-grid">
          <div className="hero-copy">
            <Stagger onMount gap={0.08}>
              <StaggerItem>
                <span className="hero-chip">
                  <span className="badge badge-accent">New</span>
                  <span>Embedded + hosted Stripe checkout</span>
                </span>
              </StaggerItem>
            </Stagger>

            <WordReveal className="h-display" text="From signup to paid, in one clean flow." accentFrom={5} delay={0.1} />

            <Stagger onMount gap={0.08} delay={0.4} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <StaggerItem>
                <p className="lead" style={{ maxWidth: 520 }}>
                  PayFlow connects secure accounts, Stripe checkout, subscriptions and verified webhooks into one
                  system you can run today and deploy tomorrow.
                </p>
              </StaggerItem>
              <StaggerItem className="hero-cta">
                <Btn size="lg" variant="primary" onClick={() => navigate(startPath)}>
                  {user ? 'Open dashboard' : 'Create free account'}
                  <ArrowRight size={16} className="arrow" />
                </Btn>
                <Btn size="lg" variant="secondary" onClick={() => scrollToId('how')}>
                  See how it works
                </Btn>
              </StaggerItem>
              <StaggerItem className="hero-meta">
                <span>
                  <Check size={15} /> Stripe test mode, no real charges
                </span>
                <span>
                  <Check size={15} /> Card data never hits your server
                </span>
              </StaggerItem>
            </Stagger>
          </div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, y: reduce ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: 0.3 }}
          >
            <FlowDiagram amount={featuredAmount} plan={featuredName} planId={featured?.id || 'pro'} />
          </motion.div>
        </div>
      </section>

      {/* ---------- Stack ---------- */}
      <div className="stack">
        <div className="container stack-inner">
          <span className="stack-label">Built on a proven stack</span>
          <div className="stack-items">
            {['Stripe', 'React', 'TypeScript', 'Hono', 'Bun', 'SQLite', 'Cloudflare Workers', 'D1'].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- Product ---------- */}
      <section className="section" id="product">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">Product</span>
            <h2 className="h-section">Everything between “Sign up” and “Paid”.</h2>
            <p className="lead lead-sm">
              The payment plumbing that usually takes weeks, built once and done properly, so you can spend your time on
              the product.
            </p>
          </Reveal>

          <div className="rows">
            {rows.map((r, i) => {
              const Icon = r.icon;
              return (
                <div className={`row-item tone-${r.tone} ${i % 2 ? 'flip' : ''}`} key={r.label}>
                  <Reveal className="row-copy">
                    <div className="row-head">
                      <span className="row-tile">
                        <Icon size={18} />
                      </span>
                      <span className="row-index">
                        <b>0{i + 1} /</b> {r.label}
                      </span>
                    </div>
                    <h3 className="h-sub">{r.title}</h3>
                    <p className="muted" style={{ margin: 0 }}>
                      {r.body}
                    </p>
                    <ul className="row-points">
                      {r.points.map((p) => (
                        <li key={p}>
                          <Check size={15} /> {p}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                  <Reveal delay={0.08} className="row-visual">
                    {r.snip}
                  </Reveal>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Developers ---------- */}
      <section className="dev" id="developers">
        <div className="container">
          <div className="dev-grid">
            <Reveal className="dev-copy">
              <span className="eyebrow on-dark">Developers</span>
              <h2 className="h-section">Readable code you fully own.</h2>
              <p className="lead lead-sm">
                No black boxes. A small TypeScript API on Hono, a React frontend, and Stripe’s official SDK. Read it in
                an afternoon, change it in minutes.
              </p>
              <ul className="dev-points">
                <li>
                  <span className="dev-ico">
                    <ShieldCheck size={16} />
                  </span>
                  <span>
                    <b>Verified by default</b>
                    Webhook signatures are checked with Web Crypto before anything is written.
                  </span>
                </li>
                <li>
                  <span className="dev-ico">
                    <Layers size={16} />
                  </span>
                  <span>
                    <b>One API, two runtimes</b>
                    Run on Bun with SQLite, or on Cloudflare Workers with D1.
                  </span>
                </li>
                <li>
                  <span className="dev-ico">
                    <KeyRound size={16} />
                  </span>
                  <span>
                    <b>Secrets stay secret</b>
                    Keys live in environment variables and never reach the browser.
                  </span>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={0.08} className="code-win">
              <div className="code-head">
                <b>apps/api/src/app.ts</b>
                <span>TypeScript</span>
              </div>
              <pre className="code">
                <code>
                  {[
                    <><span className="k">app</span>.<span className="f">post</span>(<span className="s">'/api/webhooks/stripe'</span>, <span className="k">async</span> (c) =&gt; {'{'}</>,
                    <>  <span className="k">const</span> rawBody = <span className="k">await</span> c.req.<span className="f">text</span>();</>,
                    <>  <span className="k">const</span> signature = c.req.<span className="f">header</span>(<span className="s">'stripe-signature'</span>);</>,
                    <> </>,
                    <>  <span className="c">// Reject anything Stripe did not sign</span></>,
                    <>  event = <span className="k">await</span> stripe.webhooks.<span className="f">constructEventAsync</span>(</>,
                    <>    rawBody, signature, webhookSecret,</>,
                    <>    <span className="k">undefined</span>, Stripe.<span className="f">createSubtleCryptoProvider</span>()</>,
                    <>  );</>,
                    <> </>,
                    <>  <span className="c">// Apply each event exactly once</span></>,
                    <>  <span className="k">if</span> (<span className="k">await</span> db.<span className="f">hasProcessedWebhook</span>(event.id)) {'{'}</>,
                    <>    <span className="k">return</span> c.<span className="f">json</span>({'{'} received: <span className="k">true</span>, duplicate: <span className="k">true</span> {'}'});</>,
                    <>  {'}'}</>,
                    <>{'}'});</>,
                  ].map((line, i) => (
                    <React.Fragment key={i}>
                      <span className="ln">{i + 1}</span>
                      {line}
                      {'\n'}
                    </React.Fragment>
                  ))}
                </code>
              </pre>
            </Reveal>
          </div>

          <Stagger className="dev-facts" gap={0.08}>
            {[
              ['2', 'runtimes from one codebase'],
              ['6', 'Stripe webhook events handled'],
              ['0', 'card numbers stored on your server'],
            ].map(([n, l]) => (
              <StaggerItem className="fact" key={l}>
                <span className="fact-num">{n}</span>
                <span className="fact-label">{l}</span>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section" id="how">
        <div className="container">
          <Reveal className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 className="h-section">Four steps, one continuous flow.</h2>
          </Reveal>
          <Stagger className="steps" gap={0.1}>
            <div className="steps-line" aria-hidden>
              <motion.span
                variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: reduce ? 0 : 0.9, ease: EASE } } }}
              />
            </div>
            {[
              [UserPlus, 'Sign up', 'The account is created, the password hashed, and a Stripe customer linked.'],
              [Zap, 'Choose a plan', 'Monthly, yearly or a one-time package. Prices come straight from your config.'],
              [Lock, 'Pay securely', 'Card details go to Stripe through the embedded form or the hosted page.'],
              [Database, 'Plan syncs', 'A verified webhook updates the plan and records the payment.'],
            ].map(([Icon, title, desc], i) => {
              const I = Icon as typeof UserPlus;
              return (
                <StaggerItem className="step" key={title as string}>
                  <span className="step-node">
                    <I size={18} />
                  </span>
                  <span className="step-num">Step 0{i + 1}</span>
                  <h3 className="h-card">{title as string}</h3>
                  <p>{desc as string}</p>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section className="section section-alt" id="pricing">
        <div className="container">
          <Reveal className="section-head center">
            <span className="eyebrow">Pricing</span>
            <h2 className="h-section">Simple pricing that scales with you.</h2>
            <p className="lead lead-sm">Pick a plan to run a real test checkout. No card is ever charged.</p>
            <div style={{ marginTop: 8 }}>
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
                        Yearly <span className="badge badge-accent" style={{ height: 20 }}>Save 20%</span>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          </Reveal>

          <Stagger className="pricing" gap={0.08}>
            {subscriptionPlans.map((plan) => {
              const perMonth = interval === 'year' ? plan.yearlyCents / 12 : plan.monthlyCents;
              const isCurrent = user?.planTier === plan.id;
              const featuredPlan = !!plan.popular;
              const shown = Math.round(perMonth / 100);

              return (
                <StaggerItem key={plan.id} style={{ display: 'flex' }}>
                  <div className={`plan ${featuredPlan ? 'featured' : ''}`}>
                    <div className="plan-top">
                      <h3 className="h-card">{plan.name}</h3>
                      {featuredPlan && <span className="badge badge-accent">Most popular</span>}
                    </div>
                    <p className="plan-desc">{plan.description}</p>
                    <div>
                      <div className="price">
                        <span className="price-num">
                          $
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={shown}
                              style={{ display: 'inline-block' }}
                              initial={{ opacity: 0, y: reduce ? 0 : -10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: reduce ? 0 : 10 }}
                              transition={{ duration: 0.25, ease: EASE }}
                            >
                              {shown}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        <span className="muted" style={{ fontSize: 14 }}>
                          / month
                        </span>
                      </div>
                      <div className="price-note">
                        {interval === 'year' ? `${money(plan.yearlyCents, 0)} billed yearly` : 'Billed monthly'}
                      </div>
                    </div>
                    <Btn
                      block
                      size="lg"
                      variant={featuredPlan ? 'primary' : 'secondary'}
                      disabled={isCurrent}
                      onClick={() => handleSelectPlan(plan)}
                    >
                      {isCurrent ? 'Current plan' : `Choose ${plan.name}`}
                      {!isCurrent && <ArrowRight size={15} className="arrow" />}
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
              <div className="setup">
                <div className="setup-copy">
                  <span className="badge" style={{ alignSelf: 'flex-start' }}>
                    One-time payment
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                    <h3 className="h-sub">{oneTimePlan.name}</h3>
                    <span className="h-sub muted">{money(oneTimePlan.monthlyCents, 0)}</span>
                  </div>
                  <p className="muted" style={{ margin: 0 }}>
                    {oneTimePlan.description}
                  </p>
                  <div className="setup-feats">
                    {oneTimePlan.features.map((f) => (
                      <span key={f}>
                        <Check size={14} />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <Btn size="lg" variant="dark" onClick={() => handleSelectPlan(oneTimePlan)}>
                  Book setup <ArrowRight size={15} className="arrow" />
                </Btn>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section" id="faq">
        <div className="container faq-grid">
          <Reveal className="section-head">
            <span className="eyebrow">FAQ</span>
            <h2 className="h-section">Questions, answered.</h2>
            <p className="lead lead-sm">
              Anything else? The code is small enough to read, and every flow can be tried with a test card.
            </p>
          </Reveal>
          <Reveal className="faq" delay={0.05}>
            {FAQS.map(([q, a], i) => (
              <FaqItem
                key={q}
                id={`faq-${i}`}
                q={q}
                a={a}
                open={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? null : i)}
              />
            ))}
          </Reveal>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="container">
        <Reveal>
          <div className="cta">
            <FlowLine className="cta-line" />
            <div style={{ position: 'relative' }}>
              <h2 className="h-section">See the whole flow in under a minute.</h2>
              <p>Create an account, pay with a test card, and watch the webhook upgrade your plan in real time.</p>
            </div>
            <div className="cta-actions">
              <Btn size="lg" variant="on-dark" onClick={() => navigate(startPath)}>
                {user ? 'Open dashboard' : 'Create free account'}
                <ArrowRight size={16} className="arrow" />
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
              <span className="brand" style={{ fontSize: 16 }}>
                <Logo size={24} /> PayFlow
              </span>
              <p>Signups, Stripe checkout, subscriptions and webhooks, connected in one flow.</p>
            </div>
            <div className="footer-cols">
              <div className="footer-col">
                <span className="footer-head">Product</span>
                <button onClick={() => scrollToId('product')}>Features</button>
                <button onClick={() => scrollToId('developers')}>Developers</button>
                <button onClick={() => scrollToId('pricing')}>Pricing</button>
                <button onClick={() => scrollToId('faq')}>FAQ</button>
              </div>
              <div className="footer-col">
                <span className="footer-head">Account</span>
                {user ? (
                  <button onClick={() => navigate('/dashboard')}>Dashboard</button>
                ) : (
                  <>
                    <button onClick={() => navigate('/auth?tab=signup')}>Create account</button>
                    <button onClick={() => navigate('/auth?tab=login')}>Log in</button>
                  </>
                )}
              </div>
              <div className="footer-col">
                <span className="footer-head">Resources</span>
                <a href="https://docs.stripe.com/testing" target="_blank" rel="noreferrer">
                  Stripe test cards
                </a>
                <a href="https://docs.stripe.com/webhooks" target="_blank" rel="noreferrer">
                  Stripe webhooks
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} PayFlow</span>
            <span>
              <span className="dot dot-ok" /> Stripe test mode · no real charges
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
};
