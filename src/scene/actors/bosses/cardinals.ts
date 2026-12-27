/*
 * The cardinals of the djinn: tall figures wrapped in bandages, with four arms, layered plates on the shoulders and a torn robe, without legs.
 * The upper arms are crossed in front of the chest, the lower ones rest on the hips. The places are traced from docs/bosses/real_pics/sabir.png
 * and adina.png, which have the same build. Sabir is white with blue light, Adina dark green with gold and smoke above her head.
 */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { ball, boulder, ring, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import type { Flame } from "../flames.ts";
import { glowing, painted, rough } from "../creature.ts";
import { all, both, floating, nodding, Sculpture, waving } from "../sculpture.ts";
import { band, pointTo, type Point } from "./bones.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

const HEIGHT = 3.7;
/** Of sabir.png. The robe ends a bit above the ground. */
const at = picture(370, 405, 1370);

type Surface = "wrap" | "shade" | "skin" | "plate" | "trim" | "steel" | "eyes";

interface CardinalLook {
  colors: Record<Exclude<Surface, "eyes">, number>;
  /** The robe from its hem to the waist */
  cloth: Gradient;
  eyes: number;
  /** Rises from the head, and around the hem */
  aura: Flame[];
  hem: Flame[];
}

/** Cloth with folds. Its lower edge is torn into pieces of different lengths. */
function robe(profile: [number, number][], folds: number, tears: number, cloth: Gradient, start = 0, angle = Math.PI * 2): BufferGeometry {
  const rows = 26;
  const [hem, top] = [profile[0][1], profile.at(-1)![1]];
  const radiusAt = (height: number) => {
    const above = Math.max(1, profile.findIndex(([, own]) => own >= height));
    const [[lowRadius, low], [highRadius, high]] = [profile[above - 1], profile[above]];
    const part = (height - low) / (high - low);
    return lowRadius + (highRadius - lowRadius) * part * part * (3 - 2 * part);
  };
  const lines = Array.from({ length: rows + 1 }, (_, row): [number, number] => {
    const height = Math.min(top - 1e-4, hem + (top - hem) * (row / rows));
    return [radiusAt(height), height];
  });
  const geometry = turned(lines, Math.round((angle / Math.PI) * 48), start, angle);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const [turn, low] = [Math.atan2(x, z), (top - y) / (top - hem)];
    const fold = 1 + (Math.sin(turn * folds + Math.sin(y * 2.1) * 0.9) * 0.09 + Math.sin(turn * folds * 2 + 1.7 + y) * 0.035) * Math.min(1, low * 1.8);
    /* the pieces at the hem hang down to different heights */
    const torn = Math.max(0, 0.5 + Math.sin(turn * 9 + 0.6) * 0.34 + Math.sin(turn * 21) * 0.28) * tears * Math.max(0, low - 0.72) / 0.28;
    position.setXYZ(index, x * fold, y + torn, z * fold * 0.84);
  }
  geometry.computeVertexNormals();
  return tinted(geometry, (_x, y) => [(y - hem) / (top - hem), cloth]);
}

/** A line through pixels, with a thickness in pixels for each point */
const limbLine = (points: Point[], pixels: number[], sides = 9) => tube(points, pixels.map((pixel) => pixel / 370), sides);

/** A bandage around something that stands upright: a flat ring, a bit tilted */
const wrap = (place: Point, radius: number, lean: number, thickness = 0.026, deep = 0.74): BufferGeometry =>
  ring(radius / 370, thickness).rotateX(Math.PI / 2).scale(1, 1, deep).rotateZ(lean).translate(...place);

/** Bandages around a part of an arm */
function wound(from: Point, to: Point, radius: number, count: number): BufferGeometry[] {
  const way: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  return Array.from({ length: count }, (_, index) => {
    const part = (index + 0.5) / count;
    return pointTo(ring(radius / 370, 0.022).rotateX(Math.PI / 2).rotateZ(index % 2 ? 0.28 : -0.22), way).translate(from[0] + way[0] * part, from[1] + way[1] * part, from[2] + way[2] * part);
  });
}

