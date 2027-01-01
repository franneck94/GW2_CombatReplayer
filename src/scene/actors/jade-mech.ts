/*
 * The mech of a mechanist: plates of bronze that float around jade. The places are measured in meters from the model of the game
 * (species 23549, shown at half its size). The forearms with their blades are models of their own there.
 */
import { Quaternion, Vector3, type BufferGeometry } from "three";
import { ball, box, loft, onSide, plate, ring, rod, tube, type Station } from "../figure/geometry.ts";
import { addAura, glowing, metal, rough } from "./creature.ts";
import { all, both, floating, lunging, Sculpture, striking, trudging, type Limb } from "./sculpture.ts";

type Point = [x: number, y: number, z: number];
type Outline = [number, number][];

/** A straight rod with closed ends from one point to another */
function beam(from: Point, to: Point, radius: number, sides = 10): BufferGeometry {
  const along = new Vector3(...to).sub(new Vector3(...from));
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
  return rod(radius, radius, along.length(), sides).applyQuaternion(turn).translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
}
/** An outline as it is seen from the front, from one depth to another */
const facing = (outline: Outline, back: number, front: number, bevel = 0.02) => plate(outline, front - back - bevel * 2, bevel).translate(0, 0, (back + front) / 2);
/** An outline of z and y as it is seen from the side, with its middle and its width in x */
const sideways = (outline: Outline, x: number, width: number, bevel = 0.015) => plate(outline, width - bevel * 2, bevel).rotateY(-Math.PI / 2).translate(x, 0, 0);
/** Something with corners like a machine, along its middle line */
const block = (stations: Station[], square = 0.45) => loft(stations, { sides: 24, steps: 3, square });
/** Changes the width or depth of a shape by the place */
function shaped(geometry: BufferGeometry, change: (place: Vector3) => void): BufferGeometry {
  const { position } = geometry.attributes;
  const place = new Vector3();
  for (let index = 0; index < position.count; index++) {
    change(place.fromBufferAttribute(position, index));
    position.setXYZ(index, place.x, place.y, place.z);
  }
  return geometry;
}
/** A wheel that faces the front */
const disc = (radius: number, depth: number, sides = 20) => rod(radius, radius, depth, sides).rotateX(Math.PI / 2);

type Parts = Partial<Record<"bronze" | "silver" | "frame" | "shade" | "jade" | "light", BufferGeometry[]>>;

