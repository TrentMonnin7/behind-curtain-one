import { WORD_BANK, pickWord } from './words';

export type TeamIndex = 0 | 1;
export type Scores = [number, number];
export type Target = 15 | 25 | 50;

export const TARGETS: readonly { value: Target; label: string }[] = [
  { value: 15, label: 'QUICK' },
  { value: 25, label: 'CLASSIC' },
  { value: 50, label: 'EXTENDED' },
];
export const DEFAULT_TARGET: Target = 25;
export const DEFAULT_TEAM_NAMES: [string, string] = ['Team One', 'Team Two'];
export const POINTS_PER_ROUND = 10;
/** Judgments closer together than this are treated as accidental double taps. */
export const JUDGE_DEBOUNCE_MS = 400;
export const MAX_TEAM_NAME_LENGTH = 32;

export type Phase =
  | 'menu'
  | 'rules'
  | 'setup'
  | 'revealClosed'
  | 'revealAnimating'
  | 'revealOpen'
  | 'revealClosing'
  | 'gameplay'
  | 'privatePeek'
  | 'roundResult'
  | 'changeCast'
  | 'finale';

export interface RoundResult {
  word: string;
  winningTeam: TeamIndex | null;
  awardedPoints: number;
  oldScores: Scores;
  newScores: Scores;
}

/** Everything a single judgment can change, captured before the judgment. */
export interface JudgmentSnapshot {
  scores: Scores;
  activeTeam: TeamIndex;
  availablePoints: number;
  roundResult: RoundResult | null;
  winner: TeamIndex | null;
}

export interface GameState {
  phase: Phase;
  teamNames: [string, string];
  target: Target;
  scores: Scores;
  roundNumber: number;
  startingTeam: TeamIndex;
  activeTeam: TeamIndex;
  availablePoints: number;
  /** Private: only rendered by reveal / private peek / result screens. */
  secretWord: string | null;
  usedWords: string[];
  roundResult: RoundResult | null;
  winner: TeamIndex | null;
  undoStack: JudgmentSnapshot[];
  /** Increments for each new match; used to reject stale async callbacks. */
  matchId: number;
  lastJudgedAt: number;
}

export type GameAction =
  | { type: 'OPEN_MENU' }
  | { type: 'OPEN_RULES' }
  | { type: 'OPEN_SETUP' }
  | { type: 'START_MATCH'; teamNames: [string, string]; target: Target; rand: number }
  | { type: 'REVEAL_TAP' }
  | { type: 'REVEAL_DONE'; matchId: number; roundNumber: number }
  | { type: 'READY' }
  | { type: 'CLOSE_DONE'; matchId: number; roundNumber: number }
  | { type: 'JUDGE_CORRECT'; now: number }
  | { type: 'JUDGE_INCORRECT'; now: number }
  | { type: 'UNDO' }
  | { type: 'PEEK_OPEN' }
  | { type: 'PEEK_CLOSE' }
  | { type: 'CONTINUE' }
  | { type: 'NEXT_ROUND'; rand: number }
  | { type: 'PLAY_AGAIN' }
  | { type: 'QUIT_MATCH' };

export function createInitialState(
  teamNames: [string, string] = [...DEFAULT_TEAM_NAMES],
  target: Target = DEFAULT_TARGET,
): GameState {
  return {
    phase: 'menu',
    teamNames,
    target,
    scores: [0, 0],
    roundNumber: 0,
    startingTeam: 0,
    activeTeam: 0,
    availablePoints: POINTS_PER_ROUND,
    secretWord: null,
    usedWords: [],
    roundResult: null,
    winner: null,
    undoStack: [],
    matchId: 0,
    lastJudgedAt: Number.NEGATIVE_INFINITY,
  };
}

