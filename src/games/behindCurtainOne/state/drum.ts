/** Maximum score a two-reel drum can show. The highest possible final score is 59. */
export const DRUM_MAX = 99;

export interface DrumFrame {
  value: number;
  tens: number;
  ones: number;
  /** True when this step wrapped the ones reel 9 -> 0 and advanced the tens reel. */
  carry: boolean;
}

export const clampScore = (n: number) => Math.max(0, Math.min(DRUM_MAX, Math.floor(n)));

export const digitsOf = (n: number): { tens: number; ones: number } => {
  const v = clampScore(n);
  return { tens: Math.floor(v / 10), ones: v % 10 };
};

/**
 * Deterministic forward sequence of reel positions from `from` to `to`,
 * one frame per earned point. Returns [] when there is nothing to animate.
 * Example: 8 -> 16 yields 9,10(carry),11,...,16 (eight frames, one carry).
 */
export function drumFrames(from: number, to: number): DrumFrame[] {
  const a = clampScore(from);
  const b = clampScore(to);
  const frames: DrumFrame[] = [];
  for (let v = a + 1; v <= b; v++) {
    const { tens, ones } = digitsOf(v);
    frames.push({ value: v, tens, ones, carry: ones === 0 });
  }
  return frames;
}

/** Per-step interval, keeping long animations brisk and short ones readable. */
export function stepIntervalMs(steps: number): number {
  if (steps <= 0) return 0;
  return Math.max(150, Math.min(260, Math.round(1800 / steps)));
}
