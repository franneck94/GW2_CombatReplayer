/*
 * The Icebrood Construct: a giant of ice that comes out of the ground up to its hips and carries rocks on its shoulders and its back.
 * It leans on one hand, the other arm ends in a huge block of shining ice. After docs/bosses/real_boss_models/ice_brut_construct.png.
 */
import type { BufferGeometry } from "three";
import { ball, box, crag, type Gradient } from "../../figure/geometry.ts";
import { addAura, burning, cracked, glowing, painted, rough } from "../creature.ts";
import { around, nodding, Sculpture, striking } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { column, faceted, spike, stone } from "./crystals.ts";
import { jointed, vein, type Pieces } from "./traced.ts";

type Surface = "ice" | "deep" | "rock" | "block" | "light" | "dark" | "eye";

/** Rock that turns into ice at its tip, and ice alone */
const ROCK_TO_ICE: Gradient = [[0, 0x8b7a80], [0.42, 0x8f8098], [0.62, 0x5a54b8], [1, 0x2f22c8]];
const ICE: Gradient = [[0, 0x9fc0ee], [0.4, 0x5b86e0], [0.75, 0x2c34d0], [1, 0x2418b0]];
const ROCK: Gradient = [[-1, 0x4a4250], [0, 0x84747c], [1, 0xb3a2a8]];

/** Lighter where it looks up, like frost on it */
const boulder = (size: Point, at: Point, seed: number, sides = 8, lean = 0) => stone(size, at, seed, (_x, y) => [y, ROCK], { sides, lean });
const icicle = (from: Point, to: Point, radius: number, colors = ROCK_TO_ICE) => spike(from, to, radius, colors, 5);

