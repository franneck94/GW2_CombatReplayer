/*
 * The plan of the hall of Dhuum, in inches of the game. The sizes follow the walls of the real map (Hall of Chains), written
 * down by hand: the door with its stairs in the west, the dais of the throne in the east, and eight ribs along the walls.
 */
import type { Outline } from "./blueprint.ts";

/** Around the floor, counterclockwise. It starts at the north side of the dais. */
export const HALL_OUTLINE: Outline = [
  [17580, 1350], [17500, 2055], [17415, 2325], [16635, 2405], [16515, 2475], [16495, 2595], [16435, 2640], [15880, 2630], [15325, 2695], [15275, 2675],
  [15220, 2530], [15100, 2485], [14355, 2470], [14085, 2195], [13965, 1795], [14010, 1535], [13855, 1380], [13775, 1225],
  /* the doorway, behind its stairs */
  [13700, 1100], [13650, 705], [13700, 310],
  [13855, 210], [13940, 80], [13870, -170], [13945, -575], [14200, -885], [14935, -960], [15050, -1020], [15130, -1190], [15695, -1185], [16250, -1245],
  [16345, -1085], [16465, -1035], [17245, -1035], [17365, -760], [17515, -25], [17580, 60],
  /* the niche behind the dais */
  [18000, -100], [18600, 50], [18900, 420], [18950, 660], [18900, 900], [18600, 1270], [18000, 1450],
];

/** At the walls, each with a mask that holds a torch */
export const HALL_RIBS: [x: number, y: number][] = [[17530, 1376], [16642, 2440], [15136, 2500], [13995, 1567], [13906, 100], [14916, -945], [16432, -1015], [17430, -90]];

/** The half round stairs up to the door */
export const DOOR_STAIRS = { x: 13730, y: 805, radius: 560 };

/** The round dais of the throne: its steps end at these radii, each one higher than the one before. */
export const DAIS = { x: 18285, y: 660, radii: [955, 880, 805, 730, 655], step: 50 };

/** The throne on the dais. Its seat is this far above the floor. */
export const THRONE = { x: 18150, y: 660, seat: 365 };
