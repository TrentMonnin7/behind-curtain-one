import { Marquee } from './ui';

export function Logo({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  if (compact) {
    return (
      <Marquee className={`bco-logo bco-logo--compact ${className}`} spacing={16}>
        <h1 className="bco-logo__line" aria-label="Behind Curtain One">
          <span aria-hidden="true">BEHIND CURTAIN <span className="bco-logo__one-inline">ONE</span></span>
        </h1>
      </Marquee>
    );
  }
  return (
    <Marquee className={`bco-logo ${className}`} spacing={24}>
      <h1 className="bco-logo__stack" aria-label="Behind Curtain One">
        <span className="bco-logo__behind" aria-hidden="true">BEHIND</span>
        <span className="bco-logo__curtain" aria-hidden="true">CURTAIN</span>
        <span className="bco-logo__one" aria-hidden="true">ONE</span>
      </h1>
    </Marquee>
  );
}

/** Contestant head-and-shoulders silhouette in a coloured circle. */
export function Silhouette({ color, className = '' }: { color: string; className?: string }) {
  return (
    <svg className={`bco-silhouette ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill={color} stroke="#E7AE39" strokeWidth="5" />
      <clipPath id={`sil-${color.replace('#', '')}`}>
        <circle cx="50" cy="50" r="44" />
      </clipPath>
      <g clipPath={`url(#sil-${color.replace('#', '')})`} fill="#49291D">
        <circle cx="50" cy="40" r="17" />
        <path d="M16 98c2-22 16-34 34-34s32 12 34 34z" />
      </g>
    </svg>
  );
}

export function SwapArrows({ className = '' }: { className?: string }) {
  return (
    <svg className={`bco-swaparrows ${className}`} viewBox="0 0 80 60" aria-hidden="true">
      <g fill="#E7AE39" stroke="#49291D" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M8 20h48v-10l18 15-18 15v-10H8z" />
        <path d="M72 44H24v10L6 39l18-15v10h48z" transform="translate(0 2)" />
      </g>
    </svg>
  );
}

export function Trophy({ className = '' }: { className?: string }) {
  return (
    <svg className={`bco-trophy ${className}`} viewBox="0 0 120 130" aria-hidden="true">
      <defs>
        <linearGradient id="bco-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#B9801F" />
          <stop offset="0.35" stopColor="#FFF0A5" />
          <stop offset="0.6" stopColor="#E7AE39" />
          <stop offset="1" stopColor="#9C6A18" />
        </linearGradient>
      </defs>
      <g stroke="#49291D" strokeWidth="3" strokeLinejoin="round">
        <path d="M30 18c-22 0-24 34 6 40M90 18c22 0 24 34-6 40" fill="none" stroke="url(#bco-gold)" strokeWidth="8" />
        <path d="M30 18c-22 0-24 34 6 40M90 18c22 0 24 34-6 40" fill="none" strokeWidth="2" />
        <path d="M28 10h64v20c0 26-14 42-32 42S28 56 28 30z" fill="url(#bco-gold)" />
        <path d="M52 72h16v18H52z" fill="url(#bco-gold)" />
        <path d="M38 90h44l6 14H32z" fill="url(#bco-gold)" />
        <rect x="26" y="104" width="68" height="18" rx="3" fill="#6b3a22" />
      </g>
      <path d="M60 22l4.5 9.5 10.5 1.2-7.8 7.1 2.2 10.2L60 44.8 50.6 50l2.2-10.2-7.8-7.1 10.5-1.2z" fill="#FFF0A5" stroke="#49291D" strokeWidth="2" />
    </svg>
  );
}

export function Laurel({ flip = false, className = '' }: { flip?: boolean; className?: string }) {
  const leaves = Array.from({ length: 7 }, (_, i) => i);
  return (
    <svg className={`bco-laurel ${className}`} viewBox="0 0 60 140" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M48 134C14 110 6 60 30 8" fill="none" stroke="#9C6A18" strokeWidth="4" strokeLinecap="round" />
      {leaves.map((i) => {
        const t = i / 7;
        const y = 124 - t * 112;
        const x = 40 - Math.sin(t * Math.PI * 0.9) * 26;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${-30 - t * 20})`}>
            <ellipse cx="-10" cy="0" rx="11" ry="5" fill="#E7AE39" stroke="#49291D" strokeWidth="1.8" />
            <ellipse cx="8" cy="-6" rx="10" ry="4.5" fill="#E7AE39" stroke="#49291D" strokeWidth="1.8" transform="rotate(70 8 -6)" />
          </g>
        );
      })}
    </svg>
  );
}
