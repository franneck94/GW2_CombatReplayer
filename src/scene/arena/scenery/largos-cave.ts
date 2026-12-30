/* The flooded cave of the Twin Largos, at the places where it stands in the game: walls of violet rock, arches of stone high above the water, golden sea horses, black rocks with waterfalls, lanterns, and a round door on a terrace */
import { DoubleSide, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { ball, box, cone, crag, join, joinMapped, plate, ring, rod, soften, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush, coral, fronds } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { buildPours } from "../water-jets.ts";
import { wrapped } from "./bricks.ts";
import { doorDisc, lyingJug, roundFrame } from "./djinn-court.ts";
import { carvedStone, paleStone, roseDoor } from "./djinn-tiles.ts";
import { buildMassif } from "./massif.ts";
import { clearView, hideFromHigh, placed, repeat, still, UP } from "./tools.ts";

export interface LargosCave {
  kind: "largos-cave";
}

type Place = [east: number, south: number];

/** All places are in inches from here, and heights are above the water. */
const MIDDLE = [14471, 858];

/** The edges of the rocks, clockwise or not, and how high they are */
const ROCKS: { edge: Place[]; height: number; color?: number }[] = [
  /* west: spikes in the north, a low ledge with moss, and high walls in the south */
  { edge: [[-4700, -5700], [-5000, -4400], [-5150, -3000], [-4900, -2200], [-5300, -1800], [-6400, -1800], [-6400, -6600], [-5000, -6600]], height: 2700 },
  { edge: [[-5300, -1900], [-4950, -900], [-4700, 300], [-4750, 1300], [-6000, 1300], [-6000, -1900]], height: 1330, color: 0x5e5c5a },
  { edge: [[-5900, -1900], [-5700, 1200], [-6700, 1200], [-6900, -1900]], height: 4300 },
  { edge: [[-4850, 1000], [-4100, 1250], [-3950, 2200], [-4300, 2700], [-4400, 3600], [-3900, 4300], [-3600, 5300], [-3100, 6500], [-4400, 6900], [-5600, 4000], [-5900, 1000]], height: 4500 },
  /* north, on both sides of the door and behind it */
  { edge: [[-5000, -6300], [-3900, -5900], [-2400, -6700], [-1700, -7500], [1700, -7500], [2500, -6500], [3900, -6100], [5000, -5600], [6000, -5800], [5400, -8000], [-5000, -8000]], height: 4600 },
  /* east */
  { edge: [[4700, -6000], [5000, -4400], [5500, -3300], [5400, -2300], [5300, -1500], [5400, -600], [5600, 300], [6600, 300], [6500, -6000]], height: 4500 },
  { edge: [[5500, 100], [5200, 500], [4700, 1300], [4300, 1800], [3700, 2700], [3500, 3500], [4700, 3900], [5900, 3300], [6500, 100]], height: 3700 },
  /* south: a terrace with a gate */
  { edge: [[3500, 3400], [2900, 4300], [2100, 4800], [1900, 5700], [2000, 6600], [4600, 6600], [4900, 3600]], height: 2400 },
  { edge: [[-2500, 6100], [-900, 5900], [900, 5900], [2100, 6100], [2200, 7900], [-2600, 7900]], height: 1330, color: 0x6a6560 },
  { edge: [[-3700, 6300], [-2500, 7000], [-2300, 7800], [2100, 7800], [2300, 6900], [3600, 6300], [4700, 6500], [3900, 8800], [-3900, 8800]], height: 4300 },
];

const DOOR = { south: -7170, up: 2380, radius: 40 };
const TERRACE = { front: -5650, back: -7300, half: 1450, up: 1490 };
const GATE = { south: 7760, up: 2300, radius: 21 };
/** Turned around the middle of the arch */
const ARCHES: { at: Place; turn: number; foot: number; top: number }[] = [
  { at: [10, 3580], turn: 0, foot: -100, top: 6300 }, { at: [8, -4573], turn: 0.2, foot: -400, top: 7500 }, { at: [8, -4573], turn: -0.2, foot: -400, top: 7500 },
  { at: [-25, 6386], turn: 0.2, foot: 1300, top: 5800 }, { at: [-25, 6386], turn: -0.2, foot: 1300, top: 5800 },
];
const SPAN = 3800;
/** In meters above the water. From further up nobody sees the arches, as they would cover the platforms. */
const HIGH = 72;
const LANTERNS: Place[] = [[-1900, -3300], [1900, -3300], [-1900, -650], [1900, -650], [-1900, 2850], [1900, 2850]];
/** The angle is where they look to, 0 for the south. */
const SEA_HORSES: { at: Place; up: number; turn: number; size: number }[] = [{ at: [5150, -3000], up: -100, turn: -1.9, size: 1.02 }, { at: [-3250, 4450], up: -350, turn: 1.5, size: 0.86 }];
const JUG = { at: [-2900, 5150] as Place, up: 1900, turn: 2.75, size: 0.72 };
/** Black rocks with water on them: how wide they are and where the water starts, in meters */
const FALLS: { at: Place; turn: number; width: number; top: number }[] = [
  { at: [4850, 760], turn: -1.75, width: 62, top: 46 }, { at: [-3650, -5450], turn: 0.75, width: 44, top: 27 }, { at: [2500, 4450], turn: 3.75, width: 38, top: 30 }, { at: [5200, -1100], turn: -1.57, width: 26, top: 86 },
];
const BUSHES: [east: number, south: number, size: number, up: number][] = [
  [5050, -4100, 8, 300], [4900, -4500, 6, 0], [-3500, 3000, 8.5, 200], [-3300, 3500, 7, -100], [-3300, 4900, 6, 0], [3650, 3700, 7, 500], [2500, 4850, 6, 300], [3300, 3200, 4, 0], [2100, -6300, 5, 900], [-2300, -6500, 4.4, 1100], [4700, 1900, 5, 1300],
];
const CORALS: [east: number, south: number, size: number, up: number][] = [
  [4900, -1900, 4.4, 60], [5050, -700, 5, 40], [3650, 2800, 4.4, 60], [-4850, -4700, 4, 60], [-4800, -2000, 3.4, 60], [-4500, 600, 3, 30], [4500, 1650, 3.6, 40], [-3900, 2500, 3, 40], [4500, -5300, 3.6, 60], [-2900, 5600, 3, 40], [1800, 5500, 3, 60],
];
/** Rocks in the water, which are orange on top */
const BOULDERS: [east: number, south: number, size: number, up: number][] = [
  [-4050, 350, 26, 0], [-4500, -400, 18, 0], [-4600, -2500, 26, 0], [-4450, -3100, 18, 0], [4900, -2600, 26, 0], [4600, -3300, 18, 0], [4500, -5100, 20, 0], [3500, -5600, 18, 0], [-1200, -5400, 14, 0], [1500, -5350, 16, 0], [-3700, -5200, 16, 0], [4500, 200, 12, 0],
  [3300, 3500, 15, 0], [-3700, 1700, 13, 0], [-3800, 3900, 16, 0], [1700, 5200, 16, 0], [-1800, 5900, 15, 0], [4200, 2300, 14, 0],
];

/** It sits on its rolled tail and looks to +z. About 60 meters high */
function seaHorse(): BufferGeometry {
  const spine: [number, number, number][] = [[0, 7, 9], [0, 3, 8], [0, 1.6, 3], [0, 5, -3], [0, 13, -5], [0, 23, -2], [0, 32, 3], [0, 41, 3], [0, 48, -1], [0, 54, -1.5]];
  const radii = [0.8, 1.5, 2.3, 3.4, 5, 7.4, 8.2, 6.2, 4.4, 4.2];
  const ridges = Array.from({ length: 15 }, (_, index) => {
    const at = 2.4 + (index / 14) * 5.8;
    const [from, part] = [Math.floor(at), at % 1];
    const [y, z] = [1, 2].map((axis) => spine[from][axis] + (spine[from + 1][axis] - spine[from][axis]) * part);
    const lean = Math.atan2(spine[from + 1][2] - spine[from][2], spine[from + 1][1] - spine[from][1]);
    return ring(radii[from] + (radii[from + 1] - radii[from]) * part + 0.1, 0.55).rotateX(Math.PI / 2 + lean).translate(0, y, z);
  });
  return join(
    tube(spine, radii, 12), ...ridges, soften(ball(5, 2).scale(0.85, 1, 1.15).translate(0, 55.5, 0.5)),
    tube([[0, 55, 3], [0, 52.6, 9], [0, 50, 15], [0, 49.2, 17]], [3.4, 2, 1.7, 2.4], 9), ...both((side) => ball(1, 1).translate(side * 3.8, 56.8, 3)),
    ...[-0.5, 0, 0.5, 1].map((lean, index) => cone(1.3, 6 - index * 0.6, 5).rotateX(-lean).translate(0, 61.6 - index * 0.9, -lean * 5)),
    plate([[0, 0], [-6, 4], [-8, 10], [-7, 17], [0, 20]], 0.9).rotateY(-Math.PI / 2).translate(0, 18, -8), ...both((side) => plate([[0, 0], [5, 2], [6, 6], [1, 5]], 0.5).rotateY(side > 0 ? 0 : Math.PI).translate(side * 3, 47, 1)),
  );
}

/** A bowl of green glass on three chains. The origin is where they meet, 13 meters above it. */
const lanternMetal = () => join(
  turned([[1.4, -17.4], [2.4, -16.8], [5.8, -14.4], [6.6, -13.8], [6.8, -13], [6, -13], [0.2, -15.4]], 14), rod(0.5, 0.5, 2, 6).translate(0, -18, 0), ring(3.4, 0.35).rotateX(Math.PI / 2).translate(0, -4.4, 0),
  ...[0, 1, 2, 3, 4].map((index) => rod(0.22, 0.16, 13.6, 5).rotateZ(0.42).translate(3.1, -7, 0).rotateY((index / 5) * Math.PI * 2)), ...[0, 1, 2, 3, 4].map((index) => join(rod(0.9, 1.3, 0.8, 8), rod(0.35, 0.35, 1.8, 6).translate(0, 1.2, 0)).translate(7, -13.2, 0).rotateY((index / 5) * Math.PI * 2)),
  rod(0.2, 0.2, 60, 5).translate(0, 30, 0),
);
const lanternGlass = () => turned([[5.4, -13.1], [4, -12.2], [0.1, -11.6]], 14);

/** A half of an arch, from its foot to the top */
function archSide(side: number, foot: number, top: number): BufferGeometry {
  const line: [number, number][] = [[1, 0], [0.985, 0.2], [0.93, 0.4], [0.82, 0.6], [0.62, 0.78], [0.34, 0.92], [0, 1.02]];
  const points = line.map(([out, up]): [number, number, number] => [side * out * SPAN * METERS, (foot + (top - foot) * up) * METERS, 0]);
  return tube(points, points.map((_, index) => 7.4 - index * 0.5), 4).scale(1, 1, 0.8);
}

/** Behind the water: two steps of black rock, one meter wide in all */
function fallRocks(width: number, top: number): BufferGeometry {
  const rock = (wide: number, high: number, x: number, y: number, z: number, seed: number) => crag(wide, high, 14, seed, 9, 4).translate(x, y, z);
  const step = top * 0.62;
  return join(
    ...[-0.36, -0.12, 0.12, 0.36].map((x, index) => rock(width * 0.32, step * 1.25, x * width, step * 0.42, 0, 30 + index)), ...[-0.24, 0, 0.24].map((x, index) => rock(width * 0.3, top * 0.62, x * width, top * 0.78, -5, 40 + index)),
    ...both((side) => rock(width * 0.22, step * 0.6, side * width * 0.5, step * 0.2, 4, 50 + side)),
  );
}

export function buildLargosCave(_: LargosCave, site: Site, detail: Texture): Parts {
  const random = createRandom(1470);
  const water = site.surface;
  const at = ([east, south]: Place, up = 0) => new Vector3((MIDDLE[0] + east) * METERS, water + up * METERS, (south - MIDDLE[1]) * METERS);
  const turn = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);
  const seen = (color: number, extra = {}, relief = {}) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95, ...extra }), { contrast: 0.9, depth: 1, ...relief }), site.view);

  const crest = createCloudNoise(1471, 9, 4);
  const lift = (site.surface - site.floor) / METERS;
  const walls = buildMassif({
    kind: "massif", color: 0x575268, moss: 0x9a6430, shade: 0x5b4a38, earth: 0x7a5434, slope: 0.42,
    rocks: ROCKS.map(({ edge, height, color }) => ({
      color, outline: edge.map(([east, south]) => [MIDDLE[0] + east, MIDDLE[1] - south]),
      /* only the high ones have peaks */
      height: (x, y) => lift + height + (height > 2000 ? (crest(x / 4200 + 0.5, y / 4200 + 0.5) - 0.42) * height * 1.1 : 0),
    })),
  }, site);

  const arches = new Mesh(join(...ARCHES.map(({ at: place, turn: angle, foot, top }) => join(...both((side) => archSide(side, foot, top))).rotateY(angle).translate(...at(place).toArray()))), hideFromHigh(seen(0x6e6a84), water + HIGH));

  /* the door in the north, on its terrace */
  const doorAt = placed(at([-5, DOOR.south], DOOR.up), turn(0));
  const [carved, pale] = [clearView(carvedStone("#8f8c98", "#4c4a56"), site.view), clearView(paleStone("#8a8794"), site.view)];
  const depth = (TERRACE.front - TERRACE.back) * METERS;
  const wide = TERRACE.half * 2 * METERS;
  const terrace = joinMapped(wrapped(box(wide, 3.4, depth)), wrapped(box(wide + 2.4, 1.2, depth + 1.6).translate(0, 1.8, 0)), wrapped(box(wide * 0.3, 1.6, 6).translate(0, 3, -depth * 0.2)));
  const terraceRock = Array.from({ length: 17 }, (_, index) => placed(at([((index / 16) * 2 - 1) * TERRACE.half * 0.95, TERRACE.front - 250 - random() * 200], TERRACE.up * 0.36), turn(random() * 6), 15 + random() * 5, TERRACE.up * METERS * (1.05 + random() * 0.12)));

  /* the dark gate in the south */
  const gateAt = placed(at([-20, GATE.south], GATE.up), turn(Math.PI));
  const bowls = both((side) => placed(at([side * 1300, 6350], 1340), turn(0), 1));

  const falls = FALLS.map((fall) => ({ ...fall, matrix: placed(at(fall.at), turn(fall.turn)) }));
  const streams = buildStream("water", 0x7f9cff, falls.flatMap(({ width, top, matrix }) => {
    const step = top * 0.62;
    return [-0.24, 0.2].flatMap((x) => [[0.2, step - 2, top * 0.56, 2.6], [0.3, -1, step + 1, 8.6]].map(([share, bottom, high, ahead], index) => matrix.clone().multiply(new Matrix4().makeTranslation((x + index * 0.02) * width, bottom, ahead).scale(new Vector3(share * width, high, 1)))));
  }), detail);
  const jugAt = placed(at(JUG.at, JUG.up), turn(JUG.turn), JUG.size);
  const drop = JUG.up * METERS / JUG.size;
  const pour = buildPours([[0, -6, 15], [0.2, -10, 21], [0.6, -24, 25], [1, -drop * 0.7, 27], [1, -drop - 4, 27.6]], [2.4, 3.4, 3.6, 3.8, 4.2], [jugAt], [placed(at(JUG.at, 8).add(new Vector3(Math.sin(JUG.turn), 0, Math.cos(JUG.turn)).multiplyScalar(27 * JUG.size)), turn(0), 11)], detail, 0x4a68b8);

  const leaves = (color: number) => clearView(new MeshStandardMaterial({ color, roughness: 0.85, vertexColors: true, side: DoubleSide }), site.view);
  const plants = (list: typeof BUSHES) => list.map(([east, south, size, up]) => placed(at([east, south], up), turn(random() * 6), size));
  const bushes = plants(BUSHES);
  const berries = bushes.flatMap((matrix) => Array.from({ length: 46 }, () => matrix.clone().multiply(new Matrix4().makeTranslation((random() - 0.5) * 3.2, 0.3 + random() * 1.3, (random() - 0.5) * 3.2).scale(new Vector3(0.07, 0.07, 0.07)))));
  const [stalks, bulbs] = coral(random);
  const ferns = [...BUSHES.map(([east, south, size, up]) => placed(at([east + 500 * (random() - 0.5), south + 500 * (random() - 0.5)], up + 60), turn(random() * 6), size * 0.7)), ...Array.from({ length: 9 }, (_, index) => placed(at([-5150 + random() * 300, -1500 + index * 300], 1340), turn(random() * 6), 2.6 + random() * 1.6))];
  const boulders = BOULDERS.map(([east, south, size, up]) => placed(at([east, south], up), turn(random() * 6), size, size * (0.75 + random() * 0.5)));

  /* rocks that stick out of the walls, larger ones further down */
  const knobs = ROCKS.filter(({ height }) => height > 2000).flatMap(({ edge, height }) => edge.flatMap((from, index) => {
    const to = edge[(index + 1) % edge.length];
    const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 380);
    return Array.from({ length: count }, (_, step) => {
      const part = (step + random()) / count;
      const up = random() ** 1.6 * height * 0.62;
      const size = (13 + random() ** 2 * 20) * (1.1 - (up / height) * 0.5);
      return { place: [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part] as Place, up, size };
    });
  })).filter(({ place: [east, south] }) => Math.abs(east) < 5700 && south < 6700 && (south > -6900 || Math.abs(east) > 2600) && ![...FALLS.map((fall) => fall.at), ...SEA_HORSES.map((horse) => horse.at)].some(([x, y]) => Math.hypot(x - east, y - south) < 1250));
  const knobPlaces = knobs.map(({ place, up, size }) => placed(at(place, up), turn(random() * 6).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (random() - 0.5) * 0.4)), size, size * (1.1 + random() * 1.1)));

  const metal = (color: number, extra = {}) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5, ...extra }), { contrast: 0.8, depth: 0.6 }), site.view);
  const lanterns = LANTERNS.map((place) => placed(at(place, 3050), turn(random() * 6), 0.95));
  const { object } = still(
    walls.object, arches,
    repeat(doorDisc(DOOR.radius), clearView(roseDoor(), site.view), [doorAt]), repeat(roundFrame(DOOR.radius + 3.6, DOOR.radius - 0.6, 3), carved, [doorAt]), new Mesh(terrace.translate(...at([0, (TERRACE.front + TERRACE.back) / 2], TERRACE.up).toArray()), pale),
    repeat(soften(crag(1, 1, 1, 77, 11, 4)), seen(0x625e74, {}, { cover: { color: 0xb06c24, amount: 0.25, size: 6 } }), terraceRock),
    repeat(doorDisc(GATE.radius), seen(0x0c0e16), [gateAt]), repeat(roundFrame(GATE.radius + 4, GATE.radius - 1, 4), metal(0x8a5a22), [gateAt]), repeat(roundFrame(GATE.radius + 10, GATE.radius + 3, 7), seen(0x1c2230), [gateAt]),
    repeat(turned([[1.2, 0], [2, 0.6], [1.2, 3], [2.4, 4.6], [6, 6.6], [6.6, 7.4], [0.1, 6.6]], 16), metal(0xb07a2c), bowls),
    repeat(seaHorse(), metal(0xb8742a), SEA_HORSES.map(({ at: place, up, turn: angle, size }) => placed(at(place, up), turn(angle), size))),
    ...falls.map(({ width, top, matrix }) => repeat(fallRocks(width, top), seen(0x20222e, {}, { grain: [1, 0.5, 1] }), [matrix])), streams.mesh,
    repeat(lyingJug(), seen(0x8d8b90, { side: DoubleSide }), [jugAt]), pour.object,
    repeat(lanternMetal(), metal(0x3a4a32, { side: DoubleSide }), lanterns), repeat(lanternGlass(), clearView(new MeshStandardMaterial({ color: 0x1f8a52, emissive: 0x2bd07a, emissiveIntensity: 0.35, side: DoubleSide }), site.view), lanterns),
    repeat(bush(random, 34, 0.5), leaves(0x5f5636), bushes), repeat(ball(1, 1), clearView(new MeshStandardMaterial({ color: 0xa8202a, roughness: 0.5 }), site.view), berries), repeat(fronds(random, 15, 1.7), leaves(0x4c6a38), ferns),
    ...[0, 1, 2].map((variant) => repeat(soften(crag(1, 1, 1, 90 + variant, 9 + variant * 2, 4)), seen(0x5d586c, {}, { contrast: 1.1, depth: 1.4, cover: { color: 0xa8682e, amount: 0.34, size: 7 } }), knobPlaces.filter((_, index) => index % 3 === variant))),
    repeat(stalks, seen(0x24484c), plants(CORALS)), repeat(bulbs, clearView(new MeshStandardMaterial({ color: 0x2f7ad8, emissive: 0x1c5cc8, emissiveIntensity: 0.7, roughness: 0.4 }), site.view), plants(CORALS)),
    repeat(soften(crag(1, 1, 1, 78, 13, 4)), seen(0x6a5468, {}, { cover: { color: 0xc06a2c, amount: 0.5, size: 5 } }), boulders),
  );
  return {
    object,
    update: (time) => {
      streams.update(time / 1000);
      pour.update(time / 1000);
    },
  };
}
