import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, message } from 'antd';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CircleCheck } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';
import { Btn } from '../components/ui';
import { EASE, Stagger, StaggerItem } from '../components/motion';

interface AuthPageProps {
  onAuthSuccess: (user: User) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialTab = searchParams.get('tab') === 'login' ? 'login' : 'signup';
  const redirectPath = searchParams.get('redirect') || '/dashboard';

  const [activeTab, setActiveTab] = useState<'signup' | 'login'>(initialTab);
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
    initial: { opacity: 0, y: reduce ? 0 : 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduce ? 0 : -6 },
    transition: { duration: 0.28, ease: EASE },
  };

  return (
    <div className="auth">
      <div className="auth-form-wrap">
        <motion.div
          className="auth-form"
          initial={{ opacity: 0, y: reduce ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.05 }}
        >
          <AnimatePresence mode="wait" initial={false}>
          <motion.div key={activeTab} {...swap} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h1 className="h-section" style={{ fontSize: 30 }}>
              {isSignup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {isSignup ? 'Already have an account? ' : "Don't have an account? "}
              <button type="button" className="link-btn" onClick={() => setActiveTab(isSignup ? 'login' : 'signup')}>
                {isSignup ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </div>

          {isSignup ? (
            <Form key="signup" layout="vertical" onFinish={handleSignup} requiredMark={false}>
              <Form.Item label="Full name" name="name" rules={[{ required: true, message: 'Please enter your name' }]}>
                <Input size="large" placeholder="Alex Morgan" autoComplete="name" />
              </Form.Item>
              <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  { type: 'email', message: 'Enter a valid email' },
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
                  { min: 6, message: 'Minimum 6 characters' },
                ]}
              >
                <Input.Password size="large" placeholder="••••••••" autoComplete="new-password" />
              </Form.Item>
              <Btn type="submit" variant="primary" size="lg" block loading={loading === 'form'} style={{ marginTop: 4 }}>
                Create account
              </Btn>
            </Form>
          ) : (
            <Form key="login" layout="vertical" onFinish={handleLogin} requiredMark={false}>
              <Form.Item label="Email" name="email" rules={[{ required: true, message: 'Please enter your email' }]}>
                <Input size="large" placeholder="alex@company.com" autoComplete="email" />
              </Form.Item>
              <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
                <Input.Password size="large" placeholder="••••••••" autoComplete="current-password" />
              </Form.Item>
              <Btn type="submit" variant="primary" size="lg" block loading={loading === 'form'} style={{ marginTop: 4 }}>
                Log in
              </Btn>
            </Form>
          )}
          </motion.div>
          </AnimatePresence>

          <p className="subtle" style={{ fontSize: 12.5, margin: 0, textAlign: 'center' }}>
            A Stripe customer is created for every new account.
          </p>
          <div className="auth-mobile-hint">
            <span style={{ color: 'var(--accent)' }}>→</span> test card <b>4242 4242 4242 4242</b> · 12/28 · 424
          </div>
        </motion.div>
      </div>

      <aside className="auth-side">
        <div className="auth-glow" aria-hidden />
        <span className="eyebrow" style={{ color: '#34d399' }}>
          PayFlow
        </span>
        <Stagger onMount gap={0.12} delay={0.2} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <StaggerItem>
            <h2 className="h-section" style={{ fontSize: 34, maxWidth: 420 }}>
              Sign up, pay with a test card, and watch your plan upgrade live.
            </h2>
          </StaggerItem>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              'Stripe customer created on signup',
              'Embedded card form or Hosted Checkout',
              'Webhook updates your plan in real time',
            ].map((t) => (
              <StaggerItem key={t} y={10} style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#d7d9de' }}>
                <CircleCheck size={16} color="#34d399" /> {t}
              </StaggerItem>
            ))}
          </div>
        </Stagger>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          style={{
            fontFamily: 'var(--mono)',
            fontSize: 12,
            color: '#8b8f99',
            border: '1px solid #23252c',
            borderRadius: 12,
            padding: '12px 14px',
            background: 'rgba(255,255,255,0.02)',
          }}
        >
          <span style={{ color: '#34d399' }}>→</span> test card <span style={{ color: '#e7e9ee' }}>4242 4242 4242 4242</span> ·
          12/28 · 424
        </motion.div>
      </aside>
    </div>
  );
};
