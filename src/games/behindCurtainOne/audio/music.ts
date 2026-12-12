/**
 * "Let's Play a Game" theme, played when leaving the main menu. It is streamed
 * from public/audio, carries on between the menu, rules and setup, and fades
 * out when a match starts. If the file is missing the game stays silent.
 */
export const MENU_MUSIC_URL = `${import.meta.env.BASE_URL}audio/menu-theme.mp3`;

/** Recorded "wrong answer" buzzer, played on INCORRECT (leading silence trimmed). */
export const BUZZER_URL = `${import.meta.env.BASE_URL}audio/buzzer.mp3`;

/** Recorded "correct answer" cue, played when a round is won. */
export const CORRECT_URL = `${import.meta.env.BASE_URL}audio/correct.mp3`;

/** Applause + cheering: PLAY on the main menu, and the winners' reveal (leading silence trimmed). */
export const APPLAUSE_CHEER_URL = `${import.meta.env.BASE_URL}audio/applause-cheer.mp3`;

/** Applause when a team gets the word (first 6.5s, faded out). */
export const APPLAUSE_URL = `${import.meta.env.BASE_URL}audio/applause.mp3`;

/** Drum roll for the secret-word intro; its closing hit lands at REVEAL_DRUM_HIT_S. */
export const REVEAL_DRUMROLL_URL = `${import.meta.env.BASE_URL}audio/drumroll.mp3`;
export const REVEAL_DRUM_HIT_S = 2.1;
