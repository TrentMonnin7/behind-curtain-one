import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface GameProps {
  /** Return to the game picker. */
  onExit: () => void;
}

export interface GameEntry {
  id: string;
  title: string;
  tagline: string;
  players: string;
  /** Small CSS background for the picker card, so each game keeps its own look. */
  cardStyle: { background: string; color: string; accent: string };
  component: LazyExoticComponent<ComponentType<GameProps>>;
}

/**
 * The app's game registry. Each game lives in its own folder under src/games
 * with its own scoped theme; add new games here.
 */
export const GAMES: readonly GameEntry[] = [
  {
    id: 'behind-curtain-one',
    title: 'Behind Curtain One',
    tagline: 'One word. One guess. Big points.',
    players: '4+ players • 2 teams',
    cardStyle: {
      background: 'radial-gradient(ellipse at 50% 30%, #8e2428, #68191D 70%)',
      color: '#FFF0A5',
      accent: '#E7AE39',
    },
    component: lazy(() => import('../games/behindCurtainOne/BehindCurtainOne')),
  },
];

export const findGame = (id: string | null | undefined) => GAMES.find((g) => g.id === id) ?? null;
