# Party Games — Behind Curtain One

A mobile-first, shared-phone party game app. The first game is **Behind Curtain One**, a 1970s television game show where two teams take turns giving one-word clues for the same secret word.

## Run it

```bash
npm install
npm run dev        # local dev server
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
npm test           # unit + UI flow tests (Vitest + Testing Library)
npm run lint
```

The build is a static site (`dist/`) that can be hosted anywhere. It needs no network access at runtime: the fonts, words and sounds are all bundled or generated locally.

## Project layout

```
src/
  main.tsx                         entry point
  shell/                           app shell: game picker, registry, hash routing
    registry.ts                    add new games here (each game is lazy-loaded)
  games/behindCurtainOne/
    BehindCurtainOne.tsx           game root: screen switching, Back handling, quit dialog
    state/gameState.ts             single authoritative reducer (phases, scoring, undo)
    state/words.ts                 curated local word bank + no-repeat picker
    state/drum.ts                  deterministic mechanical-drum frame math
    audio/soundEngine.ts           Web Audio synthesized SFX + speech-synthesis announcer
    components/                    marquee/bulbs, curtains, push buttons, score drums, art
    screens/                       Menu, Rules, Setup, Reveal, Gameplay (+ private peek),
                                   Round Result, Change of Cast, Finale
    behindCurtainOne.css           theme, scoped under .bco
    __tests__/                     reducer, drum and full-flow UI tests
```

## Game rules (summary)

* 4+ players, two teams. Each team has a Clue Giver and a Guesser.
* Both Clue Givers see the secret word while the Guessers look away.
* Teams alternate: one spoken word as a clue, one spoken guess. The host taps **Correct** or **Incorrect**.
* Each round starts at 10 points. Each miss subtracts one and passes the turn. A correct guess wins the remaining points. Ten misses and nobody scores.
* The first team to reach the target wins: 15 Quick, 25 Classic (the default) or 50 Extended. Roles swap and the starting team alternates every round.

## Notes

* **Audio**: all effects are synthesized at runtime with the Web Audio API (chimes, drumroll, curtain swish, brass sting, buzzer, reel clicks, applause, jingle, fanfare, "wah-wah"). The announcer uses the device's speech synthesis where available. Everything degrades silently, and the mute setting is stored in `localStorage`.
* **Fonts**: Fraunces (SOFT axis, for a Cooper-style display face) and Outfit, both OFL-licensed and bundled via `@fontsource`.
* **Accessibility**: respects `prefers-reduced-motion` (drums snap, nothing chases or flashes), has large touch targets, labels each score drum with a single accessible label, and keeps the secret word out of the DOM and accessibility tree whenever it is hidden.
