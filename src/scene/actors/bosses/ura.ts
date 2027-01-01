/*
 * Ura, after measures and views of the game, with the springs and the bloodstone shards of her fight.
 * She has the joints of Greer, and one skin of clay with the colors of crusted stones, water and lava.
 */
import { BufferGeometry, Color, Euler, Float32BufferAttribute, Vector3 } from "three";
import { createRandom } from "../../arena/random.ts";
import { Clay, type Skin } from "../../figure/clay.ts";
import { ball, tinted, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, painted, smooth } from "../creature.ts";
import { Sculpture, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { between, BROWN, crusted, crustSurface, grainAt, holeOf, limit, rise, SULFUR, thorns, type Crater, type Strand } from "./crust.ts";
import { TITAN_MOVES } from "./greer-moves.ts";
import { hung, type Hold } from "./hung.ts";
import { inTurn, type Key } from "./moves.ts";
import { METER, titanBody, type Leg } from "./titan-body.ts";
import { URA_MOVES } from "./ura-moves.ts";

/** From the middle of the water to its edge */
const SPRING_WATER: [part: number, color: number][] = [[0, 0x0a2468], [0.32, 0x0d4a86], [0.52, 0x0d7f78], [0.7, 0x3a9e52], [0.85, 0x9dbd55], [1, 0xe9d592]];
const EDGE_POINTS = 14;

/** The outline of a spring is never quite round. */
const waveAt = (angle: number, seed: number) => 1 + Math.sin(angle * 3 + seed) * 0.1 + Math.sin(angle * 5 + seed * 2.3) * 0.05;

/** A crater full of hot water that opens to a direction, with a thick edge */
export function spring(radius: number, at: Point, opensTo: Point, seed: number): { water: BufferGeometry; edge: BufferGeometry; wall: BufferGeometry } {
  const waved = (geometry: BufferGeometry) => {
    const { position } = geometry.attributes;
    for (let index = 0; index < position.count; index++) {
      const wave = waveAt(Math.atan2(position.getZ(index), position.getX(index)), seed);
      position.setXYZ(index, position.getX(index) * wave * radius, position.getY(index) * radius, position.getZ(index) * wave * radius);
    }
    return geometry;
  };
  const water = waved(tinted(turned([[0, -0.34], [0.3, -0.3], [0.52, -0.21], [0.7, -0.12], [0.86, -0.04], [1, 0.04]], 30), (x, _, z) => [Math.hypot(x, z), SPRING_WATER]));
  const wall = waved(turned([[1.3, -1.1], [1.34, -0.7], [1.24, -0.3], [1.08, 0]], 22));
  const outline = Array.from({ length: EDGE_POINTS + 1 }, (_, index): Point => {
    const angle = (index / EDGE_POINTS) * Math.PI * 2;
    const reach = waveAt(angle, seed) * radius * 1.06;
    return [Math.cos(angle) * reach, 0, Math.sin(angle) * reach];
  });
  const edge = tube(outline, outline.map((_, index) => radius * (0.15 + 0.035 * Math.sin((index / EDGE_POINTS) * Math.PI * 6 + seed))), 9);
  const place = (geometry: BufferGeometry) => pointTo(geometry, opensTo).translate(...at);
  return { water: place(water), edge: place(edge), wall: place(wall) };
}

/* ---- the places of her body, in meters of the game ---- */

/** The hip, the lowest bend, the knee, and the top and the tip of the foot, which is like an egg that stands on its tip */
export const LEGS: Record<Leg, [hip: Point, bend: Point, knee: Point, top: Point, tip: Point]> = {
  frontLeft: [[1.47, 5.91, -0.26], [5.4, 2.52, 1.84], [6.27, 4.9, 4.58], [6.77, 7.6, 6.7], [8.09, 0, 6.34]],
  backLeft: [[0.33, 5.41, -1.17], [2.06, 4.3, -4.31], [3.95, 8.92, -6.6], [7.34, 8.26, -10.09], [9.2, 0, -10.91]],
  frontRight: [[0.03, 5.87, 1.32], [-1.19, 2.11, 5.29], [-3.36, 4.04, 7.63], [-4.53, 7.6, 9.03], [-6.02, 0, 9.99]],
  backRight: [[-0.96, 5.38, 0.25], [-4.03, 3.2, 0.35], [-5.68, 6.63, -3.59], [-8.09, 6.75, -7.24], [-12.63, 0, -9.83]],
};
/** Stones around the bones of the legs, two next to each other at each place */
const LEG_STONES = (() => {
  const random = createRandom(77);
  return Object.values(LEGS).flatMap(([hip, bend, knee, top, tip]) => [[between(hip, bend, 0.12), 1.05], [between(hip, bend, 0.4), 0.95], [between(hip, bend, 0.7), 0.95], [bend, 1.3], [between(bend, knee, 0.4), 0.9], [between(bend, knee, 0.72), 0.85], [knee, 1.1], [between(knee, between(top, tip, 0.35), 0.35), 0.95], [between(knee, between(top, tip, 0.35), 0.65), 0.95]] as [Point, number][])
    .flatMap(([place, radius]) => [1, -1].map((side): [Point, number] => [place.map((value) => value + side * (random() - 0.3) * radius * 0.5) as Point, radius * (0.8 + random() * 0.25)]));
})();
const FEET = Object.values(LEGS).map(([, , , top, tip]): Strand => [[0.14, 0.34, 0.55, 0.78, 0.95].map((part) => between(top, tip, part)), [1.1, 1.85, 1.75, 1.1, 0.4]]);
/** Bulges on the feet, around their axis */
const BULGES = Object.values(LEGS).flatMap(([, , , top, tip], leg): [Point, number][] => [[0.2, 1.5, 0], [0.36, 1.45, 2.1], [0.42, 1.4, 4.2], [0.58, 1.15, 1], [0.62, 1.1, 3.2], [0.74, 0.85, 5.2]].map(([part, radius, turn]) => {
  const [x, y, z] = between(top, tip, part);
  return [[x + Math.cos(turn + leg) * 0.75, y, z + Math.sin(turn + leg) * 0.75], radius];
}));
export const SHOULDERS: [Point, Point][] = [[[-2.75, 10.64, 1.37], [-4.6, 7.39, 0.63]], [[2.19, 11.89, 1.24], [3.76, 8.73, -0.19]]];

const TRUNK: Strand[] = [
  /* the mountain on her back, and the large bulges below it */
  [[[-0.7, 11.3, -1.5], [-1, 14, -1.7], [-1.1, 15.6, -1.9], [-1.2, 16.9, -2]], [3.05, 3.25, 2.8, 2]], [[[-1.1, 16, -1.9], [-1.15, 16.6, -2], [-1.2, 17.1, -2.05]], [2.9, 2.6, 2.1]],
  [[[-1.2, 9.8, -2], [0.6, 10.2, -2.2]], [1.7, 1.9]], [[[2.3, 11.6, -2.4], [2.6, 13, -2]], [1.8, 1.7]],
  /* the eggs to her left */
  [[[2, 13.6, 0.5], [2, 15, 0.3], [1.9, 15.9, 0.1]], [1.15, 1.2, 0.75]], [[[3, 13, -1.3], [3.35, 14.8, -1.6], [3.3, 15.7, -1.6]], [1.5, 1.4, 0.85]],
  /* the small springs in front of it */
  [[[-2.8, 12.7, 1.1], [-3.1, 14, 1.5], [-3.3, 14.9, 1.8]], [1.2, 1.15, 0.85]], [[[0.7, 12.8, 1.9], [0.8, 14.2, 2.3]], [0.9, 0.72]],
  [[[-1.1, 13.9, 1.9], [-1.1, 13.5, 2.2]], [1.1, 1.05]], [[[-0.6, 12.3, 2], [-0.3, 12.7, 2.3]], [1.5, 1.4]], [[[2.9, 12.5, 1.6], [3, 12.6, 1.8]], [0.72, 0.72]],
  /* the ball of thorns on her right shoulder */
  [[[-3.9, 12.3, -2.4], [-4.3, 12.3, -0.3], [-4.2, 12.1, 1.5], [-3.5, 11.6, 2.5]], [1.9, 2.1, 1.75, 1]],
  /* the loose stones of the chest and the hips */
  [[[-1.5, 8.2, 1.1], [-1, 7.9, 1.6]], [1.3, 1.2]], [[[-2.2, 9.3, 0.6], [-2, 9.6, 0.9]], [1.05, 0.9]], [[[3, 9, 1], [3.1, 9.4, 1.3]], [1.1, 1]], [[[3.3, 10.8, 0.7], [3.4, 11, 1]], [0.95, 0.9]], [[[1.9, 7.7, 1.3], [2, 7.8, 1.5]], [0.75, 0.7]],
  [[[0.5, 7.1, 1.3], [0.7, 7, 1.5]], [0.9, 0.85]], [[[0.4, 6.1, -0.2], [0.3, 6, 0.1]], [1.75, 1.7]], [[[0.1, 7.9, -0.9], [0, 8.8, -1]], [1.5, 1.7]], [[[1, 4.3, 0.2], [0.9, 4.1, 0.5]], [1, 0.9]], [[[-0.6, 4.2, -0.3], [-0.5, 4, 0]], [0.95, 0.9]],
];
const ARMS: Strand[] = [
  ...SHOULDERS.flatMap(([from, to]) => ([[0.08, 1.05], [0.4, 0.85], [0.7, 0.95], [1, 0.95]] as const).map(([part, radius]): Strand => [[between(from, to, part), between(from, to, part + 0.04)], [radius, radius]])),
  /* her right forearm, and the palm */
  [[[-6.3, 7.7, -1.1], [-6.9, 7.1, 1], [-7.2, 6.5, 3.2], [-7.4, 6.3, 4.8]], [1.55, 2.05, 1.85, 1.15]], [[[-7.7, 6.5, 5.5], [-8, 6.3, 6.3]], [1.05, 0.9]],
  /* the pod on her left one, which has lumps around its spring */
  [[[5.1, 8.3, -1.3], [6.7, 8.5, 0.2], [7.9, 8.3, 2.2], [9.2, 7.9, 4.5], [9.9, 7.7, 5.7]], [1.5, 2.65, 2.6, 1.85, 0.95]],
  ...([[5.5, 9.4, 2.4], [6.4, 10.2, 1.9], [7.4, 10.2, 2.9], [8.7, 9.8, 2.5], [6.3, 9.2, 3.6], [5.1, 8, 1.7]] as Point[]).map((place): Strand => [[place, [place[0] + 0.1, place[1], place[2]]], [1.1, 1.1]]),
  [[[7.7, 7.7, 4.6], [8, 7.7, 5.8]], [1.05, 0.95]],
];
/** The joints of each finger. The last place is the tip of its claw. */
const FINGERS: Record<-1 | 1, Point[][]> = {
  [-1]: [
    [[-8.3, 6.4, 6.5], [-9.3, 6.3, 7.6], [-10.1, 6.2, 8.5], [-10.3, 7, 9.4], [-10.1, 8.4, 9.9]],
    [[-7.9, 6.4, 6.6], [-8.5, 6.1, 7.8], [-8.6, 6.5, 8.8], [-8.1, 7.5, 9], [-7.3, 8.8, 8.7]],
    [[-8.5, 7.1, 6.2], [-9.4, 7.5, 7], [-10.3, 7.9, 7.7], [-11.6, 8.2, 8.8]],
  ],
  1: [
    [[8.1, 8.1, 5.1], [8.8, 8.4, 6.3], [9.5, 8.6, 7.4], [9.4, 9.3, 8.4], [8.9, 10.5, 9]],
    [[7.8, 8, 5.1], [8.2, 7.9, 6.5], [8.4, 8, 7.6], [7.8, 8.7, 8.4], [7, 9.8, 8.6]],
    [[8.1, 8.9, 4.8], [8.2, 9.7, 5.8], [8.35, 10.3, 6.7], [8.4, 10.9, 8.2]],
  ],
};
const KNUCKLES = [...FINGERS[-1], ...FINGERS[1]].flatMap((places) => places.slice(0, -1).map((place, index): Strand => [[place, between(place, places[index + 1], 0.45)], [0.56 - index * 0.04, 0.46 - index * 0.04]]));

/** The head looks a bit to its left. Its places are those before that, from its middle on. */
const HEAD: Point = [1.2, 11.35, 4.4];
const onHead = (places: Point[]): Point[] => places.map((place) => new Vector3(...place).applyEuler(new Euler(0.1, 0.32, 0)).add(new Vector3(...HEAD)).toArray());
const SKULL: Strand[] = ([
  [[[0, 0, -1.2], [0, 0.15, 0], [0, 0, 0.8], [0, -0.35, 1.7]], [0.95, 1.15, 0.85, 0.34]],
  /* the brows and the cheeks */
  ...([1, -1] as const).flatMap((side): Strand[] => [[[[side * 0.12, 0.25, 1.35], [side * 0.7, 0.42, 1.05], [side * 1.25, 0.6, 0.4]], [0.24, 0.27, 0.2]], [[[side * 0.3, -0.5, 1.2], [side * 0.95, -0.35, 0.6]], [0.24, 0.3]]]),
  [[[0, -1.4, 0.1], [0, -1.55, 0.9]], [0.6, 0.42]],
] as Strand[]).map(([points, radii]) => [onHead(points), radii]);
/** Thorns on the head, on both sides of it or in the middle: from, to, and how thick */
const CROWN: [from: Point, to: Point, thick: number][] = [
  [[0, 0.35, 0.9], [0, 0.75, 3], 0.5], [[0, 0.7, 0.4], [0, 1.9, 1.3], 0.5], [[0, 0.8, -0.5], [0, 2.1, -0.3], 0.5],
  ...([1, -1] as const).flatMap((side): [Point, Point, number][] => [
    [[side * 0.45, 0.6, 0.4], [side * 0.95, 1.5, 1.1], 0.42], [[side * 0.7, 0.6, -0.5], [side * 1.5, 2.4, -0.9], 0.45], [[side * 0.9, 0.4, 0.4], [side * 2.1, 1.05, 0.7], 0.42], [[side * 0.9, 0.1, 0.2], [side * 2.3, 0.2, 0.2], 0.42],
    [[side * 0.75, -0.35, 0.6], [side * 1.7, -0.7, 1], 0.32], [[side * 0.35, -0.7, 1.2], [side * 0.45, -1.3, 1.7], 0.18],
    /* those of the jaw */
    [[side * 0.3, -1.35, 0.6], [side * 1.45, -1.1, 1.1], 0.34], [[side * 0.2, -1.4, 0.9], [side * 0.7, -1.3, 1.9], 0.3], [[side * 0.35, -1.55, 0.3], [side * 1.3, -1.95, 0.6], 0.3],
  ]),
];
/** Thorns on the right shoulder and the right forearm */
const SHOULDER_THORNS: [from: Point, to: Point, thick: number][] = [
  [[-4.7, 13.6, 0.2], [-5.8, 16.7, 0.5], 0.5], [[-5.4, 13.2, 0.9], [-7, 15.2, 1.6], 0.45], [[-4.3, 13.6, 1.2], [-4.9, 15.5, 1.9], 0.4], [[-5.6, 12.4, 1.6], [-7, 13.2, 3], 0.38], [[-5.2, 11.6, 2], [-6.3, 11.9, 3.6], 0.35], [[-4.3, 12.8, 2.3], [-4.9, 13.9, 3.7], 0.35],
  [[-3.7, 11.6, 3], [-4, 12, 4.4], 0.32], [[-5.9, 12.9, -0.3], [-7.3, 14.2, 0], 0.36], [[-4.9, 13.7, -0.9], [-5.9, 15.5, -1], 0.4], [[-3.9, 13.2, 1.9], [-3.9, 14.3, 2.9], 0.26], [[-5.4, 11, 1], [-6.6, 10.8, 2.2], 0.3],
];
const FOREARM_THORNS: [from: Point, to: Point, thick: number][] = [
  [[-8, 7.9, -0.6], [-9.9, 9.1, -2], 0.42], [[-8.5, 7.5, 0.6], [-10.9, 8.1, -0.6], 0.42], [[-8.7, 6.8, 1.6], [-11.2, 6.7, 0.3], 0.42], [[-8.6, 6.2, 2.6], [-10.9, 5.6, 1.4], 0.4], [[-8.3, 8.1, 1.6], [-9.7, 9.4, 0.9], 0.34], [[-8.7, 7.2, 2.9], [-10.3, 7.6, 2.3], 0.34],
  [[-8.3, 5.5, 1.3], [-10.3, 4.6, 0.1], 0.36], [[-7.5, 8.6, 0.2], [-8.4, 10.2, -0.6], 0.34], [[-8.5, 6.4, 3.9], [-9.9, 6.2, 3.5], 0.28], [[-7.3, 8.1, 3], [-7.8, 9.2, 2.9], 0.24],
];

const CRATERS: Crater[] = ([
  [[-1.15, 16.4, -1.5], [-0.05, 0.9, 0.42], 1.6, 2.6], [[7.6, 9.1, 0.6], [0.28, 0.86, -0.42], 1.45, 2.1], [[-3.2, 14.2, 1.7], [-0.25, 0.75, 0.6], 0.62, 1.4], [[0.8, 14, 2.3], [0.05, 0.85, 0.5], 0.42, 0.8], [[3.6, 11.9, -0.5], [0.75, -0.2, 0.6], 0.9, 1],
] as [Point, Point, number, number][]).map(([bottom, opensTo, radius, depth]) => ({ bottom, opensTo: new Vector3(...opensTo).normalize().toArray(), radius, depth }));

/** Lumps of sulfur around the mountain's crater, which make its edge uneven. At the front they would look like eyes. */
const RIM: [Point, number][] = [3.1, 4, 5.1, 5.8].map((turn, index) => [[-1.2 + Math.cos(turn) * 2, 17.9 - Math.sin(turn) * 0.75, -0.95 + Math.sin(turn) * 1.8], 0.42 + (index % 3) * 0.12]);

/** Lava that is seen between the stones: below the head, and at the joints */
const LAVA: Strand[] = [
  [[[-1.5, 11, 1.7], [-0.5, 10.1, 2.3], [0.5, 8.9, 2.4], [1, 7.9, 2.1]], [1.1, 1.3, 1, 0.45]], [[[0.9, 10.2, 2.3], [2.4, 10.6, 2.1]], [1.15, 0.75]],
  ...Object.values(LEGS).flatMap(([hip, bend, knee, top, tip]): Strand[] => [[[hip, between(hip, bend, 0.5), bend], [0.5, 0.5, 0.5]], [[bend, between(bend, knee, 0.5), knee], [0.5, 0.5, 0.5]], [[knee, between(knee, between(top, tip, 0.35), 0.5)], [0.5, 0.5]]]),
];
const ARM_LAVA: Strand[] = [
  ...SHOULDERS.map(([from, to]): Strand => [[from, between(from, to, 0.5), to], [0.55, 0.55, 0.55]]),
  [[[-7.4, 6.3, 4.8], [-8, 6.4, 6.6]], [0.75, 0.55]], [[[7.7, 7.9, 4.6], [8, 8.1, 6.1]], [0.75, 0.55]],
  ...[...FINGERS[-1], ...FINGERS[1]].map((places): Strand => [places.slice(0, -1), places.slice(1).map(() => 0.3)]),
];

/* ---- her colors ---- */

const [MOLTEN, EMBER] = [0xff8c08, 0xe02c50].map((color) => new Color(color));
/** How far a place is outside of a strand */
function outside(x: number, y: number, z: number, [points, radii]: Strand): number {
  let least = Infinity;
  for (let index = 0; index < points.length - 1; index++) {
    const [[ax, ay, az], [bx, by, bz]] = [points[index], points[index + 1]];
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    const part = limit(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
    least = Math.min(least, Math.hypot(x - ax - dx * part, y - ay - dy * part, z - az - dz * part) - radii[index] - (radii[index + 1] - radii[index]) * part);
  }
  return least;
}
const paintStone = crusted(CRATERS, ({ x, y, z, up }, color, patch, grain) => {
  color.lerp(BROWN, rise(5, 1, y) * 0.4);
  /* the thorny side is darker, and the sulfur lies on top of the springs and of the pod */
  color.lerp(BROWN, rise(-2.6, -4.4, x) * rise(10, 11, y) * 0.6);
  color.lerp(SULFUR, Math.max(rise(15.6, 17.6, y + grain), rise(0.45, 0.95, up) * rise(12, 14, y) * 0.8, rise(0.52, 0.66, patch) * rise(4.5, 6, x) * rise(5, 6.5, y) * rise(-5, -3, z) * 0.8));
});
function paintBody(skin: Skin, color: Color): void {
  paintStone(skin, color);
  if ([...LAVA, ...ARM_LAVA].some((strand) => outside(skin.x, skin.y, skin.z, strand) < 0.07)) color.copy(MOLTEN).lerp(EMBER, rise(0.56, 0.68, grainAt(skin)[1]) * 0.8).multiplyScalar(1.5);
}

/* ---- her skin ---- */

/** Which limb holds the skin where, see TitanPlan */
const HOLDS: Hold[] = [
  { limb: 0, from: [0.4, 4.2, 0.2], to: [0.4, 6.1, 0], thick: 1.5, start: 0 },
  ...Object.values(LEGS).flatMap(([hip, bend, knee, top, tip], leg): Hold[] => [
    { limb: 1 + leg * 2, from: between(hip, bend, 0.15), to: bend, thick: 1.1, start: 0 }, { limb: 1 + leg * 2, from: bend, to: knee, thick: 1.1, start: 0 },
    { limb: 2 + leg * 2, from: between(knee, between(top, tip, 0.35), 0.5), to: between(top, tip, 0.35), thick: 1.1, start: 0 }, { limb: 2 + leg * 2, from: top, to: tip, thick: 1.5, start: 0 },
  ]),
  { limb: 9, from: [0.2, 7.9, 0.4], to: [-0.5, 11, 0.3], thick: 2, start: 0 }, { limb: 9, from: [-0.8, 11.3, -1.6], to: [-1.1, 17, -2], thick: 2.9, start: 0 }, { limb: 9, from: [2.4, 12.3, -1], to: [2.6, 15.5, -1], thick: 1.9, start: 0 },
  { limb: 9, from: [-3.9, 12.3, -2.4], to: [-4, 12, 2], thick: 1.9, start: 0 }, { limb: 9, from: [-3, 13, 1.4], to: [0.8, 13.4, 2.2], thick: 1.2, start: 0 },
  { limb: 10, from: onHead([[0, 0, -0.9]])[0], to: onHead([[0, -0.2, 1.7]])[0], thick: 1, start: 0 }, { limb: 10, from: onHead([[0, -1.4, 0.1]])[0], to: onHead([[0, -1.55, 0.9]])[0], thick: 0.5, start: 0 },
  ...SHOULDERS.map(([from, to], index): Hold => ({ limb: 11 + index * 2, from: between(from, to, 0.2), to: between(from, to, 0.85), thick: 0.85, start: 0 })),
  { limb: 12, from: [-6.3, 7.7, -1.1], to: [-7.4, 6.3, 4.8], thick: 1.8, start: 0 }, { limb: 12, from: [-7.6, 6.4, 5.4], to: [-9, 7, 8.8], thick: 1, start: 0 },
  { limb: 14, from: [5.4, 8.4, -1], to: [9.5, 7.9, 5], thick: 2.4, start: 0 }, { limb: 14, from: [7.8, 8, 4.8], to: [8.6, 8.8, 8.4], thick: 1, start: 0 },
];

function kneaded(strands: Strand[], balls: [Point, number][], holds: Hold[]): BufferGeometry {
  const clay = new Clay(0.16, 0.045);
  for (const [points, radii] of strands) clay.strand(points, radii);
  for (const [place, radius] of balls) clay.ball(place, radius);
  for (const crater of CRATERS) clay.cut(...holeOf(crater));
  /* the sockets of the eyes */
  for (const side of [1, -1]) clay.cut(onHead([[side * 0.3, 0.02, 1.5], [side * 0.72, 0.16, 1.15]]), [0.12, 0.17]);
  return hung(clay.build(paintBody), holds).scale(METER, METER, METER);
}
let skin: BufferGeometry[] | undefined;
/** Kneaded only once. The arms are on their own, as her left hand would grow together with the foot next to it. */
const crust = () => skin ??= [
  kneaded([...TRUNK, ...SKULL, ...FEET, ...LAVA], [...LEG_STONES, ...BULGES, ...RIM], HOLDS.filter(({ limb = 0 }) => limb < 11)),
  kneaded([...ARMS, ...KNUCKLES, ...ARM_LAVA], [], HOLDS.filter(({ limb = 0 }) => limb >= 11)),
];

const claws = (side: -1 | 1) => FINGERS[side].map((places) => tinted(tube([places.at(-2)!, between(places.at(-2)!, places.at(-1)!, 0.5), places.at(-1)!], [0.42, 0.34, 0.03], 8), () => [0, [[0, 0x6d4a34]]]));

/* ---- what she does ---- */

const { stomp, heave, heaveEnd, breathe, breatheEnd, aim, aimEnd } = TITAN_MOVES;
const { crouch, hang, land, dive, climb } = URA_MOVES;
const [DIVE, RETURN] = [74961, 74759];
/** The times are those of the log, where they are the same in every cast. */
const ACTS = new Map<number, Key[]>([
  /* Slam: the hits are at 1.9, 2.9 and 5 s. */
  [74965, stomp],
  /* Propel lands at 3.6 s, and Create Titanspawn Geyser at 3.2 s. */
  [74669, inTurn([0, crouch], [1.67, hang], [2.2, hang], [2.84, land])], [75077, inTurn([0, crouch], [1.67, hang], [2.48, land])],
  [DIVE, dive], [RETURN, climb],
  /* Steam Prison: the rings appear as the arms go up, at 3.4 s. */
  [74932, inTurn([0, heave], [6.19, heaveEnd])],
  /* Pressure Blast: the bubbles burst as it is over, at 5 s. */
  [75022, inTurn([0, breathe], [4.11, breatheEnd])],
  /* Geysers that open near players. That she aims with the pod is not certain: another movement is as long. */
  ...[74640, 74811].map((skill): [number, Key[]] => [skill, inTurn([0, aim], [3.72, aimEnd])]),
]);

/** A titan of crusted round stones like those around hot springs, with the springs themselves on her back and on her left arm */
export function ura(scale: number): Sculpture {
  const surfaces = { horn: painted({ roughness: 0.65 }, { depth: 0.8 }), eyes: glowing(0xff5a12, 1.6) };
  return titanBody<keyof typeof surfaces>({
    height: 19.3,
    skin: { surface: crustSurface(), shapes: crust() },
    surfaces,
    pieces: {
      head: { horn: thorns(CROWN.map(([from, to, thick]) => { const [start, end] = onHead([from, to]); return [start, end, thick]; })), eyes: onHead([[0.5, 0.05, 1.12], [-0.5, 0.05, 1.12]]).map((place) => ball(0.07, 2).translate(...place)) },
      chest: { horn: thorns(SHOULDER_THORNS) },
      rightLower: { horn: [...thorns(FOREARM_THORNS), ...claws(-1)] },
      leftLower: { horn: claws(1) },
    },
    acts: ACTS,
    below: new Set([DIVE, RETURN]),
    looksUp: 1,
  }, scale);
}

/** Along the length of a bloodstone shard: the place, and half of its height and depth there, in meters */
const CRYSTAL: [x: number, height: number, depth: number][] = [[-1.2, 0, 0], [-0.98, 0.25, 0.2], [-0.45, 0.4, 0.31], [0.4, 0.37, 0.29], [0.92, 0.25, 0.2], [1.22, 0, 0]];
const SIDES = 6;

/** The corners around each of those places, a bit uneven like a broken stone. At the tips they are all the same. */
function crystalCorners(): Point[][] {
  const random = createRandom(38);
  return CRYSTAL.map(([x, height, depth]) => Array.from({ length: SIDES }, (_, side): Point => {
    const angle = (side / SIDES) * Math.PI * 2;
    const [shift, reach] = [(random() - 0.5) * 0.22, 0.88 + random() * 0.24];
    return height === 0 ? [x, 0, 0] : [x + shift, Math.cos(angle) * height * reach, Math.sin(angle) * depth * reach];
  }));
}

/** Flat faces between the corners */
function facets(corners: Point[][]): BufferGeometry {
  const positions: number[] = [];
  const triangle = (...points: Point[]) => {
    if (new Set(points.map(String)).size === 3) positions.push(...points.flat());
  };
  for (let ring = 0; ring + 1 < corners.length; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const next = (side + 1) % SIDES;
      const [a, b, c, d] = [corners[ring][side], corners[ring][next], corners[ring + 1][next], corners[ring + 1][side]];
      triangle(a, b, c);
      triangle(a, c, d);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A line along each edge of the faces */
function edgesOf(corners: Point[][]): BufferGeometry[] {
  const line = (from: Point, to: Point) => tube([from, to], [0.005, 0.005], 4);
  return corners.slice(1).flatMap((ring, index) => ring.flatMap((corner, side) => [
    line(corners[index][side], corner),
    ...(index + 2 < corners.length ? [line(corner, ring[(side + 1) % SIDES])] : []),
  ]));
}

/** Thin red threads that arc over the crystal */
const threadsOf = (count: number, first: number): BufferGeometry[] =>
  Array.from({ length: count }, (_, index) => {
    const x = -0.75 + (first + index) * 0.36;
    return tube([[x - 0.34, -0.3, 0.36], [x - 0.08, 0.46, 0.42], [x + 0.18, 0.66, -0.04], [x + 0.46, 0.22, -0.5]], [0.002, 0.008, 0.006, 0.001], 5).rotateX(((index % 3) - 1) * 0.45);
  });
const swaying = (speed: number): Motion => (part, { time }) => {
  part.rotation.x = Math.sin(time * speed) * 0.3;
};

/** A bloodstone shard at Ura: a long crystal of red magic that lies on the ground where it was dropped, after the picture of the wiki */
export function bloodstoneShard(scale: number): Sculpture {
  const shell = smooth(0xe01828, { opacity: 0.36, emissive: 0xa0000c, emissiveIntensity: 0.55, roughness: 0.2, depthWrite: false });
  const core = burning(0xd00200, 0x580006, 0.8, 0.6);
  const [edges, streak, thread] = [glowing(0xff2c40, 1.1), glowing(0xff1c10, 1.5), glowing(0xf00018, 1.5)];
  const corners = crystalCorners();
  return new Sculpture({
    height: 0.95,
    limbs: [{
      /* its lower faces are on the ground */
      at: [0, 0.37, 0],
      shapes: [
        [core, facets(corners).scale(0.84, 0.66, 0.66)],
        [streak, tube([[-0.82, -0.06, 0.05], [-0.1, -0.12, -0.03], [0.82, -0.05, 0.02]], [0.012, 0.07, 0.012], 6)],
        [shell, facets(corners)],
        [edges, ...edgesOf(corners)],
      ],
      limbs: [
        { motion: swaying(1.3), shapes: [[thread, ...threadsOf(3, 0)]] },
        { motion: swaying(-0.9), shapes: [[thread, ...threadsOf(2, 3)]] },
      ],
    }],
  }, scale);
}
