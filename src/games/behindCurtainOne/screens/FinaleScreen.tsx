import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Laurel, Logo, Trophy } from '../components/art';
import { TopBar } from '../components/chrome';
import { HostSays } from '../components/Host';
import { Scoreboard } from '../components/Scoreboard';
import { Confetti, Curtains, GameButton, Marquee } from '../components/ui';
import { useReducedMotion, useSound, useTimers } from '../hooks/hooks';
import type { GameActions } from '../hooks/useGame';
import type { GameState } from '../state/gameState';

export const FINALE_PAUSE_MS = 2200;

export function FinaleScreen({ state, act }: { state: GameState; act: GameActions }) {
  const reduced = useReducedMotion();
  const sound = useSound();
  const { after } = useTimers();
  const [revealed, setRevealed] = useState(false);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);
  const winner = state.winner ?? (state.scores[0] >= state.scores[1] ? 0 : 1);
  const winnerName = state.teamNames[winner];

  useEffect(() => {
    soundRef.current?.play('drumroll');
    after(reduced ? 1200 : FINALE_PAUSE_MS, () => {
      setRevealed(true);
      soundRef.current?.play('fanfare');
      after(400, () => soundRef.current?.play('applauseCheer'));
    });
  }, [after, reduced]);

  return (
    <div className={`bco-screen bco-screen--velvet bco-finale ${revealed ? 'is-revealed' : ''}`}>
      <div className="bco-arches" aria-hidden="true" />
      <Curtains state="open" frame />
      {revealed && !reduced && <Confetti count={48} gold />}
      <TopBar className="bco-topbar--overlay" center={<Logo compact />} />
      <main className="bco-scroll bco-finale__main">
        <div className="bco-banner"><span>GRAND FINALE</span></div>
        <h2 className="bco-finale__headline">AND THE WINNERS ARE…</h2>
        <div className="bco-finale__reveal" aria-live="polite">
          {revealed ? (
            <div className="bco-finale__winner">
              <Laurel className="bco-finale__laurel" />
              <div className="bco-finale__center">
                <Trophy className="bco-finale__trophy" />
                <Marquee variant="cream" className="bco-winnermarquee" spacing={20}>
                  <p
                    className={`bco-winnername bco-winnername--t${winner}`}
                    style={{ '--len': Math.max(6, ...winnerName.split(/\s+/).map((w) => w.length)) } as CSSProperties}
                  >
                    {winnerName}
                  </p>
                </Marquee>
              </div>
              <Laurel flip className="bco-finale__laurel" />
            </div>
          ) : (
            <p className="bco-finale__suspense" aria-hidden="true">• • •</p>
          )}
        </div>
        <HostSays
          size="aside"
          pose={revealed ? 'cheer' : 'ponder'}
          lineKey={revealed ? 'win' : 'wait'}
          line={revealed ? 'What a show, folks!' : 'Hmm… who will it be?'}
        />
        <div className="bco-boards bco-boards--finale">
          {([0, 1] as const).map((t) => (
            <Scoreboard
              key={t}
              team={t}
              name={state.teamNames[t]}
              score={state.scores[t]}
              highlight={revealed && t === winner}
              badge={revealed && t === winner ? 'WINNER' : undefined}
              size="sm"
            />
          ))}
        </div>
        {revealed && (
          <div className="bco-finale__actions">
            <GameButton variant="orange" size="lg" onClick={act.playAgain}>PLAY AGAIN</GameButton>
            <GameButton variant="cream" size="md" onClick={act.openMenu}>MAIN MENU</GameButton>
          </div>
        )}
      </main>
    </div>
  );
}
