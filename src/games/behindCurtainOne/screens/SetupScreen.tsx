import { useState } from 'react';
import { TopBar } from '../components/chrome';
import { BackIcon, GameButton, IconButton, Marquee, Starburst } from '../components/ui';
import { DEFAULT_TEAM_NAMES, MAX_TEAM_NAME_LENGTH, TARGETS, type Target, type TeamIndex } from '../state/gameState';

interface Props {
  initialNames: [string, string];
  initialTarget: Target;
  onStart: (names: [string, string], target: Target) => void;
  onBack: () => void;
}

const prefill = (name: string, i: TeamIndex) => (name === DEFAULT_TEAM_NAMES[i] ? '' : name);

export function SetupScreen({ initialNames, initialTarget, onStart, onBack }: Props) {
  const [names, setNames] = useState<[string, string]>([prefill(initialNames[0], 0), prefill(initialNames[1], 1)]);
  const [target, setTarget] = useState<Target>(initialTarget);
  const [starting, setStarting] = useState(false);


  const setName = (i: TeamIndex, v: string) =>
    setNames((n) => (i === 0 ? [v, n[1]] : [n[0], v]));

  const podium = (i: TeamIndex) => (
    <div className={`bco-podium bco-podium--t${i}`}>
      <div className="bco-podium__top">
        <label className="bco-podium__label" htmlFor={`bco-team-${i}`}>
          {i === 0 ? 'TEAM ONE' : 'TEAM TWO'}
        </label>
        <input
          id={`bco-team-${i}`}
          className="bco-podium__input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={MAX_TEAM_NAME_LENGTH}
          placeholder={DEFAULT_TEAM_NAMES[i]}
          value={names[i]}
          onChange={(e) => setName(i, e.target.value)}
        />
      </div>
      <div className="bco-podium__base" aria-hidden="true" />
    </div>
  );

  return (
    <div className="bco-screen bco-screen--cream bco-setup">
      <div className="bco-sidedrape bco-sidedrape--left" aria-hidden="true" />
      <div className="bco-sidedrape bco-sidedrape--right" aria-hidden="true" />
      <TopBar
        left={
          <IconButton label="Back to menu" onClick={onBack}>
            <BackIcon />
          </IconButton>
        }
      />
      <main className="bco-scroll bco-setup__main">
        <Marquee className="bco-header-marquee" spacing={18}>
          <h2 className="bco-header-marquee__title">MEET THE CONTESTANTS</h2>
        </Marquee>

        <form
          className="bco-setup__form"
          onSubmit={(e) => {
            e.preventDefault();
            if (starting) return;
            setStarting(true);
            onStart(names, target);
          }}
        >
          {podium(0)}
          <Starburst className="bco-vs" points={12} inner={0.72}>
            <span>VS</span>
          </Starburst>
          {podium(1)}

          <fieldset className="bco-targets">
            <legend className="bco-targets__legend">THE WINNING SCORE</legend>
            <div className="bco-targets__row" role="radiogroup" aria-label="The winning score">
              {TARGETS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={target === t.value}
                  className={`bco-target ${target === t.value ? 'is-selected' : ''}`}
                  onClick={() => setTarget(t.value)}
                >
                  <span className="bco-target__num">{t.value}</span>
                  <span className="bco-target__label">{t.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <p className="bco-setup__reminder">
            Each team: pick a <strong>Clue Giver</strong> and a <strong>Guesser</strong>. You’ll swap after every round.
          </p>

          <GameButton type="submit" variant="orange" size="xl" disabled={starting}>
            LET’S PLAY!
          </GameButton>
        </form>
      </main>
    </div>
  );
}
