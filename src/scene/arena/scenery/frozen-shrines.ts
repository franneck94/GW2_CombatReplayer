/* What stands in the cave at the end of Kinfall: pillars with eight sides, shrines in front of the rock, and roots from the ceiling */
import { Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Material, type Texture } from "three";
import { box, crag, join, joinMapped, plate, ring, rod, sheet, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Floor } from "../heights.ts";
import { FALLEN, HANGING_ROOTS, MOUNDS, PASSAGE, PILLARS, RUBBLE, SHRINES } from "../kinfall-hall.ts";
import { scatter } from "../props.ts";
import { createRandom } from "../random.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { carvedMaterial, FIELD } from "./knotwork.ts";
import { mistMaterial } from "./mist.ts";
import { clearView, facingCenter, placed, repeat, still, UP } from "./tools.ts";

const STONE = 0x5a544e;
const ROCK = 0x5e5c5c;
const SNOW = 0xa9bccd;
const ROOT = 0x443d33;
const MOSS = 0x3d3f22;
/** From dark to light */
const MIST: [number, number] = [0x173450, 0x4c7d9e];
/** The mist inside of a shrine in inches */
const PANE = { width: 340, height: 480 };
/** Of a heap of rubble with the size 1, in meters */
const HEAP = { radius: 2.4, height: 1.85 };

/** From parts with sizes in inches, all heights above the level of the arena */
const inInches = (...parts: BufferGeometry[]) => joinMapped(...parts.map((part) => wrapped(part.scale(METERS, METERS, METERS))));

/** The same for parts of a pillar. Each of its sides is as wide as one carved field. */
const pillar = (...parts: BufferGeometry[]) => joinMapped(...parts.map((part) => {
  const geometry = inInches(part);
  const { position, normal, uv } = geometry.attributes;
  for (let corner = 0; corner < position.count; corner += 3) {
    const [x, y, z] = [0, 1, 2].map((axis) => [0, 1, 2].reduce((sum, index) => sum + normal.array[(corner + index) * 3 + axis], 0) / 3);
    if (Math.abs(y) > 0.5) continue;
    const side = Math.round(Math.atan2(x, z) / (Math.PI / 4));
    const [across, out] = [Math.sin((side * Math.PI) / 4), Math.cos((side * Math.PI) / 4)];
    for (let index = corner; index < corner + 3; index++) {
      const distance = position.getX(index) * across + position.getZ(index) * out;
      const width = distance * 2 * Math.tan(Math.PI / 8);
      uv.setXY(index, (side + 0.5 + (position.getX(index) * out - position.getZ(index) * across) / width) * FIELD, (position.getY(index) / width) * FIELD);
    }
  }
  return geometry;
}));

const octagon = (from: number, to: number, bottom: number, top = bottom) => rod(bottom, top, to - from, 8).rotateY(Math.PI / 8).translate(0, (from + to) / 2, 0);
const foot = () => [octagon(-120, 100, 199), octagon(100, 342, 235)];
const collar = () => [octagon(342, 450, 216, 205), octagon(450, 588, 179)];
const wholePillar = () => pillar(...collar(), octagon(588, 2070, 151, 144), octagon(2070, 2150, 179), octagon(2150, 2232, 205), octagon(2232, 2346, 216));

/** It ends in a slanted break. */
function brokenShaft(): BufferGeometry[] {
  const [end, shaft] = [1400, octagon(588, 1400, 147, 127)];
  const { position } = shaft.attributes;
  for (let index = 0; index < position.count; index++) if (position.getY(index) > end - 1) position.setY(index, end + position.getX(index) * 0.75 + Math.sin(position.getZ(index) / 30) * 26);
  shaft.computeVertexNormals();
  return [...collar(), shaft];
}

/** One side of a shrine: two piers with a round arch between them */
function archway(): BufferGeometry {
  const [half, opening, bottom, spring, top] = [276, 165, 516, 830, 1134];
  const arch = Array.from({ length: 13 }, (_, step): [number, number] => {
    const angle = Math.PI - (step / 12) * Math.PI;
    return [Math.cos(angle) * opening, spring + Math.sin(angle) * opening];
  });
  return plate([[-half, bottom], [-opening, bottom], ...arch, [opening, bottom], [half, bottom], [half, top], [-half, top]], 84, 5).translate(0, 0, half - 47);
}

