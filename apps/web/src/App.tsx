import React, { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { api } from './api';
import type { StripeConfig, User } from './types';
import { Navbar } from './components/Navbar';
import { PageFade } from './components/motion';
import { Logo } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DashboardPage } from './pages/DashboardPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { NotFoundPage } from './pages/NotFoundPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [stripeConfig, setStripeConfig] = useState<StripeConfig | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ success: boolean } & StripeConfig>('/api/stripe/config').catch(() => null),
      api.get<{ success: boolean; user: User }>('/api/auth/me').catch(() => null),
    ]).then(([configRes, meRes]) => {
      if (configRes) setStripeConfig(configRes);
      if (meRes?.user) setUser(meRes.user);
      setInitializing(false);
    });
  }, []);

  const handleLogout = async () => {
    await api.post('/api/auth/logout');
    setUser(null);
  };

  if (initializing) {
    return (
      <div className="boot" aria-label="Loading">
        <Logo size={36} />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div style={{ minHeight: '100vh' }}>
      <Navbar user={user} stripeConfig={stripeConfig} onLogout={handleLogout} />
      <ScrollToTop />
      <PageFade key={location.pathname}>
      <Routes location={location}>
        <Route path="/" element={<LandingPage plans={stripeConfig?.plans || []} user={user} />} />
        <Route path="/auth" element={<AuthPage onAuthSuccess={setUser} />} />
        <Route
          path="/checkout"
          element={
            <CheckoutPage
              plans={stripeConfig?.plans || []}
              stripeConfig={stripeConfig}
              user={user}
              onUserUpdated={setUser}
            />
          }
        />
        <Route
          path="/dashboard"
          element={<DashboardPage user={user} onUserUpdated={setUser} />}
        />
        <Route path="/payment/success" element={<PaymentResultPage status="success" plans={stripeConfig?.plans || []} />} />
        <Route path="/payment/cancel" element={<PaymentResultPage status="cancel" plans={stripeConfig?.plans || []} />} />
        <Route path="*" element={<NotFoundPage user={user} />} />
      </Routes>
      </PageFade>
    </div>
    </MotionConfig>
  );
}
