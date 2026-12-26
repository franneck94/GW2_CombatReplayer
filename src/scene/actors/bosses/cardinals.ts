/* The cardinals of the djinn, pale statues in long torn robes: Sabir with two blades that float at his sides, and Adina between stones that turn around her */
import type { BufferGeometry, Group } from "three";
import { ball, boulder, crag, plate, ring, shard, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import type { Flame } from "../flames.ts";
import { glowing, painted, rough, starry } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { band, curved, mirrored, type Point } from "./bones.ts";
import { djinnArm, leaf } from "./peerless.ts";

const HEIGHT = 3.45;
const WAIST = 1.72;

interface CardinalLook {
  /** The robe from its hem to the waist, as radius and height */
  robe: [radius: number, height: number][];
  /** Its colors from the hem to the waist */
  cloth: Gradient;
  skin: number;
  plates: number;
  /** The sash and the long strip in front */
  sash: number;
  eyes: number;
  head: () => Limb["shapes"];
  /** Rises from the head, and around the hem */
  aura: Flame[];
  hem: Flame[];
  /** What floats around the body */
  companions: Limb[];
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

/** Bent bands across the hips, and long strips of cloth that hang down from them */
const sashes = () => [
  ...[[0.19, 1.66, 0.12], [0.205, 1.58, -0.16], [0.225, 1.47, 0.2]].map(([radius, y, lean]) => ring(radius, 0.034).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).rotateZ(lean).translate(0, y, 0)),
  band([[0.05, 1.6, 0.19], [0.07, 1.3, 0.235], [0.04, 0.85, 0.235], [0.09, 0.42, 0.27], [0.05, 0.12, 0.25]], [0.09, 0.12, 0.13, 0.12, 0.02], [0, 0.1, 1], 0.014),
  band([[0.17, 1.6, 0.12], [0.225, 1.25, 0.12], [0.24, 0.8, 0.13], [0.27, 0.36, 0.16]], [0.07, 0.1, 0.1, 0.01], [1, 0, 0.8], 0.014),
  band([[-0.17, 1.6, 0.1], [-0.23, 1.2, 0.1], [-0.25, 0.7, 0.12]], [0.06, 0.09, 0.01], [-1, 0, 0.7], 0.014),
];

/** Large bent plates like leaves around the neck and on the shoulders, some of them with long tips */
const collar = () => both((side): BufferGeometry[] => [
  leaf([[side * 0.1, 0.74, 0.08], [side * 0.34, 0.84, 0.12], [side * 0.58, 0.74, 0.1], [side * 0.74, 0.5, 0.06]], 0.3, [side * 0.35, 0.9, 0.8]),
  leaf([[side * 0.12, 0.68, 0.12], [side * 0.32, 0.7, 0.2], [side * 0.5, 0.54, 0.18], [side * 0.6, 0.32, 0.12]], 0.24, [side * 0.4, 0.6, 1]),
  leaf([[side * 0.12, 0.78, 0], [side * 0.36, 0.96, 0], [side * 0.6, 1.02, -0.06], [side * 0.86, 1.2, -0.14]], 0.22, [0, 0.7, 1]),
  leaf([[side * 0.1, 0.8, -0.06], [side * 0.26, 1.04, -0.08], [side * 0.4, 1.22, -0.12], [side * 0.5, 1.5, -0.2]], 0.16, [side * -0.2, 0.3, 1]),
  leaf([[side * 0.06, 0.7, 0.16], [side * 0.17, 0.62, 0.24], [side * 0.17, 0.46, 0.24], [side * 0.05, 0.3, 0.19]], 0.13, [side * 0.35, 0, 1]),
]).flat();

const torso = () => [
  turned([[0.115, -0.04], [0.125, 0.08], [0.15, 0.24], [0.22, 0.44], [0.255, 0.56], [0.19, 0.7], [0.08, 0.77], [0.07, 0.94]], 20).scale(1, 1, 0.74),
  ...both((side) => ball(0.12, 3).scale(1, 0.78, 0.55).translate(side * 0.105, 0.54, 0.115)),
  ...both((side) => [0.12, 0.23, 0.34].map((y) => ball(0.05, 2).scale(1, 0.8, 0.55).translate(side * 0.048, y, 0.092 + y * 0.09))).flat(),
];

function cardinal(look: CardinalLook, scale: number): Sculpture {
  const skin = starry(look.skin, 0xdde4ff, { stars: 0, shine: 0.16, roughness: 0.5 }, { contrast: 0.45, depth: 0.5 });
  const plates = rough(look.plates, { roughness: 0.5, metalness: 0.18 }, { contrast: 0.3, depth: 0.3 });
  const cloth = painted({ roughness: 0.82 }, { contrast: 0.32, grain: [1, 0.15, 1] });
  const sash = rough(look.sash, { roughness: 0.85 }, { contrast: 0.4, grain: [1, 0.2, 1] });
  const reach: Motion = (part, { strike }) => void (part.rotation.x = -strike * 0.75);
  const arm = (side: 1 | -1) => djinnArm({
    side, at: [0.31, 0.62, 0], bones: [[0, 0, 0], [0.24, -0.3, 0.05], [0.44, -0.22, 0.42]], wrist: [0.25, 0.25, 1], isStrong: true,
    motion: all(waving("z", 0.05, 0.8, side), reach),
  }, skin, skin, plates);
  return new Sculpture({
    height: HEIGHT,
    limbs: [
      { motion: all(waving("z", 0.03, 0.9), waving("x", 0.03, 0.7, 1)), flames: look.hem, shapes: [[cloth, robe(look.robe, 7, 0.34, look.cloth)], [sash, ...sashes()]] },
      {
        at: [0, WAIST, 0], motion: all(floating(0, 0.02), waving("y", 0.08, 0.6)),
        shapes: [[skin, ...torso()], [plates, ...collar()]],
        limbs: [arm(1), arm(-1), { at: [0, 1, 0.02], motion: nodding(0.18), shapes: [...look.head(), [glowing(look.eyes, 2.2), ...both((side) => ball(0.024, 2).scale(1.6, 0.55, 0.6).rotateZ(side * 0.25).translate(side * 0.05, 0.05, 0.128))]], flames: look.aura }],
      },
      ...look.companions,
    ],
  }, scale);
}

/** White blades above and below a golden mount */
function blade(side: 1 | -1, at: Point, lean: number, phase: number): Limb {
  const steel = rough(0xeceaf2, { roughness: 0.32, metalness: 0.4, emissive: 0x8fb4ff, emissiveIntensity: 0.14 }, { contrast: 0.22, depth: 0.3 });
  const gold = rough(0xa8864e, { roughness: 0.38, metalness: 0.55 }, { contrast: 0.4 });
  const swing: Motion = (part: Group, { time, strike }) => {
    part.position.y = Math.sin(time * 1.1 + phase) * 0.06;
    part.rotation.set(lean * 0.5 + strike * 1.5, Math.sin(time * 0.7 + phase) * 0.25, side * lean + Math.sin(time * 0.9 + phase) * 0.06);
  };
  const flip = (outline: [number, number][]) => outline.map(([x, y]): [number, number] => [x * side, y]);
  return {
    at, motion: swing,
    shapes: [
      [steel, plate(flip([[-0.05, 0.12], [0.1, 0.1], [0.2, 0.34], [0.24, 0.66], [0.16, 0.96], [-0.04, 1.24], [0.04, 0.9], [0.05, 0.62], [-0.01, 0.36]]), 0.018, 0.014), plate(flip([[0.06, -0.12], [-0.09, -0.1], [-0.17, -0.34], [-0.25, -0.62], [-0.2, -0.94], [0.04, -1.16], [0.05, -0.82], [0.06, -0.56], [0.02, -0.34]]), 0.018, 0.014), plate(flip([[0.12, 0.24], [0.27, 0.36], [0.34, 0.58], [0.24, 0.5]]), 0.012, 0.01), plate(flip([[-0.12, -0.26], [-0.28, -0.36], [-0.36, -0.6], [-0.24, -0.5]]), 0.012, 0.01)],
      [gold, ring(0.085, 0.028), ball(0.05, 2), ...[1, -1].flatMap((up) => [curved([[0, up * 0.08, 0.02], [side * up * 0.12, up * 0.2, 0.02], [side * up * 0.06, up * 0.36, 0.02], [side * up * -0.03, up * 0.3, 0.02]], 0.03, 6), curved([[side * up * -0.06, up * 0.06, 0], [side * up * -0.14, up * 0.16, 0], [side * up * -0.1, up * 0.28, 0]], 0.022, 6), tube([[side * up * 0.02, up * 0.1, 0], [side * up * 0.05, up * 0.44, 0], [side * up * 0.13, up * 0.72, 0]], [0.026, 0.02, 0.004], 5)])],
    ],
  };
}

/** A white mask wrapped in dark bands, with a long thin crest */
function mask(): Limb["shapes"] {
  const [white, dark, crest] = [rough(0xd9dbe8, { roughness: 0.5, metalness: 0.12 }, { contrast: 0.3 }), rough(0x4a4a62, { roughness: 0.7 }), rough(0xe6ecff, { roughness: 0.35, metalness: 0.3, emissive: 0x86a8ff, emissiveIntensity: 0.5 }, { contrast: 0.2 })];
  return [
    [white, boulder(0.22, 0.32, 0.25, 71, 0.06, 5).translate(0, 0.03, 0.02), plate([[-0.06, 0.02], [0.06, 0.02], [0.045, -0.1], [0, -0.2], [-0.045, -0.1]], 0.03).rotateX(0.1).translate(0, -0.03, 0.115), turned([[0.13, 0.08], [0.145, 0.13], [0.1, 0.21], [0.03, 0.27]], 12)],
    [dark, ...[[-0.06, 0.22], [0, -0.16], [0.105, 0.1], [0.16, -0.12]].map(([y, lean]) => ring(0.121, 0.009).scale(0.95, 1.1, 1).rotateX(Math.PI / 2).rotateZ(lean).translate(0, y, 0.02))],
    [crest, plate([[-0.03, 0], [0.03, 0], [0.045, 0.34], [0, 0.98], [-0.045, 0.34]], 0.012).translate(0, 0.2, 0), ...both((side) => band(mirrored([[0.05, 0.2, 0], [0.15, 0.36, -0.04], [0.14, 0.6, -0.1], [0.22, 0.82, -0.16]], side), [0.05, 0.08, 0.06, 0.006], [0, 0, 1], 0.014))],
  ];
}

export const sabir = (scale: number) => cardinal({
  robe: [[0.25, 0.1], [0.235, 0.5], [0.225, 0.95], [0.235, 1.35], [0.17, WAIST]],
  cloth: [[0, 0x6f6a8e], [0.3, 0x9a93b0], [0.65, 0xcbb9c4], [1, 0xd8c8cc]],
  skin: 0xb3aecb, plates: 0xbdb3aa, sash: 0x858cae, eyes: 0x9fdcff, head: mask,
  aura: [
    { at: [0, 0.12, -0.08], width: 0.7, height: 1.25, colors: [0xcfe0ff, 0x6a55e0], opacity: 0.42, isFire: true },
    { at: [0, 0.1, -0.12], width: 0.4, height: 1.7, colors: [0xffffff, 0x86a8ff], opacity: 0.3, speed: 1.5, isFire: true },
  ],
  hem: [
    { at: [0.12, -0.12, 0.1], width: 1.5, height: 1.1, colors: [0xf4f2ff, 0xa8b8ff], opacity: 0.34, speed: 1.6 },
    { at: [-0.16, -0.12, -0.08], width: 1.4, height: 1.3, colors: [0xf4f2ff, 0xb0b4ff], opacity: 0.3, speed: 1.3 },
  ],
  companions: [blade(1, [1.02, 1.62, 0.34], 0.14, 0), blade(-1, [-1.02, 1.86, 0.3], 0.42, 2)],
}, scale);

/** A face of stone below a veil */
function stoneHead(): Limb["shapes"] {
  const [stone, veil, gold] = [rough(0x7a7478, { roughness: 0.75 }, { contrast: 0.6 }), rough(0xcfc3bd, { roughness: 0.85 }, { contrast: 0.35, grain: [1, 0.2, 1] }), rough(0xb98d46, { roughness: 0.4, metalness: 0.6 }, { contrast: 0.35 })];
  return [
    [stone, boulder(0.21, 0.31, 0.23, 75, 0.1, 5).translate(0, 0.02, 0.03), plate([[-0.02, 0.05], [0.02, 0.05], [0.026, -0.03], [-0.026, -0.03]], 0.02).translate(0, 0.01, 0.14)],
    [veil, turned([[0.17, -0.42], [0.2, -0.26], [0.165, -0.06], [0.155, 0.08], [0.12, 0.19], [0.03, 0.245]], 18, 0.62, Math.PI * 2 - 1.24).scale(1, 1, 1.05)],
    [gold, ring(0.128, 0.014).rotateX(Math.PI / 2 - 0.12).translate(0, 0.12, 0.02), ...around(9, (angle, index) => shard(0.05, index % 2 ? 0.18 : 0.28, 0.025).translate(0, 0.24, 0.1).rotateY(angle)), ...both((side) => curved([[side * 0.1, 0.12, 0.06], [side * 0.24, 0.24, 0.02], [side * 0.27, 0.44, -0.04], [side * 0.18, 0.58, -0.08]], 0.026, 6))],
  ];
}

/** Stones that circle around the hem */
function stonesAround(): Limb[] {
  const stone = rough(0x6a4c3e, {}, { contrast: 0.9 });
  return [[0.62, 0.5, 0.8], [0.8, 1, -0.55]].map(([radius, height, speed], row): Limb => ({
    at: [0, height, 0], motion: (part, { time }) => void part.rotation.set(Math.sin(time * 0.5 + row) * 0.08, time * speed, 0),
    shapes: [[stone, ...around(5 - row, (angle, index) => crag(0.2 - row * 0.03 + (index % 3) * 0.05, 0.16, 0.17, 80 + row * 10 + index, 11, 4).translate(0, Math.sin(index * 2.2) * 0.12, radius).rotateY(angle))]],
  }));
}

export const adina = (scale: number) => cardinal({
  robe: [[0.5, 0.02], [0.4, 0.3], [0.28, 0.8], [0.235, 1.3], [0.165, WAIST]],
  cloth: [[0, 0xb08f7a], [0.25, 0xd8c6b8], [0.7, 0xe6dcd6], [1, 0xddd0cc]],
  skin: 0x8f8589, plates: 0xa8967e, sash: 0xa08c94, eyes: 0xd08cff, head: stoneHead,
  aura: [
    { at: [0, -0.1, -0.1], width: 0.95, height: 1.15, colors: [0xd49cff, 0x7a2cff], opacity: 0.5, isFire: true },
    { at: [0, -0.2, 0.05], width: 0.7, height: 0.9, colors: [0xffd4ff, 0x9a40ff], opacity: 0.26, speed: 1.4, isFire: true },
  ],
  hem: [
    { at: [0.2, -0.06, 0.15], width: 1.7, height: 0.8, colors: [0xe8c8a4, 0xc89a70], opacity: 0.4, speed: 0.9 },
    { at: [-0.22, -0.06, -0.1], width: 1.7, height: 0.9, colors: [0xe8c8a4, 0xc89a70], opacity: 0.36, speed: 0.8 },
  ],
  companions: stonesAround(),
}, scale);
