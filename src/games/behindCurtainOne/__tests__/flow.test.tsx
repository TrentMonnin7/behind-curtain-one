import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BehindCurtainOne } from '../BehindCurtainOne';
import { SoundEngine } from '../audio/soundEngine';
import { ScoreDrum } from '../components/ScoreDrum';
import { createInitialState, type GameState } from '../state/gameState';
import { WORD_BANK } from '../state/words';
import { REVEAL_TIMING } from '../screens/RevealScreen';
import { MENU_EXIT_TIMING } from '../screens/MenuScreen';
import { AUTO_FINALE_MS } from '../screens/RoundResultScreen';

const FIRST_WORD = WORD_BANK[0];

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function setReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

const click = (el: HTMLElement) => fireEvent.click(el);
const btn = (name: RegExp | string) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
  vi.spyOn(Math, 'random').mockReturnValue(0);
  setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function goToGameplay(names: [string, string] = ['Velvet', 'Brass']) {
  render(<BehindCurtainOne handleHistory={false} />);
  click(btn('PLAY'));
  fireEvent.change(screen.getByLabelText('TEAM ONE'), { target: { value: names[0] } });
  fireEvent.change(screen.getByLabelText('TEAM TWO'), { target: { value: names[1] } });
  click(btn(/LET.S PLAY/));
  click(btn(/TAP HERE/));
  advance(REVEAL_TIMING.full.done + 10);
  click(btn(/WE.RE READY/));
  advance(REVEAL_TIMING.closeMs + 200);
}

describe('menu and setup', () => {
  it('shows the menu with PLAY and RULES, and rules has Back', () => {
    render(<BehindCurtainOne handleHistory={false} />);
    expect(screen.getByRole('heading', { name: 'Behind Curtain One' })).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'ONE WORD. ONE GUESS. BIG POINTS.')).toBeInTheDocument();
    click(btn('RULES'));
    expect(screen.getByText(/award|wins all remaining points/i)).toBeInTheDocument();
    click(screen.getAllByRole('button', { name: /back/i })[0]);
    expect(btn('PLAY')).toBeInTheDocument();
  });

  it('PLAY fades the menu, parts the curtains over setup, then removes the overlay', () => {
    const { container } = render(<BehindCurtainOne handleHistory={false} />);
    expect(container.querySelector('.bco-menu .bco-curtains--closed')).not.toBeNull();
    click(btn('PLAY'));
    // Setup is already underneath; the menu stays on top as a non-interactive overlay.
    expect(screen.getByLabelText('TEAM ONE')).toBeInTheDocument();
    const overlay = container.querySelector('.bco-overlay .bco-menu.is-leaving');
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button', { name: 'PLAY' })).toBeNull();
    advance(MENU_EXIT_TIMING.fadeMs + 10);
    expect(container.querySelector('.bco-overlay .bco-curtains--parting')).not.toBeNull();
    advance(MENU_EXIT_TIMING.openMs);
    expect(container.querySelector('.bco-overlay')).toBeNull();
  });

  it('RULES uses the same curtain exit', () => {
    const { container } = render(<BehindCurtainOne handleHistory={false} />);
    click(btn('RULES'));
    expect(screen.getByText('HOW TO PLAY')).toBeInTheDocument();
    expect(container.querySelector('.bco-overlay .bco-menu.is-leaving')).not.toBeNull();
    advance(MENU_EXIT_TIMING.fadeMs + MENU_EXIT_TIMING.openMs + 10);
    expect(container.querySelector('.bco-overlay')).toBeNull();
  });

  it('defaults to Classic 25 and lets you pick exactly one target', () => {
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    expect(screen.getByRole('radio', { name: /25/ })).toHaveAttribute('aria-checked', 'true');
    click(screen.getByRole('radio', { name: /50/ }));
    expect(screen.getByRole('radio', { name: /50/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: /25/ })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('radio', { name: /15/ })).toHaveAttribute('aria-checked', 'false');
  });
});

