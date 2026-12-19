import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { User } from '../types';
import { Btn } from '../components/ui';
import { Reveal } from '../components/motion';

/* A flow line that breaks in the middle: the page fell out of the flow. */
const BrokenFlow: React.FC = () => (
  <svg className="nf-line" viewBox="0 0 220 40" fill="none" aria-hidden>
    <path d="M8 20 H 88" stroke="#2b5bff" strokeWidth="2" strokeLinecap="round" />
    <path d="M132 20 H 212" stroke="#d4d9e6" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 6" />
    <circle cx="8" cy="20" r="5" fill="#2b5bff" />
    <circle cx="96" cy="20" r="5" fill="#fff" stroke="#2b5bff" strokeWidth="2" />
    <circle cx="124" cy="20" r="5" fill="#fff" stroke="#d4d9e6" strokeWidth="2" />
    <circle cx="212" cy="20" r="5" fill="#fff" stroke="#d4d9e6" strokeWidth="2" />
  </svg>
);

export const NotFoundPage: React.FC<{ user: User | null }> = ({ user }) => {
  const navigate = useNavigate();
  return (
    <main className="nf">
      <Reveal className="nf-inner">
        <span className="nf-code">404</span>
        <BrokenFlow />
        <h1 className="h-section">This page isn’t part of the flow.</h1>
        <p className="lead lead-sm">The link may be broken, or the page may have moved.</p>
        <div className="result-actions" style={{ justifyContent: 'center', marginTop: 8 }}>
          <Btn variant="primary" size="lg" onClick={() => navigate('/')}>
            <ArrowLeft size={15} /> Back to home
          </Btn>
          {user && (
            <Btn variant="secondary" size="lg" onClick={() => navigate('/dashboard')}>
              Dashboard
            </Btn>
          )}
        </div>
      </Reveal>
    </main>
  );
};