function torso(): Parts {
  const pair = (build: (side: 1 | -1) => BufferGeometry[]) => both(build).flat();
  return {
    bronze: [
      /* the hood, which is open in front, and the chest below it */
      block([[0, 3.18, -0.14, 0.09, 0.1], [0, 3.1, -0.12, 0.17, 0.17], [0, 2.92, -0.1, 0.25, 0.22], [0, 2.7, -0.08, 0.32, 0.3], [0, 2.55, -0.06, 0.34, 0.32]], 0.7),
      block([[0, 2.7, -0.06, 0.32, 0.26], [0, 2.56, 0.02, 0.4, 0.36], [0, 2.3, 0.07, 0.42, 0.4], [0, 2.1, 0.08, 0.41, 0.36], [0, 2.0, 0.06, 0.34, 0.28]], 0.62),
      /* the frame around the face goes from the top of the hood to the middle of the chest */
      ...pair((side) => [
        tube([[side * 0.07, 3.17, -0.02], [side * 0.15, 3.0, 0.13], [side * 0.27, 2.72, 0.26], [side * 0.24, 2.5, 0.38], [side * 0.08, 2.33, 0.49]], [0.035, 0.045, 0.055, 0.05, 0.04], 6),
        disc(0.1, 0.07, 18).rotateY(Math.PI / 2).translate(side * 0.2, 2.78, 0.12),
      ]),
      ...pair((side) => [tube([[side * 0.1, 3.02, 0.16], [side * 0.18, 2.84, 0.3], [side * 0.17, 2.64, 0.38], [side * 0.075, 2.4, 0.5]], [0.02, 0.03, 0.03, 0.022], 6)]),
      facing([[-0.05, 3.06], [0.05, 3.06], [0.115, 2.9], [0.055, 2.68], [-0.055, 2.68], [-0.115, 2.9]], 0.1, 0.35),
      facing([[-0.05, 2.36], [0.05, 2.36], [0.04, 2.26], [-0.04, 2.26]], 0.3, 0.53),
      ring(0.05, 0.016).translate(0, 2.66, 0.39),
      facing([[-0.13, 1.72], [0.13, 1.72], [0.1, 1.65], [-0.1, 1.65]], 0, 0.3),
      /* where the pipes of jade are plugged in */
      ...pair((side) => [ring(0.075, 0.03).rotateX(-0.8).translate(side * 0.22, 2.77, -0.41), ring(0.07, 0.028).rotateX(-0.6).translate(side * 0.19, 2.55, -0.42)]),
    ],
    /* around the core, and the back */
    frame: [
      ring(0.165, 0.028).translate(0, 1.99, 0.4),
      ring(0.1, 0.03).translate(0, 2.3, -0.34),
      block([[0, 2.68, -0.19, 0.27, 0.15], [0, 2.56, -0.19, 0.34, 0.17], [0, 2.3, -0.18, 0.36, 0.17], [0, 2.1, -0.14, 0.34, 0.16], [0, 2.0, -0.1, 0.27, 0.14]], 0.62),
    ],
    silver: [
      /* the worn plates at both sides of the round core */
      ...pair((side) => [plate([[-0.17, 0.12], [0.02, 0.25], [0.17, 0.2], [0.18, -0.14], [0.06, -0.25], [-0.1, -0.16]].map(([x, y]) => [x * side, y]), 0.03, 0.02).rotateX(-0.12).rotateY(side * 0.72).translate(side * 0.29, 2.25, 0.4)]),
      facing([[-0.03, 3.03], [0.03, 3.03], [0.05, 2.9], [0.025, 2.72], [-0.025, 2.72], [-0.05, 2.9]], 0.32, 0.385, 0.014),
      ring(0.115, 0.018).translate(0, 1.99, 0.43),
    ],
    shade: [
      /* the inside of the hood */
      block([[0, 3.1, 0.02, 0.09, 0.12], [0, 2.94, 0.1, 0.17, 0.17], [0, 2.72, 0.16, 0.24, 0.19], [0, 2.52, 0.24, 0.2, 0.2], [0, 2.34, 0.34, 0.07, 0.16]], 0.75),
      box(0.07, 0.28, 0.1).rotateX(-0.25).translate(0, 2.5, 0.44),
      ...pair((side) => [beam([side * 0.09, 2.66, 0.3], [side * 0.05, 2.36, 0.47], 0.02, 6)]),
      ball(0.29, 3).scale(1, 1, 0.95).translate(0, 1.95, 0.07),
      disc(0.15, 0.08).translate(0, 1.99, 0.37),
      ...[1.78, 1.86].map((y, index) => ring(0.24 + index * 0.04, 0.02).rotateX(Math.PI / 2).translate(0, y, 0.07)),
      box(0.4, 0.3, 0.1).translate(0, 2.66, -0.34),
    ],
    jade: [
      ball(0.22, 2).translate(0, 1.93, -0.13),
      ...pair((side) => [beam([side * 0.24, 2.8, -0.45], [side * 0.54, 3.31, -0.98], 0.062, 12), beam([side * 0.2, 2.57, -0.47], [side * 0.5, 2.86, -0.91], 0.05, 12), ball(0.16, 2).translate(side * 0.38, 2.34, 0.08)]),
    ],
    light: [
      ball(0.036, 2).scale(1, 1, 0.6).translate(0, 2.66, 0.4),
      /* the eyes */
      ...pair((side) => [beam([side * 0.082, 2.99, 0.34], [side * 0.042, 2.71, 0.365], 0.013, 6)]),
      ball(0.075, 2).scale(1, 1, 0.5).translate(0, 1.99, 0.41),
      ...Array.from({ length: 16 }, (_, index) => box(0.018, 0.026, 0.02).translate(0, 0.14, 0.415).rotateZ((index / 16) * Math.PI * 2).translate(0, 1.99, 0)),
    ],
  };
}

