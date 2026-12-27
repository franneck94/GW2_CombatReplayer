/* The Mursaat Overseer and his jade scouts: pieces of a game, so they stand on feet like those of chess pieces */
import type { MeshStandardMaterial } from "three";
import { ball, box, cone, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { metal, rough, starry } from "../creature.ts";
import { all, both, floating, nodding, Sculpture, striking, waving, type Limb } from "../sculpture.ts";

export interface OverseerSkins {
  foot: MeshStandardMaterial;
  body: MeshStandardMaterial;
  armor: MeshStandardMaterial;
  cloth: MeshStandardMaterial;
  dark: MeshStandardMaterial;
}

/** Everything above it moves. */
const FOOT = 0.6;

function pedestal({ foot, armor, cloth, dark }: OverseerSkins): Limb {
  const quarters = [0, 1, 2, 3].map((side) => (side * Math.PI) / 2);
  return {
    shapes: [
      [foot, ...quarters.map((angle) => plate([[0.08, 0], [0.54, 0], [0.53, 0.06], [0.42, 0.14], [0.345, 0.28], [0.32, 0.43], [0.37, 0.56], [0.33, FOOT], [0.08, FOOT]], 0.075, 0.02).rotateY(angle + Math.PI / 4)), box(0.62, 0.04, 0.62).translate(0, 0.02, 0), box(0.44, 0.04, 0.44).translate(0, FOOT - 0.02, 0)],
      [cloth, turned([[0.5, 0.03], [0.4, 0.13], [0.33, 0.28], [0.305, 0.42], [0.345, 0.57]], 4, Math.PI / 4)],
      [dark, ...quarters.map((angle) => plate([[-0.075, 0], [0.075, 0], [0.05, 0.22], [0.06, 0.42], [-0.06, 0.42], [-0.05, 0.22]], 0.04, 0.01).rotateX(-0.3).translate(0, 0.05, 0.345).rotateY(angle))],
      [armor, ...quarters.map((angle) => plate([[-0.035, 0], [0.035, 0], [0.055, 0.1], [0, 0.17], [-0.055, 0.1]], 0.03).rotateX(-0.12).translate(0, 0.32, 0.25).rotateY(angle))],
    ],
  };
}

/** Bare and slender, with greaves and a long strip of cloth between the legs */
function legs({ body, armor, cloth }: OverseerSkins): Limb {
  const forward = (side: number) => (side > 0 ? 0.045 : -0.02);
  return {
    shapes: [
      [body, ...both((side) => tube([[side * 0.085, 1.74, 0], [side * 0.112, 1.56, 0.03 + forward(side)], [side * 0.098, 1.34, 0.045 + forward(side) * 1.6], [side * 0.082, 1.2, 0.04 + forward(side) * 1.8], [side * 0.088, 1.04, 0.005 + forward(side)], [side * 0.07, 0.74, forward(side)]], [0.09, 0.104, 0.079, 0.06, 0.066, 0.04], 11)), ...both((side) => ball(0.055, 2).scale(1, 0.62, 2).translate(side * 0.074, FOOT + 0.045, 0.045 + forward(side)))],
      [armor, ...both((side) => tube([[side * 0.083, 1.17, 0.045 + forward(side) * 1.8], [side * 0.089, 1.03, 0.008 + forward(side)], [side * 0.071, 0.72, forward(side)]], [0.07, 0.077, 0.05], 9)), ...both((side) => plate([[-0.055, -0.1], [0.055, -0.1], [0.068, 0.04], [0, 0.16], [-0.068, 0.04]], 0.035).rotateX(-0.08).translate(side * 0.083, 1.2, 0.1 + forward(side) * 1.8)), ...both((side) => plate([[0, -0.07], [side * 0.1, 0.05], [0, 0.03]], 0.02).translate(side * 0.13, 1.16, 0.02 + forward(side)))],
      [cloth, plate([[-0.055, 0], [0.055, 0], [0.075, -0.45], [0.05, -0.8], [-0.05, -0.8], [-0.075, -0.45]], 0.012).rotateX(-0.045).translate(0, 1.78, 0.155)],
      /* a torn cloak that hangs from his left hip and blows to the side */
      [cloth, plate([[0.1, 1.8], [0.2, 1.8], [0.3, 1.45], [0.42, 1.12], [0.55, 0.82], [0.46, 0.9], [0.47, 0.7], [0.39, 0.92], [0.35, 0.78], [0.29, 1.05], [0.22, 1.3], [0.13, 1.55]], 0.012).translate(0, 0, -0.08),
        plate([[-0.11, 1.8], [-0.2, 1.8], [-0.27, 1.4], [-0.33, 1.05], [-0.29, 1.12], [-0.27, 0.95], [-0.22, 1.2], [-0.15, 1.45]], 0.012).translate(0, 0, -0.08)],
      [armor, ...both((side) => box(0.012, 0.8, 0.02).rotateZ(side * 0.012).rotateX(-0.045).translate(side * 0.062, 1.38, 0.176))],
    ],
    limbs: both((side): Limb => ({
      /* thin tails from the belt down to the feet */
      at: [side * 0.17, 1.8, -0.06], motion: waving("z", 0.03, 0.8),
      shapes: [[cloth, plate([[-0.035, 0], [0.035, 0], [side * 0.09 + 0.022, -0.6], [side * 0.13 + 0.01, -1.02], [side * 0.13 - 0.01, -1.02], [side * 0.09 - 0.022, -0.6]], 0.014).rotateY(side * 0.7)]],
    })),
  };
}

function chest({ body, armor, dark }: OverseerSkins): Limb {
  /** Two broad plates that lie over the shoulder, each with a point that hangs down at the outside */
  const pauldron = (side: number) => [
    ...[0, 1].map((row) => plate([[0, 0.02], [side * 0.14, 0.1 - row * 0.02], [side * 0.3, 0.05], [side * 0.42 - side * row * 0.04, -0.12], [side * 0.27, -0.035], [side * 0.14, -0.06], [0, -0.05]], 0.05, 0.012)
      .rotateX(-0.12 + row * 0.16).translate(side * 0.11, 2.23 - row * 0.085, 0.015 + row * 0.055)),
    ball(0.115, 2).scale(1.25, 0.62, 1.05).translate(side * 0.22, 2.21, -0.015),
    ...[0, 1, 2].map((index) => cone(0.022, 0.13 - index * 0.02, 5).rotateZ(-side * (0.5 + index * 0.45)).translate(side * (0.24 + index * 0.075), 2.3 - index * 0.04, -0.03)),
  ];
  return {
    shapes: [
      [body, tube([[0, 1.78, 0], [0, 1.92, 0.005], [0, 2.06, 0.015], [0, 2.17, 0.005], [0, 2.26, 0]], [0.115, 0.118, 0.158, 0.15, 0.052], 14).scale(1.14, 1, 0.86), ...both((side) => ball(0.085, 2).scale(1, 0.72, 0.5).translate(side * 0.078, 2.1, 0.115)), ...[1.83, 1.89, 1.95].flatMap((y) => both((side) => ball(0.036, 1).scale(1.15, 0.8, 0.5).translate(side * 0.038, y, 0.105))), ...both((side) => ball(0.075, 2).translate(side * 0.19, 2.15, 0))],
      [armor, ...both(pauldron).flat(),
        turned([[0.115, 1.68], [0.168, 1.73], [0.182, 1.79], [0.165, 1.85], [0.14, 1.89], [0.128, 1.93]], 16).scale(1.08, 1, 0.86),
        rod(0.075, 0.062, 0.05, 14).rotateX(Math.PI / 2).translate(0, 1.79, 0.165), ...both((side) => ring(0.05, 0.016, Math.PI * 1.5).rotateY(side * 0.45).translate(side * 0.115, 1.8, 0.135)), ...both((side) => ring(0.032, 0.012, Math.PI * 1.5).rotateY(side * 0.8).translate(side * 0.165, 1.77, 0.09)),
        /* a harness in the shape of a V with a high collar */
        ...both((side) => plate([[0, 0], [side * 0.05, 0], [side * 0.15, 0.17], [side * 0.09, 0.2]], 0.025).rotateX(-0.12).translate(0, 2.02, 0.15)), plate([[-0.035, 0.03], [0.035, 0.03], [0, -0.1]], 0.03).translate(0, 2.02, 0.16),
        /* ornaments that curl over the belt and the chest */
        ...both((side) => tube([[0, 1.74, 0.19], [side * 0.07, 1.76, 0.19], [side * 0.11, 1.83, 0.165], [side * 0.06, 1.87, 0.15], [side * 0.04, 1.83, 0.17]], [0.016, 0.014, 0.012, 0.009, 0.004], 5)),
        ...both((side) => tube([[side * 0.012, 2.05, 0.168], [side * 0.075, 2.14, 0.168], [side * 0.15, 2.17, 0.13], [side * 0.12, 2.21, 0.1]], [0.012, 0.012, 0.009, 0.003], 5)),
        turned([[0.07, 2.2], [0.085, 2.24], [0.075, 2.29]], 12)],
      [dark, plate([[-0.02, 0.1], [0.02, 0.1], [0.028, -0.1], [-0.028, -0.1]], 0.02).translate(0, 1.95, 0.122)],
    ],
  };
}

/** A pointed helmet that leaves only a narrow gap for the face */
function head({ body, armor, dark }: OverseerSkins): Limb {
  return {
    at: [0, 2.28, 0.01], motion: nodding(0.25),
    shapes: [
      [body, tube([[0, -0.06, 0], [0, 0.03, 0.005]], [0.045, 0.04], 8)],
      [dark, ball(0.068, 2).scale(0.9, 1.2, 0.95).translate(0, 0.1, 0.015)],
      [armor, turned([[0.076, 0.11], [0.081, 0.16], [0.066, 0.23], [0.034, 0.31], [0.008, 0.4], [0, 0.41]], 12).scale(0.95, 1, 1.05), ...both((side) => plate([[0, 0.12], [side * 0.05, 0.13], [side * 0.062, 0.03], [side * 0.022, -0.045], [side * 0.012, 0.04]], 0.02).rotateY(side * 0.5).translate(side * 0.014, 0.05, 0.075)), plate([[-0.012, 0.05], [0.012, 0.05], [0.006, -0.05], [-0.006, -0.05]], 0.02).translate(0, 0.12, 0.09), plate([[0.03, 0.1], [0.1, 0.1], [0.075, 0.24], [0.02, 0.38], [-0.03, 0.36]], 0.02).rotateY(Math.PI / 2).translate(0, 0.02, 0), ...both((side) => plate([[0, 0], [side * 0.03, 0.02], [side * 0.05, 0.17], [side * 0.006, 0.1]], 0.012).rotateX(-0.3).translate(side * 0.074, 0.11, -0.01)),
        /* a band above the face, from which points stand like flames */
        ring(0.078, 0.012).rotateX(Math.PI / 2).scale(0.95, 1, 1.05).translate(0, 0.19, 0), ...[-0.9, -0.45, 0, 0.45, 0.9].map((angle) => cone(0.018, 0.13 - Math.abs(angle) * 0.04, 4).translate(0, 0.055, 0).rotateX(-0.2).translate(0, 0.195, 0.076).rotateY(angle))],
    ],
  };
}

const arms = ({ body, armor, dark }: OverseerSkins): Limb[] => both((side): Limb => ({
  at: [side * 0.2, 2.15, 0], motion: striking(side, 0.9),
  shapes: [
    [body, tube([[0, 0, 0], [side * 0.075, -0.11, -0.005], [side * 0.155, -0.24, -0.005], [side * 0.235, -0.36, 0.05]], [0.06, 0.062, 0.046, 0.04], 9)],
    [armor, tube([[side * 0.165, -0.25, 0], [side * 0.235, -0.36, 0.05], [side * 0.27, -0.42, 0.08]], [0.056, 0.056, 0.037], 8), ...[0, 1, 2].map((index) => plate([[0, -0.03], [side * (0.13 - index * 0.025), 0.07], [side * 0.02, 0.04]], 0.018).rotateZ(-side * 0.35).translate(side * (0.18 + index * 0.028), -0.25 - index * 0.05, 0.015 + index * 0.018))],
    [dark, ball(0.036, 1).scale(0.9, 1.2, 0.8).translate(side * 0.29, -0.455, 0.1), ...[-1.5, -0.5, 0.5, 1.5].map((finger) => tube([[side * (0.29 + finger * 0.018), -0.47, 0.11], [side * (0.3 + finger * 0.035), -0.55, 0.15], [side * (0.29 + finger * 0.045), -0.62, 0.135], [side * (0.27 + finger * 0.04), -0.65, 0.1]], [0.018, 0.015, 0.01, 0.002], 5)), tube([[side * 0.27, -0.45, 0.11], [side * 0.21, -0.5, 0.16], [side * 0.22, -0.57, 0.16]], [0.018, 0.012, 0.002], 5)],
  ],
}));

export function overseerWith(skins: OverseerSkins, scale: number): Sculpture {
  return new Sculpture({
    height: 2.7,
    limbs: [pedestal(skins), { motion: floating(0, 0.004), shapes: [], limbs: [legs(skins), chest(skins), head(skins), ...arms(skins)] }],
  }, scale);
}

export function overseer(scale: number): Sculpture {
  return overseerWith({
    foot: rough(0x6e5c3c, { roughness: 0.6, metalness: 0.35 }, { contrast: 0.9, depth: 0.5 }), body: rough(0x5c4c34, { roughness: 0.6, metalness: 0.3 }, { contrast: 1.05, depth: 0.7 }),
    armor: metal(0x6c5c40, { roughness: 0.42, metalness: 0.7 }), cloth: rough(0x474334, { roughness: 0.85 }, { contrast: 0.9, depth: 0.5 }), dark: rough(0x2c3440, { roughness: 0.5, metalness: 0.5 }),
  }, scale);
}

/** Crystals that grow like a crown out of a foot of pale stone, in meters */
export function jadeScout(scale: number): Sculpture {
  const [stone, crystal] = [rough(0xc09c8e, {}, { contrast: 0.6 }), starry(0x2a1230, 0x9a4a74, { stars: 0, shine: 0.55, roughness: 0.24, metalness: 0.35 }, { contrast: 0.9 })];
  const grown = (width: number, height: number, lean: number, turn: number, out: number, from = 1.05) => shard(width, height, width * 0.72, 6).translate(0, height * 0.38, 0).rotateX(lean).translate(0, from, out).rotateY(turn);
  const crown = [0, 1, 2, 3, 4, 5].map((index) => grown(0.62, 2.2 + (index % 2) * 0.5, 0.3 + (index % 3) * 0.08, index * 1.05 + 0.3, 0.26));
  return new Sculpture({
    height: 4.7,
    limbs: [
      { shapes: [[stone, turned([[0.78, 0], [0.76, 0.1], [0.56, 0.32], [0.45, 0.62], [0.48, 0.86], [0.64, 1.08], [0.6, 1.2], [0.45, 1.1]], 6), ...[0, 1, 2, 3, 4, 5].map((side) => plate([[-0.17, 0], [0.17, 0], [0.24, 0.3], [0.1, 0.42], [-0.1, 0.42], [-0.24, 0.3]], 0.12, 0.03).rotateX(0.22).translate(0, 0.86, 0.46).rotateY((side * Math.PI) / 3 + Math.PI / 6))]] },
      {
        motion: all(floating(1, 0.01), waving("y", 0.03, 0.5)),
        shapes: [[crystal, grown(0.95, 3.4, 0.04, 0, 0, 1), ...crown, ...both((side) => [grown(0.5, 2.7, 0.72, side * Math.PI / 2, 0.42, 2), grown(0.4, 2.2, 1, side * Math.PI / 2 + 0.35, 0.4, 1.9), grown(0.36, 1.9, 0.86, side * Math.PI / 2 - 0.4, 0.4, 1.7)]).flat(), grown(0.45, 1.9, 0.5, Math.PI, 0.4, 2.1), grown(0.42, 1.5, 0.55, 0, 0.45, 1.5)]],
      },
    ],
  }, scale);
}