/** A plate of the shoulder: a broad blade with a raised rim of metal along its upper edge */
function pauldron(side: number, from: [number, number], middle: [number, number], tip: [number, number], width: number, z: number): Pieces<Surface> {
  const place = ([x, y]: [number, number], depth: number) => at(side < 0 ? x : 810 - x, y, depth);
  const points = [place(from, z), place(middle, z + 0.05), place(tip, z - 0.04)];
  const rim = points.map(([x, y, depth], index): Point => [x, y + width / [620, 520, 40000][index], depth + 0.02]);
  return {
    plate: [band(points, [(width / 370) * 1.15, (width / 370) * 1.45, 0.012], [0, 0.35, 1], 0.05)],
    shade: [band(points.map(([x, y, depth]): Point => [x, y - width / 700, depth - 0.03]), [width / 500, width / 520, 0.01], [0, 0.35, 1], 0.03)],
    trim: [tube(rim, [0.022, 0.026, 0.004], 5)],
  };
}

/** A hand with fingers that are bent towards a direction */
function hand(wrist: Point, toward: Point, curl: Point): BufferGeometry[] {
  const [x, y, z] = wrist;
  const spot = (reach: number, spread: number, bend: number): Point => [x + toward[0] * reach + curl[0] * bend, y + toward[1] * reach + curl[1] * bend + spread, z + toward[2] * reach + curl[2] * bend];
  return [
    boulder(0.14, 0.16, 0.1, 61, 0.14, 3).translate(...spot(0.04, 0, 0)),
    ...[-0.055, -0.018, 0.018, 0.055].map((spread) => tube([spot(0.07, spread, 0), spot(0.17, spread * 1.2, 0.01), spot(0.23, spread * 1.2, 0.07), spot(0.22, spread, 0.13)], [0.024, 0.021, 0.016, 0.004], 5)),
  ];
}

/** Upper arm and forearm with bandages, a bracer with two bands of metal, and the hand */
function arm(shoulder: Point, elbow: Point, wrist: Point, thickness: number, toward: Point, curl: Point): Pieces<Surface> {
  const between = (part: number): Point => [elbow[0] + (wrist[0] - elbow[0]) * part, elbow[1] + (wrist[1] - elbow[1]) * part, elbow[2] + (wrist[2] - elbow[2]) * part];
  return {
    skin: [limbLine([shoulder, elbow], [thickness * 1.15, thickness * 0.75]), limbLine([elbow, wrist], [thickness * 0.8, thickness * 0.55]), ball(thickness / 300, 3).translate(...shoulder), ...hand(wrist, toward, curl)],
    wrap: wound(shoulder, elbow, thickness * 1.04, 4),
    steel: [limbLine([between(0.2), between(0.55), between(0.86)], [thickness * 0.98, thickness * 0.92, thickness * 0.72], 10)],
    trim: [...wound(between(0.18), between(0.28), thickness * 1.02, 1), ...wound(between(0.82), between(0.9), thickness * 0.8, 1), ball(thickness / 520, 2).translate(...elbow)],
  };
}