function hips(): Parts {
  return {
    bronze: [
      block([[0, 1.55, -0.12, 0.05, 0.08], [0, 1.47, -0.11, 0.17, 0.19], [0, 1.36, -0.11, 0.16, 0.18], [0, 1.2, -0.1, 0.12, 0.13], [0, 1.08, -0.09, 0.05, 0.08]], 0.7),
      ring(0.085, 0.022).rotateX(-0.7).translate(0, 1.46, 0.05),
      ...both((side) => facing(([[0.37, 1.79], [0.33, 1.835], [0.22, 1.72], [0.127, 1.587], [0.16, 1.53], [0.26, 1.62], [0.35, 1.73]] as Outline).map(([x, y]) => [x * side, y]), -0.18, 0.18)),
      ...both((side) => ring(0.07, 0.022).rotateY(side * 0.95).translate(side * 0.15, 1.22, -0.03)),
    ],
    shade: [facing([[-0.05, 1.36], [0.05, 1.36], [0.035, 1.12], [-0.035, 1.12]], -0.1, 0.09), ...both((side) => disc(0.055, 0.1).rotateY(side * 0.95).translate(side * 0.13, 1.22, -0.045))],
    light: [ball(0.075, 2).scale(1, 1, 0.5).rotateX(-0.7).translate(0, 1.46, 0.05)],
  };
}

