import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { clampScore, drumFrames, stepIntervalMs } from '../state/drum';
import { useReducedMotion, useSound } from '../hooks/hooks';

// Index i shows STRIP[i]; digit d rests at index d + 1 so that neighbours
// above (d - 1) and below (d + 1) are always present, including across the wrap.
const STRIP = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1];

interface ReelProps {
  /** Monotonic reel count: the reel shows value % 10. +1 changes roll forward. */
  value: number;
  reduced: boolean;
  durationMs: number;
}

export function Reel({ value, reduced, durationMs }: ReelProps) {
  const digit = ((value % 10) + 10) % 10;
  const [pos, setPos] = useState(digit + 1);
  const [animating, setAnimating] = useState(false);
  const prev = useRef(value);
  const wrapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const p = prev.current;
    prev.current = value;
    clearTimeout(wrapTimer.current);
    if (value === p) {
      setAnimating(false);
      setPos(digit + 1);
      return;
    }
    if (!reduced && value === p + 1) {
      const pd = ((p % 10) + 10) % 10;
      setAnimating(true);
      setPos(pd + 2); // 9 -> index 11 (a 0 below), then snap back to index 1.
      if (pd === 9) {
        wrapTimer.current = setTimeout(() => {
          setAnimating(false);
          setPos(1);
        }, durationMs + 30);
      }
    } else {
      // Undo, jumps, or reduced motion: snap straight to the exact digit.
      setAnimating(false);
      setPos(digit + 1);
    }
  }, [value, digit, reduced, durationMs]);

  useEffect(() => () => clearTimeout(wrapTimer.current), []);

  return (
    <span className="bco-reel" data-digit={digit} aria-hidden="true">
      <span
        className="bco-reel__strip"
        style={{
          transform: `translateY(calc(var(--cell) * ${(0.3 - pos).toFixed(2)}))`,
          transition: animating ? `transform ${durationMs}ms cubic-bezier(.3,1.5,.55,1)` : 'none',
        }}
      >
        {STRIP.map((d, i) => (
          <span key={i} className="bco-reel__cell">{d}</span>
        ))}
      </span>
    </span>
  );
}

interface ScoreDrumProps {
  score: number;
  /** When provided with `play`, the drum rolls forward from this score. */
  from?: number;
  play?: boolean;
  label: string;
  size?: 'lg' | 'md' | 'sm';
  startDelayMs?: number;
  onDone?: () => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Two-reel mechanical score counter. The animation is purely presentational:
 * the score itself is already committed in game state.
 */
export function ScoreDrum({ score, from, play = false, label, size = 'md', startDelayMs = 250, onDone, className = '', style }: ScoreDrumProps) {
  const reduced = useReducedMotion();
  const sound = useSound();
  const target = clampScore(score);
  const start = from === undefined ? target : clampScore(from);
  const animate = play && !reduced && start < target;
  const [shown, setShown] = useState(animate ? start : target);
  const [settling, setSettling] = useState(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const frames = drumFrames(start, target);
  const interval = stepIntervalMs(frames.length);
  const reelMs = Math.max(90, Math.min(150, interval - 40));

  useEffect(() => {
    if (!animate) {
      setShown(target);
      if (play) onDoneRef.current?.();
      return;
    }
    setShown(start);
    const steps = drumFrames(start, target);
    const gap = stepIntervalMs(steps.length);
    const ids: ReturnType<typeof setTimeout>[] = [];
    steps.forEach((f, i) => {
      ids.push(
        setTimeout(() => {
          setShown(f.value);
          sound?.play('click');
        }, startDelayMs + gap * i),
      );
    });
    const end = startDelayMs + gap * (steps.length - 1) + 160;
    ids.push(setTimeout(() => setSettling(true), end));
    ids.push(
      setTimeout(() => {
        setSettling(false);
        onDoneRef.current?.();
      }, end + 380),
    );
    return () => ids.forEach(clearTimeout);
  }, [animate, play, start, target, sound, startDelayMs]);

  return (
    <div
      className={`bco-drum bco-drum--${size} ${settling ? 'is-settling' : ''} ${className}`}
      role="img"
      aria-label={`${label}: ${target} ${target === 1 ? 'point' : 'points'}`}
      data-score={shown}
      style={style}
    >
      <span className="bco-drum__housing">
        <Reel value={Math.floor(shown / 10)} reduced={reduced} durationMs={reelMs} />
        <span className="bco-drum__divider" />
        <Reel value={shown} reduced={reduced} durationMs={reelMs} />
      </span>
    </div>
  );
}
