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

/* Icon that pops in, draws its stroke, and (on success) sends out a ring and a small burst. */
const ResultIcon: React.FC<{ ok: boolean }> = ({ ok }) => {
  const reduce = !!useReducedMotion();
  const draw = {
    initial: { pathLength: reduce ? 1 : 0 },
    animate: { pathLength: 1 },
  };
  const BURST = 10;

  return (
    <div className="result-icon-wrap">
      {ok &&
        !reduce &&
        Array.from({ length: BURST }).map((_, i) => {
          const a = (i / BURST) * Math.PI * 2;
          return (
            <motion.span
              key={i}
              className="burst"
              style={{ background: i % 2 ? '#34d399' : 'var(--accent)' }}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
              animate={{ x: Math.cos(a) * 46, y: Math.sin(a) * 46, opacity: [0, 1, 0], scale: [0.4, 1, 0.6] }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.45 }}
            />
          );
        })}
      {ok && !reduce && (
        <motion.span
          className="result-ring"
          initial={{ scale: 1, opacity: 0.6 }}
          animate={{ scale: 1.7, opacity: 0 }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.4 }}
        />
      )}
      <motion.div
        className="result-icon"
        style={{
          background: ok ? 'var(--accent-soft)' : 'var(--warn-soft)',
          color: ok ? 'var(--accent-ink)' : 'var(--warn-ink)',
        }}
        initial={{ scale: reduce ? 1 : 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.1 }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {ok ? (
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...draw} transition={{ duration: 0.45, ease: EASE, delay: 0.3 }} />
          ) : (
            <>
              <motion.path d="M6 6l12 12" {...draw} transition={{ duration: 0.3, ease: EASE, delay: 0.3 }} />
              <motion.path d="M18 6L6 18" {...draw} transition={{ duration: 0.3, ease: EASE, delay: 0.45 }} />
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
  const tx = searchParams.get('tx') || searchParams.get('session_id');
  const plan = plans.find((p) => p.id === planId);
  const planName = plan?.name || planId.replace('_', ' ');
  const ok = status === 'success';

  return (
    <div className="result">
      <Stagger onMount gap={0.08} delay={0.25} className="card" style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <ResultIcon ok={ok} />

        <StaggerItem style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="h-section" style={{ fontSize: 28 }}>
            {ok ? 'Payment successful' : 'Checkout canceled'}
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            {ok
              ? `You're now on ${planName}. Your account was updated as soon as the payment was confirmed.`
              : 'No charge was made. You can return to checkout or pick a different plan.'}
          </p>
        </StaggerItem>

        {ok && (
          <StaggerItem style={{ borderTop: '1px solid var(--line)' }}>
            <div className="receipt-row">
              <span className="muted">Plan</span>
              <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{planName}</span>
            </div>
            <div className="receipt-row">
              <span className="muted">Status</span>
              <span className="badge badge-success">
                <span className="dot" /> Paid
              </span>
            </div>
            {tx && (
              <div className="receipt-row" style={{ alignItems: 'center', gap: 12 }}>
                <span className="muted">Reference</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <code style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>{tx}</code>
                  <Btn
                    variant="ghost"
                    size="sm"
                    style={{ height: 26, padding: '0 6px' }}
                    onClick={() => {
                      navigator.clipboard?.writeText(tx);
                      message.success('Reference copied');
                    }}
                    aria-label="Copy reference"
                  >
                    <Copy size={13} />
                  </Btn>
                </span>
              </div>
            )}
          </StaggerItem>
        )}

        <StaggerItem className="result-actions">
          {ok ? (
            <>
              <Btn variant="primary" size="lg" className="btn-shine" onClick={() => navigate('/dashboard')} style={{ flex: 1 }}>
                Go to dashboard <ArrowRight size={15} className="arrow-nudge" />
              </Btn>
              <Btn variant="secondary" size="lg" onClick={() => navigate('/')}>
                Home
              </Btn>
            </>
          ) : (
            <>
              <Btn variant="primary" size="lg" onClick={() => navigate(`/checkout?plan=${planId}`)} style={{ flex: 1 }}>
                Return to checkout
              </Btn>
              <Btn variant="secondary" size="lg" onClick={() => navigate('/#pricing')}>
                View plans
              </Btn>
            </>
          )}
        </StaggerItem>
      </Stagger>
    </div>
  );
};
