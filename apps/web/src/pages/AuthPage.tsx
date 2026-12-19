import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, message } from 'antd';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CreditCard } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';
import { Btn, Logo } from '../components/ui';
import { FlowDiagram } from '../components/FlowDiagram';
import { EASE, Segmented } from '../components/motion';

interface AuthPageProps {
  onAuthSuccess: (user: User) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectPath = searchParams.get('redirect') || '/dashboard';

  // The URL is the source of truth for the tab, so the navbar's "Log in" / "Get started"
  // links switch the form even when this page is already open.
  const activeTab: 'signup' | 'login' = searchParams.get('tab') === 'login' ? 'login' : 'signup';
  const setActiveTab = (tab: 'signup' | 'login') => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };
  const [loading, setLoading] = useState<'form' | null>(null);

  const run = async (kind: 'form', fn: () => Promise<{ user: User }>, ok: (u: User) => string) => {
    setLoading(kind);
    try {
      const res = await fn();
      onAuthSuccess(res.user);
      message.success(ok(res.user));
      navigate(redirectPath);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleSignup = (values: { name: string; email: string; password: string }) =>
    run(
      'form',
      () => api.post<{ success: boolean; user: User }>('/api/auth/signup', values),
      () => 'Account created and Stripe customer linked'
    );

  const handleLogin = (values: { email: string; password: string }) =>
    run(
      'form',
      () => api.post<{ success: boolean; user: User }>('/api/auth/login', values),
      (u) => `Welcome back, ${u.name.split(' ')[0]}`
    );

  const isSignup = activeTab === 'signup';
  const reduce = !!useReducedMotion();
  const swap = {
    initial: { opacity: 0, y: reduce ? 0 : 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduce ? 0 : -4 },
    transition: { duration: 0.2, ease: EASE },
  };

  return (
    <main className="auth">
      {/* Brand panel, desktop only */}
      <aside className="auth-panel">
        <div className="auth-panel-inner">
          <Logo size={32} tone="dark" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="h-section">Watch one payment flow through the whole system.</h2>
            <p>Sign up, pay with a test card, and see the webhook upgrade your plan in real time.</p>
          </div>
          <FlowDiagram tone="dark" compact />
        </div>
      </aside>

      {/* Form */}
      <div className="auth-main">
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          <Segmented
            id="auth-tab"
            block
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'signup', label: 'Create account' },
              { value: 'login', label: 'Log in' },
            ]}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={activeTab} {...swap} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="auth-card-head">
                <h1 className="h-sub">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
                <p>
                  {isSignup
                    ? 'Start with a free account. A Stripe customer is linked automatically.'
                    : 'Log in to see your plan, payments and webhook events.'}
                </p>
              </div>

              {isSignup ? (
                <Form key="signup" layout="vertical" onFinish={handleSignup} requiredMark={false} disabled={!!loading}>
                  <Form.Item label="Full name" name="name" rules={[{ required: true, message: 'Please enter your name' }]}>
                    <Input size="large" placeholder="Alex Morgan" autoComplete="name" />
                  </Form.Item>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Enter a valid email address' },
                    ]}
                  >
                    <Input size="large" placeholder="alex@company.com" autoComplete="email" />
                  </Form.Item>
                  <Form.Item
                    label="Password"
                    name="password"
                    extra={<span style={{ fontSize: 12 }}>At least 6 characters.</span>}
                    rules={[
                      { required: true, message: 'Please enter a password' },
                      { min: 6, message: 'Use at least 6 characters' },
                    ]}
                  >
                    <Input.Password size="large" placeholder="••••••••" autoComplete="new-password" />
                  </Form.Item>
                  <Btn type="submit" variant="primary" size="lg" block loading={loading === 'form'} style={{ marginTop: 6 }}>
                    {loading === 'form' ? 'Creating account…' : 'Create account'}
                  </Btn>
                </Form>
              ) : (
                <Form key="login" layout="vertical" onFinish={handleLogin} requiredMark={false} disabled={!!loading}>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: 'Please enter your email' },
                      { type: 'email', message: 'Enter a valid email address' },
                    ]}
                  >
                    <Input size="large" placeholder="alex@company.com" autoComplete="email" />
                  </Form.Item>
                  <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
                    <Input.Password size="large" placeholder="••••••••" autoComplete="current-password" />
                  </Form.Item>
                  <Btn type="submit" variant="primary" size="lg" block loading={loading === 'form'} style={{ marginTop: 6 }}>
                    {loading === 'form' ? 'Logging in…' : 'Log in'}
                  </Btn>
                </Form>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="auth-hint">
            <CreditCard size={16} />
            <span>
              Test card <b>4242 4242 4242 4242</b> <span style={{ whiteSpace: 'nowrap' }}>· 12/28 · 424</span>
            </span>
          </div>
          <p className="auth-foot">Stripe test mode. No real card is ever charged.</p>
        </motion.div>
      </div>
    </main>
  );
};