const PAULDRON: Outline = [[0.673, 2.85], [0.723, 2.89], [0.872, 2.89], [1.045, 2.8], [1.182, 2.69], [1.306, 2.55], [1.293, 2.4], [1.182, 2.31], [1.033, 2.45], [0.822, 2.475], [0.686, 2.6]];
/** The left shoulder: a pauldron of several plates and the horn of jade on it */
function shoulder(): Parts {
  return {
    bronze: [
      facing(PAULDRON, -0.29, 0.37, 0.03),
      facing([[0.5, 2.475], [0.7, 2.525], [0.822, 2.475], [1.045, 2.43], [1.035, 2.37], [0.86, 2.4], [0.735, 2.34], [0.586, 2.24], [0.475, 2.4]], -0.3, 0.4),
      facing([[0.487, 2.2], [0.5, 2.29], [0.62, 2.27], [0.69, 2.2], [0.624, 2.1]], -0.2, 0.3),
      /* the cuff around the upper arm */
      ring(0.17, 0.045).rotateX(Math.PI / 2).scale(1.05, 1.5, 1.15).rotateZ(0.52).translate(0.83, 2.1, 0.05),
    ],
    silver: [
      /* worn faces of the pauldron in front and at the back */
      ...[-0.29, 0.37].map((z) => facing(PAULDRON.map(([x, y]) => [0.99 + (x - 0.99) * 0.74, 2.63 + (y - 2.63) * 0.68]), z - 0.018, z + 0.018, 0.012)),
      facing([[0.7, 2.905], [0.87, 2.91], [1.05, 2.82], [1.2, 2.7], [1.18, 2.66], [1.03, 2.77], [0.86, 2.86], [0.71, 2.86]], -0.13, 0.21),
    ],
    shade: [
      facing([[0.549, 2.79], [0.6, 2.8], [0.611, 2.935], [0.673, 2.95], [0.78, 2.91], [0.78, 2.55], [0.673, 2.54], [0.549, 2.52]], -0.24, 0.32),
      facing([[0.6, 2.62], [1.2, 2.5], [1.03, 2.38], [0.62, 2.42]], -0.23, 0.31),
      ...[0, 1, 2].map((index) => box(0.045, 0.045, 0.02).translate(0.6 + index * 0.004, 2.62 + index * 0.075, 0.325)),
    ],
    jade: [
      /* the horn is as broad as a shield, and its end turns up again */
      loft([[0.84, 2.965, 0.05, 0.004, 0.05], [0.98, 2.95, 0.05, 0.04, 0.2], [1.17, 2.87, 0.05, 0.06, 0.28], [1.34, 2.75, 0.05, 0.09, 0.29], [1.46, 2.62, 0.05, 0.11, 0.24], [1.47, 2.51, 0.05, 0.05, 0.13]], { sides: 18, square: 0.85, round: 0.5 }),
      loft([[1.42, 2.62, 0.05, 0.09, 0.23], [1.56, 2.66, 0.05, 0.08, 0.17], [1.635, 2.78, 0.05, 0.055, 0.11], [1.61, 2.9, 0.05, 0.035, 0.06], [1.51, 2.975, 0.05, 0.003, 0.005]], { sides: 14, square: 0.85 }),
      ...[-0.14, 0.24].flatMap((z) => [ring(0.06, 0.018, 4.8).translate(1.5, 2.66, z), ring(0.022, 0.014).translate(1.5, 2.66, z)]),
      tube([[1.57, 3.11, 0.05], [1.65, 3.075, 0.05], [1.74, 3.0, 0.05]], [0.008, 0.045, 0.03], 7),
      tube([[1.83, 2.81, 0.05], [1.845, 2.68, 0.05], [1.8, 2.55, 0.05], [1.7, 2.45, 0.05], [1.62, 2.36, 0.05]], [0.005, 0.045, 0.06, 0.07, 0.02], 8),
      ball(0.16, 2).scale(1.1, 0.95, 1).translate(0.77, 2.27, 0.05),
      /* the upper arm */
      loft([[0.89, 2.09, 0.05, 0.12, 0.13], [0.915, 1.93, 0.05, 0.15, 0.16], [0.94, 1.76, 0.05, 0.1, 0.12], [0.935, 1.65, 0.05, 0.115, 0.13], [0.93, 1.57, 0.05, 0.07, 0.08]], { sides: 16, square: 0.62, round: 0.4 }),
    ],
    light: [
      ...[-0.31, 0.41].map((z) => tube([[0.6, 2.225, z], [0.74, 2.33, z], [0.86, 2.385, z], [1.03, 2.385, z]], [0.012, 0.012, 0.012, 0.012], 5)),
      ...[-0.1, -0.03, 0.04, 0.11].map((x) => box(0.03, 0.04, 0.05).translate(x, 0, 0.27).rotateZ(0.52).translate(0.83, 2.1, 0.05)),
      ball(0.05, 2).translate(1.214, 2.078, 0.17),
      ball(0.042, 2).translate(1.207, 1.922, 0.17),
      beam([1.39, 2.115, 0.08], [1.487, 2.165, 0.1], 0.018, 8),
      beam([1.355, 1.93, 0.08], [1.45, 1.98, 0.1], 0.018, 8),
    ],
  };
}
/** The two plates beside the left upper arm, around the two balls of light */
function guard(): Parts {
  const [inner, outer]: Outline[] = [
    [[1.045, 2.177], [1.157, 2.227], [1.18, 2.165], [1.145, 2.09], [1.194, 1.99], [1.18, 1.904], [1.239, 1.818], [1.231, 1.706], [1.132, 1.694], [1.127, 1.904], [1.07, 1.99]],
    [[1.504, 2.334], [1.343, 2.326], [1.231, 2.19], [1.293, 2.103], [1.231, 1.99], [1.281, 1.892], [1.236, 1.842], [1.273, 1.773], [1.318, 1.904], [1.368, 2.09], [1.504, 2.29]],
  ];
  return { bronze: [facing(inner, -0.13, 0.24, 0.015), facing(outer, -0.09, 0.2, 0.015)], shade: [box(0.05, 0.4, 0.2).rotateZ(-0.12).translate(1.17, 1.95, 0.05)] };
}

