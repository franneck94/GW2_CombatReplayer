/* The islands of jade where Kanaxai fights, in inches of the game, x to the east and y to the north. The sizes were measured in the real map. */
import type { Outline } from "./blueprint.ts";

/** The large one, counterclockwise */
export const JADE_ISLAND: Outline = [
  [-2779, 1598], [-2547, 1665], [-2277, 1838], [-2144, 2033], [-1906, 2256], [-1847, 2559], [-1722, 2746], [-1795, 3025], [-1932, 3154], [-2038, 3348], [-2286, 3570], [-2348, 3729], [-2738, 3904],
  [-2947, 3847], [-3075, 3752], [-3529, 3665], [-3707, 3543], [-3873, 3339], [-3873, 3203], [-3970, 3065], [-4005, 2769], [-4089, 2643], [-4029, 2385], [-4051, 2265], [-3876, 2095], [-3711, 1852], [-3297, 1727], [-3168, 1651],
];
/** Its height in the game */
export const JADE_LEVEL = -3958;

/** The small ones that the players get to with the mushrooms, how much higher each one is, and the angle at which its mushroom stands in degrees from the east over the south */
export const JADE_ISLETS: { x: number; y: number; radius: number; up: number; mushroom: number }[] = [
  { x: -2899, y: 5385, radius: 395, up: 104, mushroom: 75 },
  { x: -5310, y: 4475, radius: 410, up: 224, mushroom: 50 },
  { x: -5890, y: 2455, radius: 405, up: 308, mushroom: 8 },
  { x: -4262, y: 5, radius: 375, up: 146, mushroom: 302 },
  { x: -1172, y: 605, radius: 405, up: 200, mushroom: 250 },
];

/** Huge fish that lie between the islands: the middle of each, its length, and the angle of its head in degrees from the east over the south */
export const JADE_FISH: { x: number; y: number; length: number; angle: number; isDark?: boolean }[] = [
  { x: -3760, y: 5420, length: 1300, angle: 120 },
  { x: -5250, y: 5080, length: 1350, angle: 35 },
  { x: -6330, y: 3240, length: 1450, angle: 250 },
  { x: -4460, y: 880, length: 1500, angle: 95 },
  { x: -1650, y: 700, length: 1350, angle: 60 },
  { x: -330, y: 2700, length: 1300, angle: 20 },
  { x: -3300, y: 4390, length: 1100, angle: 258, isDark: true },
  { x: -5980, y: 420, length: 1250, angle: 250, isDark: true },
];
