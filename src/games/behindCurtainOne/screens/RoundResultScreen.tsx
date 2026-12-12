import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from '../components/chrome';
import { HostSays } from '../components/Host';
import { Scoreboard } from '../components/Scoreboard';
import { Confetti, Curtains, GameButton, IconButton, Marquee, MenuIcon, Rays, UndoIcon } from '../components/ui';
import { useReducedMotion, useSound, useTimers } from '../hooks/hooks';
import type { GameActions } from '../hooks/useGame';
import type { GameState } from '../state/gameState';
import { SecretWord } from './RevealScreen';

interface Props {
  state: GameState;
  act: GameActions;
  onMenu: () => void;
}

type Stage = 'celebrate' | 'scores' | 'done';

/** Once the winning score has tallied, the show moves on to the finale by itself. */
export const AUTO_FINALE_MS = 1800;

export function RoundResultScreen({ state, act, onMenu }: Props) {
  const result = state.roundResult;
  const reduced = useReducedMotion();
  const sound = useSound();
  const { after } = useTimers();
  const success = !!result && result.winningTeam !== null;
  const [stage, setStage] = useState<Stage>('celebrate');
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  useEffect(() => {
    const s = soundRef.current;
    if (success) {
      s?.play('correct');
      after(700, () => soundRef.current?.play('applause'));
      after(reduced ? 700 : 2000, () => setStage('scores'));
    } else {
      s?.play('lose');
      after(reduced ? 500 : 1400, () => setStage('done'));
    }
    // Safety net so Continue is never withheld.
    after(6000, () => setStage('done'));
  }, [success, reduced, after]);

  const onDrumDone = useCallback(() => setStage('done'), []);

  // A match winner: no button, straight on to the grand finale (Undo still works until then).
  const toFinaleNow = state.winner !== null && stage === 'done';
  const { continueOn } = act;
  useEffect(() => {
    if (toFinaleNow) after(AUTO_FINALE_MS, continueOn);
  }, [toFinaleNow, after, continueOn]);

  if (!result) return null;
  const { word, winningTeam, awardedPoints, oldScores, newScores } = result;
  const ready = stage === 'done';
  const toFinale = state.winner !== null;

  const boards = (
    <div
      className={`bco-boards bco-boards--result ${winningTeam !== null ? `bco-boards--lead${winningTeam}` : ''} ${stage === 'celebrate' && success ? 'is-waiting' : ''}`}
    >
      {([0, 1] as const).map((t) => (
        <Scoreboard
          key={t}
          team={t}
          name={state.teamNames[t]}
          score={newScores[t]}
          animateFrom={winningTeam === t ? oldScores[t] : undefined}
          play={winningTeam === t && stage !== 'celebrate'}
          onDrumDone={winningTeam === t ? onDrumDone : undefined}
          highlight={winningTeam === t}
          shrunk={winningTeam !== null && winningTeam !== t}
          size="md"
        />
      ))}
    </div>
  );

  const footer = (
    <div className="bco-result__actions">
      {ready && !toFinale && (
        <GameButton variant="gold" size="xl" onClick={act.continueOn}>
          CONTINUE
        </GameButton>
      )}
      <button type="button" className="bco-linkbtn bco-linkbtn--light" onClick={act.undo}>
        <UndoIcon /> Undo — that call was a mistake
      </button>
    </div>
  );

  const topbar = (
    <TopBar
      className="bco-topbar--overlay"
      left={
        <IconButton label="Game menu" onClick={onMenu}>
          <MenuIcon />
        </IconButton>
      }
    />
  );

  if (success && winningTeam !== null) {
    return (
      <div className={`bco-screen bco-screen--velvet bco-result bco-result--win bco-result--t${winningTeam}`}>
        <Rays />
        {!reduced && <Confetti count={36} />}
        {topbar}
        <main className="bco-scroll bco-result__main">
          <Marquee variant="velvet" className="bco-result__frame" spacing={22}>
            <div className="bco-result__word">
              <SecretWord word={word} />
            </div>
            <p className="bco-result__points">
              <span className="bco-result__plus">+{awardedPoints}</span>
              <span className="bco-result__pts">{awardedPoints === 1 ? 'POINT' : 'POINTS'}</span>
            </p>
          </Marquee>
          <HostSays size="aside" pose="cheer" line="They got it!" />
          {boards}
          {footer}
        </main>
      </div>
    );
  }

  return (
    <div className="bco-screen bco-screen--velvet bco-result bco-result--wrap">
      <Curtains state="closed" valance />
      {topbar}
      <main className="bco-scroll bco-result__main">
        <div className="bco-wrapcard">
          <p className="bco-reveal__kicker">THE WORD WAS</p>
          <Marquee variant="cream" className="bco-wordmarquee bco-wordmarquee--sm" spacing={18} chase={false}>
            <SecretWord word={word} />
          </Marquee>
          <p className="bco-result__nopoints">NO POINTS AWARDED</p>
        </div>
        <HostSays
          size="aside"
          pose="gasp"
          line={
            <>
              <span className="bco-host__round">OOH!</span>
              <span>BETTER LUCK NEXT ROUND!</span>
            </>
          }
        />
        {boards}
        {footer}
      </main>
    </div>
  );
}
