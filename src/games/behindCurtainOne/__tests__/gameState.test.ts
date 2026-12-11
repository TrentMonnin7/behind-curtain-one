import { describe, expect, it } from 'vitest';
import {
  createGameReducer,
  createInitialState,
  DEFAULT_TARGET,
  JUDGE_DEBOUNCE_MS,
  type GameAction,
  type GameState,
  type Target,
} from '../state/gameState';
import { WORD_BANK, pickWord } from '../state/words';

const reducer = createGameReducer(['VAMPIRE', 'PIRATE', 'ROCKET']);

let clock = 0;
const tick = () => (clock += JUDGE_DEBOUNCE_MS + 1);

function run(state: GameState, ...actions: GameAction[]) {
  return actions.reduce(reducer, state);
}

const correct = (): GameAction => ({ type: 'JUDGE_CORRECT', now: tick() });
const incorrect = (): GameAction => ({ type: 'JUDGE_INCORRECT', now: tick() });

/** Start a match and advance through the reveal to live gameplay. */
function startMatch(names: [string, string] = ['', ''], target: Target = 25): GameState {
  let s = run(createInitialState(), { type: 'OPEN_SETUP' }, { type: 'START_MATCH', teamNames: names, target, rand: 0 });
  s = toGameplay(s);
  return s;
}

function toGameplay(s: GameState): GameState {
  return run(
    s,
    { type: 'REVEAL_TAP' },
    { type: 'REVEAL_DONE', matchId: s.matchId, roundNumber: s.roundNumber },
    { type: 'READY' },
    { type: 'CLOSE_DONE', matchId: s.matchId, roundNumber: s.roundNumber },
  );
}

/** Play a full round where the active team after `misses` misses guesses correctly. */
function playRound(s: GameState, misses: number, success = true): GameState {
  for (let i = 0; i < misses; i++) s = reducer(s, incorrect());
  if (success) s = reducer(s, correct());
  return s;
}

function nextRound(s: GameState): GameState {
  s = run(s, { type: 'CONTINUE' }, { type: 'NEXT_ROUND', rand: 0 });
  return toGameplay(s);
}

describe('setup', () => {
  it('defaults to the Classic 25 target and Team One / Team Two', () => {
    const s = createInitialState();
    expect(s.target).toBe(DEFAULT_TARGET);
    expect(DEFAULT_TARGET).toBe(25);
    expect(s.teamNames).toEqual(['Team One', 'Team Two']);
  });

  it('blank names default to Team One / Team Two', () => {
    const s = startMatch(['   ', '']);
    expect(s.teamNames).toEqual(['Team One', 'Team Two']);
  });

  it('keeps custom names (trimmed)', () => {
    const s = startMatch(['  The Velvet Hammers ', 'Brass Section']);
    expect(s.teamNames).toEqual(['The Velvet Hammers', 'Brass Section']);
  });

  it.each([15, 25, 50] as Target[])('accepts target %i', (t) => {
    expect(startMatch(['', ''], t).target).toBe(t);
  });

  it('a new match resets scores, round and used words', () => {
    let s = startMatch();
    s = playRound(s, 0);
    expect(s.scores).toEqual([10, 0]);
    s = run(s, { type: 'QUIT_MATCH' }, { type: 'OPEN_SETUP' }, { type: 'START_MATCH', teamNames: ['A', 'B'], target: 15, rand: 0 });
    expect(s.scores).toEqual([0, 0]);
    expect(s.roundNumber).toBe(1);
    expect(s.usedWords).toHaveLength(1);
    expect(s.winner).toBeNull();
    expect(s.availablePoints).toBe(10);
    expect(s.activeTeam).toBe(0);
  });
});