const ELBOW: Point = [0.93, 1.5, 0.05];
const BLADE: Outline = [[0.597, 0.156], [0.476, 0.172], [0.349, 0.124], [0.302, 0.054], [0.317, -0.13], [0.238, -0.289], [0.181, -0.448], [0.17, -0.8], [0.174, -1.242], [0.19, -1.273], [0.308, -1.114], [0.32, -1.051], [0.314, -0.797], [0.349, -0.543], [0.444, -0.321], [0.568, -0.184], [0.476, -0.114], [0.429, -0.03], [0.435, 0.06], [0.476, 0.124]];
/** The left forearm, relative to the elbow, with the blade of jade outside of it */
function forearm(): Parts {
  return {
    bronze: [
      block([[-0.01, 0, 0.03, 0.09, 0.08], [0.03, -0.06, 0.03, 0.14, 0.13], [0.03, -0.42, 0.03, 0.15, 0.14], [0.02, -0.53, 0.03, 0.1, 0.12]], 0.4),
      block([[0.04, -0.5, 0.03, 0.06, 0.12], [0.04, -0.97, 0.03, 0.06, 0.12]], 0.35),
      facing([[-0.12, -0.52], [-0.06, -0.5], [-0.045, -0.6], [-0.075, -0.65], [-0.045, -0.7], [-0.045, -0.79], [-0.075, -0.84], [-0.045, -0.89], [-0.06, -0.96], [-0.12, -0.9]], -0.03, 0.1, 0.012),
      ...[-0.6, -0.78].map((y) => box(0.15, 0.07, 0.29).translate(0.045, y, 0.03)),
    ],
    silver: [
      plate([[-0.1, 0.02], [0.02, 0.06], [0.05, -0.05], [0.02, -0.3], [-0.06, -0.26]], 0.02, 0.012).rotateY(Math.PI / 2 - 0.25).translate(0.19, -0.05, 0.05),
      box(0.17, 0.3, 0.02).translate(0.03, -0.26, 0.175),
      ...[-0.69, -0.87].map((y) => box(0.13, 0.05, 0.255).translate(0.045, y, 0.03)),
    ],
    shade: [
      ball(0.1, 1).translate(0, 0, 0.03),
      box(0.08, 0.42, 0.03).translate(0.02, -0.26, 0.19),
      ...[-0.55, -0.64, -0.73, -0.82, -0.91].map((y) => box(0.03, 0.045, 0.2).translate(0.105, y, 0.03)),
    ],
    jade: [
      /* it gets thinner to its end */
      shaped(plate(BLADE, 1, 0.012), (place) => void (place.z = 0.03 + place.z * (place.y > -0.1 ? 0.15 : Math.max(0.02, 0.15 + (place.y + 0.1) * 0.12)))),
    ],
    light: [
      ...[-0.13, -0.24, -0.355].map((y) => beam([0.01, y, 0.24], [0.01, y + 0.045, 0.32], 0.022, 8)),
      ...[-0.65, -0.84].map((y) => ball(0.036, 2).translate(-0.03, y, 0.06)),
      beam([0, 0.02, 0.05], [0, 0.12, 0.05], 0.035, 8),
    ],
  };
}