function headPieces(): Pieces<Surface> {
  const [x, y] = at(402, 92);
  return {
    skin: [boulder(0.27, 0.4, 0.29, 71, 0.04, 5).translate(x, y, 0.02), limbLine([at(402, 140, 0), at(402, 215, -0.02)], [34, 40])],
    /* a cap with seams, bands across the face and around the neck */
    plate: [turned([[0.15, 0], [0.142, 0.07], [0.11, 0.14], [0.05, 0.185], [0.005, 0.195]], 16).scale(1, 1.05, 1.05).translate(x, y + 0.05, 0.015)],
    wrap: [
      ...[[-0.045, 0.2], [-0.085, -0.14], [-0.13, 0.1]].map(([drop, lean]) => ring(0.142, 0.026).scale(1, 0.95, 0.9).rotateX(Math.PI / 2).rotateZ(lean).translate(x, y + drop, 0.022)),
      turned([[0.105, -0.29], [0.092, -0.2], [0.135, -0.09], [0.14, -0.035]], 16).scale(1, 1, 0.95).translate(x, y, 0.022),
      ...[140, 165, 190].map((height, index) => wrap(at(402, height, 0), 42, index % 2 ? 0.16 : -0.12, 0.024, 0.9)),
    ],
    trim: [ring(0.155, 0.012).rotateX(Math.PI / 2 - 0.1).scale(0.98, 1, 1.02).translate(x, y + 0.085, 0.015), ...[-0.06, 0.06].map((side) => tube([[x + side, y + 0.09, 0.16], [x + side * 0.4, y + 0.17, 0.13], [x, y + 0.24, 0.02]], [0.009, 0.009, 0.005], 4))],
    eyes: both((side) => ball(0.026, 2).scale(1.9, 0.6, 0.6).rotateZ(side * 0.22).translate(x + side * 0.064, y + 0.005, 0.168)),
  };
}

function torsoPieces(): Pieces<Surface> {
  const [, waist] = at(0, 610);
  const [, chest] = at(0, 250);
  return collect<Surface>(
    {
      skin: [
        turned([[0.14, 0], [0.135, 0.2], [0.17, 0.42], [0.3, 0.72], [0.34, 0.9], [0.22, 1.02], [0.09, 1.08]].map(([radius, height]): [number, number] => [radius, waist + height * (chest - waist) / 0.97]), 22).scale(1, 1, 0.68),
        ...both((side) => ball(0.15, 3).scale(1.05, 0.72, 0.5).translate(side * 0.13, chest - 0.1, 0.14)),
      ],
      /* broad bandages around the waist, crossed above them */
      wrap: [
        turned(([[612, 82], [552, 74], [480, 58], [430, 58], [400, 72], [375, 82]] as const).map(([height, radius]): [number, number] => [radius / 370, at(0, height)[1]]), 18).scale(1, 1, 0.72).translate(at(410, 0)[0], 0, 0),
        ...([[590, 86, -0.04], [552, 80, 0.09], [515, 72, -0.07], [478, 62, 0.11], [444, 60, -0.1], [410, 66, 0.07]] as const).map(([height, radius, lean]) => wrap(at(410, height, 0), radius, lean, 0.044)),
        ...both((side) => band([at(405 + side * 115, 250, 0.1), at(405 + side * 55, 320, 0.24), at(405 - side * 20, 385, 0.2)], [0.07, 0.09, 0.07], [0, 0, 1], 0.014)),
      ],
      plate: both((side) => band([at(405 + side * 25, 215, 0.19), at(405 + side * 90, 235, 0.22), at(405 + side * 150, 285, 0.14)], [0.11, 0.14, 0.03], [0, 0.1, 1], 0.03)),
      trim: [
        ...both((side) => tube([at(405 + side * 20, 205, 0.2), at(405 + side * 85, 215, 0.25), at(405 + side * 165, 280, 0.16), at(405 + side * 60, 350, 0.25), at(405, 385, 0.22)], [0.012, 0.016, 0.014, 0.012, 0.008], 5)),
        /* the buckle of the hips and the two medals below it */
        ring(0.085, 0.022, Math.PI).rotateZ(Math.PI).translate(...at(420, 615, 0.25)),
        ...both((side) => ring(0.072, 0.022).scale(1.15, 0.92, 1).rotateY(side * 0.3).translate(...at(415 + side * 76, 680, 0.25))),
        ...both((side) => tube([at(415 + side * 30, 610, 0.25), at(415 + side * 60, 668, 0.27), at(415 + side * 130, 655, 0.17)], [0.018, 0.022, 0.012], 5)),
      ],
      steel: both((side) => ball(0.045, 2).scale(1, 1, 0.6).translate(...at(415 + side * 76, 680, 0.27))),
    },
    ...[-1, 1].flatMap((side) => [
      pauldron(side, [330, 215], [215, 165], [72, 140], 66, -0.02),
      pauldron(side, [335, 240], [230, 215], [96, 215], 58, 0.08),
      pauldron(side, [335, 265], [240, 268], [138, 290], 48, 0.14),
      pauldron(side, [345, 190], [285, 150], [205, 118], 40, -0.14),
    ]),
  );
}