function torso(): Pieces<Surface> {
  const plates = ([
    [[0.56, 0.5, 0.4], [0, 2.02, -0.28]], [[0.5, 0.44, 0.36], [-0.36, 1.96, -0.26]], [[0.5, 0.46, 0.38], [0.36, 1.96, -0.26]],
    [[0.62, 0.5, 0.36], [0.02, 1.64, -0.5]], [[0.42, 0.44, 0.32], [-0.46, 1.58, -0.42]], [[0.42, 0.42, 0.32], [0.48, 1.58, -0.42]],
    [[0.5, 0.46, 0.32], [-0.02, 1.24, -0.52]], [[0.36, 0.38, 0.26], [0.32, 1.2, -0.44]], [[0.34, 0.36, 0.26], [-0.34, 1.18, -0.44]],
    [[0.42, 0.42, 0.28], [0.02, 0.84, -0.42]], [[0.32, 0.38, 0.24], [0, 0.48, -0.36]], [[0.24, 0.34, 0.2], [0.02, 0.16, -0.34]],
  ] as [Point, Point][]).map(([size, at], index) => boulder(size, at, 1400 + index, 7, (index % 3 - 1) * 0.3));
  return {
    ice: [
      column([[0, -0.12, 0], [0, 0.32, 0.04], [0, 0.8, 0.1], [0, 1.3, 0.12], [0, 1.74, 0.04], [0, 2.02, -0.08]], [[0.34, 0.3], [0.38, 0.34], [0.58, 0.44], [0.82, 0.56], [0.78, 0.5], [0.36, 0.3]], 1420, { sides: 9, uneven: 0.12 }),
      /* the ice around the shoulders */
      column([[-0.5, 1.62, 0.08], [-0.92, 1.72, 0.06], [-1.08, 1.6, 0.06]], [0.3, 0.33, 0.16], 1421), column([[0.5, 1.6, 0.08], [0.94, 1.64, 0.06], [1.1, 1.5, 0.08]], [0.3, 0.34, 0.18], 1422),
    ],
    deep: [
      /* the belly breaks off in points above the ground */
      column([[0.1, 1.24, 0.5], [0, 0.86, 0.6], [-0.12, 0.5, 0.62], [-0.22, 0.26, 0.66]], [[0.42, 0.2], [0.34, 0.2], [0.16, 0.12], 0.01], 1423, { sides: 6 }),
      column([[-0.36, 1.16, 0.4], [-0.34, 0.8, 0.46], [-0.26, 0.5, 0.48]], [[0.24, 0.16], [0.17, 0.13], 0.01], 1424, { sides: 5 }),
    ],
    rock: [
      ...plates,
      ...([[[0, 2.2, -0.26], [0.02, 2.66, -0.36], 0.17], [[-0.36, 2.1, -0.3], [-0.46, 2.46, -0.42], 0.14], [[0.38, 2.1, -0.3], [0.5, 2.44, -0.42], 0.14], [[0.02, 1.76, -0.62], [0.04, 2.06, -0.9], 0.13], [[-0.02, 1.3, -0.62], [-0.02, 1.56, -0.86], 0.11], [[0.02, 0.88, -0.52], [0.02, 1.1, -0.74], 0.09]] as [Point, Point, number][]).map(([from, to, radius]) => icicle(from, to, radius)),
      /* the right shoulder with its tall point */
      boulder([0.78, 0.66, 0.74], [-0.8, 1.94, 0.02], 1430), boulder([0.44, 0.4, 0.4], [-0.5, 1.82, 0.36], 1431), icicle([-0.82, 1.98, 0], [-0.98, 2.86, -0.04], 0.33), icicle([-1.06, 1.86, 0.04], [-1.2, 2.36, 0.02], 0.15), icicle([-1.08, 1.7, 0.1], [-1.36, 2.02, 0.1], 0.1),
      /* and the flat one on the other side */
      boulder([0.92, 0.62, 0.86], [0.88, 1.88, 0.06], 1432, 8, -0.25), boulder([0.46, 0.42, 0.4], [0.62, 2.04, -0.04], 1433), icicle([0.74, 2.04, 0], [0.76, 2.46, -0.04], 0.16), icicle([1.02, 1.98, -0.02], [1.2, 2.34, -0.04], 0.15), icicle([1.2, 1.84, 0.1], [1.62, 1.92, 0.12], 0.08),
    ],
    light: [
      /* the light that branches through its chest */
      ...([[[-0.62, 1.62, 0.44], [-0.4, 1.46, 0.62], [-0.16, 1.2, 0.68], [-0.1, 0.9, 0.7]], [[-0.3, 1.72, 0.52], [-0.36, 1.4, 0.64], [-0.42, 1.1, 0.56], [-0.3, 0.8, 0.52]], [[-0.4, 1.46, 0.62], [-0.62, 1.3, 0.48], [-0.6, 1.04, 0.42]], [[-0.16, 1.2, 0.68], [0.12, 1.06, 0.7], [0.24, 0.84, 0.64]], [[0.3, 1.6, 0.5], [0.44, 1.34, 0.56], [0.36, 1.1, 0.58]]] as Point[][])
        .map((points, index) => vein(points, points.map(() => 0.03), 0, 1440 + index, 0.013)),
    ],
  };
}

function head(): Pieces<Surface> {
  const [x, y, z] = [0.12, 1.6, 0.74];
  return {
    deep: [crag(0.4, 0.46, 0.44, 1460, 10, 4).translate(x, y + 0.02, z - 0.06), column([[x, y - 0.06, z + 0.1], [x + 0.01, y - 0.2, z + 0.16], [x + 0.02, y - 0.34, z + 0.14]], [[0.13, 0.1], [0.1, 0.09], [0.04, 0.05]], 1461, { sides: 6 }), column([[x, y - 0.24, z - 0.04], [x, y - 0.36, z + 0.05], [x, y - 0.42, z + 0.12]], [[0.12, 0.07], [0.1, 0.05], 0.02], 1462, { sides: 6 })],
    /* its forehead shines, with a blade of ice at both sides */
    block: [crag(0.32, 0.42, 0.28, 1463, 9, 3).rotateX(-0.3).translate(x - 0.02, y + 0.2, z + 0.04)],
    dark: [-1, 1].map((side) => ball(0.055, 1).translate(x + side * 0.085, y - 0.03, z + 0.15)),
    eye: [-1, 1].map((side) => ball(0.017, 1).translate(x + side * 0.085, y - 0.03, z + 0.2)),
    rock: [
      spike([x + 0.1, y + 0.26, z - 0.18], [x + 0.62, y + 1.52, z - 0.3], 0.24, ICE, 6), spike([x + 0.16, y + 0.18, z - 0.14], [x + 0.42, y + 0.66, z - 0.12], 0.13, ICE), spike([x - 0.16, y + 0.2, z - 0.12], [x - 0.34, y + 0.62, z - 0.2], 0.11, ICE),
      ...[-1, 1].map((side) => spike([x + side * 0.18, y + 0.06, z - 0.04], [x + side * 0.27, y + 0.32, z - 0.02], 0.055, ICE)),
    ],
  };
}