describe('reveal flow', () => {
  it('advances closed → animating → open → closing → gameplay and ignores duplicate taps', () => {
    let s = run(createInitialState(), { type: 'OPEN_SETUP' }, { type: 'START_MATCH', teamNames: ['', ''], target: 25, rand: 0 });
    expect(s.phase).toBe('revealClosed');
    expect(s.secretWord).toBeTruthy();
    s = run(s, { type: 'REVEAL_TAP' }, { type: 'REVEAL_TAP' });
    expect(s.phase).toBe('revealAnimating');
    // A stale callback from another round/match is ignored.
    expect(reducer(s, { type: 'REVEAL_DONE', matchId: s.matchId + 1, roundNumber: 1 }).phase).toBe('revealAnimating');
    expect(reducer(s, { type: 'REVEAL_DONE', matchId: s.matchId, roundNumber: 2 }).phase).toBe('revealAnimating');
    s = reducer(s, { type: 'REVEAL_DONE', matchId: s.matchId, roundNumber: 1 });
    expect(s.phase).toBe('revealOpen');
    // Holds indefinitely: judgments do nothing during reveal.
    expect(reducer(s, correct())).toBe(s);
    s = run(s, { type: 'READY' }, { type: 'READY' });
    expect(s.phase).toBe('revealClosing');
    s = reducer(s, { type: 'CLOSE_DONE', matchId: s.matchId, roundNumber: 1 });
    expect(s.phase).toBe('gameplay');
  });

  it('private peek returns to an unchanged turn', () => {
    let s = startMatch();
    s = reducer(s, incorrect());
    const before = s;
    s = reducer(s, { type: 'PEEK_OPEN' });
    expect(s.phase).toBe('privatePeek');
    expect(reducer(s, correct()).phase).toBe('privatePeek'); // judgments disabled while peeking
    s = reducer(s, { type: 'PEEK_CLOSE' });
    expect(s.phase).toBe('gameplay');
    expect(s.activeTeam).toBe(before.activeTeam);
    expect(s.availablePoints).toBe(before.availablePoints);
    expect(s.scores).toEqual(before.scores);
    expect(s.roundNumber).toBe(before.roundNumber);
  });
});

describe('scoring', () => {
  it('first-guess correct awards 10 to the starting team', () => {
    const s = playRound(startMatch(), 0);
    expect(s.phase).toBe('roundResult');
    expect(s.scores).toEqual([10, 0]);
    expect(s.roundResult).toMatchObject({ winningTeam: 0, awardedPoints: 10, oldScores: [0, 0], newScores: [10, 0] });
  });

  it('VAMPIRE example: two misses then correct awards 8 to the starting team', () => {
    let s = startMatch();
    s = reducer(s, incorrect()); // Blood -> Mosquito (Team One)
    expect(s.activeTeam).toBe(1);
    expect(s.availablePoints).toBe(9);
    s = reducer(s, incorrect()); // Fangs -> Snake (Team Two)
    expect(s.activeTeam).toBe(0);
    expect(s.availablePoints).toBe(8);
    s = reducer(s, correct()); // Dracula -> Vampire (Team One)
    expect(s.scores).toEqual([8, 0]);
    expect(s.roundResult?.awardedPoints).toBe(8);
  });

  it('one miss then correct awards 9 to the other team', () => {
    const s = playRound(startMatch(), 1);
    expect(s.scores).toEqual([0, 9]);
    expect(s.roundResult?.winningTeam).toBe(1);
  });

  it('ten misses ends the round with no points', () => {
    let s = startMatch();
    for (let i = 0; i < 9; i++) {
      s = reducer(s, incorrect());
      expect(s.phase).toBe('gameplay');
    }
    expect(s.availablePoints).toBe(1);
    s = reducer(s, incorrect());
    expect(s.phase).toBe('roundResult');
    expect(s.availablePoints).toBe(0);
    expect(s.scores).toEqual([0, 0]);
    expect(s.roundResult).toMatchObject({ winningTeam: null, awardedPoints: 0 });
    expect(s.roundResult?.word).toBe(s.secretWord);
  });

  it('correct at 1 point awards exactly 1', () => {
    const s = playRound(startMatch(), 9);
    expect(s.activeTeam).toBe(1);
    expect(s.scores).toEqual([0, 1]);
    expect(s.roundResult?.awardedPoints).toBe(1);
  });

  it('turns alternate on each miss and round starters alternate regardless of who won', () => {
    let s = startMatch();
    expect(s.startingTeam).toBe(0);
    s = playRound(s, 0); // Team One wins round 1
    s = nextRound(s);
    expect(s.roundNumber).toBe(2);
    expect(s.startingTeam).toBe(1);
    expect(s.activeTeam).toBe(1);
    s = playRound(s, 1); // Team One wins round 2 too
    s = nextRound(s);
    expect(s.startingTeam).toBe(0);
    s = playRound(s, 1); // Team Two wins round 3
    s = nextRound(s);
    expect(s.startingTeam).toBe(1);
  });

  it('rapid double taps cannot award twice or double-miss', () => {
    let s = startMatch();
    const t = tick();
    s = reducer(s, { type: 'JUDGE_INCORRECT', now: t });
    s = reducer(s, { type: 'JUDGE_INCORRECT', now: t + 50 });
    expect(s.availablePoints).toBe(9);
    const t2 = tick();
    s = reducer(s, { type: 'JUDGE_CORRECT', now: t2 });
    s = reducer(s, { type: 'JUDGE_CORRECT', now: t2 + 1000 }); // no longer in gameplay
    expect(s.scores).toEqual([0, 9]);
  });
});

