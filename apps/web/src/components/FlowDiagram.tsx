import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Check, CreditCard, Database, LayoutDashboard, Webhook, Zap } from 'lucide-react';

/* ---------------------------------------------------------------------------
   The PayFlow signature: one payment travelling through the real system,
   card → Stripe → webhook → database → dashboard. Each step lights up in
   turn and the loop restarts. With reduced motion every step is shown done.
   --------------------------------------------------------------------------- */

type Step = {
  icon: typeof CreditCard;
  title: string;
  detail: string;
  meta: string;
};

const stepsFor = (amount: string, plan: string, planId: string): Step[] => [
  { icon: CreditCard, title: 'Customer pays', detail: `•••• 4242 · ${amount}`, meta: 'card' },
  { icon: Zap, title: 'Stripe confirms', detail: 'payment_intent.succeeded', meta: 'stripe' },
  { icon: Webhook, title: 'Webhook verified', detail: 'stripe-signature ✓ · 200', meta: 'api' },
  { icon: Database, title: 'Plan saved', detail: `plan_tier = '${planId}'`, meta: 'db' },
  { icon: LayoutDashboard, title: 'Dashboard updated', detail: `${plan} · Active`, meta: 'app' },
];

const STEP_MS = 850;
const HOLD_MS = 2200;

export const FlowDiagram: React.FC<{
  amount?: string;
  plan?: string;
  planId?: string;
  tone?: 'light' | 'dark';
  compact?: boolean;
}> = ({ amount = '$29.00', plan = 'Pro', planId = 'pro', tone = 'light', compact }) => {
  const reduce = !!useReducedMotion();
  const steps = stepsFor(amount, plan, planId);
  const last = steps.length - 1;
  const [active, setActive] = useState(reduce ? last : 0);

  useEffect(() => {
    if (reduce) {
      setActive(last);
      return;
    }
    const t = setTimeout(
      () => setActive((a) => (a >= last ? 0 : a + 1)),
      active >= last ? HOLD_MS : STEP_MS
    );
    return () => clearTimeout(t);
  }, [active, reduce, last]);

  const done = active >= last;

  return (
    <div className={`fd ${tone === 'dark' ? 'is-dark' : ''} ${compact ? 'is-compact' : ''}`} aria-hidden>
      <div className="fd-head">
        <span className="fd-head-title">
          <span className={`dot ${done ? 'dot-ok' : 'dot-live'}`} />
          Payment flow
        </span>
        <span className="fd-head-meta">{done ? 'completed' : 'processing…'}</span>
      </div>
      <ol className="fd-body">
        {steps.map((s, i) => {
          const state = i < active || done ? 'done' : i === active ? 'on' : 'idle';
          const Icon = s.icon;
          return (
            <li key={s.title} className={`fd-row is-${state}`}>
              <div className="fd-rail">
                <span className="fd-node">
                  {state === 'done' ? <Check size={15} strokeWidth={2.6} /> : <Icon size={15} />}
                </span>
                {i < last && (
                  <span className="fd-seg">
                    <span className="fd-seg-fill" style={{ transform: `scaleY(${i < active || done ? 1 : 0})` }} />
                  </span>
                )}
              </div>
              <div className="fd-main">
                <div className="fd-title">{s.title}</div>
                <div className="fd-detail">{s.detail}</div>
              </div>
              <span className="fd-meta">{s.meta}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
