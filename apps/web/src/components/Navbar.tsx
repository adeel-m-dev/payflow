import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import type { StripeConfig, User } from '../types';
import { Btn, Logo } from './ui';
import { EASE, scrollToId } from './motion';

interface NavbarProps {
  user: User | null;
  stripeConfig: StripeConfig | null;
  onLogout: () => Promise<void>;
}

const SECTIONS: [id: string, label: string][] = [
  ['product', 'Product'],
  ['developers', 'Developers'],
  ['pricing', 'Pricing'],
  ['faq', 'FAQ'],
];

/** Which landing section currently sits in the middle of the viewport. */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    // Above the first section nothing is active (the observer won't report that on its own).
    const first = els[0];
    const onScroll = () => {
      if (window.scrollY + window.innerHeight * 0.45 < first.offsetTop) setActive(null);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled]);
  return active;
}

export const Navbar: React.FC<NavbarProps> = ({ user, stripeConfig, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = !!useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const onLanding = location.pathname === '/';
  const activeSection = useActiveSection(onLanding);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const goSection = (id: string) => {
    setMenuOpen(false);
    if (onLanding) scrollToId(id);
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

  // Off the landing page the bar always has its background, so it separates from page content.
  const solid = scrolled || menuOpen || !onLanding;

  return (
    <header className={`nav ${solid ? 'is-scrolled' : ''}`}>
      <div className="container nav-inner">
        <div className="nav-left">
          <Link to="/" className="brand" aria-label="PayFlow home">
            <Logo />
            PayFlow
          </Link>
          <nav className="nav-links" aria-label="Main">
            {SECTIONS.map(([id, label]) => (
              <button
                key={id}
                className={`nav-link ${activeSection === id ? 'active' : ''}`}
                aria-current={activeSection === id ? 'true' : undefined}
                onClick={() => goSection(id)}
              >
                {label}
              </button>
            ))}
            {user && (
              <Link
                to="/dashboard"
                className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
                aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
              >
                Dashboard
              </Link>
            )}
          </nav>
        </div>

        <div className="nav-right">
          <span
            className="pill nav-status hide-sm"
            title={live ? 'Payments use your Stripe test keys' : 'No Stripe keys found, payments are simulated'}
          >
            <span className={`dot ${live ? 'dot-ok' : 'dot-warn'}`} />
            {live ? 'Test mode' : 'Sandbox'}
          </span>

          {user ? (
            <>
              <Link to="/dashboard" className="avatar" title={user.name} aria-label="Open dashboard">
                {initials}
              </Link>
              <Btn variant="ghost" size="sm" onClick={onLogout} aria-label="Log out" title="Log out" className="btn-icon">
                <LogOut size={16} />
              </Btn>
            </>
          ) : (
            <>
              <Btn variant="ghost" size="sm" className="hide-xs" onClick={() => navigate('/auth?tab=login')}>
                Log in
              </Btn>
              <Btn variant="primary" size="sm" onClick={() => navigate('/auth?tab=signup')}>
                Get started <ArrowRight size={14} className="arrow" />
              </Btn>
            </>
          )}

          <Btn
            variant="ghost"
            size="sm"
            className="nav-burger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </Btn>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          >
            <div className="container mobile-menu-inner">
              {SECTIONS.map(([id, label]) => (
                <button
                  key={id}
                  className={`mobile-link ${activeSection === id ? 'active' : ''}`}
                  onClick={() => goSection(id)}
                >
                  {label} <ChevronRight size={16} className="subtle" />
                </button>
              ))}
              {user ? (
                <button className="mobile-link" onClick={() => navigate('/dashboard')}>
                  Dashboard <ChevronRight size={16} className="subtle" />
                </button>
              ) : (
                <button className="mobile-link" onClick={() => navigate('/auth?tab=login')}>
                  Log in <ChevronRight size={16} className="subtle" />
                </button>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