describe('undo', () => {
  it('undoes an incorrect judgment', () => {
    let s = startMatch();
    s = reducer(s, incorrect());
    s = reducer(s, { type: 'UNDO' });
    expect(s.phase).toBe('gameplay');
    expect(s.availablePoints).toBe(10);
    expect(s.activeTeam).toBe(0);
    expect(s.undoStack).toHaveLength(0);
    expect(reducer(s, { type: 'UNDO' })).toBe(s); // nothing more to undo
  });

  it('undoes a correct (round-ending) judgment before continuing and never double-awards', () => {
    let s = startMatch();
    s = reducer(s, incorrect());
    s = reducer(s, correct());
    expect(s.scores).toEqual([0, 9]);
    s = reducer(s, { type: 'UNDO' });
    expect(s.phase).toBe('gameplay');
    expect(s.scores).toEqual([0, 0]);
    expect(s.activeTeam).toBe(1);
    expect(s.availablePoints).toBe(9);
    expect(s.roundResult).toBeNull();
    s = reducer(s, correct());
    expect(s.scores).toEqual([0, 9]);
  });

  it('undoes the final (tenth) miss', () => {
    let s = playRound(startMatch(), 10, false);
    expect(s.phase).toBe('roundResult');
    s = reducer(s, { type: 'UNDO' });
    expect(s.phase).toBe('gameplay');
    expect(s.availablePoints).toBe(1);
    expect(s.activeTeam).toBe(1);
  });

  it('undo restores a winning judgment, clearing the winner', () => {
    let s = startMatch(['', ''], 15);
    s = playRound(s, 0);
    s = nextRound(s);
    s = playRound(s, 1); // Team One: 10 + 9 = 19 >= 15
    expect(s.winner).toBe(0);
    s = reducer(s, { type: 'UNDO' });
    expect(s.winner).toBeNull();
    expect(s.scores).toEqual([10, 0]);
  });

  it('undo is not available after continuing', () => {
    let s = playRound(startMatch(), 0);
    s = reducer(s, { type: 'CONTINUE' });
    expect(s.phase).toBe('changeCast');
    expect(reducer(s, { type: 'UNDO' })).toBe(s);
  });
});

