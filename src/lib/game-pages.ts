/** Where the games are: their screens are sized to the phone, and nothing of the learning side shows or asks there. */
export const GAMES = "/tro-choi";
export const isGamePage = (path: string): boolean => path.startsWith(GAMES);
