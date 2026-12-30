/** The titans of Mount Balrior are large, like in the game. `false` brings back the smaller ones of before, and Decima with her arms spread. */
const LIKE_THE_GAME: boolean = true;

export const titanSize = <T>(now: T, before: T): T => (LIKE_THE_GAME ? now : before);
