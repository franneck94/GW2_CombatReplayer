/* The terrace on Sunqua Peak in inches of the game, x to the east and y to the north. The sizes were measured in the real map. */
import type { Outline } from "./blueprint.ts";

export const TERRACE = { x: 6921, y: 1406, radius: 1343 };
/** The small round one in the north, where the players come from */
export const NORTH_TERRACE = { x: 6912, y: 3315, radius: 400 };
/** Half of the way between the two */
const WAY = 165;

/** Half of the width of the eight ways of stone */
export const PATH = 211;
export const GREEN_RING = 414;
/** The blue plates in the west, east and south */
export const PLATES = { away: 943, half: 160 };

/** Both terraces and the way between them, counterclockwise */
export const SUNQUA_OUTLINE: Outline = (() => {
  const arcOf = ({ x, y, radius }: typeof TERRACE, from: number, to: number, steps: number): Outline => Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  const [gap, small] = [Math.asin(WAY / TERRACE.radius), Math.asin(WAY / NORTH_TERRACE.radius)];
  return [...arcOf(TERRACE, Math.PI / 2 + gap, Math.PI * 2.5 - gap, 72), ...arcOf(NORTH_TERRACE, -Math.PI / 2 + small, Math.PI * 1.5 - small, 30)];
})();

/** Tall steles behind the wall, one for each of water, fire and the earth, with the angle of what they face in degrees from the east over the south */
export const STELES: [x: number, y: number, angle: number][] = [[4915, 1399, 0], [8935, 1398, 180], [6920, -747, 270]];
/** Round stones with a bowl in the wall */
export const PLANTERS: Outline = [[6742, 2763], [7064, 2772], [5550, 1360], [8292, 1411], [6905, 40], [6975, 40]];
/** Large blocks next to the small terrace */
export const BLOCKS: Outline = [[6322, 3237], [7417, 3244]];