/** The front is at +z. The tower on top stands a bit further in front, and most of them lost its upper part. */
function shrine(isWhole: boolean): Record<"base" | "tower" | "trims" | "windows", BufferGeometry> {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const [front, width] = [128, 720];
  const tower = isWhole
    ? [box(width, 600, 430).translate(0, 1590, front), box(800, 44, 490).translate(0, 1912, front), box(850, 60, 540).translate(0, 1962, front)]
    : [plate([[-360, 1290], [360, 1290], [360, 1520], [285, 1610], [190, 1570], [95, 1730], [-20, 1690], [-130, 1800], [-215, 1770], [-360, 1880]], 420, 5).translate(0, 0, front)];
  const strips = [-300, -150, 0, 150, 300].map((x, index) => {
    const height = isWhole ? 594 : 500 - index * 66;
    return box(56, height, 26).translate(x, 1296 + height / 2, front + 222);
  });
  const arch = Array.from({ length: 9 }, (_, step): [number, number] => [Math.cos((step / 8) * Math.PI) * 30, 1530 + Math.sin((step / 8) * Math.PI) * 30]);
  const windows = [-225, -75, 75, 225].map((x) => plate([[-30, 1390], [30, 1390], ...arch], 8, 1).translate(x, 0, front + 214));
  const base = inInches(
    box(630, 660, 630).translate(0, 42, 0), box(654, 120, 654).translate(0, 432, 0), box(622, 24, 622).translate(0, 504, 0),
    ...[0, 1, 2, 3].map((side) => archway().rotateY((side * Math.PI) / 2)),
    ...corners.flatMap(([x, z]) => [box(146, 30, 146).translate(x * 222, 531, z * 222), box(136, 42, 136).translate(x * 222, 711, z * 222)]),
    box(596, 40, 596).translate(0, 1070, 0), box(590, 42, 590).translate(0, 1155, 0),
    box(740, 36, 450).translate(0, 1176, front), box(780, 40, 490).translate(0, 1212, front), box(828, 66, 525).translate(0, 1262, front),
  );
  return { base, tower: inInches(...tower), trims: inInches(...strips), windows: inInches(...windows) };
}

/** The players come through a small arch inside of this one. */
const entrance = () => inInches(ring(125, 32, Math.PI).translate(0, 640, -144), ...[-125, 125].map((x) => box(58, 130, 62).translate(x, 578, -144)));

/** With the height 1, from the rock at the top to its ends */
function hangingRoot(random: () => number): BufferGeometry {
  const trunk: [number, number, number][] = [[0.06, 1.05, -0.4], [-0.05, 0.82, -0.2], [0.07, 0.55, -0.06], [-0.03, 0.28, 0.02], [0.05, 0, 0]];
  const arms = Array.from({ length: 9 }, (_, index) => {
    const [x, y, z] = trunk[1 + (index % 3)];
    const [side, length] = [(random() - 0.5) * 0.3, (0.16 + random() * 0.24) * (index % 3 === 2 ? 0.7 : 1)];
    const bend = (random() - 0.5) * 0.08;
    return tube([[x, y, z], [x + side * 0.35, y - length * 0.45, z + 0.04], [x + side * 0.6 + bend, y - length * 0.95, z + 0.02], [x + side, y - length * 1.4, z + random() * 0.1]], [0.026, 0.017, 0.01, 0.002], 6);
  });
  return join(tube(trunk, [0.07, 0.056, 0.044, 0.028, 0.006], 9), ...arms);
}

