import type { TeamIndex } from '../state/gameState';
import { ScoreDrum } from './ScoreDrum';

interface ScoreboardProps {
  team: TeamIndex;
  name: string;
  score: number;
  /** Show ON THE AIR / STAND BY lamp. */
  status?: 'onAir' | 'standBy' | null;
  highlight?: boolean;
  dim?: boolean;
  animateFrom?: number;
  play?: boolean;
  onDrumDone?: () => void;
  size?: 'lg' | 'md' | 'sm';
  badge?: string;
  /** Half size: the team that didn't score this round. */
  shrunk?: boolean;
}

export function Scoreboard({ team, name, score, status = null, highlight = false, dim = false, animateFrom, play, onDrumDone, size = 'md', badge, shrunk = false }: ScoreboardProps) {
  return (
    <section
      className={`bco-board bco-board--t${team} ${status === 'onAir' ? 'is-on-air' : ''} ${highlight ? 'is-highlight' : ''} ${dim ? 'is-dim' : ''} ${shrunk ? 'is-shrunk' : ''}`}
      aria-label={`${name} scoreboard`}
    >
      <h3 className="bco-board__name">{name}</h3>
      <ScoreDrum
        score={score}
        from={animateFrom}
        play={play}
        size={size}
        label={`${name} score`}
        onDone={onDrumDone}
      />
      {status && (
        <div className={`bco-lamp ${status === 'onAir' ? 'is-lit' : ''}`}>
          {status === 'onAir' ? 'ON THE AIR' : 'STAND BY'}
        </div>
      )}
      {badge && <div className="bco-board__badge">{badge}</div>}
    </section>
  );
}
