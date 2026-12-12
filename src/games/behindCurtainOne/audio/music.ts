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

/** Applause + cheer when PLAY is chosen on the main menu (leading silence trimmed). */
export const CHEER_URL = `${import.meta.env.BASE_URL}audio/cheer.mp3`;