/** The offset is how far the arena is from its place in the game, as reports have other coordinates. */
export function buildFrozenShrines(floor: Floor, [east, north]: [number, number], center: Vector3, noise: Texture): Parts {
  const at = (x: number, y: number, up: number) => new Vector3((x + east) * METERS, (up - floor.level) * METERS, -(y + north) * METERS);
  const onGround = (x: number, y: number) => at(x, y, floor.level - floor.at(x + east, y + north));
  const clear = <Kind extends Material>(material: Kind) => clearView(material, center);
  const snow = (amount: number) => ({ contrast: 0.6, cover: { color: SNOW, amount, size: 3 } });
  const stone = clear(carvedMaterial("#3f3b36", "#5f584d", snow(0.2)));
  const pale = clear(carvedMaterial("#64594a", "#8f8068", snow(0.26)));
  const blocks = clear(brickMaterial({ tint: [33, 34, 33], spread: 0.5, joint: "#2a2119", length: [1.1, 2.4], row: 0.85, size: 9, dirt: { colors: ["#2f2419", "#54432f"], amount: 0.3 } }, snow(0.24)));
  const dark = clear(new MeshStandardMaterial({ color: 0x0c0e13, roughness: 1 }));
  const rock = clear(addRelief(new MeshStandardMaterial({ color: ROCK, roughness: 1 }), { contrast: 0.9, depth: 1.3, cover: { color: SNOW, amount: 0.34, size: 4 } }));
  const root = clear(addRelief(new MeshStandardMaterial({ color: ROOT, roughness: 0.85 }), { contrast: 1, cover: { color: MOSS, amount: 0.45, size: 2 } }));
  const random = createRandom(27);

  const pillarsOf = (broken: boolean) => PILLARS.filter(({ isBroken = false }) => isBroken === broken).map(({ x, y }) => placed(at(x, y, 0), new Quaternion()));
  const [thick, thin] = [FALLEN.from, FALLEN.to].map(([x, y, up]) => at(x, y, up));
  const along = thin.clone().sub(thick).normalize();
  const fallen = placed(thick.addScaledVector(along, -342 * METERS), new Quaternion().setFromUnitVectors(UP, along));

  const shrinesOf = (plans: typeof SHRINES) => plans.map(({ x, y, turn, lift }) => placed(at(x, y, lift), new Quaternion().setFromAxisAngle(UP, turn)));
  const { from, to, y, height } = PASSAGE;
  const mistOf = (size: [number, number]) => clear(mistMaterial(noise, ...MIST, size));
  const inMeters = (width: number, up: number): [number, number] => [width * METERS, up * METERS];
  const [paneSize, passageSize] = [inMeters(PANE.width, PANE.height), inMeters(to - from, height)];
  const pictureOf = ([width, up]: [number, number]) => (u: number, v: number): [number, number] => [u * width, v * up];
  const panes = sheet(1, 1, (u, v) => [(u - 0.5) * paneSize[0], (516 + v * PANE.height) * METERS, -190 * METERS], pictureOf(paneSize));
  const mists = [mistOf(paneSize), mistOf(passageSize)];
  const passage = sheet(24, 12, (u, v) => {
    const [across, up] = [u * 2 - 1, v * height];
    return at(from + u * (to - from), y + across ** 2 * 80, up - 20).toArray();
  }, pictureOf(passageSize));

  const heaps = RUBBLE.map(([x, y, width, depth, up]) => new Matrix4().compose(onGround(x, y), new Quaternion().setFromAxisAngle(UP, random() * 0.6), new Vector3(width / HEAP.radius, up / HEAP.height, depth / HEAP.radius).multiplyScalar(METERS)));
  /* their widest part is below the ground, as that is not level */
  const mounds = MOUNDS.map(([x, y, width, depth, up]) => new Matrix4().compose(onGround(x, y).add(new Vector3(0, -up * METERS, 0)), new Quaternion(), new Vector3(width * 1.1, up * 2, depth * 1.1).multiplyScalar(METERS)));
  const roots = HANGING_ROOTS.map(([x, y, low, high]) => {
    const place = at(x, y, low);
    return placed(place, facingCenter(Math.atan2(place.z - center.z, place.x - center.x)), (high - low) * METERS);
  });
  /* the light in the cave comes from everywhere, so what goes up to the ceiling has no shadow */
  const { object } = still(
    repeat(pillar(...foot()), pale, [...pillarsOf(false), ...pillarsOf(true)]), repeat(wholePillar(), stone, pillarsOf(false)), repeat(pillar(...brokenShaft()), stone, pillarsOf(true)), repeat(pillar(...brokenShaft()), stone, [fallen], true),
    ...[true, false].flatMap((isWhole) => {
      const [{ base, tower, trims, windows }, places] = [shrine(isWhole), shrinesOf(SHRINES.filter((plan) => (plan.isWhole ?? false) === isWhole))];
      return [repeat(base, stone, places), repeat(tower, blocks, places), repeat(trims, pale, places), repeat(windows, dark, places)];
    }),
    repeat(entrance(), stone, shrinesOf(SHRINES.filter(({ isEntrance }) => isEntrance))), repeat(panes, mists[0], shrinesOf(SHRINES)), new Mesh(passage, mists[1]),
    ...scatter("rubble", STONE, heaps, center, random), repeat(crag(2, 2, 2, 5, 15, 6), rock, mounds), repeat(hangingRoot(random), root, roots),
  );
  return { object, update: (time) => mists.forEach(({ uniforms }) => (uniforms.time.value = time / 1000)) };
}
