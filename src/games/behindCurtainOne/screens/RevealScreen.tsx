import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { TopBar } from '../components/chrome';
import { Curtains, GameButton, IconButton, Marquee, MenuIcon, type CurtainState } from '../components/ui';
import { useReducedMotion, useSound, useTimers } from '../hooks/hooks';
import type { GameActions } from '../hooks/useGame';
import type { GameState } from '../state/gameState';

export const ANNOUNCER_REVEAL_LINE = "Let's see what's behind curtain number one!";

/** Full sequence for round one (~5s) and short sequence for later rounds (~1.5s). */
export const REVEAL_TIMING = {
  full: { drumroll: 1700, open: 2750, curtainMs: 1800, sting: 4300, done: 5000 },
  short: { open: 450, curtainMs: 800, chime: 1250, done: 1500 },
  closeMs: 650,
} as const;

type AnimStage = 'idle' | 'title' | 'drumroll' | 'opening';

interface Props {
  state: GameState;
  act: GameActions;
  onMenu: () => void;
}

/**
 * A word sized to fit its marquee: CSS gives a length-based estimate, then the
 * size is reduced until no single word overflows (words never break mid-word).
 */
export function SecretWord({ word, className = '' }: { word: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const longest = word.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      for (let i = 0; i < 16 && size > 12 && el.scrollWidth > el.clientWidth + 1; i++) {
        size *= 0.93;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [word]);
  return (
    <span ref={ref} className={`bco-secretword ${className}`} style={{ '--len': Math.max(5, longest) } as CSSProperties}>
      {word}
    </span>
  );
}

export function RevealScreen({ state, act, onMenu }: Props) {
  const { phase, roundNumber, matchId, secretWord } = state;
  const first = roundNumber === 1;
  const reduced = useReducedMotion();
  const sound = useSound();
  const { after, clear } = useTimers();
  const [anim, setAnim] = useState<AnimStage>('idle');
  const [shut, setShut] = useState(false);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  // Reveal timeline. Timers are scoped to this screen and cancelled on exit.
  useEffect(() => {
    if (phase !== 'revealAnimating') return;
    const s = soundRef.current;
    if (first) {
      const t = REVEAL_TIMING.full;
      setAnim('title');
      s?.play('chime');
      s?.speak(ANNOUNCER_REVEAL_LINE);
      after(t.drumroll, () => {
        setAnim('drumroll');
        soundRef.current?.play('drumroll');
      });
      after(t.open, () => {
        setAnim('opening');
        soundRef.current?.play('swish');
      });
      after(t.sting, () => soundRef.current?.play('brassSting'));
      after(t.done, () => act.revealDone(matchId, roundNumber));
    } else {
      const t = REVEAL_TIMING.short;
      setAnim('drumroll');
      s?.play('shortDrumroll');
      after(t.open, () => {
        setAnim('opening');
        soundRef.current?.play('swish');
      });
      after(t.chime, () => soundRef.current?.play('shortChime'));
      after(t.done, () => act.revealDone(matchId, roundNumber));
    }
    return clear;
  }, [phase, first, matchId, roundNumber, act, after, clear]);

  // Closing: curtains shut fully, the word is removed, then gameplay begins.
  useEffect(() => {
    if (phase !== 'revealClosing') return;
    soundRef.current?.play('swish');
    after(REVEAL_TIMING.closeMs, () => setShut(true));
    after(REVEAL_TIMING.closeMs + 120, () => act.closeDone(matchId, roundNumber));
    return clear;
  }, [phase, matchId, roundNumber, act, after, clear]);

  let curtain: CurtainState = 'closed';
  if (phase === 'revealAnimating' && anim === 'opening') curtain = 'opening';
  else if (phase === 'revealOpen') curtain = 'open';
  else if (phase === 'revealClosing') curtain = shut ? 'closed' : 'closing';

  const wordMounted =
    !!secretWord &&
    ((phase === 'revealAnimating' && anim === 'opening') || phase === 'revealOpen' || (phase === 'revealClosing' && !shut));
  const wordInteractive = phase === 'revealOpen';
  const curtainMs = phase === 'revealClosing' ? REVEAL_TIMING.closeMs : first ? REVEAL_TIMING.full.curtainMs : REVEAL_TIMING.short.curtainMs;
  const frontVisible = phase === 'revealClosed' || (phase === 'revealAnimating' && anim !== 'opening');

  return (
    <div className={`bco-screen bco-screen--velvet bco-reveal ${curtain === 'open' || curtain === 'opening' ? 'is-lit' : ''}`}>
      <TopBar
        className="bco-topbar--overlay"
        left={
          <IconButton label="Game menu" onClick={onMenu}>
            <MenuIcon />
          </IconButton>
        }
      />

      {/* Back stage: only mounted once the curtains begin to open. */}
      <div className="bco-reveal__stage" aria-hidden={!wordInteractive} inert={!wordInteractive}>
        {wordMounted && (
          <>
            <div className="bco-spot bco-spot--reveal" aria-hidden="true" />
            <div className="bco-reveal__content">
              <p className="bco-reveal__kicker">THE SECRET WORD IS</p>
              <Marquee variant="cream" className="bco-wordmarquee" spacing={20}>
                <SecretWord word={secretWord} />
              </Marquee>
              <p className="bco-reveal__memorize">MEMORIZE THE WORD</p>
              <p className="bco-reveal__note">Both clue givers must see it before you continue.</p>
              <GameButton
                variant="gold"
                size="xl"
                disabled={!wordInteractive}
                onClick={() => act.ready()}
              >
                WE’RE READY!
              </GameButton>
            </div>
          </>
        )}
      </div>

      <Curtains state={curtain} duration={reduced ? 250 : curtainMs} className="bco-reveal__curtains" />

      {frontVisible && (
        <div className="bco-reveal__front">
          {phase === 'revealClosed' && (
            <>
              <p className="bco-roundtag">ROUND {roundNumber}</p>
              <h2 className="bco-reveal__title">CLUE GIVERS ONLY!</h2>
              <p className="bco-reveal__sub">Guessers, look away.</p>
              <button
                type="button"
                className="bco-taphere"
                onClick={() => {
                  sound?.unlock();
                  act.revealTap();
                }}
              >
                <span className="bco-taphere__ring" aria-hidden="true" />
                <span className="bco-taphere__text">TAP HERE</span>
                <span className="bco-visually-hidden"> to reveal the secret word to the clue givers</span>
              </button>
            </>
          )}
          {phase === 'revealAnimating' && anim === 'title' && (
            <div className="bco-titlecard" role="status">
              <span className="bco-titlecard__text">{ANNOUNCER_REVEAL_LINE}</span>
            </div>
          )}
          {phase === 'revealAnimating' && anim === 'drumroll' && (
            <p className="bco-drumroll" role="status">Drumroll, please…</p>
          )}
        </div>
      )}
    </div>
  );
}
