import React from 'react';
import { Check } from 'lucide-react';

export const Logo: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden>
    <rect width="28" height="28" rx="8" fill="#0c0d10" />
    <path
      d="M9 20V9.5A1.5 1.5 0 0 1 10.5 8h4.75a4.25 4.25 0 0 1 0 8.5H12"
      stroke="#fff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="18.5" cy="19.5" r="2.5" fill="#34d399" />
  </svg>
);

type BtnVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'on-dark';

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
    className={[
      'btn',
      `btn-${variant}`,
      size !== 'md' ? `btn-${size}` : '',
      block ? 'btn-block' : '',
      className,
    ].join(' ')}
  >
    {loading && <span className="spinner" />}
    {children}
  </button>
);

export const FeatCheck: React.FC = () => (
  <span className="feat-check">
    <Check size={11} strokeWidth={3} />
  </span>
);

export const money = (cents: number, digits = 2) => `$${(cents / 100).toFixed(digits)}`;
