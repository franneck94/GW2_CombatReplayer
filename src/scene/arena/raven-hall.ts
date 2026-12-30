/*
 * The Sanctum Arena in the Bjora Marches, where the kodans, Fraenir and the Boneskinner are fought. It is the same hall
 * with seven corners for all of them, and what stands in it differs. Everything was measured in the maps of the game.
 */
import type { Outline } from "./blueprint.ts";

/** The middle of the ring in its floor, in the game */
export const HALL = { x: 664, y: -75 };

/** The corners in inches to the east and south of the middle. The first two are at the sides of the gate. */
export const CORNERS: [east: number, south: number][] = [[2341, 1006], [1409, 1661], [-708, 2028], [-2333, 308], [-1452, -1570], [616, -1968], [2159, -599]];

/** Where the pillars and the walls stand on it, the floor goes on a bit. */
export const HALL_OUTLINE: Outline = CORNERS.map(([east, south]) => [HALL.x + east, HALL.y - south]);

/** The torches of the Boneskinner, as they are in its log */
export const TORCHES: [east: number, south: number][] = [[-555, -89], [-5, 911], [123, -1145], [1285, 880], [1302, -1083], [1801, -116]].map(([x, y]) => [x - HALL.x, HALL.y - y]);
