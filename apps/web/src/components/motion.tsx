import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion, type Variants } from 'framer-motion';

/* --------------------------------------------------------------------------
   Motion primitives. Every one of them checks prefers-reduced-motion and
   falls back to a plain opacity fade (or no motion at all), so callers never
   have to think about it.
   -------------------------------------------------------------------------- */

export const EASE = [0.22, 1, 0.36, 1] as const; // smooth "expo out"

const fadeUp = (reduce: boolean, y = 18, delay = 0): Variants => ({
  hidden: reduce ? { opacity: 0 } : { opacity: 0, y, filter: 'blur(6px)' },
  show: reduce
    ? { opacity: 1, transition: { duration: 0.3, delay } }
    : { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE, delay } },
});

type DivProps = React.ComponentProps<typeof motion.div>;

/** Fades + lifts its children in once they scroll into view. */
export const Reveal: React.FC<DivProps & { delay?: number; y?: number }> = ({ delay = 0, y, children, ...rest }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
      variants={fadeUp(reduce, y, delay)}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

/** Container that reveals its <StaggerItem> children one after another. */
export const Stagger: React.FC<DivProps & { gap?: number; delay?: number; onMount?: boolean }> = ({
  gap = 0.08,
  delay = 0,
  onMount,
  children,
  ...rest
}) => {
  const variants: Variants = { hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } };
  return (
    <motion.div
      initial="hidden"
      {...(onMount ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, margin: '-80px' } })}
      variants={variants}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<DivProps & { y?: number }> = ({ y, children, ...rest }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div variants={fadeUp(reduce, y)} {...rest}>
      {children}
    </motion.div>
  );
};

/** Headline that animates in word by word. Keeps real text for screen readers. */
export const WordReveal: React.FC<{
  text: string;
  className?: string;
  delay?: number;
  /** words from this index onward get the muted style */
  mutedFrom?: number;
}> = ({ text, className, delay = 0, mutedFrom }) => {
  const reduce = !!useReducedMotion();
  const words = text.split(' ');
  const word: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
    : {
        hidden: { opacity: 0, y: '0.45em', filter: 'blur(8px)' },
        show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
      };
  return (
    <motion.h1
      className={className}
      aria-label={text}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.06, delayChildren: delay } } }}
    >
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <motion.span
            aria-hidden
            variants={word}
            style={{
              display: 'inline-block',
              color: mutedFrom !== undefined && i >= mutedFrom ? 'var(--muted)' : undefined,
            }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </motion.h1>
  );
};

/** Wraps a route so every page enters with the same soft fade. */
export const PageFade: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {children}
    </motion.div>
  );
};

/** Counts from 0 to `value` when visible. `format` turns the number into text. */
export const CountUp: React.FC<{ value: number; format?: (n: number) => string; duration?: number }> = ({
  value,
  format = (n) => String(Math.round(n)),
  duration = 1.1,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = !!useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, { duration, ease: EASE, onUpdate: setShown });
    return () => controls.stop();
  }, [inView, value, reduce, duration]);

  return <span ref={ref}>{format(shown)}</span>;
};

/** Sets --mx / --my CSS variables on hover so CSS can draw a cursor spotlight. */
export const spotlight = (e: React.MouseEvent<HTMLElement>) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
};

/** Segmented control with a sliding background pill. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  block,
  id,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  block?: boolean;
  /** unique per page, so two controls never share a sliding pill */
  id: string;
}) {
  const reduce = !!useReducedMotion();
  return (
    <div className={`toggle ${block ? 'block' : ''}`} role="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            className={on ? 'on' : ''}
            onClick={() => onChange(o.value)}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                className="toggle-pill"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="toggle-label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Scrolls to a section, instantly if the user prefers reduced motion. */
export const scrollToId = (id: string) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};
