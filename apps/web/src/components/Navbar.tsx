import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import type { StripeConfig, User } from '../types';
import { Btn, Logo } from './ui';

interface NavbarProps {
  user: User | null;
  stripeConfig: StripeConfig | null;
  onLogout: () => Promise<void>;
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export const Navbar: React.FC<NavbarProps> = ({ user, stripeConfig, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goSection = (id: string) => {
    if (location.pathname === '/') scrollTo(id);
    else {
      navigate('/');
      setTimeout(() => scrollTo(id), 60);
    }
  };

  const live = stripeConfig?.mode === 'live_test';
  const initials = user?.name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-inner">
        <div className="nav-left">
          <Link to="/" className="brand">
            <Logo />
            PayFlow
          </Link>
          <nav className="nav-links">
            <button className="nav-link" onClick={() => goSection('features')}>
              Features
            </button>
            <button className="nav-link" onClick={() => goSection('how')}>
              How it works
            </button>
            <button className="nav-link" onClick={() => goSection('pricing')}>
              Pricing
            </button>
            {user && (
              <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                Dashboard
              </Link>
            )}
          </nav>
        </div>

        <div className="nav-right">
          <span className="pill hide-sm" title={live ? 'Using your Stripe test keys' : 'No Stripe keys — simulated payments'}>
            <span className={`dot ${live ? 'dot-pulse' : ''}`} style={live ? undefined : { background: '#f59e0b' }} />
            {live ? 'Stripe test mode' : 'Sandbox'}
          </span>

          {user ? (
            <>
              <Link to="/dashboard" className="avatar" title={user.name}>
                {initials}
              </Link>
              <Btn variant="ghost" size="sm" onClick={onLogout} aria-label="Log out" title="Log out">
                <LogOut size={15} />
              </Btn>
            </>
          ) : (
            <>
              <Btn variant="ghost" size="sm" onClick={() => navigate('/auth?tab=login')}>
                Log in
              </Btn>
              <Btn variant="primary" size="sm" onClick={() => navigate('/auth?tab=signup')}>
                Get started
              </Btn>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
