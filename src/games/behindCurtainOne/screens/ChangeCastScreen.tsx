import { useEffect, useRef, useState } from 'react';
import { Logo, Silhouette, SwapArrows } from '../components/art';
import { TopBar } from '../components/chrome';
import { Curtains, GameButton, IconButton, Marquee, MenuIcon, Starburst } from '../components/ui';
import { useSound, useTimers } from '../hooks/hooks';
import type { GameActions } from '../hooks/useGame';
import { startingTeamForRound, type GameState } from '../state/gameState';

export const ANNOUNCER_CAST_LINE = 'Time to switch it up, contestants!';

export function ChangeCastScreen({ state, act, onMenu }: { state: GameState; act: GameActions; onMenu: () => void }) {
  const sound = useSound();
  const { after } = useTimers();
  const [pressed, setPressed] = useState(false);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  useEffect(() => {
    soundRef.current?.play('jingle');
    after(900, () => soundRef.current?.speak(ANNOUNCER_CAST_LINE));
  }, [after]);

  const next = state.roundNumber + 1;
  return (
    <div className="bco-screen bco-screen--velvet bco-cast">
      <Curtains state="closed" />
      <Marquee variant="velvet" className="bco-cast__frame" spacing={26} />
      <TopBar
        className="bco-topbar--overlay"
        left={
          <IconButton label="Game menu" onClick={onMenu}>
            <MenuIcon />
          </IconButton>
        }
        center={<Logo compact />}
      />
      <main className="bco-scroll bco-cast__main">
        <Starburst className="bco-cast__burst" points={18} inner={0.8}>
          <h2 className="bco-cast__title">CHANGE OF CAST!</h2>
        </Starburst>
        <div className="bco-castcard">
          <p className="bco-castcard__title">TIME TO SWITCH ROLES</p>
          <div className="bco-swap" role="img" aria-label="Clue givers and guessers swap places">
            <div className="bco-swap__slot">
              <Silhouette color="#367B78" className="bco-swap__a" />
              <span className="bco-swap__label">CLUE GIVER</span>
            </div>
            <SwapArrows className="bco-swap__arrows" />
            <div className="bco-swap__slot">
              <Silhouette color="#C45126" className="bco-swap__b" />
              <span className="bco-swap__label">GUESSER</span>
            </div>
          </div>
          <p className="bco-castcard__text">Both teams, switch it up!</p>
          <p className="bco-castcard__sub">
            Round {next}: <strong>{state.teamNames[startingTeamForRound(next)]}</strong> starts.
          </p>
        </div>
        <GameButton
          variant="gold"
          size="xl"
          disabled={pressed}
          onClick={() => {
            if (pressed) return;
            setPressed(true);
            act.nextRound();
          }}
        >
          NEXT ROUND
        </GameButton>
      </main>
    </div>
  );
}
