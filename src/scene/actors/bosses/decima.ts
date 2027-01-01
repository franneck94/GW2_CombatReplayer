/*
 * Decima, after measures and views of the game: long black boulders with a net of pale veins, which lie loose around a body of lava with crystals in it.
 * Her left arm is a shell full of square blocks of pale stone. She has the joints of Greer.
 */
import { Color, Matrix4, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { Clay } from "../../figure/clay.ts";
import { box, loft, shard, tinted } from "../../figure/geometry.ts";
import { glowing, painted, rough } from "../creature.ts";
import { Sculpture } from "../sculpture.ts";
import type { Plank } from "./bark.ts";
import { pointTo, type Point } from "./bones.ts";
import { between, rise, type Strand } from "./crust.ts";
import { DECIMA_MOVES } from "./decima-moves.ts";
import { DECIMA_STONES } from "./decima-stones.ts";
import { HANDS } from "./greer-titan.ts";
import { TITAN_MOVES } from "./greer-moves.ts";
import { hung, type Hold } from "./hung.ts";
import { inTurn, type Key } from "./moves.ts";
import { METER, titanBody, type Part } from "./titan-body.ts";
import { collect, type Pieces } from "./traced.ts";
import { LEGS, SHOULDERS } from "./ura.ts";
import { URA_MOVES } from "./ura-moves.ts";

type Surface = "stone" | "block" | "crystal";

/* ---- her stones ---- */

const CLOUDS = createSpaceNoise(17, 6, 3);
/** The distance between the corners of a stone, in meters */
const CORNERS = 0.27;

/** Black stone with a net of pale veins: the lines where the noise of the surface has its middle */
function marbled(): MeshStandardMaterial {
  const material = rough(0x2a292b, { roughness: 0.6 }, { contrast: 0.8, depth: 1.5 });
  const { onBeforeCompile } = material;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      vec3 lines = abs(vec3(texture(reliefMap, reliefPlace / 4.4 + 0.83).a, texture(reliefMap, reliefPlace / 3.1 + 0.13).a, texture(reliefMap, reliefPlace / 2.1 + 0.59).a) - 0.5);
      vec3 veins = 1.0 - smoothstep(0.0, 0.075, lines);
      float vein = max(max(veins.x, veins.y), veins.z * 0.6) * mix(0.35, 1.0, smoothstep(0.35, 0.6, reliefLarge.a));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.34, 0.33), vein * 0.55);`);
  };
  material.customProgramCacheKey = () => "marbled";
  return material;
}

const WHITE = new Color(0xffffff);
/** A long boulder, uneven and with edges */
function stone([from, to, across, wide, deep, thickest, start, end]: Plank, seed: number): BufferGeometry {
  const random = createRandom(seed);
  const up = new Vector3(...to).sub(new Vector3(...from));
  const height = up.length();
  up.normalize();
  const side = new Vector3(...across);
  side.addScaledVector(up, -side.dot(up)).normalize();
  const shift = random() * 50;
  const size = (along: number) => along < thickest ? start + (1 - start) * Math.sin((along / thickest) * (Math.PI / 2)) : end + (1 - end) * Math.cos(((along - thickest) / (1 - thickest)) * (Math.PI / 2));
  const stations = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];
  const sides = Math.min(48, Math.max(9, Math.round(((wide + deep) * Math.PI) / CORNERS / 1.2)));
  const shape = loft(stations.map((along) => [0, along * height, 0, wide * size(along), deep * size(along)]), {
    sides, steps: Math.min(10, Math.max(2, Math.round(height / 6 / CORNERS))), square: 0.85, round: 0.5,
    skin: (angle, along) => {
      const [x, y, z] = [Math.cos(angle) * wide * size(along) + shift, along * height, Math.sin(angle) * deep * size(along) + shift];
      return [WHITE, 0.72 + CLOUDS(x / 11, y / 16, z / 11) * 0.3 + CLOUDS(x / 4, y / 6, z / 4) * 0.24];
    },
  });
  return shape.applyMatrix4(new Matrix4().makeBasis(side, up, side.clone().cross(up)).setPosition(...from));
}

/** What the measures of the stones do not have: the two halves of her jaw, and the thorns on her face */
const FACE: Plank[] = [
  [[0.4, 11.2, 4.65], [1.45, 9.5, 5.45], [1, 0.5, 0], 0.34, 0.3, 0.5, 0.6, 0.3], [[2.5, 11, 4.65], [1.55, 9.5, 5.45], [1, -0.5, 0], 0.42, 0.34, 0.6, 0.5, 0.3],
  [[1, 12.5, 4.45], [1.45, 10.3, 5.55], [1, 0, 0], 0.4, 0.34, 0.5, 0.3, 0.3], [[0.1, 12.9, 3.65], [0.9, 10.9, 4.95], [1, 0.4, 0], 0.42, 0.3, 0.4, 0.3, 0.3],
  [[1.7, 10.4, 5.05], [3.3, 11.9, 4.05], [1, -0.9, 0], 0.34, 0.3, 0.4, 0.5, 0.12], [[1.5, 10.4, 5.05], [1.6, 14, 4.35], [1, 0, 0], 0.5, 0.42, 0.4, 0.4, 0.08], [[0.9, 10.6, 5.25], [0.6, 12, 5.15], [1, 0, 0], 0.2, 0.2, 0.3, 0.6, 0.1],
  [[2, 11.5, 4.55], [2.5, 13, 4.05], [1, 0, 0], 0.3, 0.26, 0.4, 0.5, 0.12], [[0.2, 11, 4.65], [-0.5, 12.3, 4.05], [1, 0.5, 0], 0.26, 0.24, 0.4, 0.5, 0.12],
];

/** The edge of the shell around the blocks in her left arm */
const RIM: Plank[] = [
  [[5.3, 8.1, 5.4], [7.5, 10.2, 4.7], [0, 0, 1], 1, 0.62, 0.5, 0.5, 0.6], [[6.8, 10.1, 4.6], [10, 8.5, 5.6], [0, 0, 1], 1.15, 0.66, 0.5, 0.6, 0.6], [[9.6, 9, 5.3], [10.6, 5.5, 6.6], [0, 0, 1], 1.2, 0.6, 0.5, 0.6, 0.5], [[6, 6.4, 4.9], [9.8, 5, 6.2], [0, 0, 1], 1, 0.55, 0.5, 0.5, 0.6],
];

const stones = (list: Plank[], seed: number): Pieces<Surface> => ({ stone: list.map((piece, index) => stone(piece, seed + index)) });

/* ---- her pale blocks ---- */

/** Square sticks that lie side by side along a line, longer in the middle of the bundle. Each one is a bit turned. */
function blocks(from: Point, to: Point, reach: number, count: number, seed: number, flat = 1): BufferGeometry[] {
  const random = createRandom(seed);
  const [start, way] = [new Vector3(...from), new Vector3(...to).sub(new Vector3(...from))];
  const length = way.length();
  return Array.from({ length: count }, (_, index) => {
    const [turn, part] = [index * 2.399963, Math.sqrt((index + 0.5) / count)];
    const size = (reach * (1.9 + random() * 1.1)) / Math.sqrt(count);
    const own = length * (1 - part * 0.3) * (0.78 + random() * 0.26);
    const stick = box(size, own, size * (0.7 + random() * 0.5)).rotateY(random() * 0.5).rotateX((random() - 0.5) * 0.12).rotateZ((random() - 0.5) * 0.12).translate(Math.cos(turn) * part * reach, own / 2, Math.sin(turn) * part * reach * flat);
    const shade = new Color(0x8d7049).lerp(new Color(0xdcc493), random()).getHex();
    tinted(stick, () => [0, [[0, shade]]]);
    return pointTo(stick, way.clone().normalize().toArray() as Point).translate(start.x, start.y, start.z);
  });
}

/* ---- her lava ---- */

/** The chest is open at the front, and the lava shows between the stones at all joints. */
const BODY_LAVA: Strand[] = [
  [[[-2.6, 11.2, 1.1], [-1.2, 11.4, 1.7], [0.6, 11.3, 1.6], [2.6, 11.7, 0.9]], [0.95, 1.5, 1.45, 0.9]], [[[-0.5, 10.6, 1.6], [0.2, 9.3, 1.5], [0.7, 8, 1.1], [0.5, 6.4, 0.4]], [1.5, 1.35, 0.95, 0.9]],
  ...Object.values(LEGS).flatMap(([hip, bend, knee, top, tip]): Strand[] => [[[hip, between(hip, bend, 0.5), bend], [0.7, 0.42, 0.55]], [[bend, between(bend, knee, 0.5), knee], [0.5, 0.25, 0.48]], [[knee, between(top, tip, 0.35)], [0.45, 0.3]]]),
];
const ARM_LAVA: Strand[] = [
  ...SHOULDERS.map(([from, to]): Strand => [[from, between(from, to, 0.5), to], [0.75, 0.6, 0.65]]),
  [[SHOULDERS[0][1], [-6, 6.6, 2.7], [-7.4, 6.3, 4.8], [-8.3, 6.4, 6.6]], [0.62, 0.5, 0.55, 0.5]], [[SHOULDERS[1][1], [5.5, 8.4, 2]], [0.65, 0.9]],
];
const LAVA_HOLDS: Hold[] = [
  { limb: 9, from: [0.6, 7.4, 0.8], to: [0, 11.5, 1.2], thick: 1.5, start: 0 }, { limb: 9, from: [-2.4, 11.2, 1.1], to: [2.4, 11.6, 0.9], thick: 1, start: 0 }, { limb: 0, from: [0.4, 4.8, 0.2], to: [0.4, 6.3, 0], thick: 1, start: 0 },
  ...Object.values(LEGS).flatMap(([hip, bend, knee, top, tip], leg): Hold[] => [{ limb: 1 + leg * 2, from: hip, to: bend, thick: 0.6, start: 0 }, { limb: 1 + leg * 2, from: bend, to: knee, thick: 0.5, start: 0 }, { limb: 2 + leg * 2, from: knee, to: between(top, tip, 0.35), thick: 0.5, start: 0 }]),
];
const ARM_HOLDS: Hold[] = SHOULDERS.flatMap(([from, to], index): Hold[] => [{ limb: 11 + index * 2, from, to, thick: 0.6, start: 0 }, { limb: 12 + index * 2, from: to, to: index ? [5.5, 8.4, 2] : [-8.3, 6.4, 6.6], thick: 0.6, start: 0 }]);
const [GOLD, EMBER, DEEP] = [0xffb010, 0xff6a04, 0x8a1c08].map((color) => new Color(color));

/** Dark islands on bright streams, which run down */
function melted({ x, y, z }: { x: number; y: number; z: number }, color: Color): void {
  const flow = CLOUDS(x / 5, y / 9, z / 5);
  color.copy(GOLD).lerp(EMBER, rise(0.46, 0.56, flow)).lerp(DEEP, rise(0.57, 0.66, flow));
}

let lava: BufferGeometry[] | undefined;
/** Kneaded only once */
const molten = () => lava ??= ([[BODY_LAVA, LAVA_HOLDS], [ARM_LAVA, ARM_HOLDS]] as const).map(([strands, holds]) => {
  const clay = new Clay(0.2, 0.15);
  for (const [points, radii] of strands) clay.strand(points, radii);
  return hung(clay.build(melted), [...holds]).scale(METER, METER, METER);
});

/** Crystals in the lava of the chest: the place, where they point to, and their length */
const CRYSTALS: [at: Point, to: Point, length: number][] = [
  [[-2, 11.9, 2.6], [-0.5, 0.7, 0.8], 1.1], [[-1.2, 11.2, 3.1], [-0.2, 0.7, 0.8], 1.5], [[-2.3, 10.8, 2.2], [-0.6, 0.3, 0.8], 0.9], [[-0.4, 10.3, 3.1], [-0.2, 0.5, 0.9], 1.1], [[0.3, 9.5, 2.9], [0.2, 0.3, 0.9], 1.5],
  [[-0.5, 9.4, 2.7], [-0.4, 0.2, 0.9], 0.8], [[0.9, 8.7, 2.3], [0.3, -0.2, 0.9], 1], [[2.3, 11.4, 2.2], [0.5, 0.4, 0.8], 0.9],
];
const crystal = (at: Point, to: Point, length: number) => pointTo(shard(length * 0.55, length * 1.5, length * 0.5, 5), new Vector3(...to).normalize().toArray() as Point).translate(...at);

/* ---- what she does ---- */

const { stomp, slam, spin, spinEnd, heave } = TITAN_MOVES;
const { crouch, hang, land } = URA_MOVES;
const { leap, leapLand, raise, lower, lowerFast, fall, getUp } = DECIMA_MOVES;
/** The times are those of the log, where they are the same in every cast. The skills are first those of the normal mode, then those of the challenge mode. */
const ACTS = new Map<number, Key[]>();
const act = (skills: number[], ...moves: Parameters<typeof inTurn>): void => skills.forEach((skill) => void ACTS.set(skill, inTurn(...moves)));
/* Foreshock: the hits are at 1.9, 2.9 and 5 s. */
act([74801, 74842, 74887, 75683, 75729, 75821, 76048], [0, stomp]);
/* Mainshock: the first stones break out at 2.3 s. Which hand comes down is not certain. */
act([74771, 75179, 75613, 75659], [0, slam]);
/* Seismic Crash: she lands at 1.9 s. */
act([74653, 75422, 75546, 75549, 75793, 75965], [0, leap], [0.67, leapLand]);
/* Seismic Reposition lands at 3.7 s. */
act([75647, 75764, 75795, 75984], [0, crouch], [1.67, hang], [2.2, hang], [2.72, hang], [2.95, land]);
/* Earthrend: she comes down at 2.5 s, which fits this movement best. */
act([74946, 75961], [0, spin], [2.84, spinEnd]);
/* Fluxlance: she points up until the arrows are shot. In the Fusillade she goes on with it, and then another skill ends it. */
act([75155], [0, raise], [5.69, lower]);
act([75207, 75809], [0, raise]);
act([74660, 75954], [0, [[0, ...raise.at(-1)!.slice(1)]]]);
act([75247, 76005], [0, lowerFast]);
/* Flux Nova: she holds up the ball until her defiance bar is broken. */
act([74790, 75526, 76026], [0, heave]);
act([74903, 75657], [0, [[0, ...heave.at(-1)!.slice(1)]]]);
/* and then she falls and lies there, before she gets up */
act([74770, 75752], [0, fall]);
act([74905, 75620], [0, getUp]);

/** A titan of black boulders with lava between them */
export function decima(scale: number): Sculpture {
  const pieces: Partial<Record<Part, Pieces<Surface>>> = {};
  for (const [index, [name, list]] of (Object.entries(DECIMA_STONES) as [Part, Plank[]][]).entries()) pieces[name] = stones(list, index * 100);
  const more = (name: Part, ...others: Pieces<Surface>[]) => void (pieces[name] = collect(pieces[name] ?? {}, ...others));
  more("head", stones(FACE, 2000), { crystal: [crystal([0.95, 10.5, 4.6], [-0.3, 0.3, 1], 0.5), crystal([1.95, 10.5, 4.6], [0.3, 0.3, 1], 0.5)] });
  more("chest", { crystal: CRYSTALS.map((place) => crystal(...place)), block: [...blocks([-1.1, 11.8, 1.6], [-1.2, 12.3, 4], 1.25, 48, 11, 0.75), ...blocks([-2.2, 12.6, 1.2], [-2.4, 13.4, 3.4], 1.05, 36, 12, 0.9)] });
  more("leftLower", stones(RIM, 2200), { block: [...blocks([7.2, 8.1, 2.8], [8, 7.3, 7.7], 1.75, 80, 13), ...blocks([7.8, 7.2, 3], [10.1, 5.8, 9.2], 1.1, 46, 17)] });
  more("rightLower", stones(HANDS[-1], 2100), { block: blocks([-5.9, 7.4, 1.2], [-5.4, 8.2, 0.9], 0.5, 14, 14) });
  more("frontRightLower", { block: blocks([-5.5, 2.4, 9.4], [-5.1, 2.9, 10.4], 0.4, 10, 15) });
  more("backRightLower", { block: blocks([-10.4, 3.8, -8], [-10.1, 4.9, -6.4], 0.6, 16, 16) });
  return titanBody<Surface>({ height: 17.3, skin: { surface: lavaSurface(), shapes: molten() }, surfaces: surfacesOf(), pieces, acts: ACTS, looksUp: 0.7 }, scale);
}
/** Shared by everything that is made of her */
const surfacesOf = () => ({ stone: marbled(), block: painted({ roughness: 0.85 }, { contrast: 0.5, depth: 0.8 }), crystal: glowing(0xc020c0, 1.1) });
const lavaSurface = () => painted({ roughness: 0.5, emissive: 0xff8a10, emissiveIntensity: 0.55 }, { contrast: 0.4, depth: 0.8 });

/* ---- the Transcendent Boulder ---- */

/** Two slabs like open wings, and between them a small body with a horn */
const BOULDER: Plank[] = [
  [[-1.1, 0.17, 0.2], [-2.7, 5.02, 0], [0.9, 0.3, 0.4], 1.15, 0.85, 0.5, 0.75, 0.3], [[0.5, 0.09, 0.9], [2.4, 4.17, 0.6], [0.9, -0.3, 0], 0.85, 0.75, 0.3, 0.8, 0.15], [[0.4, 0.26, -0.9], [-0.3, 3.06, -1.1], [1, 0, 0], 1, 0.7, 0.6, 0.6, 0.6],
  [[0, 1.19, 0.5], [0, 3.74, 0.7], [1, 0, 0], 0.55, 0.5, 0.5, 0.6, 0.5], [[-0.1, 3.31, 0.9], [0.5, 4.5, 0.5], [1, 0, 0], 0.5, 0.45, 0.5, 0.6, 0.5], [[1.1, 2.63, -0.4], [1.3, 4.42, -0.5], [1, 0, 0], 0.6, 0.6, 0.5, 0.6, 0.4],
  [[0.1, 3.4, -1.2], [0, 4.93, -0.9], [1, 0, 0], 0.7, 0.5, 0.5, 0.5, 0.5], [[-0.7, 5.02, 0], [0.8, 7.31, -0.3], [0.8, -0.4, 0], 0.8, 0.65, 0.35, 0.55, 0.12], [[0.2, 4.84, -0.1], [1.5, 6.03, -0.1], [0.7, -0.7, 0], 0.5, 0.42, 0.4, 0.6, 0.1], [[0.6, 4.33, 0], [1.6, 4.93, -0.2], [0.5, -0.8, 0], 0.4, 0.35, 0.4, 0.6, 0.1],
];
const BOULDER_LAVA: Strand = [[[0.1, 2, -0.1], [0.3, 3.4, -0.1], [0.1, 4.6, 0], [-0.3, 5.1, 0.3]], [0.45, 0.6, 0.5, 0.45]];

export function transcendentBoulder(scale: number): Sculpture {
  const { stone, block } = surfacesOf();
  const clay = new Clay(0.2, 0.15);
  clay.strand(...BOULDER_LAVA);
  const pale = [
    ...blocks([-0.5, 4.76, 0.2], [-0.7, 5.1, 1.4], 0.44, 24, 21), ...blocks([-0.1, 4.93, 0.2], [0.7, 6.12, 1], 0.36, 24, 22), ...blocks([0.2, 0.85, 0.8], [0.5, 1.7, 1.7], 0.32, 14, 23), ...blocks([1, 2.04, 0.5], [0.8, 2.63, 1.5], 0.32, 14, 24), ...blocks([0, 4.42, -0.8], [0, 5.18, -1.5], 0.48, 24, 25), ...blocks([1.1, 0.77, -0.5], [1, 1.36, -1.3], 0.4, 18, 26),
  ];
  const inMeters = (shape: BufferGeometry) => shape.scale(METER, METER, METER);
  return new Sculpture({ height: 7.6 * METER, limbs: [{ shapes: [[stone, ...stones(BOULDER, 2300).stone!.map(inMeters)], [block, ...pale.map(inMeters)], [lavaSurface(), inMeters(clay.build(melted))]] }] }, scale);
}
