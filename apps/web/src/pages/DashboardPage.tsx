import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CreditCard, Fingerprint, Layers, RefreshCw, Settings, Webhook, Zap } from 'lucide-react';
import { api } from '../api';
import type { StripeConfig, Transaction, User, WebhookEvent } from '../types';
import { Btn, money } from '../components/ui';
import { CountUp, EASE, Stagger, StaggerItem } from '../components/motion';

interface DashboardPageProps {
  user: User | null;
  onUserUpdated: (user: User) => void;
}

const fmtDate = (dt: string) => {
  const d = new Date(dt.includes('T') || dt.endsWith('Z') ? dt : dt.replace(' ', 'T') + 'Z');
  if (isNaN(d.getTime())) return dt;
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const statusBadge = (status: string) => {
  const s = status.toLowerCase();
  const good = ['active', 'paid', 'succeeded', 'complete', 'completed'].includes(s);
  const bad = ['failed', 'canceled', 'cancelled', 'past_due', 'unpaid'].includes(s);
  const neutral = ['none', 'inactive', ''].includes(s);
  const cls = good ? 'badge-success' : bad ? 'badge-danger' : neutral ? '' : 'badge-warn';
  return (
    <span className={`badge ${cls}`}>
      {(good || bad) && <span className="dot" />}
      {(s || 'none').replace('_', ' ').replace(/^./, (c) => c.toUpperCase())}
    </span>
  );
};

const TableSkeleton: React.FC = () => (
  <div className="sk-rows" aria-label="Loading">
    {Array.from({ length: 4 }).map((_, i) => (
      <div className="sk-row" key={i}>
        {Array.from({ length: 5 }).map((__, j) => (
          <div className="sk sk-line" key={j} style={{ width: j === 4 ? '70%' : '100%' }} />
        ))}
      </div>
    ))}
  </div>
);

const Empty: React.FC<{ icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }> = ({
  icon,
  title,
  text,
  action,
}) => (
  <div className="empty">
    <span className="empty-ico">{icon}</span>
    <div className="empty-title">{title}</div>
    <p>{text}</p>
    {action}
  </div>
);

export const DashboardPage: React.FC<DashboardPageProps> = ({ user, onUserUpdated }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEvent[]>([]);
  const [stripeConfig, setStripeConfig] = useState<StripeConfig | null>(null);
  const [tab, setTab] = useState<'payments' | 'webhooks'>('payments');
  const reduce = !!useReducedMotion();

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get<{
        success: boolean;
        user: User;
        transactions: Transaction[];
        webhookEvents: WebhookEvent[];
        stripeConfig: StripeConfig;
      }>('/api/billing/overview');
      onUserUpdated(res.user);
      setTransactions(res.transactions);
      setWebhookEvents(res.webhookEvents);
      setStripeConfig(res.stripeConfig);
    } catch {
      navigate('/auth?tab=login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleOpenBillingPortal = async () => {
    setPortalLoading(true);
    try {
      const res = await api.post<{
        success: boolean;
        mode: 'live_test' | 'sandbox_demo';
        url?: string;
        message?: string;
      }>('/api/stripe/create-portal-session');

      if (res.mode === 'live_test' && res.url) window.location.href = res.url;
      else message.info(res.message || 'The billing portal opens once Stripe test keys are added.');
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setPortalLoading(false);
    }
  };

  const txColumns: ColumnsType<Transaction> = [
    {
      title: 'Amount',
      dataIndex: 'amount_cents',
      key: 'amount_cents',
      render: (cents: number, row) => (
        <span style={{ fontWeight: 600 }}>
          {money(cents)} <span className="subtle" style={{ fontSize: 12, fontWeight: 400 }}>{row.currency.toUpperCase()}</span>
        </span>
      ),
    },
    { title: 'Status', dataIndex: 'status', key: 'status', render: statusBadge },
    {
      title: 'Description',
      dataIndex: 'plan_id',
      key: 'plan_id',
      render: (plan: string, row) => (
        <span>
          <span style={{ textTransform: 'capitalize' }}>{plan.replace('_', ' ')}</span>
          <span className="subtle"> · {row.type === 'subscription' ? 'Subscription' : 'One-time'}</span>
        </span>
      ),
    },
    {
      title: 'Payment ID',
      dataIndex: 'stripe_id',
      key: 'stripe_id',
      render: (id: string) => <code className="muted">{id}</code>,
    },
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      align: 'right',
      render: (dt: string) => <span className="muted">{fmtDate(dt)}</span>,
    },
  ];

  const webhookColumns: ColumnsType<WebhookEvent> = [
    {
      title: 'Event',
      dataIndex: 'event_type',
      key: 'event_type',
      render: (type: string) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-success badge-mono">200</span>
          <code style={{ color: 'var(--ink)' }}>{type}</code>
        </span>
      ),
    },
    { title: 'Summary', dataIndex: 'payload_summary', key: 'payload_summary', render: (s: string) => <span className="muted">{s}</span> },
    {
      title: 'Event ID',
      dataIndex: 'stripe_event_id',
      key: 'stripe_event_id',
      render: (id: string) => <code className="subtle">{id}</code>,
    },
    {
      title: 'Processed',
      dataIndex: 'processed_at',
      key: 'processed_at',
      align: 'right',
      render: (dt: string) => <span className="muted">{fmtDate(dt)}</span>,
    },
  ];

  if (!user) return null;

  const live = stripeConfig?.mode === 'live_test';
  const firstName = user.name.replace(/\(.*?\)/g, '').trim().split(' ')[0];
  const totalPaid = transactions.reduce((sum, t) => sum + (t.amount_cents || 0), 0);

  const emptyPayments = (
    <Empty
      icon={<CreditCard size={20} />}
      title="No payments yet"
      text="Pick a plan and pay with the test card. The payment shows up here as soon as Stripe confirms it."
      action={
        <Btn variant="secondary" size="sm" onClick={() => navigate('/#pricing')}>
          Choose a plan <ArrowUpRight size={14} />
        </Btn>
      }
    />
  );
  const emptyWebhooks = (
    <Empty
      icon={<Webhook size={20} />}
      title="No webhook events yet"
      text={
        stripeConfig?.webhookConfigured === false
          ? 'Add STRIPE_WEBHOOK_SECRET on the server to start receiving verified events from Stripe.'
          : 'Verified events from Stripe appear here the moment they are processed.'
      }
    />
  );

  return (
    <main className="container dash">
      <Stagger onMount gap={0.06} className="dash-head">
        <StaggerItem className="dash-title">
          <span>Welcome back, {firstName}</span>
          <h1 className="h-section">Billing</h1>
        </StaggerItem>
        <StaggerItem className="dash-actions">
          <Btn variant="secondary" className="btn-icon" onClick={loadOverview} aria-label="Refresh" title="Refresh" disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
          </Btn>
          <Btn variant="secondary" loading={portalLoading} onClick={handleOpenBillingPortal}>
            {!portalLoading && <Settings size={15} />} Manage billing
          </Btn>
          <Btn variant="primary" onClick={() => navigate('/#pricing')}>
            <Zap size={15} /> Change plan
          </Btn>
        </StaggerItem>
      </Stagger>

      <Stagger onMount gap={0.06} delay={0.1} className="stats">
        <StaggerItem y={8} className="stat">
          <span className="stat-label">
            <Layers size={14} /> Current plan
          </span>
          <span className="stat-value" style={{ textTransform: 'capitalize' }}>
            {user.planTier.replace('_', ' ')}
            {statusBadge(user.subscriptionStatus)}
          </span>
        </StaggerItem>
        <StaggerItem y={8} className="stat">
          <span className="stat-label">
            <CreditCard size={14} /> Total paid
          </span>
          <span className="stat-value">
            <CountUp value={totalPaid} format={(n) => money(n)} />
          </span>
        </StaggerItem>
        <StaggerItem y={8} className="stat">
          <span className="stat-label">
            <Fingerprint size={14} /> Stripe customer
          </span>
          <span className="stat-value">
            <code title={user.stripeCustomerId || ''}>{user.stripeCustomerId || 'Not linked'}</code>
          </span>
        </StaggerItem>
        <StaggerItem y={8} className="stat">
          <span className="stat-label">
            <Webhook size={14} /> Gateway
          </span>
          <span className="stat-value small">
            <span className={`dot ${live ? 'dot-ok' : 'dot-warn'}`} />
            {live ? 'Stripe test keys' : 'Sandbox demo'}
          </span>
        </StaggerItem>
      </Stagger>

      <motion.section
        className="panel"
        aria-label="Activity"
        initial={{ opacity: 0, y: reduce ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE, delay: 0.2 }}
      >
        <div className="tabs" role="tablist">
          {(
            [
              ['payments', 'Payments', transactions.length],
              ['webhooks', 'Webhook events', webhookEvents.length],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? 'on' : ''}
              onClick={() => setTab(key)}
            >
              {tab === key && (
                <motion.span
                  layoutId="dash-tab"
                  className="tab-pill"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
                />
              )}
              <span className="toggle-label">
                {label} <span className="count">{count}</span>
              </span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            role="tabpanel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {loading && (tab === 'payments' ? transactions : webhookEvents).length === 0 ? (
              <TableSkeleton />
            ) : tab === 'payments' ? (
              transactions.length === 0 ? (
                emptyPayments
              ) : (
                <Table<Transaction>
                  rowKey="id"
                  loading={loading}
                  columns={txColumns}
                  dataSource={transactions}
                  scroll={{ x: 760 }}
                  pagination={transactions.length > 10 ? { pageSize: 10 } : false}
                />
              )
            ) : webhookEvents.length === 0 ? (
              emptyWebhooks
            ) : (
              <Table<WebhookEvent>
                rowKey="id"
                loading={loading}
                columns={webhookColumns}
                dataSource={webhookEvents}
                scroll={{ x: 760 }}
                pagination={webhookEvents.length > 10 ? { pageSize: 10 } : false}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </motion.section>
    </main>
  );
};
