import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogOut, Menu, X } from 'lucide-react';
import type { StripeConfig, User } from '../types';
import { Btn, Logo } from './ui';
import { EASE, scrollToId } from './motion';

interface NavbarProps {
  user: User | null;
  stripeConfig: StripeConfig | null;
  onLogout: () => Promise<void>;
}

const SECTIONS: [id: string, label: string][] = [
  ['features', 'Features'],
  ['how', 'How it works'],
  ['pricing', 'Pricing'],
];

export const Navbar: React.FC<NavbarProps> = ({ user, stripeConfig, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = !!useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close the mobile menu whenever the route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const goSection = (id: string) => {
    setMenuOpen(false);
    if (location.pathname === '/') scrollToId(id);
    else {
      navigate('/');
      setTimeout(() => scrollToId(id), 80);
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
    <motion.header
      className={`nav ${scrolled || menuOpen ? 'is-scrolled' : ''}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <div className="container nav-inner">
        <div className="nav-left">
          <Link to="/" className="brand brand-hover">
            <Logo />
            PayFlow
          </Link>
          <nav className="nav-links">
            {SECTIONS.map(([id, label]) => (
              <button key={id} className="nav-link" onClick={() => goSection(id)}>
                {label}
              </button>
            ))}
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
              <Btn variant="ghost" size="sm" className="hide-xs" onClick={() => navigate('/auth?tab=login')}>
                Log in
              </Btn>
              <Btn variant="primary" size="sm" onClick={() => navigate('/auth?tab=signup')}>
                Get started
              </Btn>
            </>
          )}

          <Btn
            variant="ghost"
            size="sm"
            className="nav-burger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={menuOpen ? 'x' : 'menu'}
                style={{ display: 'inline-flex' }}
                initial={{ opacity: 0, rotate: reduce ? 0 : -90 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: reduce ? 0 : 90 }}
                transition={{ duration: 0.18 }}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </motion.span>
            </AnimatePresence>
          </Btn>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            className="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
          >
            <motion.div
              className="container mobile-menu-inner"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } }}
            >
              {SECTIONS.map(([id, label]) => (
                <motion.button
                  key={id}
                  className="mobile-link"
                  onClick={() => goSection(id)}
                  variants={{ hidden: { opacity: 0, x: reduce ? 0 : -8 }, show: { opacity: 1, x: 0 } }}
                >
                  {label}
                </motion.button>
              ))}
              {user ? (
                <motion.button
                  className="mobile-link"
                  onClick={() => navigate('/dashboard')}
                  variants={{ hidden: { opacity: 0, x: reduce ? 0 : -8 }, show: { opacity: 1, x: 0 } }}
                >
                  Dashboard
                </motion.button>
              ) : (
                <motion.button
                  className="mobile-link"
                  onClick={() => navigate('/auth?tab=login')}
                  variants={{ hidden: { opacity: 0, x: reduce ? 0 : -8 }, show: { opacity: 1, x: 0 } }}
                >
                  Log in
                </motion.button>
              )}
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
};