describe('secret reveal', () => {
  it('keeps the word out of the DOM until revealed, holds, then removes it before gameplay', () => {
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    click(btn(/LET.S PLAY/));
    // The host calls the round and the clue givers.
    expect(screen.getByText('CLUE GIVERS ONLY!')).toBeInTheDocument();
    expect(screen.getByText('ROUND 1!')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /host, winking/ })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(FIRST_WORD);

    const tap = btn(/TAP HERE/);
    click(tap);
    click(tap); // duplicate tap is harmless
    // Animated title card on the first round.
    expect(screen.getByText("Let's see what's behind curtain number one!")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(FIRST_WORD);
    advance(REVEAL_TIMING.full.done - 100);
    // Not yet interactive and hidden from assistive tech while the curtains open.
    expect(screen.queryByRole('button', { name: /WE.RE READY/ })).toBeNull();
    advance(200);
    expect(screen.getByText(FIRST_WORD)).toBeInTheDocument();
    expect(screen.getByText('MEMORIZE THE WORD')).toBeInTheDocument();

    // Holds indefinitely.
    advance(60_000);
    expect(screen.getByText(FIRST_WORD)).toBeInTheDocument();

    click(btn(/WE.RE READY/));
    advance(REVEAL_TIMING.closeMs + 200);
    expect(screen.getByText('POINTS AVAILABLE')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(FIRST_WORD);
  });
});

describe('gameplay', () => {
  it('scores, undoes, peeks privately and never shows the word on the main screen', () => {
    goToGameplay();
    expect(screen.getByText('ROUND 1')).toBeInTheDocument();
    expect(screen.getByText('FIRST TO 25')).toBeInTheDocument();
    expect(screen.getByText('ON THE AIR')).toBeInTheDocument();
    expect(screen.getByText('STAND BY')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Velvet score: 0 points' })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(FIRST_WORD);

    // Incorrect: points drop and Brass goes on the air.
    click(btn('Incorrect guess'));
    expect(screen.getByLabelText('9 of 10 bulbs lit')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Brass scoreboard' })).getByText('ON THE AIR')).toBeInTheDocument();

    // Double tap protection: an immediate second tap is ignored.
    click(btn('Incorrect guess'));
    expect(screen.getByLabelText('9 of 10 bulbs lit')).toBeInTheDocument();

    // Undo.
    click(btn(/Undo last call/));
    expect(screen.getByLabelText('10 of 10 bulbs lit')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Velvet scoreboard' })).getByText('ON THE AIR')).toBeInTheDocument();
    advance(500);

    // Private peek: warning first, explicit reveal, hide; turn unchanged.
    click(btn(/View secret word/));
    expect(screen.getByRole('dialog', { name: /Clue givers only/ })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(FIRST_WORD);
    expect(screen.getByRole('dialog')).toHaveTextContent('CLUE GIVERS ONLY!');
    click(btn(/SHOW THE WORD/));
    expect(screen.getByText(FIRST_WORD)).toBeInTheDocument();
    click(btn(/HIDE WORD/));
    expect(document.body.textContent).not.toContain(FIRST_WORD);
    expect(screen.getByLabelText('10 of 10 bulbs lit')).toBeInTheDocument();

    // Two misses then correct = 8 to the starting team.
    click(btn('Incorrect guess'));
    advance(500);
    click(btn('Incorrect guess'));
    advance(500);
    click(btn(/Correct: award 8 points to Velvet/));
    expect(screen.getByText(FIRST_WORD)).toBeInTheDocument();
    expect(screen.getByText('+8')).toBeInTheDocument();
    expect(screen.getByText('They got it!')).toBeInTheDocument();
    expect(screen.queryByText('THAT’S THE WORD!')).toBeNull();
    // Score is already committed (label shows the final score immediately).
    expect(screen.getByRole('img', { name: 'Velvet score: 8 points' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Brass score: 0 points' })).toBeInTheDocument();

    // Continue appears after celebration + drum animation.
    expect(screen.queryByRole('button', { name: 'CONTINUE' })).toBeNull();
    advance(2100);
    expect(screen.queryByRole('button', { name: 'CONTINUE' })).toBeNull(); // drums still rolling
    advance(3000);
    click(btn('CONTINUE'));

    // Change of cast waits for confirmation.
    expect(screen.getByText('CHANGE OF CAST!')).toBeInTheDocument();
    advance(60_000);
    expect(screen.getByText('CHANGE OF CAST!')).toBeInTheDocument();
    click(btn('NEXT ROUND'));

    // Round 2: shorter reveal, a fresh word, Brass starts.
    expect(screen.getByText('ROUND 2!')).toBeInTheDocument();
    click(btn(/TAP HERE/));
    expect(screen.queryByText("Let's see what's behind curtain number one!")).toBeNull();
    advance(REVEAL_TIMING.short.done + 10);
    const secondWord = WORD_BANK[1];
    expect(screen.getByText(secondWord)).toBeInTheDocument();
    click(btn(/WE.RE READY/));
    advance(REVEAL_TIMING.closeMs + 200);
    expect(within(screen.getByRole('region', { name: 'Brass scoreboard' })).getByText('ON THE AIR')).toBeInTheDocument();
    expect(screen.getByLabelText('10 of 10 bulbs lit')).toBeInTheDocument();
  });

  it('undo from the result screen restores the full previous state', () => {
    goToGameplay();
    click(btn('Incorrect guess'));
    advance(500);
    click(btn(/Correct: award 9 points to Brass/));
    expect(screen.getByRole('img', { name: 'Brass score: 9 points' })).toBeInTheDocument();
    click(btn(/Undo — that call was a mistake/));
    expect(screen.getByRole('img', { name: 'Brass score: 0 points' })).toBeInTheDocument();
    expect(screen.getByLabelText('9 of 10 bulbs lit')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Brass scoreboard' })).getByText('ON THE AIR')).toBeInTheDocument();
  });

  it('ten misses shows the word and no points', () => {
    goToGameplay();
    for (let i = 0; i < 10; i++) {
      click(btn('Incorrect guess'));
      advance(500);
    }
    expect(screen.queryByText('THAT’S A WRAP!')).toBeNull();
    expect(screen.getByText('THE WORD WAS')).toBeInTheDocument();
    expect(screen.getByText(FIRST_WORD)).toBeInTheDocument();
    expect(screen.getByText('NO POINTS AWARDED')).toBeInTheDocument();
    expect(screen.getByText('BETTER LUCK NEXT ROUND!')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Velvet score: 0 points' })).toBeInTheDocument();
    advance(2000);
    click(btn('CONTINUE'));
    expect(screen.getByText('CHANGE OF CAST!')).toBeInTheDocument();
  });

  it('menu button asks before leaving a match', () => {
    goToGameplay();
    click(btn('Game menu'));
    expect(screen.getByRole('alertdialog', { name: 'Leave this match?' })).toBeInTheDocument();
    click(btn('KEEP PLAYING'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    click(btn('Game menu'));
    click(btn('LEAVE MATCH'));
    expect(btn('PLAY')).toBeInTheDocument();
  });
});

describe('finale', () => {
  function winningState(): GameState {
    const s = createInitialState(['Velvet', 'A Very Long Team Name That Keeps Going', ], 25);
    return {
      ...s,
      phase: 'roundResult',
      matchId: 1,
      roundNumber: 4,
      scores: [27, 17],
      winner: 0,
      secretWord: 'ROCKET',
      roundResult: { word: 'ROCKET', winningTeam: 0, awardedPoints: 10, oldScores: [17, 17], newScores: [27, 17] },
      undoStack: [{ scores: [17, 17], activeTeam: 0, availablePoints: 10, roundResult: null, winner: null }],
    };
  }

  it('Undo before the automatic move cancels the trip to the finale', () => {
    render(<BehindCurtainOne handleHistory={false} initialState={winningState()} />);
    advance(5100);
    click(btn(/Undo/));
    advance(AUTO_FINALE_MS + 2000);
    expect(screen.queryByText('GRAND FINALE')).toBeNull();
    expect(screen.getByText('POINTS AVAILABLE')).toBeInTheDocument();
  });

  it('skips change of cast, reveals the actual winner and exact scores, and Play Again keeps setup', () => {
    render(<BehindCurtainOne handleHistory={false} initialState={winningState()} />);
    advance(2100);
    advance(3000);
    // No button: once the score has tallied, the show moves on by itself.
    expect(screen.queryByRole('button', { name: /CONTINUE|FINALE/ })).toBeNull();
    advance(AUTO_FINALE_MS + 100);
    expect(screen.queryByText('CHANGE OF CAST!')).toBeNull();
    expect(screen.getByText('GRAND FINALE')).toBeInTheDocument();
    expect(screen.getByText('AND THE WINNERS ARE…')).toBeInTheDocument();
    expect(screen.queryByText('Velvet', { selector: '.bco-winnername' })).toBeNull(); // dramatic pause
    advance(2500);
    expect(screen.getByText('Velvet', { selector: '.bco-winnername' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Velvet score: 27 points' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'A Very Long Team Name That Keeps Going score: 17 points' })).toBeInTheDocument();
    click(btn('PLAY AGAIN'));
    expect(screen.getByLabelText('TEAM ONE')).toHaveValue('Velvet');
    expect(screen.getByRole('radio', { name: /25/ })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('mechanical drum', () => {
  it('rolls forward to the exact score with a carry (08 → 16)', () => {
    const onDone = vi.fn();
    const { container } = render(<ScoreDrum score={16} from={8} play label="Team" onDone={onDone} />);
    const drum = container.querySelector('.bco-drum')!;
    expect(drum.getAttribute('data-score')).toBe('8');
    expect(screen.getByRole('img', { name: 'Team: 16 points' })).toBeInTheDocument();
    advance(400);
    expect(Number(drum.getAttribute('data-score'))).toBeGreaterThan(8);
    advance(4000);
    expect(drum.getAttribute('data-score')).toBe('16');
    const digits = [...container.querySelectorAll('.bco-reel')].map((r) => r.getAttribute('data-digit'));
    expect(digits).toEqual(['1', '6']);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it.each([
    [19, 29, ['2', '9']],
    [49, 59, ['5', '9']],
  ])('%i → %i lands exactly', (from, to, digits) => {
    const { container } = render(<ScoreDrum score={to} from={from} play label="Team" />);
    advance(5000);
    expect([...container.querySelectorAll('.bco-reel')].map((r) => r.getAttribute('data-digit'))).toEqual(digits);
  });

  it('snaps immediately with reduced motion', () => {
    setReducedMotion(true);
    const onDone = vi.fn();
    const { container } = render(<ScoreDrum score={16} from={8} play label="Team" onDone={onDone} />);
    expect(container.querySelector('.bco-drum')!.getAttribute('data-score')).toBe('16');
    expect([...container.querySelectorAll('.bco-reel')].map((r) => r.getAttribute('data-digit'))).toEqual(['1', '6']);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('audio', () => {
  it('starts the theme music on PLAY and stops it when the match starts', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause');
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    expect(play).toHaveBeenCalledTimes(1);
    const el = play.mock.contexts[0] as HTMLMediaElement;
    expect(el.src).toContain('audio/menu-theme.mp3');
    // Pretend it is playing so LET'S PLAY fades it out.
    Object.defineProperty(el, 'paused', { configurable: true, get: () => false });
    pause.mockClear();
    click(btn(/LET.S PLAY/));
    advance(1500);
    expect(pause).toHaveBeenCalled();
  });

  it('cheers when PLAY is chosen, but not RULES', () => {
    const playSound = vi.spyOn(SoundEngine.prototype, 'play');
    const first = render(<BehindCurtainOne handleHistory={false} />);
    click(btn('RULES'));
    expect(playSound).not.toHaveBeenCalledWith('applauseCheer');
    first.unmount();
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    expect(playSound).toHaveBeenCalledWith('applauseCheer');
  });

  it('applause on a correct word only; applause + cheering for the winners', () => {
    const playSound = vi.spyOn(SoundEngine.prototype, 'play');
    goToGameplay();
    playSound.mockClear();
    for (let i = 0; i < 10; i++) {
      click(btn('Incorrect guess'));
      advance(500);
    }
    advance(3000);
    expect(playSound).not.toHaveBeenCalledWith('applause');
    expect(playSound).not.toHaveBeenCalledWith('applauseCheer');
    click(btn(/Undo/));
    advance(500);
    click(btn(/Correct: award/));
    advance(1000);
    expect(playSound).toHaveBeenCalledWith('applause');
    expect(playSound).not.toHaveBeenCalledWith('applauseCheer');
  });

  it('plays applause + cheering when the winners are revealed', () => {
    const playSound = vi.spyOn(SoundEngine.prototype, 'play');
    const s = createInitialState(['Velvet', 'Brass'], 15);
    render(
      <BehindCurtainOne
        handleHistory={false}
        initialState={{ ...s, phase: 'finale', matchId: 1, roundNumber: 2, scores: [19, 0], winner: 0 }}
      />,
    );
    advance(3000);
    expect(playSound).toHaveBeenCalledWith('applauseCheer');
    expect(playSound).not.toHaveBeenCalledWith('applause');
  });

  it('plays the word-intro drum roll in round 1 only', () => {
    const playSound = vi.spyOn(SoundEngine.prototype, 'play');
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    click(btn(/LET.S PLAY/));
    click(btn(/TAP HERE/));
    advance(REVEAL_TIMING.full.drumroll - 100);
    expect(playSound).not.toHaveBeenCalledWith('revealDrumroll', expect.anything());
    expect(playSound).not.toHaveBeenCalledWith('revealDrumroll');
    advance(200);
    expect(playSound).toHaveBeenCalledWith('revealDrumroll');
    advance(REVEAL_TIMING.full.done);
    click(btn(/WE.RE READY/));
    advance(REVEAL_TIMING.closeMs + 200);
    click(btn(/Correct: award/));
    advance(6000);
    click(btn('CONTINUE'));
    click(btn('NEXT ROUND'));
    playSound.mockClear();
    click(btn(/TAP HERE/));
    advance(REVEAL_TIMING.short.done + 10);
    expect(playSound).not.toHaveBeenCalledWith('revealDrumroll', expect.anything());
    expect(playSound).not.toHaveBeenCalledWith('revealDrumroll');
    expect(playSound).toHaveBeenCalledWith('swish');
  });

  it('does not start music when muted', () => {
    localStorage.setItem('bco:muted', '1');
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    render(<BehindCurtainOne handleHistory={false} />);
    click(btn('PLAY'));
    expect(play).not.toHaveBeenCalled();
  });

  it('works without Web Audio and remembers mute', () => {
    render(<BehindCurtainOne handleHistory={false} />);
    const mute = btn(/Sound on/);
    click(mute);
    expect(btn(/Sound off/)).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('bco:muted')).toBe('1');
  });
});
