/*
 * Cairn: a hunched body of black crystal with crimson light in its edges, a deep hood over burning eyes, and limbs that are only pieces
 * which hang in the air. The places are read off the front view in docs/bosses/real_boss_models/cairn.png.
 */
import { Color, Mesh, type BufferGeometry } from "three";
import { crag, tube, type Gradient } from "../../figure/geometry.ts";
import { addAura, glowing, painted, rough } from "../creature.ts";
import { floating, nodding, Sculpture, striking, type Limb, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { column, faceted, spike, stone } from "./crystals.ts";
import { jointed, type Pieces } from "./traced.ts";

type Surface = "stone" | "gloss" | "jaw" | "void" | "eyes" | "ember";

const RED = 0xd80f38;
const SPIKE: Gradient = [[0, 0x14121c], [0.3, 0x32070f], [0.6, 0x8a061c], [1, 0xd00c30]];
const PLATE: Gradient = [[-1, 0x4a0612], [0, 0x8c0a1e], [1, 0xc01a30]];

const thorn = (from: Point, to: Point, radius: number, sides = 5) => spike(from, to, radius, SPIKE, sides);
const plate = (size: Point, at: Point, seed: number, lean = 0) => stone(size, at, seed, (_x, y) => [y, PLATE], { sides: 7, lean });
/** Black, and red towards one end: 1 is the upper one and -1 the lower one, 0 are both */
const piece = (size: Point, at: Point, seed: number, end: 1 | -1 | 0 = -1, lean = 0, sides = 7) => stone(size, at, seed, (x, y) => {
  const out = end === 0 ? Math.abs(y) : y * end;
  return [out + Math.abs(x) * 0.22, [[-1, 0x17182a], [0.5, 0x1c1828], [0.78, 0x5a0718], [1.1, 0xc40a2c]]];
}, { sides, lean });

/** Lines of light in the cracks between the stones */
const crack = (points: Point[], radius = 0.014) => tube(points, points.map((_, index) => (index === 0 || index === points.length - 1 ? 0.003 : radius)), 4);

function trunk(): Pieces<Surface> {
  const back = ([[[0.6, 0.56, 0.36], [0.06, 2.66, -0.46]], [[0.44, 0.5, 0.32], [0.05, 2.24, -0.46]], [[0.34, 0.44, 0.28], [0.06, 1.86, -0.34]], [[0.26, 0.38, 0.24], [0.08, 1.54, -0.24]]] as [Point, Point][]).map(([size, at], index) => plate(size, at, 1600 + index));
  return {
    gloss: [
      column([[0.08, 1.26, 0.02], [0.08, 1.52, 0.02], [0.05, 1.86, 0.02], [0.04, 2.22, -0.04], [0.08, 2.6, -0.1], [0.08, 2.9, -0.14]], [[0.16, 0.14], [0.3, 0.24], [0.42, 0.34], [0.54, 0.44], [0.5, 0.42], [0.24, 0.24]], 1610, { sides: 9, uneven: 0.2 }),
      crag(0.52, 0.74, 0.56, 1611, 11, 4).rotateZ(-0.24).translate(0.44, 2.36, 0.02), crag(0.42, 0.66, 0.5, 1612, 11, 4).rotateZ(0.2).translate(-0.38, 2.3, 0), crag(0.44, 0.5, 0.36, 1613, 10, 4).translate(0.12, 1.84, 0.24), crag(0.34, 0.4, 0.3, 1614, 10, 4).translate(-0.18, 1.76, 0.2),
    ],
    stone: [
      ...back,
      /* the long spikes behind its shoulders, three on its left side and one on its right side */
      thorn([-0.4, 2.56, -0.14], [-0.62, 3.2, -0.22], 0.14), thorn([-0.48, 2.42, 0.04], [-0.7, 2.62, 0.06], 0.08),
      thorn([0.42, 2.62, -0.12], [0.64, 3.2, -0.2], 0.14), thorn([0.52, 2.48, 0], [1.1, 3.26, -0.06], 0.18, 6), thorn([0.6, 2.36, 0.1], [0.92, 2.64, 0.14], 0.09),
      thorn([-0.16, 2.66, -0.46], [-0.3, 2.86, -0.74], 0.09), thorn([0.3, 2.62, -0.46], [0.42, 2.82, -0.74], 0.09), thorn([-0.3, 2.24, -0.4], [-0.42, 2.3, -0.68], 0.08), thorn([0.4, 2.2, -0.42], [0.5, 2.26, -0.7], 0.08),
      /* what frames its chest below the hood */
      thorn([0.26, 2.0, 0.34], [0.34, 2.5, 0.46], 0.12), thorn([-0.3, 2.02, 0.3], [-0.44, 2.42, 0.42], 0.09), plate([0.26, 0.34, 0.16], [0.16, 2.0, 0.44], 1604, -0.3), plate([0.2, 0.28, 0.14], [-0.22, 1.98, 0.42], 1605, 0.3), plate([0.18, 0.3, 0.12], [-0.02, 1.86, 0.44], 1606),
    ],
    ember: [
      crack([[-0.3, 1.84, 0.34], [-0.2, 1.68, 0.36], [-0.06, 1.62, 0.34], [0.02, 1.44, 0.28]]), crack([[0.3, 1.86, 0.4], [0.2, 1.7, 0.42], [0.22, 1.54, 0.32], [0.12, 1.36, 0.24]]), crack([[0.02, 1.78, 0.44], [0.1, 1.64, 0.42], [0.06, 1.5, 0.34]]), crack([[0.5, 2.1, 0.28], [0.42, 1.92, 0.36], [0.44, 1.74, 0.26]]), crack([[-0.5, 2.1, 0.2], [-0.42, 1.92, 0.3], [-0.34, 1.66, 0.24]]),
      crack([[0.6, 2.6, 0.12], [0.62, 2.36, 0.24], [0.52, 2.2, 0.3]]),
    ],
  };
}

function hood(): Pieces<Surface> {
  return {
    void: [crag(0.4, 0.62, 0.24, 1620, 12, 4).translate(-0.06, 2.46, 0.24)],
    /* it hangs over the face, with teeth at its edge */
    gloss: [column([[-0.1, 2.74, 0.52], [0, 2.9, 0.26], [0.12, 2.92, -0.06], [0.14, 2.76, -0.34]], [[0.15, 0.12], [0.3, 0.2], [0.36, 0.24], [0.24, 0.16]], 1621, { sides: 8 }), column([[0.24, 2.78, 0.34], [0.26, 2.5, 0.4], [0.2, 2.2, 0.4]], [[0.13, 0.18], [0.12, 0.16], [0.08, 0.1]], 1622, { sides: 6 }), column([[-0.34, 2.76, 0.28], [-0.36, 2.5, 0.34], [-0.3, 2.22, 0.36]], [[0.1, 0.16], [0.09, 0.14], [0.06, 0.08]], 1623, { sides: 6 })],
    stone: [
      stone([0.5, 0.36, 0.84], [-0.02, 3.0, 0.12], 1624, (_x, y) => [y, [[-1, 0x1c0c14], [-0.1, 0x5c0a18], [0.6, 0xa81028], [1, 0xc83a48]]], { sides: 8, lean: -0.16 }),
      thorn([-0.1, 2.98, 0.46], [-0.12, 2.94, 0.8], 0.13), thorn([-0.24, 2.82, 0.46], [-0.24, 2.6, 0.62], 0.06), thorn([-0.06, 2.84, 0.52], [-0.06, 2.62, 0.66], 0.06), thorn([0.12, 2.8, 0.5], [0.12, 2.58, 0.6], 0.06),
      thorn([-0.36, 2.6, 0.36], [-0.5, 2.5, 0.54], 0.06), thorn([0.3, 2.56, 0.44], [0.42, 2.42, 0.6], 0.07), thorn([0.22, 2.3, 0.46], [0.14, 2.06, 0.6], 0.07),
      /* small horns around the face */
      ...[-0.2, -0.06, 0.08].map((x, index) => thorn([x, 2.62, 0.38], [x * 1.2 - 0.01, 2.78 + (index % 2) * 0.05, 0.5], 0.04, 4)),
    ],
    jaw: [column([[-0.24, 2.36, 0.38], [-0.18, 2.2, 0.48], [-0.04, 2.13, 0.53], [0.1, 2.2, 0.48], [0.16, 2.36, 0.38]], [0.02, 0.05, 0.062, 0.05, 0.02], 1625, { sides: 5 })],
    eyes: [
      ...[-1, 1].flatMap((side) => [[0.042, 2.6, 0.03], [0.095, 2.55, 0.026], [0.05, 2.5, 0.024], [0.04, 2.42, 0.014]].map(([x, y, size], index) => crag(size * 1.3, size * 2.2, 0.05, 1630 + index, 6, 1).rotateZ(side * -0.5).translate(-0.06 + side * x, y, 0.385))),
      crag(0.03, 0.06, 0.04, 1640, 6, 1).translate(-0.06, 2.63, 0.39),
    ],
  };
}

/** Impact is two casts in a row, and in the game's animations a punch with the right hand and then one with the left. */
const PUNCHES: Record<number, [side: 1 | -1, thrust: number]> = { 38102: [-1, 0.35], 37784: [1, 0.2] };
const arm = (side: 1 | -1): Motion => (part, moment) => {
  const { action } = moment.pose;
  const punch = PUNCHES[action?.skill ?? 0];
  striking(side, 1)(part, punch ? { ...moment, strike: 0 } : moment);
  part.position.z = 0;
  part.rotation.y = part.rotation.z = 0;
  if (punch?.[0] !== side) return;
  const since = action!.since ?? 0;
  const rise = (from: number) => Math.min(1, Math.max(0, (since - from) / 0.25));
  const [back, ahead, over] = [rise(0), rise(punch[1]), 1 - rise(punch[1] + 0.5)];
  part.rotation.x += (0.25 * back * (1 - ahead) - 0.65 * ahead) * over;
  part.rotation.z = -side * 0.22 * ahead * over;
  part.position.z = 0.15 * ahead * over;
};

/** The lights, and the stones that have no gradient */
const CRIMSON = { gloss: 0x1b1b2a, glossGlow: 0x24040c, aura: 0xe0041c, stoneGlow: 0x2a0108, stoneAura: 0xe8041e, jaw: 0x6e7286, eyes: 0xff8a14, ember: RED };
const JADE: typeof CRIMSON = { gloss: 0x13242e, glossGlow: 0x08101a, aura: 0x74245c, stoneGlow: 0x06161c, stoneAura: 0x74245c, jaw: 0x6a4060, eyes: 0xffc83c, ember: 0xb83080 };

export const cairn = (scale: number): Sculpture => construct(scale, CRIMSON);

function construct(scale: number, colors: typeof CRIMSON): Sculpture {
  const gloss = faceted(rough(colors.gloss, { metalness: 0.55, roughness: 0.2, emissive: colors.glossGlow }, { contrast: 0.9, depth: 0.8 }));
  addAura(gloss, colors.aura, 0.42);
  const painting = faceted(painted({ metalness: 0.3, roughness: 0.24, emissive: colors.stoneGlow, emissiveIntensity: 0.8 }, { contrast: 0.5, depth: 0.5 }));
  addAura(painting, colors.stoneAura, 0.55);
  const jaw = faceted(rough(colors.jaw, { metalness: 0.4, roughness: 0.2 }, { contrast: 0.5 }));
  const part = jointed<Surface>({ gloss, stone: painting, jaw, void: rough(0x0b0508, { roughness: 0.6 }), eyes: glowing(colors.eyes, 2.8), ember: glowing(colors.ember, 1.7) });

  /** A piece that hangs in the air by itself */
  const drifting = (at: Point, phase: number, stones: BufferGeometry[], from: Point = [0, 0, 0], height = 0.035): Limb => part(at, floating(phase, height), { stone: stones }, from);
  const [right, left]: Point[] = [[-0.62, 2.3, 0], [0.62, 2.2, 0]];
  return new Sculpture({
    height: 3.2,
    limbs: [
      {
        ...part([0.05, 1.9, 0], floating(0, 0.045), trunk()),
        limbs: [part([0, 2.6, 0], nodding(0.12), hood(), [0.05, 1.9, 0])],
      },
      { at: right, motion: arm(-1), shapes: [], limbs: [
        /* a forearm with claws that point up */
        drifting([-0.72, 2.24, 0.06], 1, [
          piece([0.4, 0.86, 0.38], [-0.74, 2.2, 0.06], 1650, -1, 0.16), thorn([-0.7, 1.94, 0.08], [-0.6, 1.62, 0.12], 0.13),
          thorn([-0.84, 2.44, 0.04], [-1.14, 2.64, 0.02], 0.07), thorn([-0.8, 2.52, 0.08], [-0.98, 2.8, 0.08], 0.07), thorn([-0.86, 2.34, 0.12], [-1.16, 2.42, 0.18], 0.06), thorn([-0.66, 2.52, 0.12], [-0.72, 2.72, 0.2], 0.05), ...[0, 1, 2].map((index) => thorn([-0.6, 2.38 - index * 0.13, 0.12], [-0.46, 2.4 - index * 0.13, 0.2], 0.035, 4)),
        ], right),
        drifting([-0.9, 1.62, 0.1], 2, [piece([0.27, 0.62, 0.24], [-0.9, 1.6, 0.1], 1651, 0, 0.08), thorn([-0.89, 1.8, 0.1], [-0.88, 2.06, 0.1], 0.09), thorn([-0.9, 1.4, 0.1], [-0.86, 1.12, 0.1], 0.08)], right),
        drifting([-0.64, 1.6, 0.16], 3.2, [piece([0.17, 0.32, 0.14], [-0.64, 1.6, 0.16], 1652, 0, -0.5), thorn([-0.66, 1.52, 0.16], [-0.74, 1.36, 0.16], 0.05)], right),
        /* the hooked claw */
        drifting([-0.72, 0.98, 0.2], 4.1, [
          piece([0.44, 0.42, 0.36], [-0.68, 1.1, 0.18], 1653, 1, -0.3), piece([0.28, 0.5, 0.3], [-0.84, 0.84, 0.2], 1654, -1, 0.3), thorn([-0.8, 1.16, 0.18], [-0.88, 1.42, 0.16], 0.09),
          thorn([-0.84, 0.72, 0.22], [-0.46, 0.5, 0.36], 0.1), thorn([-0.94, 0.78, 0.2], [-0.72, 0.44, 0.3], 0.07), thorn([-0.52, 1.1, 0.22], [-0.38, 0.84, 0.3], 0.08),
        ], right),
      ] },
      { at: left, motion: arm(1), shapes: [], limbs: [
        drifting([0.76, 1.98, 0.06], 1.6, [piece([0.52, 0.6, 0.48], [0.72, 1.92, 0.06], 1660, 1, 0.2), thorn([0.8, 2.06, 0.06], [1.2, 2.28, 0.06], 0.14), thorn([0.68, 2.1, 0.18], [0.92, 2.4, 0.22], 0.08), thorn([0.76, 1.72, 0.08], [0.82, 1.48, 0.1], 0.1)], left),
        drifting([0.86, 1.28, 0.12], 2.7, [piece([0.31, 0.7, 0.3], [0.86, 1.26, 0.12], 1661, 0, -0.18), thorn([0.92, 1.48, 0.12], [1.0, 1.8, 0.12], 0.11), thorn([0.82, 1.02, 0.12], [0.78, 0.86, 0.12], 0.09)], left),
        /* a fist */
        drifting([0.72, 0.62, 0.22], 3.6, [
          piece([0.46, 0.46, 0.46], [0.72, 0.6, 0.22], 1662, 1), ...[0, 1, 2, 3].map((index) => piece([0.13, 0.32, 0.17], [0.56 + index * 0.11, 0.52, 0.42 - Math.abs(index - 1.5) * 0.03], 1663 + index, -1, 0, 8)), thorn([0.82, 0.74, 0.18], [0.9, 1.06, 0.16], 0.09), thorn([0.52, 0.62, 0.2], [0.4, 0.74, 0.2], 0.06),
        ], left),
      ] },
      /* its right thigh ends in the air, the left one has a leg below it */
      drifting([-0.32, 1.26, 0.04], 5, [
        stone([0.56, 0.68, 0.42], [-0.32, 1.26, 0.04], 1670, (x, y) => [Math.max(Math.abs(y), Math.abs(x)), [[0, 0x5e5560], [0.45, 0x3c2230], [0.75, 0x7a0a20], [1.05, 0xd01034]]], { sides: 7, lean: 0.5 }), thorn([-0.46, 1.42, 0.04], [-0.58, 1.82, 0], 0.13), thorn([-0.22, 1.06, 0.08], [-0.3, 0.72, 0.14], 0.12), thorn([-0.42, 1.12, 0.14], [-0.5, 0.86, 0.2], 0.07),
      ], [0, 0, 0], 0.04),
      drifting([0.26, 1.1, 0.02], 5.8, [
        piece([0.52, 0.74, 0.46], [0.26, 1.1, 0.02], 1671, 1, -0.24), thorn([0.36, 1.28, 0.02], [0.5, 1.66, 0], 0.12), thorn([0.14, 1.3, 0.1], [0.02, 1.5, 0.14], 0.1), thorn([0.2, 0.84, 0.04], [0.08, 0.6, 0.06], 0.14),
      ], [0, 0, 0], 0.04),
      drifting([0.06, 0.62, 0.02], 6.7, [plate([0.26, 0.36, 0.24], [0.08, 0.64, 0.02], 1672, 0.3), thorn([-0.02, 0.72, 0.02], [-0.12, 0.92, 0], 0.08), thorn([0.14, 0.62, 0.04], [0.26, 0.5, 0.08], 0.07)]),
      drifting([0, 0.28, 0.04], 7.5, [piece([0.28, 0.44, 0.26], [0, 0.32, 0.04], 1673, 0), thorn([0, 0.24, 0.04], [0.02, 0, 0.06], 0.12), thorn([0.02, 0.42, 0.04], [0.08, 0.56, 0.03], 0.09)]),
    ],
  }, scale);
}

/** A Jade Scout of the Mursaat Overseer is built like Cairn, in dark teal with magenta edges: the red of the gradients turns into magenta, their black into teal. */
export function jadeScout(scale: number): Sculpture {
  const sculpture = construct(scale * 1.47, JADE);
  const [dark, edge, color] = [new Color(0x1a4652), new Color(0xa82c6c), new Color()];
  sculpture.root.traverse((part) => {
    const painted = part instanceof Mesh ? part.geometry.getAttribute("color") : undefined;
    for (let index = 0; index < (painted?.count ?? 0); index++) {
      color.lerpColors(dark, edge, Math.min(1, Math.max(0, painted!.getX(index) * 2 - 0.45)));
      painted!.setXYZ(index, color.r, color.g, color.b);
    }
  });
  return sculpture;
}
