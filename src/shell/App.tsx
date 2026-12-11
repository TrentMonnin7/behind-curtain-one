import { Suspense, useCallback, useEffect, useState } from 'react';
import { findGame, GAMES } from './registry';
import './shell.css';

const routeFromHash = () => {
  const m = window.location.hash.match(/^#\/([\w-]+)/);
  return m ? m[1] : null;
};

/**
 * App shell: a simple game picker plus hash routing (#/<game-id>).
 * History stack while in a game: [picker, game, game-guard]; each game may
 * add a guard entry to intercept hardware/browser Back.
 */
export function App() {
  const [route, setRoute] = useState<string | null>(() => {
    const initial = findGame(routeFromHash())?.id ?? null;
    // Normalise the stack so Back from a deep-linked game lands on the picker.
    window.history.replaceState({ route: null }, '', '#/');
    if (initial) window.history.pushState({ route: initial }, '', `#/${initial}`);
    return initial;
  });

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const r = (e.state && typeof e.state.route === 'string' ? e.state.route : null) ?? routeFromHash();
      setRoute(findGame(r)?.id ?? null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback((id: string) => {
    window.history.pushState({ route: id }, '', `#/${id}`);
    setRoute(id);
  }, []);

  const exit = useCallback(() => {
    const st = window.history.state;
    if (st && st.route) {
      // Pop the game's entries (and its guard, if present) back to the picker.
      window.history.go(st.bcoGuard ? -2 : -1);
    }
    setRoute(null);
  }, []);

  const game = findGame(route);
  if (game) {
    const Game = game.component;
    return (
      <Suspense fallback={<div className="shell-loading" role="status">Loading…</div>}>
        <Game onExit={exit} />
      </Suspense>
    );
  }

  return (
    <main className="shell">
      <header className="shell__header">
        <h1 className="shell__title">Party Games</h1>
        <p className="shell__subtitle">Pick a game. Pass the phone.</p>
      </header>
      <ul className="shell__list">
        {GAMES.map((g) => (
          <li key={g.id}>
            <button
              type="button"
              className="shell__card"
              style={{ background: g.cardStyle.background, color: g.cardStyle.color, borderColor: g.cardStyle.accent }}
              onClick={() => open(g.id)}
            >
              <span className="shell__card-title">{g.title}</span>
              <span className="shell__card-tagline">{g.tagline}</span>
              <span className="shell__card-players" style={{ color: g.cardStyle.accent }}>{g.players}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
