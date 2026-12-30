/*
 * The plan of the hall of Dhuum, in inches of the game. The sizes follow the walls of the real map (Hall of Chains), written
 * down by hand: the gate with its stairs and the passage in the west, the dais of
 * the throne in the east, and eight ribs along the walls. Heights are above the floor.
 */
import type { Outline } from "./blueprint.ts";

/** The round dais of the throne is wider than deep. Its profile goes from the top down to the floor: how far from the middle, and how high. */
export const DAIS = {
  x: 18341, y: 603, narrow: 0.885,
  profile: [[0, 233], [622, 233], [632, 226], [735, 166], [742, 152], [765, 153], [837, 184], [850, 178], [983, 32], [1007, 28], [1023, 0]] as [radius: number, up: number][],
};

/** The throne on the dais. Its seat is this far above the floor. */
export const THRONE = { x: 18090, y: 623, seat: 365 };

/** The niche around the dais */
const NICHE = Array.from({ length: 13 }, (_, index): [number, number] => {
  const angle = ((index / 12) * 1.5 - 0.75) * Math.PI;
  return [Math.round(DAIS.x + Math.cos(angle) * 1055), Math.round(DAIS.y + Math.sin(angle) * 935)];
});

/** Around the floor, counterclockwise. It starts at the north side of the niche. */
export const HALL_OUTLINE: Outline = [
  [17500, 1500], [17500, 2055], [17415, 2325], [16635, 2405], [16515, 2475], [16495, 2595], [16435, 2640], [15880, 2630], [15325, 2695], [15275, 2675],
  [15220, 2530], [15100, 2485], [14355, 2470], [14085, 2195], [13965, 1795], [14010, 1560], [13880, 1490],
  /* the gate */
  [13760, 1465], [13760, 165],
  [13880, 140], [13940, 80], [13870, -170], [13945, -575], [14200, -885], [14935, -960], [15050, -1020], [15130, -1190], [15695, -1185], [16250, -1245],
  [16345, -1085], [16465, -1035], [17245, -1035], [17365, -760], [17500, -180],
  ...NICHE,
];

/** At the walls, each with a mask that holds a torch */
export const HALL_RIBS: [x: number, y: number][] = [[17530, 1376], [16642, 2440], [15136, 2500], [13995, 1567], [13906, 60], [14916, -945], [16432, -1015], [17430, -120]];

/** Ten low steps around the front of the gate. Each one is less deep than the one below it by the first number, and less wide by the second one. */
export const DOOR_STAIRS = { x: 13769, y: 805, radius: 632, count: 10, step: 6.9, deep: 44, wide: 20.7 };
const TOP = DOOR_STAIRS.count * DOOR_STAIRS.step;

/** Behind the gate a passage goes down to the west. Between its curbs it is this wide to both sides. */
export const PASSAGE = { from: [13566, 850], to: [11900, 908], half: 330, curb: 62, up: TOP, down: TOP - 305 } as const;

/** Arches in each other, from the hall to the passage: half their width and their height inside, and how far they are behind the first one */
export const GATE = {
  x: 13896, y: 815, frame: [700, 1150],
  arches: [[640, 1085, 0], [585, 1010, 45], [530, 945, 120], [480, 885, 220], [430, 825, 330], [370, 760, 450]] as [half: number, height: number, back: number][],
};

/** How far a step of the gate reaches to the front and to both sides */
export const doorStep = (index: number): [front: number, side: number] => [DOOR_STAIRS.radius - index * DOOR_STAIRS.deep, DOOR_STAIRS.radius - index * DOOR_STAIRS.wide];

/** How high the stairs or the passage are at a place, if they are there */
export function doorHeight(x: number, y: number): number | undefined {
  if (x < PASSAGE.from[0]) {
    const part = (PASSAGE.from[0] - x) / (PASSAGE.from[0] - PASSAGE.to[0]);
    const middle = PASSAGE.from[1] + (PASSAGE.to[1] - PASSAGE.from[1]) * part;
    return part <= 1 && Math.abs(y - middle) <= PASSAGE.half + PASSAGE.curb ? PASSAGE.up + (PASSAGE.down - PASSAGE.up) * part : undefined;
  }
  const [east, north] = [Math.max(0, x - DOOR_STAIRS.x), y - DOOR_STAIRS.y];
  for (let index = DOOR_STAIRS.count - 1; index >= 0; index--) {
    const [front, side] = doorStep(index);
    if (Math.hypot(east / front, north / side) <= 1) return (index + 1) * DOOR_STAIRS.step;
  }
  return undefined;
}