const HIP: Point = [0.38, 1.35, -0.12];
const KNEE: Point = [0.38, 0.76, 0.26];
const ANKLE: Point = [0.37, 0.31, -0.2];
function thigh(): Parts {
  return {
    bronze: [
      /* a large shell in front, and one outside */
      block([[0.45, 1.49, -0.02, 0.07, 0.05], [0.46, 1.38, 0.13, 0.13, 0.08], [0.44, 1.18, 0.28, 0.16, 0.09], [0.41, 0.98, 0.37, 0.12, 0.075], [0.4, 0.79, 0.37, 0.08, 0.04]], 0.6),
      shaped(sideways([[-0.35, 1.56], [-0.25, 1.47], [0, 1.45], [0.13, 1.35], [0.222, 1.207], [0.305, 0.8], [0.22, 0.8], [0.11, 1.04], [-0.1, 1.14], [-0.25, 1.22], [-0.36, 1.47]], 0, 0.06), (place) => void (place.x += 0.65 - Math.max(0, 1.3 - place.y) * 0.2)),
    ],
    silver: [block([[0.46, 1.34, 0.2, 0.08, 0.05], [0.44, 1.17, 0.32, 0.11, 0.075], [0.415, 1.0, 0.405, 0.08, 0.055]], 0.6)],
    jade: [loft([[0.34, 1.38, -0.18, 0.1, 0.11], [0.35, 1.22, -0.1, 0.15, 0.2], [0.38, 1.02, 0.08, 0.15, 0.18], [0.41, 0.84, 0.24, 0.07, 0.08]], { sides: 16, square: 0.7, round: 0.5 })],
    light: [[1.15, 0.014], [1.19, -0.07], [1.25, -0.17]].map(([y, z]) => beam([0.65, y, z], [0.69, y - 0.05, z + 0.02], 0.016, 8)),
  };
}
function shin(): Parts {
  return {
    bronze: [
      shaped(sideways([[0.57, 0.61], [0.44, 0.7], [0.305, 0.65], [0.22, 0.51], [0.11, 0.36], [0.15, 0.24], [0.28, 0.373], [0.42, 0.52]], 0, 0.3, 0.02), (place) => void (place.x = 0.37 + place.x * (0.5 + Math.max(0, place.y - 0.24) * 1.3))),
      shaped(sideways([[0.22, 0.79], [0.07, 0.734], [0.083, 0.62], [0, 0.4], [0.04, 0.317], [0.26, 0.65]], 0, 0.045), (place) => void (place.x += 0.53 + (place.y - 0.32) * 0.2)),
    ],
    silver: [shaped(sideways([[0.545, 0.615], [0.44, 0.675], [0.33, 0.63], [0.2, 0.42], [0.42, 0.53]], 0, 0.14), (place) => { place.x = 0.37 + place.x; place.z += 0.025; place.y += 0.005; })],
    jade: [loft([[0.37, 0.77, 0.27, 0.07, 0.07], [0.37, 0.7, 0.23, 0.115, 0.12], [0.37, 0.52, 0.1, 0.115, 0.12], [0.37, 0.34, -0.04, 0.06, 0.07]], { sides: 16, square: 0.75, round: 0.8 })],
    light: [[0.7, 0.14], [0.63, 0.12]].map(([y, z]) => beam([0.61, y, z], [0.68, y + 0.015, z], 0.014, 8)),
  };
}
function foot(): Parts {
  return {
    bronze: [
      sideways([[-0.153, 0.54], [-0.306, 0.443], [-0.36, 0.317], [-0.35, 0.206], [-0.22, 0.09], [-0.12, 0.1], [-0.07, 0.178], [-0.083, 0.373]], 0.37, 0.15),
      ...both((side) => sideways([[-0.12, 0.17], [-0.02, 0.17], [0.1, 0.075], [0.15, 0.03], [0.14, 0], [-0.06, 0], [-0.13, 0.05]], 0.37 + side * 0.09, 0.13)),
      rod(0.075, 0.075, 0.27, 16).rotateZ(Math.PI / 2).translate(0.37, 0.304, -0.203),
    ],
    silver: [rod(0.045, 0.045, 0.29, 12).rotateZ(Math.PI / 2).translate(0.37, 0.304, -0.203), box(0.09, 0.14, 0.02).rotateX(0.55).translate(0.37, 0.46, -0.24)],
    shade: [beam([0.37, 0.28, -0.12], [0.37, 0.1, 0.02], 0.06, 8), rod(0.04, 0.04, 0.3, 10).rotateZ(Math.PI / 2).translate(0.37, 0.09, -0.06), box(0.3, 0.05, 0.12).translate(0.37, 0.05, -0.08)],
  };
}

