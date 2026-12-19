import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { message } from 'antd';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Copy } from 'lucide-react';
import type { PlanDefinition } from '../types';
import { Btn } from '../components/ui';
import { EASE, Stagger, StaggerItem } from '../components/motion';

interface PaymentResultPageProps {
  status: 'success' | 'cancel';
  plans?: PlanDefinition[];
}

type Kind = 'ok' | 'warn' | 'err';

/* Icon that settles in and draws its stroke; success adds one soft ring. */
const ResultIcon: React.FC<{ kind: Kind }> = ({ kind }) => {
  const reduce = !!useReducedMotion();
  const draw = { initial: { pathLength: reduce ? 1 : 0 }, animate: { pathLength: 1 } };

  return (
    <div className="result-icon-wrap">
      {kind === 'ok' && !reduce && (
        <motion.span
          className="result-ring"
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
        />
      )}
      <motion.div
        className={`result-icon ${kind}`}
        initial={{ scale: reduce ? 1 : 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, ease: EASE, delay: 0.05 }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {kind === 'ok' && <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...draw} transition={{ duration: 0.35, ease: EASE, delay: 0.2 }} />}
          {kind === 'warn' && (
            <>
              <motion.path d="M12 7v6" {...draw} transition={{ duration: 0.25, ease: EASE, delay: 0.2 }} />
              <circle cx="12" cy="17" r="0.6" fill="currentColor" />
            </>
          )}
          {kind === 'err' && (
            <>
              <motion.path d="M7 7l10 10" {...draw} transition={{ duration: 0.25, ease: EASE, delay: 0.2 }} />
              <motion.path d="M17 7L7 17" {...draw} transition={{ duration: 0.25, ease: EASE, delay: 0.3 }} />
            </>
          )}
        </svg>
      </motion.div>
    </div>
  );
};

export const PaymentResultPage: React.FC<PaymentResultPageProps> = ({ status, plans = [] }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planId = searchParams.get('plan') || 'pro';
  const tx = searchParams.get('tx') || searchParams.get('session_id') || searchParams.get('payment_intent');
  const plan = plans.find((p) => p.id === planId);
  const planName = plan?.name || planId.replace('_', ' ');

  // Stripe appends redirect_status when a payment needed a redirect (e.g. 3-D Secure).
  const redirectStatus = searchParams.get('redirect_status');
  const failed = status === 'success' && redirectStatus === 'failed';
  const processing = status === 'success' && redirectStatus === 'processing';
  const kind: Kind = status === 'cancel' ? 'warn' : failed ? 'err' : processing ? 'warn' : 'ok';

  const copy = {
    ok: {
      title: 'Payment successful',
      text: `You’re now on ${planName}. Your account updated as soon as Stripe confirmed the payment.`,
    },
    warn:
      status === 'cancel'
        ? { title: 'Checkout canceled', text: 'No charge was made. You can return to checkout or pick a different plan.' }
        : { title: 'Payment processing', text: 'Stripe is still confirming this payment. Your plan updates automatically once it clears.' },
    err: {
      title: 'Payment failed',
      text: 'The payment could not be completed and you were not charged. Try again or use a different card.',
    },
  }[kind];

  return (
    <main className="result">
      <Stagger onMount gap={0.06} delay={0.15} className="result-card">
        <ResultIcon kind={kind} />

        <StaggerItem style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="h-sub">{copy.title}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {copy.text}
          </p>
        </StaggerItem>

        {kind === 'ok' && (
          <StaggerItem className="receipt">
            <div className="receipt-row">
              <span className="muted">Plan</span>
              <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{planName}</span>
            </div>
            <div className="receipt-row">
              <span className="muted">Status</span>
              <span className="badge badge-success">
                <span className="dot" /> Paid
              </span>
            </div>
            {tx && (
              <div className="receipt-row">
                <span className="muted">Reference</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <code style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{tx}</code>
                  <Btn
                    variant="ghost"
                    size="sm"
                    style={{ height: 28, padding: '0 6px' }}
                    onClick={() => {
                      navigator.clipboard?.writeText(tx);
                      message.success('Reference copied');
                    }}
                    aria-label="Copy reference"
                  >
                    <Copy size={14} />
                  </Btn>
                </span>
              </div>
            )}
          </StaggerItem>
        )}

        <StaggerItem className="result-actions">
          {kind === 'ok' || processing ? (
            <>
              <Btn variant="primary" size="lg" onClick={() => navigate('/dashboard')} style={{ flex: 1 }}>
                Go to dashboard <ArrowRight size={15} className="arrow" />
              </Btn>
              <Btn variant="secondary" size="lg" onClick={() => navigate('/')}>
                Home
              </Btn>
            </>
          ) : (
            <>
              <Btn variant="primary" size="lg" onClick={() => navigate(`/checkout?plan=${planId}`)} style={{ flex: 1 }}>
                {failed ? 'Try again' : 'Return to checkout'}
              </Btn>
              <Btn variant="secondary" size="lg" onClick={() => navigate('/#pricing')}>
                View plans
              </Btn>
            </>
          )}
        </StaggerItem>
      </Stagger>
    </main>
  );
};
