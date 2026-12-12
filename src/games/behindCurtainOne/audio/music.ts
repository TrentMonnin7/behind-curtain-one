/**
 * "Let's Play a Game" theme, played when leaving the main menu. It is streamed
 * from public/audio, carries on between the menu, rules and setup, and fades
 * out when a match starts. If the file is missing the game stays silent.
 */
export const MENU_MUSIC_URL = `${import.meta.env.BASE_URL}audio/menu-theme.mp3`;
