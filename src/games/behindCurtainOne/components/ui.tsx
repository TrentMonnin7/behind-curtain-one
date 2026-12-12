import { useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type Ref } from 'react';
import { useSound } from '../hooks/hooks';

// ---------------------------------------------------------------------------
// Physical, momentary push button
// ---------------------------------------------------------------------------

export type ButtonVariant = 'orange' | 'cream' | 'gold' | 'correct' | 'incorrect' | 'chocolate' | 'teal';

interface GameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'xl' | 'lg' | 'md' | 'sm';
  icon?: ReactNode;
  silent?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function GameButton({
  variant = 'cream', size = 'lg', icon, silent, className = '', children, onClick, type = 'button', ...rest
}: GameButtonProps) {
  const sound = useSound();
  return (
    <button
      type={type}
      className={`bco-btn bco-btn--${variant} bco-btn--${size} ${className}`}
      onClick={(e) => {
        sound?.unlock();
        if (!silent) sound?.play('press');
        onClick?.(e);
      }}
      {...rest}
    >
      <span className="bco-btn__face">
        {icon && <span className="bco-btn__icon" aria-hidden="true">{icon}</span>}
        <span className="bco-btn__label">{children}</span>
      </span>
    </button>
  );
}

/** Small round utility button for header controls (mute, menu, back). */
export function IconButton({ label, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={`bco-iconbtn ${className}`} {...rest}>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Marquee with incandescent bulb perimeter
// ---------------------------------------------------------------------------

interface MarqueeProps {
  children?: ReactNode;
  className?: string;
  variant?: 'chocolate' | 'cream' | 'velvet';
  /** Approximate spacing between bulbs in px. */
  spacing?: number;
  chase?: boolean;
  style?: CSSProperties;
  as?: 'div' | 'header' | 'section';
}

interface BulbPos { x: number; y: number }

function perimeter(w: number, h: number, spacing: number): BulbPos[] {
  const nx = Math.max(3, Math.round(w / spacing));
  const ny = Math.max(2, Math.round(h / spacing));
  const out: BulbPos[] = [];
  for (let i = 0; i < nx; i++) out.push({ x: i / nx, y: 0 });
  for (let i = 0; i < ny; i++) out.push({ x: 1, y: i / ny });
  for (let i = 0; i < nx; i++) out.push({ x: 1 - i / nx, y: 1 });
  for (let i = 0; i < ny; i++) out.push({ x: 0, y: 1 - i / ny });
  return out;
}

export function Marquee({ children, className = '', variant = 'chocolate', spacing = 22, chase = true, style, as = 'div' }: MarqueeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 280, h: 140 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setSize((s) => (Math.abs(s.w - r.width) > 4 || Math.abs(s.h - r.height) > 4 ? { w: r.width, h: r.height } : s));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bulbs = useMemo(() => perimeter(size.w, size.h, spacing), [size, spacing]);
  const Tag = as;
  return (
    <Tag ref={ref} className={`bco-marquee bco-marquee--${variant} ${chase ? 'is-chasing' : ''} ${className}`} style={style}>
      <span className="bco-marquee__bulbs" aria-hidden="true">
        {bulbs.map((b, i) => (
          <span
            key={i}
            className={`bco-bulb bco-bulb--p${i % 3}`}
            style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%` }}
          />
        ))}
      </span>
      <div className="bco-marquee__content">{children}</div>
    </Tag>
  );
}

/** A row of bulbs (used beneath the points counter). */
export function BulbRow({ total, lit, label }: { total: number; lit: number; label: string }) {
  return (
    <div className="bco-bulbrow" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`bco-bulbrow__bulb ${i < lit ? 'is-lit' : 'is-out'}`} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Velvet curtains
// ---------------------------------------------------------------------------

/** `parting` slides the drapes fully off-screen (used to leave the menu). */
export type CurtainState = 'closed' | 'open' | 'opening' | 'closing' | 'parting';

interface CurtainsProps {
  state: CurtainState;
  /** Opening/closing duration in ms. */
  duration?: number;
  /** Frame curtains stay gathered at the sides when open. */
  frame?: boolean;
  valance?: boolean;
  bulbs?: boolean;
  children?: ReactNode;
  className?: string;
}

export function Curtains({ state, duration = 900, frame = false, valance = true, className = '' }: CurtainsProps) {
  return (
    <div
      className={`bco-curtains bco-curtains--${state} ${frame ? 'bco-curtains--frame' : ''} ${className}`}
      style={{ '--curtain-ms': `${duration}ms` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="bco-drape bco-drape--left" />
      <div className="bco-drape bco-drape--right" />
      {valance && <div className="bco-valance" />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Starburst & confetti
// ---------------------------------------------------------------------------

export function Starburst({
  points = 16, className = '', fill = 'var(--bco-mustard)', stroke = 'var(--bco-chocolate)', inner = 0.78, children,
}: { points?: number; className?: string; fill?: string; stroke?: string; inner?: number; children?: ReactNode }) {
  const d = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? 50 : 50 * inner;
      const a = (Math.PI * i) / points - Math.PI / 2;
      pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
    }
    return pts.join(' ');
  }, [points, inner]);
  return (
    <div className={`bco-starburst ${className}`}>
      <svg viewBox="-4 -4 108 108" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        <polygon points={d} fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      {children && <div className="bco-starburst__content">{children}</div>}
    </div>
  );
}

/** Rotating sunburst rays for full-screen celebrations. */
export function Rays({ className = '' }: { className?: string }) {
  return <div className={`bco-rays ${className}`} aria-hidden="true" />;
}

const CONFETTI_COLORS = ['#E7AE39', '#FFF0A5', '#C45126', '#367B78', '#F5E4BD', '#A52B2C'];

export function Confetti({ count = 40, gold = false }: { count?: number; gold?: boolean }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Deterministic pseudo-random layout (stable across renders).
        const r1 = ((i * 9301 + 49297) % 233280) / 233280;
        const r2 = ((i * 4271 + 1237) % 1000) / 1000;
        const r3 = ((i * 7919 + 17) % 997) / 997;
        return {
          left: `${(r1 * 100).toFixed(1)}%`,
          delay: `${(r2 * 2.4).toFixed(2)}s`,
          dur: `${(3 + r3 * 2.5).toFixed(2)}s`,
          color: gold ? (i % 3 === 0 ? '#FFF0A5' : '#E7AE39') : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rot: `${Math.round(r3 * 360)}deg`,
          w: i % 4 === 0 ? 6 : 9,
        };
      }),
    [count, gold],
  );
  return (
    <div className="bco-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.dur,
            background: p.color,
            width: p.w,
            '--rot': p.rot,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg>
);
export const CrossIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const UndoIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></svg>
);
export const EyeIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const SpeakerIcon = ({ muted }: { muted: boolean }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
    {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
  </svg>
);
export const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
);
export const MenuIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M5 7h14M5 12h14M5 17h14" /></svg>
);