/** The right arm, which it leans on */
function hand(): Pieces<Surface> {
  const fingers = [-0.95, -0.4, 0.1, 0.62].map((turn, index) => {
    const [x, z] = [-Math.cos(turn + 0.75), Math.sin(turn + 0.75)];
    const from: Point = [-1.54 + x * 0.1, 0.2, 0.76 + z * 0.1];
    const knuckle: Point = [from[0] + x * 0.2, 0.22, from[2] + z * 0.2];
    return { ice: column([from, knuckle, [knuckle[0] + x * 0.14, 0.13, knuckle[2] + z * 0.14]], [0.085, 0.08, 0.055], 1470 + index, { sides: 5 }), claw: spike([knuckle[0] + x * 0.12, 0.14, knuckle[2] + z * 0.12], [knuckle[0] + x * 0.38, 0.01, knuckle[2] + z * 0.38], 0.06, ICE) };
  });
  return {
    ice: [column([[-0.94, 1.62, 0.1], [-1.2, 1.4, 0.24], [-1.42, 1.24, 0.38]], [0.25, 0.16, 0.17], 1480), column([[-1.44, 1.32, 0.38], [-1.52, 0.98, 0.5], [-1.5, 0.6, 0.62], [-1.48, 0.28, 0.7]], [0.16, 0.22, 0.19, 0.12], 1481), crag(0.36, 0.22, 0.38, 1482, 10, 3).translate(-1.52, 0.18, 0.74), ...fingers.map((finger) => finger.ice)],
    rock: [
      boulder([0.26, 0.5, 0.24], [-1.5, 0.72, 0.68], 1483), boulder([0.2, 0.3, 0.2], [-1.6, 1.04, 0.56], 1484),
      spike([-1.48, 1.28, 0.34], [-1.72, 1.68, 0.24], 0.13, ICE), spike([-1.62, 1.06, 0.46], [-1.88, 1.3, 0.38], 0.09, ICE), spike([-1.64, 0.82, 0.54], [-1.84, 0.98, 0.46], 0.07, ICE), ...fingers.map((finger) => finger.claw),
    ],
    light: [vein([[-1.02, 1.6, 0.34], [-1.24, 1.4, 0.4], [-1.44, 1.2, 0.56], [-1.44, 0.9, 0.68]], [0.02, 0.02, 0.02, 0.02], 0, 1485, 0.014)],
  };
}

/** The left arm with the block of ice */
function club(): Pieces<Surface> {
  const [x, y, z] = [1.6, 0.46, 0.94];
  const tops: [number, number][] = [[-0.55, 0.42], [-0.6, 0], [-0.46, -0.42], [-0.16, 0.5], [-0.12, 0.08], [-0.02, -0.44], [0.28, 0.42], [0.34, -0.02], [0.52, -0.38], [0.62, 0.3], [0.1, 0.28], [-0.32, 0.24]];
  const block = column([[x - 0.06, y - 0.5, z], [x, y - 0.26, z], [x, y + 0.2, z], [x + 0.02, y + 0.42, z - 0.02]], [[0.66, 0.6], [0.74, 0.68], [0.7, 0.64], [0.52, 0.46]], 1490, { sides: 6, uneven: 0.07 });
  return {
    ice: [column([[0.94, 1.56, 0.12], [1.12, 1.18, 0.34], [1.3, 0.84, 0.58], [1.42, 0.66, 0.74]], [0.27, 0.25, 0.22, 0.24], 1491, { sides: 6, uneven: 0.08 })],
    block: [block],
    /* the seams in it */
    dark: [
      ...([[-0.36, 0.1], [-0.02, -0.06], [0.32, 0.12]] as const).flatMap(([side, lean]) => [box(0.03, 0.78, 0.03).rotateZ(0.22 + lean).translate(x + side, y - 0.04, z + 0.64), box(0.3, 0.026, 0.03).rotateZ(0.2 - lean).translate(x + side + 0.12, y + 0.12 - Math.abs(side) * 0.6, z + 0.645)]),
      column([[1.62, 0.7, 0.42], [1.58, 1.0, 0.4], [1.52, 1.24, 0.38], [1.54, 1.56, 0.36]], [0.2, 0.17, 0.09, 0.01], 1492, { sides: 6, uneven: 0.3 }),
    ],
    rock: tops.map(([dx, dz], index) => {
      const height = 0.24 + (index % 3) * 0.08;
      return spike([x + dx * 0.86, y + 0.36 - Math.hypot(dx, dz) * 0.12, z + dz * 0.86], [x + dx * 1.24, y + 0.42 + height, z + dz * 1.2], 0.11, ICE, 4);
    }),
    light: [vein([[1.02, 1.5, 0.38], [1.16, 1.18, 0.58], [1.32, 0.9, 0.78]], [0.02, 0.02, 0.02], 0, 1493, 0.014), ...[0.3, 0.55, 0.8].map((part) => box(0.3, 0.014, 0.02).rotateZ(0.5).translate(0.98 + part * 0.36, 1.48 - part * 0.7, 0.36 + part * 0.4))],
  };
}