export function normalizeTeamName(name: string, index: TeamIndex): string {
  const trimmed = name.replace(/\s+/g, ' ').trim().slice(0, MAX_TEAM_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : DEFAULT_TEAM_NAMES[index];
}

export const otherTeam = (t: TeamIndex): TeamIndex => (t === 0 ? 1 : 0);

/** Team One starts round 1; starters alternate every round regardless of results. */
export const startingTeamForRound = (roundNumber: number): TeamIndex =>
  ((roundNumber - 1) % 2 === 0 ? 0 : 1);

const isMatchPhase = (p: Phase) =>
  p !== 'menu' && p !== 'rules' && p !== 'setup';

function snapshot(s: GameState): JudgmentSnapshot {
  return {
    scores: [...s.scores] as Scores,
    activeTeam: s.activeTeam,
    availablePoints: s.availablePoints,
    roundResult: s.roundResult,
    winner: s.winner,
  };
}

function beginRound(s: GameState, roundNumber: number, rand: number, bank: readonly string[]): GameState {
  const pick = pickWord(bank, s.usedWords, rand);
  const starter = startingTeamForRound(roundNumber);
  return {
    ...s,
    phase: 'revealClosed',
    roundNumber,
    startingTeam: starter,
    activeTeam: starter,
    availablePoints: POINTS_PER_ROUND,
    secretWord: pick.word,
    usedWords: pick.usedWords,
    roundResult: null,
    undoStack: [],
    lastJudgedAt: Number.NEGATIVE_INFINITY,
  };
}

export function createGameReducer(bank: readonly string[] = WORD_BANK) {
  return function gameReducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
      case 'OPEN_MENU':
        if (state.phase === 'rules' || state.phase === 'setup' || state.phase === 'finale') {
          return { ...state, phase: 'menu' };
        }
        return state;

      case 'OPEN_RULES':
        return state.phase === 'menu' ? { ...state, phase: 'rules' } : state;

      case 'OPEN_SETUP':
        return state.phase === 'menu' ? { ...state, phase: 'setup' } : state;

      case 'START_MATCH': {
        if (state.phase !== 'setup') return state;
        const fresh = createInitialState(
          [normalizeTeamName(action.teamNames[0], 0), normalizeTeamName(action.teamNames[1], 1)],
          action.target,
        );
        fresh.matchId = state.matchId + 1;
        return beginRound(fresh, 1, action.rand, bank);
      }

      case 'REVEAL_TAP':
        return state.phase === 'revealClosed' ? { ...state, phase: 'revealAnimating' } : state;

      case 'REVEAL_DONE':
        if (
          state.phase !== 'revealAnimating' ||
          action.matchId !== state.matchId ||
          action.roundNumber !== state.roundNumber
        ) {
          return state;
        }
        return { ...state, phase: 'revealOpen' };

      case 'READY':
        return state.phase === 'revealOpen' ? { ...state, phase: 'revealClosing' } : state;

      case 'CLOSE_DONE':
        if (
          state.phase !== 'revealClosing' ||
          action.matchId !== state.matchId ||
          action.roundNumber !== state.roundNumber
        ) {
          return state;
        }
        return { ...state, phase: 'gameplay' };

      case 'JUDGE_INCORRECT': {
        if (state.phase !== 'gameplay') return state;
        if (action.now - state.lastJudgedAt < JUDGE_DEBOUNCE_MS) return state;
        const undoStack = [...state.undoStack, snapshot(state)];
        if (state.availablePoints > 1) {
          return {
            ...state,
            availablePoints: state.availablePoints - 1,
            activeTeam: otherTeam(state.activeTeam),
            undoStack,
            lastJudgedAt: action.now,
          };
        }
        // The final miss: nobody scores this round.
        return {
          ...state,
          phase: 'roundResult',
          availablePoints: 0,
          undoStack,
          lastJudgedAt: action.now,
          roundResult: {
            word: state.secretWord ?? '',
            winningTeam: null,
            awardedPoints: 0,
            oldScores: [...state.scores] as Scores,
            newScores: [...state.scores] as Scores,
          },
        };
      }

      case 'JUDGE_CORRECT': {
        if (state.phase !== 'gameplay') return state;
        if (action.now - state.lastJudgedAt < JUDGE_DEBOUNCE_MS) return state;
        const team = state.activeTeam;
        const award = state.availablePoints;
        const newScores = [...state.scores] as Scores;
        newScores[team] += award;
        const winner: TeamIndex | null = newScores[team] >= state.target ? team : null;
        return {
          ...state,
          phase: 'roundResult',
          scores: newScores,
          winner,
          undoStack: [...state.undoStack, snapshot(state)],
          lastJudgedAt: action.now,
          roundResult: {
            word: state.secretWord ?? '',
            winningTeam: team,
            awardedPoints: award,
            oldScores: [...state.scores] as Scores,
            newScores: [...newScores] as Scores,
          },
        };
      }

      case 'UNDO': {
        if (state.phase !== 'gameplay' && state.phase !== 'roundResult') return state;
        const prev = state.undoStack[state.undoStack.length - 1];
        if (!prev) return state;
        return {
          ...state,
          phase: 'gameplay',
          scores: [...prev.scores] as Scores,
          activeTeam: prev.activeTeam,
          availablePoints: prev.availablePoints,
          roundResult: prev.roundResult,
          winner: prev.winner,
          undoStack: state.undoStack.slice(0, -1),
          // Allow an immediate re-judgment after an undo.
          lastJudgedAt: Number.NEGATIVE_INFINITY,
        };
      }

      case 'PEEK_OPEN':
        return state.phase === 'gameplay' ? { ...state, phase: 'privatePeek' } : state;

      case 'PEEK_CLOSE':
        return state.phase === 'privatePeek' ? { ...state, phase: 'gameplay' } : state;

      case 'CONTINUE':
        if (state.phase !== 'roundResult') return state;
        return { ...state, phase: state.winner !== null ? 'finale' : 'changeCast', undoStack: [] };

      case 'NEXT_ROUND':
        if (state.phase !== 'changeCast') return state;
        return beginRound(state, state.roundNumber + 1, action.rand, bank);

      case 'PLAY_AGAIN':
        if (state.phase !== 'finale') return state;
        return { ...createInitialState(state.teamNames, state.target), matchId: state.matchId, phase: 'setup' };

      case 'QUIT_MATCH':
        if (!isMatchPhase(state.phase)) return state;
        return { ...createInitialState(state.teamNames, state.target), matchId: state.matchId, phase: 'menu' };

      default:
        return state;
    }
  };
}

export const gameReducer = createGameReducer();

/** Public, non-secret view of the round used by gameplay rendering. */
export function turnLabel(s: Pick<GameState, 'teamNames' | 'activeTeam'>): string {
  return `${s.teamNames[s.activeTeam]}'s turn`;
}
