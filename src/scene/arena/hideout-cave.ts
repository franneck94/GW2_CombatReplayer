/* The cave of the Aetherblades, measured in the map of the game in inches to the east and south of this place */
import { polygonBlueprint, type Outline } from "./blueprint.ts";
import type { Hideout } from "./scenery/hideout.ts";
import type { Hollow } from "./scenery/hollow.ts";

export const HIDEOUT = { x: 2187, y: 1550 };
/** A wall of sparks around the place of the fight */
export const HIDEOUT_RING = { east: 577, south: -76, radius: 755 };
/** How high the rock is above the floor */
const CEILING = 1000;

const WALL: [east: number, south: number][] = [
  [1730, -30], [1740, -400], [1560, -800], [1270, -1010], [1060, -1130], [780, -1060], [560, -1200], [340, -1260], [100, -1230], [-130, -1180], [-420, -1100], [-600, -900], [-760, -640], [-850, -330], [-820, 20], [-790, 260],
  [-620, 480], [-420, 640], [-140, 780], [120, 930], [400, 1020], [730, 1080], [1050, 1080], [1330, 1000], [1660, 790], [1720, 520], [1800, 240],
];
const hideoutAt = ([east, south]: [number, number]): [number, number] => [HIDEOUT.x + east, HIDEOUT.y - south];
/** The floor goes on below the foot of the rock. */
const behind = ([east, south]: [number, number]): [number, number] => [480 + (east - 480) * 1.1, -90 + (south + 90) * 1.1];
const OUTLINE: Outline = WALL.map((place) => hideoutAt(behind(place)));
export const HIDEOUT_BLUEPRINT = polygonBlueprint(OUTLINE);

export const HIDEOUT_WALL: Hollow["foot"] = WALL.map((place) => [...hideoutAt(place), CEILING + 60]);

export const HIDEOUT_THINGS: Omit<Hideout, "wood" | "metal" | "light" | "rock"> = {
  kind: "hideout",
  middle: hideoutAt([480, -90]),
  ceiling: CEILING,
  ring: { at: hideoutAt([HIDEOUT_RING.east, HIDEOUT_RING.south]), radius: HIDEOUT_RING.radius },
  lamps: [[37, -156], [629, 122], [1012, -486]].map(([east, south]) => hideoutAt([east, south])),
  pylons: [[175, -1130], [-291, -1040]].map(([east, south]) => hideoutAt([east, south])),
  boilers: [[-640, -560]].map(([east, south]) => hideoutAt([east, south])),
  cargo: [[1251, 830], [640, 920], [440, -1060], [1540, 540], [-560, 290], [-480, -760]].map(([east, south]) => hideoutAt([east, south])),
  planks: [[-420, -860], [-330, 480], [900, 930], [1380, -760], [-690, 60]].map(([east, south]) => hideoutAt([east, south])),
  pipes: [[-690, -260], [-600, 300], [760, -960], [1500, -720], [1500, 760], [100, 830]].map(([east, south]) => hideoutAt([east, south])),
  leaves: [[884, 949], [-722, -798], [-551, -1043], [65, -221], [1031, -1095], [1203, -359], [960, -416], [517, 284], [341, -376], [-123, -10], [-296, -1104], [-241, -641], [1282, -356], [843, 762], [1407, 690], [560, -800], [250, 420], [1350, 200], [820, 420], [-420, 300]].map(([east, south]) => hideoutAt([east, south])),
};

const at = (east: number, south: number, up: number): [number, number, number] => [...hideoutAt([east, south]), up];
/** Scaffolds of red wood in front of the rock */
export const HIDEOUT_SCAFFOLDS = {
  towers: [[1545, -190, 700], [1575, 150, 830], [1530, 430, 560], [820, 1000, 420]].map(([east, south, top]) => ({ place: hideoutAt([east, south]), top, width: 250 })),
  decks: [{ from: at(1545, -190, 480), to: at(1575, 150, 480), width: 170 }, { from: at(1575, 150, 330), to: at(1530, 430, 330), width: 170 }],
};
/** Along the foot of the rock */
export const HIDEOUT_GRASS = WALL.flatMap(([east, south], index) => [0.84, 0.89, 0.94].map((part, row): [number, number, number] => [...hideoutAt([480 + (east - 480) * part + row * 25 - 20, -90 + (south + 90) * part + ((index * 37) % 60) - 30]), 1 + ((index * 7 + row) % 5) * 0.12]));
