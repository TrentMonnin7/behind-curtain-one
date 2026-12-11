import { useEffect, useRef } from 'react';
import { TopBar } from '../components/chrome';
import { BackIcon, GameButton, IconButton, Marquee } from '../components/ui';

export function RulesScreen({ onBack }: { onBack: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <div className="bco-screen bco-screen--cream bco-rules">
      <TopBar
        left={
          <IconButton label="Back to menu" onClick={onBack}>
            <BackIcon />
          </IconButton>
        }
      />
      <main className="bco-scroll">
        <Marquee className="bco-header-marquee" spacing={18}>
          <h2 ref={headingRef} tabIndex={-1} className="bco-header-marquee__title">HOW TO PLAY</h2>
        </Marquee>
        <div className="bco-card bco-rules__card">
          <section>
            <h3>The cast</h3>
            <ul>
              <li>4 or more players, split into two teams on one shared phone.</li>
              <li>Each team has a <strong>Clue Giver</strong> and a <strong>Guesser</strong>. Bigger teams take turns in those seats.</li>
              <li>Both Clue Givers see the same secret word. Guessers look away during the reveal!</li>
            </ul>
          </section>
          <section>
            <h3>On the air</h3>
            <ul>
              <li>The starting team’s Clue Giver says <strong>exactly one word</strong> out loud. Their Guesser gets <strong>one spoken guess</strong>.</li>
              <li>Wrong? The other team gives a <em>different</em> one-word clue, and their Guesser gets one guess.</li>
              <li>Teams keep alternating until someone gets it or the points run out. Guessers may use clues from <em>both</em> teams.</li>
              <li>No typing, no timer — the host taps <strong>Correct</strong> or <strong>Incorrect</strong>.</li>
            </ul>
          </section>
          <section>
            <h3>Fair play</h3>
            <ul>
              <li>No parts or forms of the answer, no spelling, no initials, no gestures, no sounds.</li>
              <li>Players police the clues and judge the guesses themselves.</li>
            </ul>
          </section>
          <section>
            <h3>Scoring</h3>
            <ul>
              <li>Every round starts with <strong>10 points</strong> available.</li>
              <li>Each wrong guess knocks off one point and passes the turn.</li>
              <li>A correct guess wins all remaining points for the team that guessed it.</li>
              <li>Ten misses and the round ends with no points.</li>
            </ul>
            <p className="bco-rules__example">
              <strong>Example — VAMPIRE:</strong> “Blood” → Mosquito ✗ · “Fangs” → Snake ✗ · “Dracula” → Vampire ✓ — the starting team wins <strong>8 points</strong>.
            </p>
          </section>
          <section>
            <h3>Winning</h3>
            <ul>
              <li>First team to reach the winning score — <strong>15</strong>, <strong>25</strong> or <strong>50</strong> — wins.</li>
              <li>After each round, both teams swap Clue Giver and Guesser, and the other team starts the next round.</li>
            </ul>
          </section>
        </div>
        <div className="bco-actions">
          <GameButton variant="gold" size="lg" onClick={onBack}>BACK</GameButton>
        </div>
      </main>
    </div>
  );
}
