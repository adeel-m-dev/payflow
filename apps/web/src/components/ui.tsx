import React from 'react';
import { Check } from 'lucide-react';

/** PayFlow mark: two points joined by one continuous line, the "flow". */
export const Logo: React.FC<{ size?: number; tone?: 'light' | 'dark' }> = ({ size = 26, tone = 'light' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden>
    <rect width="28" height="28" rx="7" fill={tone === 'dark' ? '#ffffff' : '#0b1437'} />
    <path
      d="M8 19.5c0-4 3-5.5 6-5.5s6-1.5 6-5.5"
      stroke={tone === 'dark' ? '#0b1437' : '#ffffff'}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="8" cy="19.5" r="2.4" fill="#2b5bff" />
    <circle cx="20" cy="8.5" r="2.4" fill={tone === 'dark' ? '#0b1437' : '#ffffff'} />
  </svg>
);

type BtnVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'on-dark' | 'danger';

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  loading?: boolean;
}

export const Btn: React.FC<BtnProps> = ({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  className = '',
  children,
  disabled,
  ...rest
}) => (
  <button
    {...rest}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={[
      'btn',
      `btn-${variant}`,
      size !== 'md' ? `btn-${size}` : '',
      block ? 'btn-block' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ')}
  >
    {loading && <span className="spinner" aria-hidden />}
    {children}
  </button>
);

export const FeatCheck: React.FC = () => (
  <span className="feat-check" aria-hidden>
    <Check size={11} strokeWidth={3} />
  </span>
);

export const money = (cents: number, digits = 2) => `$${(cents / 100).toFixed(digits)}`;
