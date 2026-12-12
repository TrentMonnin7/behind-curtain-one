import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Logo } from '../components/art';
import { TopBar } from '../components/chrome';
import { BackIcon, Curtains, GameButton, IconButton, type CurtainState } from '../components/ui';
import { useReducedMotion } from '../hooks/hooks';

/** Menu exit: content fades, then the curtains part to reveal the next screen. */
export const MENU_EXIT_TIMING = { fadeMs: 450, openMs: 1400 } as const;
const REDUCED_EXIT_TIMING = { fadeMs: 150, openMs: 250 } as const;

interface Props {
  onPlay: () => void;
  onRules: () => void;
  onExit?: () => void;
  /** Render as the exit overlay: fade out, part the curtains, then call onLeft. */
  leaving?: boolean;
  onLeft?: () => void;
}

export function MenuScreen({ onPlay, onRules, onExit, leaving = false, onLeft }: Props) {
  const reduced = useReducedMotion();
  const timing = reduced ? REDUCED_EXIT_TIMING : MENU_EXIT_TIMING;
  const [curtain, setCurtain] = useState<CurtainState>('closed');
  const onLeftRef = useRef(onLeft);
  useEffect(() => {
    onLeftRef.current = onLeft;
  }, [onLeft]);

  useEffect(() => {
    if (!leaving) return;
    const a = setTimeout(() => setCurtain('parting'), timing.fadeMs);
    const b = setTimeout(() => onLeftRef.current?.(), timing.fadeMs + timing.openMs);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [leaving, timing.fadeMs, timing.openMs]);

  return (
    <div
      className={`bco-screen bco-screen--velvet bco-menu ${leaving ? 'is-leaving' : ''}`}
      aria-hidden={leaving || undefined}
      inert={leaving}
      style={{ '--fade-ms': `${timing.fadeMs}ms` } as CSSProperties}
    >
      <Curtains state={curtain} duration={timing.openMs} className="bco-menu__curtains" />
      <div className="bco-menu__fade">
        <div className="bco-spot bco-spot--center" aria-hidden="true" />
        <div className="bco-stagefloor" aria-hidden="true" />
        <TopBar
          left={onExit && (
            <IconButton label="Back to all games" onClick={onExit}>
              <BackIcon />
            </IconButton>
          )}
        />
        <main className="bco-menu__main">
          <Logo />
          <p className="bco-tagline">
            <span>ONE WORD. ONE GUESS.</span> <span>BIG POINTS.</span>
          </p>
          <div className="bco-menu__buttons">
            <GameButton variant="orange" size="xl" onClick={onPlay}>PLAY</GameButton>
            <GameButton variant="cream" size="lg" onClick={onRules}>RULES</GameButton>
          </div>
          <p className="bco-menu__footer">4+ PLAYERS • 2 TEAMS</p>
        </main>
      </div>
    </div>
  );
}
