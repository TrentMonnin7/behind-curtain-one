import { useEffect, useRef, useState } from 'react';
import { Logo } from '../components/art';
import { TopBar } from '../components/chrome';
import { Scoreboard } from '../components/Scoreboard';
import { CallCluegivers, HostSays } from '../components/Host';
import {
  BulbRow, CheckIcon, CrossIcon, Curtains, EyeIcon, GameButton, IconButton, Marquee, MenuIcon, UndoIcon,
} from '../components/ui';
import { useSound, useTimers } from '../hooks/hooks';
import type { GameActions } from '../hooks/useGame';
import { JUDGE_DEBOUNCE_MS, POINTS_PER_ROUND, type GameState } from '../state/gameState';
import { SecretWord } from './RevealScreen';

interface Props {
  state: GameState;
  act: GameActions;
  onMenu: () => void;
}

export function GameplayScreen({ state, act, onMenu }: Props) {
  const { teamNames, scores, activeTeam, availablePoints, roundNumber, target, phase, undoStack } = state;
  const sound = useSound();
  const { after } = useTimers();
  const [locked, setLocked] = useState(false);
  const peeking = phase === 'privatePeek';

  // Sound follows the committed state change, so ignored double taps stay silent.
  const prevPoints = useRef(availablePoints);
  useEffect(() => {
    if (availablePoints < prevPoints.current) sound?.play('buzzer');
    prevPoints.current = availablePoints;
  }, [availablePoints, sound]);

  const judge = (fn: () => void) => {
    if (locked || peeking) return;
    setLocked(true);
    after(JUDGE_DEBOUNCE_MS, () => setLocked(false));
    sound?.unlock();
    fn();
  };

  const activeName = teamNames[activeTeam];

  return (
    <div className={`bco-screen bco-screen--cream bco-gameplay bco-gameplay--active${activeTeam}`}>
      <div className="bco-gameplay__main" aria-hidden={peeking} inert={peeking}>
        <TopBar
          left={
            <IconButton label="Game menu" onClick={onMenu}>
              <MenuIcon />
            </IconButton>
          }
          center={<Logo compact />}
        />
        <div className="bco-gameplay__body">
          <p className="bco-roundinfo">
            <span>ROUND {roundNumber}</span>
            <span aria-hidden="true"> • </span>
            <span>FIRST TO {target}</span>
          </p>

          <div className="bco-boards">
            <div className="bco-gameplay__spot" aria-hidden="true" />
            {([0, 1] as const).map((t) => (
              <Scoreboard
                key={t}
                team={t}
                name={teamNames[t]}
                score={scores[t]}
                status={activeTeam === t ? 'onAir' : 'standBy'}
                size="md"
              />
            ))}
          </div>

          <div className={`bco-turn bco-turn--t${activeTeam}`} aria-live="polite">
            <p className="bco-turn__team">
              <span className="bco-turn__name">{activeName}</span>, you’re on the air!
            </p>
            <p className="bco-turn__how">Clue Giver: one word. Guesser: one guess.</p>
          </div>

          <div className="bco-points">
            <div className="bco-points__label" id="bco-points-label">POINTS AVAILABLE</div>
            <div className="bco-points__dial">
              <span key={availablePoints} className="bco-points__num" aria-live="polite" aria-labelledby="bco-points-label">
                {availablePoints}
              </span>
            </div>
            <BulbRow total={POINTS_PER_ROUND} lit={availablePoints} label={`${availablePoints} of ${POINTS_PER_ROUND} bulbs lit`} />
          </div>

          <div className="bco-console">
            <GameButton
              variant="correct"
              size="xl"
              icon={<CheckIcon />}
              disabled={locked || peeking}
              onClick={() => judge(act.judgeCorrect)}
              aria-label={`Correct: award ${availablePoints} ${availablePoints === 1 ? 'point' : 'points'} to ${activeName}`}
              silent
            >
              CORRECT
            </GameButton>
            <GameButton
              variant="incorrect"
              size="xl"
              icon={<CrossIcon />}
              disabled={locked || peeking}
              onClick={() => judge(act.judgeIncorrect)}
              aria-label="Incorrect guess"
              silent
            >
              INCORRECT
            </GameButton>
          </div>

          <div className="bco-utility">
            <button type="button" className="bco-linkbtn" disabled={undoStack.length === 0} onClick={act.undo}>
              <UndoIcon /> Undo last call
            </button>
            <button type="button" className="bco-linkbtn" onClick={act.peekOpen}>
              <EyeIcon /> View secret word
            </button>
          </div>
        </div>
      </div>

      {peeking && <PeekOverlay word={state.secretWord ?? ''} onClose={act.peekClose} />}
    </div>
  );
}

/** Protected private peek: warning first, explicit reveal, then hide. No game state changes. */
export function PeekOverlay({ word, onClose }: { word: string; onClose: () => void }) {
  const [shown, setShown] = useState(false);
  const firstButton = useRef<HTMLButtonElement>(null);
  useEffect(() => firstButton.current?.focus(), [shown]);
  return (
    <div className="bco-peek" role="dialog" aria-modal="true" aria-label="Clue givers only: view secret word">
      <Curtains state={shown ? 'open' : 'closed'} duration={300} className="bco-peek__curtains" />
      {shown && <div className="bco-spot bco-spot--reveal" aria-hidden="true" />}
      {!shown ? (
        <div className="bco-peek__front">
          <HostSays size="compact" pose="wink" line={<CallCluegivers />} />
          <p className="bco-reveal__sub">Guessers, look away.</p>
          <div className="bco-peek__buttons">
            <GameButton ref={firstButton} variant="gold" size="lg" icon={<EyeIcon />} onClick={() => setShown(true)}>
              SHOW THE WORD
            </GameButton>
            <GameButton variant="cream" size="md" onClick={onClose}>
              CANCEL
            </GameButton>
          </div>
        </div>
      ) : (
        <div className="bco-peek__open">
          <p className="bco-reveal__kicker">THE SECRET WORD IS</p>
          <Marquee variant="cream" className="bco-wordmarquee" spacing={20}>
            <SecretWord word={word} />
          </Marquee>
          <GameButton ref={firstButton} variant="gold" size="lg" onClick={onClose}>
            HIDE WORD
          </GameButton>
        </div>
      )}
    </div>
  );
}
