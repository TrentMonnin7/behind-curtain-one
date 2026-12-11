import { useMemo, useReducer } from 'react';
import { createInitialState, gameReducer, type GameState, type Target } from '../state/gameState';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function useGame(initial?: GameState) {
  const [state, dispatch] = useReducer(gameReducer, initial ?? createInitialState());
  const act = useMemo(
    () => ({
      openMenu: () => dispatch({ type: 'OPEN_MENU' }),
      openRules: () => dispatch({ type: 'OPEN_RULES' }),
      openSetup: () => dispatch({ type: 'OPEN_SETUP' }),
      startMatch: (teamNames: [string, string], target: Target) =>
        dispatch({ type: 'START_MATCH', teamNames, target, rand: Math.random() }),
      revealTap: () => dispatch({ type: 'REVEAL_TAP' }),
      revealDone: (matchId: number, roundNumber: number) => dispatch({ type: 'REVEAL_DONE', matchId, roundNumber }),
      ready: () => dispatch({ type: 'READY' }),
      closeDone: (matchId: number, roundNumber: number) => dispatch({ type: 'CLOSE_DONE', matchId, roundNumber }),
      judgeCorrect: () => dispatch({ type: 'JUDGE_CORRECT', now: now() }),
      judgeIncorrect: () => dispatch({ type: 'JUDGE_INCORRECT', now: now() }),
      undo: () => dispatch({ type: 'UNDO' }),
      peekOpen: () => dispatch({ type: 'PEEK_OPEN' }),
      peekClose: () => dispatch({ type: 'PEEK_CLOSE' }),
      continueOn: () => dispatch({ type: 'CONTINUE' }),
      nextRound: () => dispatch({ type: 'NEXT_ROUND', rand: Math.random() }),
      playAgain: () => dispatch({ type: 'PLAY_AGAIN' }),
      quitMatch: () => dispatch({ type: 'QUIT_MATCH' }),
    }),
    [],
  );
  return { state, act };
}

export type GameActions = ReturnType<typeof useGame>['act'];
