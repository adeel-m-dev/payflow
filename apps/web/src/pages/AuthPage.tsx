import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, message } from 'antd';
import { CircleCheck } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';
import { Btn } from '../components/ui';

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

  return (
    <div className="auth">
      <div className="auth-form-wrap">
        <div className="auth-form">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h1 className="h-section" style={{ fontSize: 30 }}>
              {isSignup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {isSignup ? 'Already have an account? ' : "Don't have an account? "}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab(isSignup ? 'login' : 'signup');
                }}
                style={{ color: 'var(--ink)', fontWeight: 500, textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </a>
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

          <p className="subtle" style={{ fontSize: 12.5, margin: 0, textAlign: 'center' }}>
            A Stripe customer is created for every new account.
          </p>
        </div>
      </div>

      <aside className="auth-side">
        <span className="eyebrow" style={{ color: '#34d399' }}>
          PayFlow
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <h2 className="h-section" style={{ fontSize: 34, maxWidth: 420 }}>
            Sign up, pay with a test card, and watch your plan upgrade live.
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              'Stripe customer created on signup',
              'Hosted Checkout or embedded card form',
              'Webhook updates your plan in real time',
            ].map((t) => (
              <div key={t} style={{ display: 'flex', gap: 10, alignItems: 'center', color: '#d7d9de' }}>
                <CircleCheck size={16} color="#34d399" /> {t}
              </div>
            ))}
          </div>
        </div>
        <div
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
        </div>
      </aside>
    </div>
  );
};
