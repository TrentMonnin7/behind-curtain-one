import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import './fonts';
import './behindCurtainOne.css';
import { SoundEngine } from './audio/soundEngine';
import { ConfirmDialog } from './components/chrome';
import { SoundContext } from './hooks/hooks';
import { useGame } from './hooks/useGame';
import type { GameState, Phase } from './state/gameState';
import { ChangeCastScreen } from './screens/ChangeCastScreen';
import { FinaleScreen } from './screens/FinaleScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { MenuScreen } from './screens/MenuScreen';
import { RevealScreen } from './screens/RevealScreen';
import { RoundResultScreen } from './screens/RoundResultScreen';
import { RulesScreen } from './screens/RulesScreen';
import { SetupScreen } from './screens/SetupScreen';

export interface BehindCurtainOneProps {
  /** Leave the game and return to the app's game picker. */
  onExit?: () => void;
  /** For tests: start from a specific state. */
  initialState?: GameState;
  /** Intercept browser/hardware Back via the History API (default true). */
  handleHistory?: boolean;
}

const HISTORY_KEY = 'bcoGuard';

const MATCH_PHASES: ReadonlySet<Phase> = new Set([
  'revealClosed', 'revealAnimating', 'revealOpen', 'revealClosing', 'gameplay',
  'privatePeek', 'roundResult', 'changeCast',
]);

export function BehindCurtainOne({ onExit, initialState, handleHistory = true }: BehindCurtainOneProps) {
  const { state, act } = useGame(initialState);
  const [engine, setEngine] = useState<SoundEngine | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);

  useEffect(() => {
    const e = new SoundEngine();
    setEngine(e);
    return () => e.dispose();
  }, []);

  const quit = useCallback(() => {
    setConfirmQuit(false);
    engine?.stopAll();
    act.quitMatch();
  }, [engine, act]);

  /** In-game Back: returns true if handled inside the game, false to exit. */
  const back = useCallback((): boolean => {
    switch (state.phase) {
      case 'menu':
        return false;
      case 'rules':
      case 'setup':
      case 'finale':
        engine?.stopAll();
        act.openMenu();
        return true;
      case 'privatePeek':
        act.peekClose();
        return true;
      default:
        if (MATCH_PHASES.has(state.phase)) setConfirmQuit((open) => !open);
        return true;
    }
  }, [state.phase, act, engine]);

  // Hardware/browser Back support: keep one guard entry on the history stack.
  const backRef = useRef(back);
  const exitRef = useRef(onExit);
  useEffect(() => {
    backRef.current = back;
    exitRef.current = onExit;
  }, [back, onExit]);

  useEffect(() => {
    if (!handleHistory || typeof window === 'undefined') return;
    if (!(window.history.state && window.history.state[HISTORY_KEY])) {
      window.history.pushState({ ...(window.history.state ?? {}), [HISTORY_KEY]: true }, '');
    }
    const onPop = (e: PopStateEvent) => {
      if (e.state && e.state[HISTORY_KEY]) return;
      if (!(e.state && e.state.route === 'behind-curtain-one') && e.state !== null) return;
      const handled = backRef.current();
      if (handled) {
        window.history.pushState({ ...(window.history.state ?? {}), [HISTORY_KEY]: true }, '');
      } else {
        exitRef.current?.();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [handleHistory]);

  const openMenuDialog = useCallback(() => setConfirmQuit(true), []);

  let screen: ReactNode;
  switch (state.phase) {
    case 'menu':
      screen = <MenuScreen onPlay={act.openSetup} onRules={act.openRules} onExit={onExit} />;
      break;
    case 'rules':
      screen = <RulesScreen onBack={act.openMenu} />;
      break;
    case 'setup':
      screen = (
        <SetupScreen
          key={`setup-${state.matchId}`}
          initialNames={state.teamNames}
          initialTarget={state.target}
          onStart={act.startMatch}
          onBack={act.openMenu}
        />
      );
      break;
    case 'revealClosed':
    case 'revealAnimating':
    case 'revealOpen':
    case 'revealClosing':
      screen = <RevealScreen key={`reveal-${state.matchId}-${state.roundNumber}`} state={state} act={act} onMenu={openMenuDialog} />;
      break;
    case 'gameplay':
    case 'privatePeek':
      screen = <GameplayScreen key={`play-${state.matchId}-${state.roundNumber}`} state={state} act={act} onMenu={openMenuDialog} />;
      break;
    case 'roundResult':
      screen = <RoundResultScreen key={`result-${state.matchId}-${state.roundNumber}-${state.undoStack.length}`} state={state} act={act} onMenu={openMenuDialog} />;
      break;
    case 'changeCast':
      screen = <ChangeCastScreen key={`cast-${state.matchId}-${state.roundNumber}`} state={state} act={act} onMenu={openMenuDialog} />;
      break;
    case 'finale':
      screen = <FinaleScreen key={`finale-${state.matchId}`} state={state} act={act} />;
      break;
  }

  return (
    <SoundContext.Provider value={engine}>
      <div className="bco">
        {screen}
        {confirmQuit && MATCH_PHASES.has(state.phase) && (
          <ConfirmDialog
            title="Leave this match?"
            body="The current scores will be lost."
            confirmLabel="LEAVE MATCH"
            cancelLabel="KEEP PLAYING"
            onConfirm={quit}
            onCancel={() => setConfirmQuit(false)}
          />
        )}
      </div>
    </SoundContext.Provider>
  );
}

export default BehindCurtainOne;