/** The crossed arms rest on each other in front of the chest, the other two have their hands on the hips */
function arms(): Pieces<Surface>[] {
  return [
    arm(at(545, 250, -0.02), at(598, 345, 0.22), at(362, 262, 0.5), 40, [-0.95, 0.15, 0], [0, -0.2, -0.95]),
    arm(at(265, 250, -0.02), at(252, 368, 0.2), at(505, 280, 0.4), 40, [0.9, 0.35, 0], [0, -0.2, -0.95]),
    arm(at(300, 318, -0.12), at(182, 455, -0.05), at(298, 548, 0.14), 34, [0.75, -0.55, 0.3], [0.1, -0.1, -0.9]),
    arm(at(520, 318, -0.12), at(655, 440, -0.05), at(540, 540, 0.14), 34, [-0.75, -0.55, 0.3], [-0.1, -0.1, -0.9]),
  ];
}

/** Long strips of cloth that hang down from the hips, the one in the middle from the buckle */
function strips(): Pieces<Surface> {
  const strip = (points: Point[], widths: number[], facing: Point) => band(points, widths.map((width) => width / 370), facing, 0.016);
  return {
    wrap: [
      strip([at(418, 620, 0.27), at(428, 720, 0.36), at(415, 900, 0.4), at(390, 1080, 0.42)], [42, 76, 70, 8], [0, 0.1, 1]),
      ...both((side) => strip([at(408 + side * 55, 640, 0.24), at(408 + side * 125, 800, 0.33), at(408 + side * 165, 1000, 0.36), at(408 + side * 190, 1240, 0.3)], [52, 78, 62, 6], [side * 0.4, 0, 1])),
      ...both((side) => strip([at(408 + side * 85, 650, 0.1), at(408 + side * 160, 850, 0.14), at(408 + side * 200, 1090, 0.16), at(408 + side * 232, 1300, 0.1)], [40, 60, 48, 4], [side * 0.9, 0, 0.6])),
    ],
    shade: [
      ...[700, 745, 800, 860, 915, 965].map((height, index) => wrap(at(412, height, -0.02), 76 - index * 3, index % 2 ? 0.05 : -0.05, 0.034)),
    ],
    trim: [wrap(at(412, 622, 0), 92, 0.03, 0.022, 0.78)],
  };
}

