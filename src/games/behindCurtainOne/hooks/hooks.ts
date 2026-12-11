import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { SoundEngine } from '../audio/soundEngine';

const RM_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(cb: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
  const mq = window.matchMedia(RM_QUERY);
  mq.addEventListener?.('change', cb);
  return () => mq.removeEventListener?.('change', cb);
}

function getReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(RM_QUERY).matches;
}

/** Live `prefers-reduced-motion` preference. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
}

export const SoundContext = createContext<SoundEngine | null>(null);

/** Returns the game's sound engine, or a silent stub when none is provided. */
export function useSound() {
  return useContext(SoundContext);
}

export function useMuted(): [boolean, (m: boolean) => void] {
  const engine = useSound();
  const [muted, setMutedState] = useState(() => engine?.isMuted() ?? false);
  useEffect(() => {
    if (!engine) return;
    setMutedState(engine.isMuted());
    return engine.subscribe(setMutedState);
  }, [engine]);
  const setMuted = useCallback((m: boolean) => engine?.setMuted(m), [engine]);
  return [muted, setMuted];
}

/**
 * Timers scoped to a component: all pending callbacks are cancelled on
 * unmount (or when `clear` is called), so navigation never fires stale steps.
 */
export function useTimers() {
  const ids = useRef(new Set<ReturnType<typeof setTimeout>>());
  const clear = useCallback(() => {
    ids.current.forEach((id) => clearTimeout(id));
    ids.current.clear();
  }, []);
  const after = useCallback((ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      ids.current.delete(id);
      fn();
    }, ms);
    ids.current.add(id);
    return id;
  }, []);
  useEffect(() => clear, [clear]);
  return { after, clear };
}