const bronze = () => metal(0x7a6440, { metalness: 0.6, roughness: 0.42 }, { contrast: 0.5, depth: 0.1 });
const BRONZE = () => ({
  bronze: bronze(),
  frame: bronze(),
  silver: metal(0x9a8f78, { metalness: 0.6, roughness: 0.42 }, { contrast: 0.9, depth: 0.12 }),
  shade: metal(0x3c3226, { metalness: 0.6, roughness: 0.5 }, { depth: 0.1 }),
});
/** The same machine in the white of the Ministry of Purity */
const WHITE = () => ({
  bronze: metal(0xb4b9c2, { metalness: 0.3, roughness: 0.38 }, { contrast: 0.25, depth: 0.1 }),
  silver: metal(0xd0d4da, { metalness: 0.3, roughness: 0.34 }, { contrast: 0.3, depth: 0.1 }),
  frame: metal(0x2c2e30, { metalness: 0.45, roughness: 0.45 }, { depth: 0.1 }),
  shade: metal(0x26282c, { metalness: 0.45, roughness: 0.5 }, { depth: 0.1 }),
});

export const playerMech = (scale: number) => jadeMech(scale, BRONZE());
export const ministryMech = (scale: number) => jadeMech(scale, WHITE(), 0.08, 0.5);

/** It can stand broader by some meters, with its forearms turned to the front by an angle */
function jadeMech(scale: number, plates: ReturnType<typeof BRONZE>, broader = 0, forward = 0): Sculpture {
  const surfaces = {
    ...plates,
    jade: rough(0x0f7a2e, { emissive: 0x0c9a34, emissiveIntensity: 0.42, roughness: 0.18, metalness: 0.05 }, { contrast: 1, depth: 0.05 }),
    light: glowing(0x4dff6a, 2),
  };
  addAura(surfaces.jade, 0x3dff62, 0.55);
  /** Parts that are built at their place on the left side of the body, moved to their joint */
  const shapes = (parts: Parts, [x, y, z]: Point = [0, 0, 0], side: 1 | -1 = 1): Limb["shapes"] =>
    (Object.keys(parts) as (keyof Parts)[]).map((surface) => [surfaces[surface], ...onSide(side, parts[surface]!.map((part) => part.translate(-x, -y, -z)))]);
  const outside = ([x, y, z]: Point): Point => [x + broader, y, z];
  const from = (joint: Point, parent: Point, side: 1 | -1): Point => [(joint[0] - parent[0]) * side, joint[1] - parent[1], joint[2] - parent[2]];
  const start: Point = [0, 0, 0];
  const pivot: Point = [0.8, 2.5, 0.05];

  return new Sculpture({
    height: 3.35,
    limbs: [
      { motion: all(floating(0, 0.018), lunging(0.16)), shapes: shapes(torso()) },
      { motion: floating(0.4, 0.01), shapes: shapes(hips()) },
      ...both((side): Limb => ({
        at: from(outside(pivot), start, side),
        motion: floating(side, 0.022),
        shapes: shapes(shoulder(), pivot, side),
        limbs: [
          { motion: floating(side * 1.6, 0.012), shapes: shapes(guard(), pivot, side) },
          { at: from(ELBOW, pivot, side), motion: all(striking(side, 1.1), (part) => void (part.rotation.x -= forward)), shapes: shapes(forearm(), start, side) },
        ],
      })),
      ...both((side): Limb => ({
        at: from(outside(HIP), start, side),
        motion: trudging(side > 0 ? 0 : 1, 0.36),
        shapes: shapes(thigh(), HIP, side),
        limbs: [{ at: from(KNEE, HIP, side), shapes: shapes(shin(), KNEE, side), limbs: [{ at: from(ANKLE, KNEE, side), shapes: shapes(foot(), ANKLE, side) }] }],
      })),
    ],
  }, scale);
}