describe('winning', () => {
  it.each([15, 25, 50] as Target[])('reaching or exceeding %i wins, skips change of cast, keeps the overflow', (target) => {
    let s = startMatch(['Alpha', 'Beta'], target);
    let guard = 0;
    while (s.winner === null && guard++ < 20) {
      s = playRound(s, s.startingTeam === 0 ? 0 : 1); // Team One always scores 10 or 9
      if (s.winner === null) s = nextRound(s);
    }
    expect(s.winner).toBe(0);
    expect(s.scores[0]).toBeGreaterThanOrEqual(target);
    s = reducer(s, { type: 'CONTINUE' });
    expect(s.phase).toBe('finale');
  });

  it('final score is not capped at the target', () => {
    let s = startMatch(['', ''], 15);
    s = playRound(s, 0); // 10
    s = nextRound(s);
    s = playRound(s, 1); // +9 = 19
    expect(s.scores[0]).toBe(19);
  });

  it('non-final rounds go to change of cast, which waits for NEXT_ROUND', () => {
    let s = playRound(startMatch(), 0);
    s = reducer(s, { type: 'CONTINUE' });
    expect(s.phase).toBe('changeCast');
    expect(reducer(s, { type: 'REVEAL_TAP' })).toBe(s);
    s = reducer(s, { type: 'NEXT_ROUND', rand: 0 });
    expect(s.phase).toBe('revealClosed');
    expect(s.availablePoints).toBe(10);
    expect(s.roundNumber).toBe(2);
  });

  it('play again returns to setup keeping names and target, then starts a fresh match', () => {
    let s = startMatch(['Alpha', 'Beta'], 15);
    s = playRound(s, 0);
    s = nextRound(s);
    s = playRound(s, 1);
    s = reducer(s, { type: 'CONTINUE' });
    s = reducer(s, { type: 'PLAY_AGAIN' });
    expect(s.phase).toBe('setup');
    expect(s.teamNames).toEqual(['Alpha', 'Beta']);
    expect(s.target).toBe(15);
    expect(s.scores).toEqual([0, 0]);
    const prevMatch = s.matchId;
    s = reducer(s, { type: 'START_MATCH', teamNames: s.teamNames, target: s.target, rand: 0.5 });
    expect(s.matchId).toBe(prevMatch + 1);
    expect(s.roundNumber).toBe(1);
    expect(s.winner).toBeNull();
  });

  it('main menu from the finale', () => {
    let s = startMatch(['', ''], 15);
    s = playRound(s, 0);
    s = nextRound(s);
    s = playRound(s, 1);
    expect(s.winner).toBe(0);
    s = run(s, { type: 'CONTINUE' }, { type: 'OPEN_MENU' });
    expect(s.phase).toBe('menu');
  });
});

describe('word bank', () => {
  it('does not repeat words within a match until the bank is exhausted', () => {
    let s = startMatch();
    const seen = [s.secretWord];
    s = playRound(s, 0);
    s = nextRound(s);
    seen.push(s.secretWord);
    s = playRound(s, 0);
    s = nextRound(s);
    seen.push(s.secretWord);
    expect(new Set(seen).size).toBe(3); // whole 3-word test bank used
    s = playRound(s, 1);
    s = nextRound(s);
    expect(seen).toContain(s.secretWord); // bank exhausted, reuse begins
    expect(s.secretWord).not.toBe(seen[2]); // but never the immediately previous word
  });

  it('pickWord never repeats across the whole real bank', () => {
    let used: string[] = [];
    const picked = new Set<string>();
    for (let i = 0; i < WORD_BANK.length; i++) {
      const p = pickWord(WORD_BANK, used, Math.random());
      expect(picked.has(p.word)).toBe(false);
      picked.add(p.word);
      used = p.usedWords;
    }
    expect(picked.size).toBe(WORD_BANK.length);
  });

  it('the bank has no duplicates and is reasonably large', () => {
    expect(new Set(WORD_BANK).size).toBe(WORD_BANK.length);
    expect(WORD_BANK.length).toBeGreaterThan(200);
  });
});