function cardinal({ colors, cloth, eyes, aura, hem }: CardinalLook, scale: number): Sculpture {
  const fabric = { contrast: 0.45, grain: [1, 0.2, 1] as [number, number, number] };
  const surfaces: Record<Surface, MeshStandardMaterial> = {
    wrap: rough(colors.wrap, { roughness: 0.82 }, fabric),
    shade: rough(colors.shade, { roughness: 0.88 }, fabric),
    skin: rough(colors.skin, { roughness: 0.6 }, { contrast: 0.55, depth: 0.7 }),
    plate: rough(colors.plate, { roughness: 0.42, metalness: 0.45 }, { contrast: 0.35, depth: 0.4 }),
    trim: rough(colors.trim, { roughness: 0.3, metalness: 0.75 }, { contrast: 0.3 }),
    steel: rough(colors.steel, { roughness: 0.34, metalness: 0.65 }, { contrast: 0.4 }),
    eyes: glowing(eyes, 2.4),
  };
  const part = jointed(surfaces);
  const waist = at(412, 610);
  const robeCloth = painted({ roughness: 0.84 }, { contrast: 0.36, grain: [1, 0.15, 1] });
  const skirt = robe([[0.46, 0.1], [0.38, 0.55], [0.27, 1.15], [0.235, 1.6], [0.2, waist[1]]], 8, 0.42, cloth, 0.55, Math.PI * 2 - 1.1);
  const lower = strips();
  const [crossedRight, crossedLeft, hipRight, hipLeft] = arms();
  const top = { ...collect<Surface>(torsoPieces(), hipRight, hipLeft) };
  const chestJoint = at(405, 600);
  const neck = at(402, 190);
  return new Sculpture({
    height: HEIGHT,
    limbs: [
      { motion: all(waving("z", 0.025, 0.9), waving("x", 0.025, 0.7, 1)), flames: hem, shapes: [[robeCloth, skirt], ...part([0, 0, 0], undefined, lower).shapes] },
      {
        motion: all(floating(0, 0.02), waving("y", 0.06, 0.6)), shapes: [], limbs: [{
          ...part(chestJoint, undefined, top),
          limbs: [
            /* the crossed arms swing forward together for an attack */
            part(at(405, 270), (limb, { strike }) => void (limb.rotation.x = -strike * 0.55), collect<Surface>(crossedRight, crossedLeft), chestJoint),
            { ...part(neck, nodding(0.18), headPieces(), chestJoint), flames: aura },
          ],
        }],
      },
    ],
  }, scale);
}

export const sabir = (scale: number) => cardinal({
  colors: { wrap: 0xd9d0cc, shade: 0x8f8890, skin: 0x8c86ac, plate: 0xc9c1b4, trim: 0xb89452, steel: 0xa9adb8 },
  cloth: [[0, 0x8a86a0], [0.35, 0xb6aab4], [0.7, 0xd8ccca], [1, 0xddd4d0]],
  eyes: 0x8fe0ff,
  aura: [
    { at: [0, 0.1, -0.16], width: 0.85, height: 0.9, colors: [0x9fd8ff, 0x1840d0], opacity: 0.6, speed: 1.6, isFire: true },
    { at: [0, 0.05, -0.2], width: 0.5, height: 1.15, colors: [0xffffff, 0x4aa0ff], opacity: 0.32, speed: 2.2, isFire: true },
  ],
  hem: [
    { at: [0.2, -0.05, 0.05], width: 1.9, height: 1.4, colors: [0x9fe4ff, 0x1470e8], opacity: 0.5, speed: 1.2 },
    { at: [-0.22, -0.05, -0.12], width: 1.8, height: 1.6, colors: [0x8fd8ff, 0x1058d0], opacity: 0.45, speed: 1 },
  ],
}, scale);

export const adina = (scale: number) => cardinal({
  colors: { wrap: 0xbdb592, shade: 0x55573a, skin: 0x6b6436, plate: 0x3f4d38, trim: 0xa98a3c, steel: 0x6e6c44 },
  cloth: [[0, 0x6a4c2c], [0.3, 0x6e6436], [0.65, 0x6f7650], [1, 0x7d8560]],
  eyes: 0x5ab4ff,
  aura: [
    { at: [0, 0.12, -0.12], width: 0.8, height: 1.1, colors: [0x4a3a30, 0x120c0a], opacity: 0.85, speed: 0.8 },
    { at: [-0.14, 0.3, -0.05], width: 0.28, height: 0.6, colors: [0xfff0d0, 0xa89070], opacity: 0.5, speed: 1.2 },
    { at: [0.62, -0.85, -0.2], width: 0.6, height: 1.2, colors: [0xffa0a8, 0xe02c48], opacity: 0.55, speed: 1.4, isFire: true },
  ],
  hem: [
    { at: [0.2, -0.06, 0.15], width: 1.6, height: 0.7, colors: [0xd8b48c, 0x9a7048], opacity: 0.34, speed: 0.9 },
  ],
}, scale);
