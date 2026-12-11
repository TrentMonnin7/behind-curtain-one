import { describe, expect, it } from 'vitest';
import { drumFrames, stepIntervalMs } from '../state/drum';

describe('drumFrames', () => {
  it('08 + 8 → 16: eight increments, one carry, exact final digits', () => {
    const f = drumFrames(8, 16);
    expect(f).toHaveLength(8);
    expect(f.filter((x) => x.carry)).toHaveLength(1);
    expect(f[1]).toMatchObject({ value: 10, tens: 1, ones: 0, carry: true });
    expect(f.at(-1)).toMatchObject({ value: 16, tens: 1, ones: 6 });
  });

  it('19 → 29 carries on the first step', () => {
    const f = drumFrames(19, 29);
    expect(f).toHaveLength(10);
    expect(f[0]).toMatchObject({ value: 20, tens: 2, ones: 0, carry: true });
    expect(f.filter((x) => x.carry)).toHaveLength(1);
    expect(f.at(-1)).toMatchObject({ tens: 2, ones: 9 });
  });

  it('49 → 59 ends exactly on 59', () => {
    const f = drumFrames(49, 59);
    expect(f.at(-1)).toMatchObject({ value: 59, tens: 5, ones: 9 });
    expect(f.every((x, i) => x.value === 50 + i)).toBe(true);
  });

  it('is monotonic and returns nothing when there is nothing to animate', () => {
    expect(drumFrames(5, 5)).toEqual([]);
    expect(drumFrames(9, 3)).toEqual([]);
    const f = drumFrames(0, 10);
    expect(f.map((x) => x.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('keeps step intervals in a readable range', () => {
    expect(stepIntervalMs(1)).toBeLessThanOrEqual(260);
    expect(stepIntervalMs(10)).toBeGreaterThanOrEqual(150);
  });
});