/** The ground that it broke through */
function rubble(): Pieces<Surface> {
  const stones: BufferGeometry[] = around(13, (angle, index) => {
    const out = 0.74 + (index % 3) * 0.16;
    return boulder([0.42 + (index % 4) * 0.08, 0.22 + (index % 3) * 0.05, 0.3], [Math.sin(angle) * out, 0.06, Math.cos(angle) * out], 1500 + index, 6, (index % 5 - 2) * 0.12);
  });
  return { rock: [...stones, ...around(11, (angle, index) => spike([Math.sin(angle) * 0.44, -0.02, Math.cos(angle) * 0.44], [Math.sin(angle) * 0.76, 0.3 + (index % 3) * 0.12, Math.cos(angle) * 0.76], 0.12, ICE, 4))] };
}

export function icebroodConstruct(scale: number): Sculpture {
  const ice = faceted(cracked(0x4a90ff, 0x4a5f9c, 2.2));
  Object.assign(ice, { roughness: 0.2, metalness: 0.3, emissiveIntensity: 0.75 });
  addAura(ice, 0x7fa8ff, 0.7);
  const deep = faceted(rough(0x343c68, { roughness: 0.25, metalness: 0.35 }));
  addAura(deep, 0x5a7cf0, 0.8);
  const block = faceted(burning(0x0f6cff, 0x2440e0, 2, 0.6));
  Object.assign(block, { roughness: 0.18, metalness: 0.2, emissiveIntensity: 0.85 });
  addAura(block, 0x4a6cff, 0.6);
  const part = jointed<Surface>({
    ice, deep, block,
    rock: faceted(painted({ roughness: 0.55, metalness: 0.1, emissive: 0x14123c, emissiveIntensity: 0.6 }, { contrast: 0.9, depth: 1.2 })),
    light: glowing(0x7ccaff, 2), dark: rough(0x1a1726, { roughness: 0.5 }), eye: glowing(0x9cc8ff, 1.6),
  });
  const chest: Point = [0, 1.1, 0];
  return new Sculpture({
    height: 2.95,
    limbs: [
      { ...part([0, 0, 0], undefined, rubble()), flames: [{ at: [-0.5, -0.02, 0.5], width: 1.3, height: 0.95, colors: [0xaab4f4, 0x6a70c8], opacity: 0.34, speed: 0.7 }, { at: [0.55, -0.02, 0.3], width: 1.3, height: 0.85, colors: [0xaab4f4, 0x6a70c8], opacity: 0.3, speed: 0.6 }] },
      {
        ...part(chest, (limb, { time }) => void (limb.rotation.z = Math.sin(time * 0.7) * 0.03), torso()),
        limbs: [
          part([0.12, 1.62, 0.5], nodding(0.25), head(), chest),
          part([-0.9, 1.64, 0.1], striking(-1, 0.8), hand(), chest),
          part([0.92, 1.58, 0.12], striking(1, 0.8), club(), chest),
        ],
      },
    ],
  }, scale);
}
