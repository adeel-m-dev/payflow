import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { message } from 'antd';
import { ArrowRight, Check, Copy, X } from 'lucide-react';
import type { PlanDefinition } from '../types';
import { Btn } from '../components/ui';

interface PaymentResultPageProps {
  status: 'success' | 'cancel';
  plans?: PlanDefinition[];
}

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
      <div className="card" style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          className="result-icon"
          style={{
            background: ok ? 'var(--accent-soft)' : 'var(--warn-soft)',
            color: ok ? 'var(--accent-ink)' : 'var(--warn-ink)',
          }}
        >
          {ok ? <Check size={26} strokeWidth={2.5} /> : <X size={26} strokeWidth={2.5} />}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="h-section" style={{ fontSize: 28 }}>
            {ok ? 'Payment successful' : 'Checkout canceled'}
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            {ok
              ? `You're now on ${planName}. Your account was updated as soon as the payment was confirmed.`
              : 'No charge was made. You can return to checkout or pick a different plan.'}
          </p>
        </div>

        {ok && (
          <div style={{ borderTop: '1px solid var(--line)' }}>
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
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {ok ? (
            <>
              <Btn variant="primary" size="lg" onClick={() => navigate('/dashboard')} style={{ flex: 1 }}>
                Go to dashboard <ArrowRight size={15} />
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
        </div>
      </div>
    </div>
  );
};
