/* Keep Construct, Xera, and the White Mantle */
import { pair } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, crag, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, turning, type Limb, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { face, sleeves, trousers } from "./clothes.ts";
import { vein } from "./traced.ts";

const ease = (share: number) => share * share * (3 - 2 * share);
/** Back to where it belongs, before other motions add something */
const resting: Motion = (part) => {
  part.position.set(0, 0, 0);
  part.rotation.set(0, 0, 0);
};

/** While somebody plays with its core, the pieces hang around in the air. */
const falling = (x: number, y: number, z: number, lean: number): Motion => (part, { time, pose: { state } }) => {
  const isBroken = state?.name === "broken";
  const share = state ? ease(Math.min(1, state.since / (isBroken ? 0.7 : 1.4))) : 0;
  const away = isBroken ? share : state ? 1 - share : 0;
  part.position.set(x * away, part.position.y + (y + Math.sin(time * 0.8 + x * 5) * 0.06) * away, z * away);
  part.rotation.z += lean * away;
};

const mix = (from: Point, to: Point, share: number) => from.map((value, axis) => value + (to[axis] - value) * share) as Point;

/** Pieces of broken statues that hang in the air around a core of crimson magic */
function keepConstruct(scale: number): Sculpture {
  const [stone, shade, core] = [rough(0x66676f, {}, { contrast: 0.9, depth: 1.3 }), rough(0x554a4a, {}, { contrast: 1.2 }), rough(0x6a0c14, { roughness: 0.3, metalness: 0.2, emissive: 0xc0081c, emissiveIntensity: 0.55 }, { contrast: 0.9 })];
  /* the lines that are cut into the stone, and the lightning that holds the pieces together */
  const [carved, bolt] = [rough(0x3e3e4a, {}, { contrast: 0.8 }), glowing(0xff2458, 2.2)];
  /* the faces are smoother than the rubble */
  const pale = rough(0x8a8a92, { roughness: 0.55 }, { contrast: 0.5, depth: 0.4 });
  /** A band of carved teeth around a round piece */
  const frieze = (radius: number, y: number) => join(...around(16, (angle) => box(0.05, 0.035, 0.02).rotateZ(0.6).translate(0, y, radius).rotateY(angle)));
  /** Jagged lightning from one place to another */
  const arc = (from: Point, to: Point, seed: number) => vein([from, mix(from, to, 0.33), mix(from, to, 0.66), to], [0.07, 0.09, 0.09, 0.07], seed, seed, 0.018);
  /** The end of a column with two scrolls */
  const scrolls = (width: number, y: number) => [box(width, 0.09, 0.3).translate(0, y, 0), ...both((side) => rod(0.075, 0.075, 0.32, 10).rotateX(Math.PI / 2).translate(side * width * 0.5, y - 0.05, 0))];
  /** A wide bowl that has lost its column */
  const dish = () => turned([[0.04, -0.2], [0.2, -0.17], [0.3, -0.06], [0.4, 0], [0.43, 0.04], [0.43, 0.15], [0.36, 0.16], [0.1, 0.1]], 16);
  /** The top of a column, where a fire burns below a crystal */
  const column = () => join(turned([[0.15, -0.42], [0.15, -0.08], [0.2, -0.04], [0.26, 0.04], [0.26, 0.12], [0.2, 0.13], [0.05, 0.1]], 16), ...around(9, (angle) => box(0.03, 0.34, 0.03).translate(0, -0.25, 0.15).rotateY(angle)));
  const arms = both((side): Limb => ({
    at: [side * 0.74, 1.98, 0], motion: all(resting, striking(side, 1.3), falling(side * 0.5, -0.5, 0.25, side * 0.5)), shapes: [],
    limbs: [
      { motion: floating(side), shapes: [[stone, side < 0 ? column().translate(0, 0.2, 0) : dish().rotateZ(-0.12).translate(0.02, 0.1, 0), boulder(0.4, 0.34, 0.36, 41 + side, 0.14, 3).translate(side * 0.12, -0.36, 0)], [carved, side < 0 ? frieze(0.262, 0.28) : frieze(0.432, 0.19)], [bolt, arc([0, -0.05, 0.12], [side * 0.22, -0.7, 0.18], 3 + side)], [stone, ...[0, 1, 2, 3, 4].map((index) => boulder(0.11 + (index % 3) * 0.035, 0.1, 0.11, 100 + index + side * 7).translate(side * (0.34 + (index % 2) * 0.16), -0.4 - index * 0.29, (index % 3) * 0.09 - 0.05))]], flames: side < 0 ? [{ at: [0, 0.34, 0], width: 0.62, height: 1.15, colors: [0xffd8e4, 0xe80c48], speed: 1.2 }, { at: [0, 0.1, -0.3], width: 1.5, height: 1.7, colors: [0xe0104a, 0x700424], opacity: 0.45, speed: 0.5 }] : undefined },
      { at: [side * 0.24, -0.72, 0.04], motion: floating(side + 1), shapes: [[stone, rod(0.17, 0.21, 0.36, 8).rotateZ(side * 0.3), box(0.3, 0.09, 0.34).rotateZ(side * 0.3).translate(-side * 0.05, 0.19, 0)], [core, ball(0.07).translate(side * 0.02, -0.3, 0)], [carved, frieze(0.2, 0)], [bolt, arc([side * 0.05, -0.1, 0.2], [side * 0.12, -0.55, 0.2], 7 + side)]] },
      { at: [side * 0.34, -1.24, 0.12], motion: floating(side + 2), shapes: [[stone, box(0.34, 0.44, 0.34).rotateZ(-side * 0.2), rod(0.21, 0.24, 0.12, 8).translate(side * 0.05, -0.28, 0)], [shade, crag(0.28, 0.34, 0.3, 47 + side, 9).translate(-side * 0.08, 0.16, 0)], [carved, ...[-0.1, 0.06].map((y) => box(0.36, 0.03, 0.36).rotateZ(-side * 0.2).translate(0, y, 0)), ring(0.09, 0.02, Math.PI * 1.6).translate(side * 0.2, -0.05, 0.14)], [bolt, arc([0, -0.3, 0.2], [side * 0.05, -0.55, 0.22], 11 + side)]] },
      { at: [side * 0.36, -1.7, 0.2], motion: floating(side + 3), shapes: [[stone, boulder(0.3, 0.26, 0.28, 45 + side), ...[-0.14, 0, 0.14].map((x) => box(0.09, 0.26, 0.11).rotateX(-0.3).translate(x, -0.24, 0.08)), box(0.1, 0.22, 0.1).rotateZ(side * 0.8).translate(-side * 0.2, -0.04, 0.05)]] },
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.24, 1.02, 0], motion: all(resting, stepping(side > 0 ? 0 : 1, 0.3), falling(side * 0.75, 0.1, side * 0.5, side * 1.1)), shapes: [],
    limbs: [
      { motion: floating(side + 0.5, 0.025), shapes: [[shade, crag(0.36, 0.6, 0.34, 81 + side, 10).translate(0, -0.12, 0)], [stone, box(0.34, 0.16, 0.36).rotateZ(-side * 0.35).translate(0, -0.2, 0.02)], [core, ball(0.05).translate(0, -0.42, 0)], [bolt, arc([side * -0.06, 0.2, 0.2], [side * 0.06, -0.6, 0.18], 15 + side)]] },
      { at: [side * 0.04, -0.62, 0], motion: floating(side + 1.7, 0.025), shapes: [[stone, rod(0.03, 0.17, 0.62, 7).translate(0, -0.12, 0), ...scrolls(0.36, 0.26), rod(0.19, 0.19, 0.1, 8).translate(0, 0.16, 0)], [carved, ...[-0.3, -0.18, -0.06, 0.06].map((y) => box(0.07, 0.05, 0.02).rotateZ(0.6).translate(0, y, 0.06 + (y + 0.43) * 0.22))]] },
    ],
  }));
  const debris = Array.from({ length: 12 }, (_, index) => boulder(0.08 + (index % 4) * 0.035, 0.09 + (index % 3) * 0.03, 0.09, 60 + index).translate(Math.cos(index * 2.4) * (0.62 + (index % 3) * 0.16), 0.75 + ((index * 0.37) % 1.5), Math.sin(index * 2.4) * (0.5 + (index % 3) * 0.14)));
  return new Sculpture({
    height: 2.95,
    limbs: [
      ...legs,
      { motion: all(floating(4, 0.03), falling(-0.1, -0.35, -0.5, 0.5)), shapes: [
        [stone, plate([[0.04, 2.1], [0.42, 2.06], [0.5, 1.72], [0.3, 1.42], [0.12, 1.5]], 0.36, 0.05).rotateZ(-0.05), plate([[-0.06, 2.08], [-0.46, 2.1], [-0.5, 1.78], [-0.24, 1.36], [-0.1, 1.62]], 0.34, 0.05).rotateZ(0.06), box(0.44, 0.24, 0.32).rotateZ(0.08).translate(0, 1.14, 0)],
        [shade, crag(0.6, 0.95, 0.42, 71, 12).translate(0, 1.6, -0.1), crag(0.26, 0.55, 0.24, 72, 10).translate(0.16, 1.12, 0)],
        [core, tube([[0, 2.02, 0.02], [0.03, 1.86, 0.06], [-0.03, 1.52, 0.07], [0.02, 1.2, 0.02]], [0.02, 0.07, 0.075, 0.01], 5)],
        [bolt, arc([0, 1.95, 0.16], [0.52, 2.08, 0.1], 21), arc([0.02, 1.75, 0.17], [-0.5, 1.9, 0.12], 23), arc([0, 1.55, 0.16], [0.3, 1.2, 0.16], 25), arc([0, 1.4, 0.16], [-0.24, 1.05, 0.18], 27)],
        /* pieces of arches and rings of columns that hang in front of it */
        [stone, ...both((side) => ring(0.34, 0.055, Math.PI * 0.62).rotateZ(side > 0 ? -0.35 : Math.PI - 1.6).translate(side * 0.2, 1.6, 0.24)), ring(0.26, 0.04, Math.PI).rotateZ(Math.PI).translate(0, 1.3, 0.2)],
        [core, ...[[0.3, 1.86, 0.24, 0.075], [-0.36, 1.66, 0.2, 0.06], [0.14, 1.34, 0.2, 0.05]].map(([x, y, z, size]) => boulder(size * 2, size * 1.6, size, Math.round(y * 50)).translate(x, y, z))],
        [carved, ...both((side) => [1.62, 1.72].map((y) => box(0.3, 0.025, 0.05).rotateZ(side * 0.5).translate(side * 0.3, y, 0.2))).flat()],
      ], limbs: arms },
      { at: [0, 2.32, 0.08], motion: all(floating(6), nodding(0.15), falling(0.6, -0.5, 0.7, -0.9)), shapes: [
        /* two faces of different statues, each with half of a miter, and red crystal where they meet */
        [pale, ...both((side) => join(
          /* a smooth face with a long nose, heavy lids, full lips and a chin */
          ball(0.115, 3).scale(0.9, 1.45, 1).translate(0, -0.01, 0.06),
          tube([[side * -0.05, 0.05, 0.17], [side * -0.055, -0.03, 0.2], [side * -0.055, -0.062, 0.19]], [0.012, 0.022, 0.026], 6),
          tube([[side * -0.075, 0.07, 0.165], [side * 0, 0.095, 0.182], [side * 0.075, 0.062, 0.14]], [0.014, 0.022, 0.006], 5),
          tube([[side * -0.03, 0.038, 0.172], [side * 0.012, 0.05, 0.186], [side * 0.055, 0.034, 0.158]], [0.006, 0.011, 0.004], 5),
          tube([[side * -0.075, -0.1, 0.164], [side * -0.03, -0.092, 0.186], [side * 0.015, -0.104, 0.162]], [0.008, 0.017, 0.003], 5),
          tube([[side * -0.075, -0.124, 0.16], [side * -0.03, -0.134, 0.176], [side * 0.005, -0.116, 0.158]], [0.008, 0.016, 0.003], 5),
          ball(0.035, 2).translate(side * -0.035, -0.166, 0.135),
        ).rotateY(side * 0.14).translate(side * 0.105, side * 0.012, 0.02))],
        [stone, ...both((side) => join(
          /* a band and a half miter, whose tip bends to the outside */
          rod(0.145, 0.14, 0.09, 14).scale(1, 1, 1.3).translate(0, 0.19, 0), tube([[0, 0.22, 0], [side * 0.01, 0.34, 0], [side * 0.05, 0.47, 0], [side * 0.13, 0.62, 0.02]], [0.14, 0.12, 0.075, 0.004], 8),
          /* the hood: it frames the face and falls onto the chest */
          tube([[side * 0.02, 0.17, 0.09], [side * 0.14, 0.09, 0.06], [side * 0.16, -0.1, 0.04], [side * 0.19, -0.24, 0.07], [side * 0.1, -0.36, 0.13]], [0.045, 0.062, 0.062, 0.07, 0.025], 8),
          tube([[side * 0.04, 0.16, -0.08], [side * 0.14, -0.06, -0.08], [side * 0.18, -0.26, -0.02]], [0.11, 0.12, 0.06], 8),
        ).translate(side * 0.11, side * 0.012, 0))],
        [carved, ...both((side) => join(ring(0.148, 0.014).scale(1, 1.3, 1).rotateX(Math.PI / 2).translate(side * 0.11, 0.19 + side * 0.012, 0), ...[-0.07, -0.02, 0.03].map((x) => shard(0.03, 0.05, 0.02, 4).translate(side * 0.11 + x * side, 0.192 + side * 0.012, 0.2 - Math.abs(x) * 0.25))))],
        [bolt, ...both((side) => ball(0.014, 1).scale(1.5, 0.7, 0.6).translate(side * 0.116, 0.042 + side * 0.012, 0.202))],
        [core, plate([[-0.012, -0.24], [0.02, -0.1], [-0.005, 0.1], [0.02, 0.3], [0, 0.4], [-0.02, 0.2], [0.005, 0]], 0.16).translate(0, -0.04, -0.07), ],
      ] },
      { motion: all(turning(0.12), (part, { pose: { state } }) => part.scale.setScalar(state?.name === "broken" ? 1.5 : 1)), shapes: [[stone, ...debris]] },
    ],
  }, scale);
}

/** A golden sun: a stone with eight rays */
const sun = (x: number, y: number, z: number, size: number) => [
  ball(size * 0.55, 1).scale(1, 1, 0.45).translate(x, y, z),
  ...Array.from({ length: 8 }, (_, index) => cone(size * 0.24, size * 0.8, 4).translate(0, size * 0.85, 0).rotateZ((index * Math.PI) / 4).translate(x, y, z)),
];

/**
 * A priestess in white and dark red with gold: a high white miter over red hair, shoulder plates with golden points, a red sash,
 * a long white cloth at one side, golden greaves, and a thin blade in each hand
 */
const XERA: Costume = {
  colors: { body: 0xd2a590, joints: 0x261416, armor: 0xb7a272, cloth: 0xddd7cf, accent: 0x6e101c, glow: 0xd8b060, shine: 0.25 },
  proportions: { head: 1.04 },
  slim: 0.016,
  parts: [
    /* the miter: two points with a red stone between them, on a golden band */
    { bone: "head", finish: "cloth", build: () => join(turned([[0.138, 1.76], [0.128, 1.83], [0.1, 1.87]], 16).scale(1, 1, 0.9), plate([[-0.1, 1.83], [-0.082, 1.91], [-0.014, 1.99], [0, 1.9], [0.014, 1.99], [0.082, 1.91], [0.1, 1.83]], 0.09)) },
    { bone: "head", finish: "accent", build: () => join(
      ball(0.028, 2).scale(0.8, 1.3, 0.5).translate(0, 1.85, 0.122),
      /* red hair that falls along her face to the shoulders */
      bowl(0.143, Math.PI * 0.5).rotateX(-0.5).scale(0.98, 1.04, 1.06).translate(0, 1.7, -0.018),
      ...both((side) => tube([[side * 0.075, 1.8, 0.085], [side * 0.128, 1.7, 0.055], [side * 0.135, 1.56, 0.05], [side * 0.12, 1.46, 0.08]], [0.035, 0.042, 0.04, 0.006], 7)),
      tube([[0, 1.74, -0.09], [0, 1.58, -0.14], [0, 1.4, -0.15]], [0.12, 0.11, 0.02], 8),
    ) },
    { bone: "head", finish: "armor", build: () => join(ring(0.14, 0.018).scale(1, 0.94, 1).rotateX(Math.PI / 2).translate(0, 1.775, 0), plate([[-0.035, 1.775], [0, 1.72], [0.035, 1.775]], 0.02).translate(0, 0, 0.14)) },
    ...face({ skin: 0xd2a590, iris: 0x5c7a92, lips: 0xb4504c, brows: 0x5a1a16 }),
    /* a white top with a dark opening below the chest, and a high dark collar */
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.156, 1.14], [0.17, 1.22], [0.19, 1.32], [0.17, 1.42], [0.1, 1.48]], 18).scale(1, 1, 0.82), ...both((side) => ball(0.062, 2).scale(1, 0.92, 0.68).translate(side * 0.06, 1.315, 0.1))) },
    { bone: "spine003", finish: "accent", build: () => join(
      turned([[0.092, 1.47], [0.085, 1.55], [0.095, 1.58]], 14, 0.45, Math.PI * 2 - 0.9),
      /* the short cape around her shoulders */
      turned([[0.262, 1.36], [0.23, 1.45], [0.13, 1.52]], 22, 0.75, Math.PI * 2 - 1.5).scale(1, 1, 0.72),
    ) },
    { bone: "spine003", finish: "accent", tint: 0x1c1216, build: () => plate([[-0.075, 1.27], [0, 1.34], [0.075, 1.27], [0.09, 1.16], [-0.09, 1.16]], 0.014).translate(0, 0, 0.16) },
    { bone: "spine003", finish: "armor", build: () => join(tube([[-0.21, 1.38, 0.13], [-0.1, 1.46, 0.14], [0, 1.43, 0.165], [0.1, 1.46, 0.14], [0.21, 1.38, 0.13]], [0.008, 0.008, 0.008, 0.008, 0.008], 5), ...sun(-0.075, 1.42, 0.185, 0.045)) },
    { bone: "spine003", finish: "accent", build: () => tube([[-0.075, 1.4, 0.18], [-0.072, 1.3, 0.19], [-0.07, 1.22, 0.175]], [0.026, 0.024, 0.022], 6) },
    { bone: "spine002", finish: "cloth", build: () => turned([[0.17, 0.97], [0.15, 1.08], [0.158, 1.2]], 16).scale(1, 1, 0.86) },
    /* the plates on her shoulders with golden points to the outside */
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2].map((row) => bowl(0.096 - row * 0.008).scale(1.15, 0.6, 1.15).rotateZ(-0.35 - row * 0.22).translate(0.24 + row * 0.04, 1.5 - row * 0.035, -0.01)))),
    ...pair("upper_arm", "glow", () => join(shard(0.095, 0.27, 0.095, 4).rotateZ(-Math.PI / 2 - 0.35).translate(0.37, 1.53, -0.01), ...[0, 1].map((row) => ring(0.104 - row * 0.008, 0.008).rotateX(Math.PI / 2).scale(1.15, 1, 1.15).rotateZ(-0.35 - row * 0.22).translate(0.24 + row * 0.04, 1.5 - row * 0.035, -0.01)))),
    ...sleeves("cloth"),
    /* gauntlets, red gloves */
    ...pair("forearm", "armor", () => join(turned([[0.05, 0], [0.062, 0.08], [0.086, 0.17]], 12).rotateZ(Math.PI / 2).translate(0.72, 1.46, -0.02))),
    ...pair("forearm", "glow", () => join(...[0.58, 0.64].map((x) => ring(0.082 - (x - 0.55) * 0.14, 0.007).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    ...pair("forearm", "accent", () => rod(0.05, 0.046, 0.07, 9).rotateZ(Math.PI / 2).translate(0.755, 1.46, -0.02)),
    /* a thin blade in each hand, which points down and a little to the front */
    ...pair("forearm", "armor", () => join(tube([[0.82, 1.46, 0.0], [1.5, 1.44, 0.26]], [0.012, 0.004], 4), ball(0.022, 1).translate(0.79, 1.46, -0.01))),
    /* wide belt, buckle with the sun, and the pouches */
    { bone: "hips", finish: "accent", build: () => turned([[0.185, 0.9], [0.172, 1.04]], 18).scale(1, 1, 0.92) },
    { bone: "hips", finish: "armor", build: () => join(ring(0.182, 0.012).scale(1, 0.92, 1).rotateX(Math.PI / 2).translate(0, 0.91, 0), ring(0.17, 0.012).scale(1, 0.92, 1).rotateX(Math.PI / 2).translate(0, 1.04, 0), ...sun(0, 0.97, 0.185, 0.065), ...both((side) => box(0.06, 0.13, 0.09).rotateZ(side * 0.25).translate(side * 0.19, 0.93, 0.07))) },
    ...trousers("cloth"),
    /* the long white cloth at her right side and behind, with a golden edge */
    { bone: "thighR", finish: "cloth", build: () => turned([[0.17, 0.95], [0.2, 0.6], [0.3, 0.12]], 16, Math.PI * 0.62, Math.PI * 1.02).scale(1, 1, 0.94) },
    { bone: "thighR", finish: "glow", build: () => turned([[0.29, 0.17], [0.306, 0.12]], 16, Math.PI * 0.62, Math.PI * 1.02).scale(1, 1, 0.94) },
    /* the red band that hangs down between her legs */
    { bone: "hips", finish: "accent", build: () => plate([[-0.035, 0], [0.035, 0], [0.04, -0.52], [-0.04, -0.52]], 0.012).rotateX(-0.12).translate(-0.02, 0.93, 0.185) },
    { bone: "hips", finish: "cloth", build: () => join(...[-0.42, -0.48].map((y) => box(0.082, 0.025, 0.016).translate(-0.02, 0.93 + y, 0.242))) },
    { bone: "thighL", finish: "accent", build: () => join(...[0.72, 0.65].map((y) => ring(0.092, 0.012).rotateX(Math.PI / 2).translate(0.098, y, 0))) },
    /* golden greaves over the knees, and pale shoes */
    ...pair("shin", "armor", () => join(rod(0.062, 0.078, 0.42, 10).translate(0.098, 0.31, -0.005), ball(0.082, 1).scale(1, 1.25, 0.75).translate(0.098, 0.52, 0.035), plate([[-0.03, 0.46], [0.03, 0.46], [0.012, 0.14], [-0.012, 0.14]], 0.018).translate(0.098, 0, 0.072))),
    ...pair("foot", "cloth", () => join(box(0.105, 0.08, 0.22).translate(0.1, 0.045, 0.03), ball(0.053, 2).scale(1, 0.72, 1.15).translate(0.1, 0.042, 0.14))),
  ],
};

/** A large ball of white light in a violet shell, with rings that turn around it. It is pushed into the rifts, so it has to be seen from far away. */
function constructCore(scale: number): Sculpture {
  const [light, shell, violet, stone] = [glowing(0xfff0fa, 1.7), smooth(0x6a18c0, { emissive: 0x8a20e8, emissiveIntensity: 0.9, opacity: 0.55, depthWrite: false }), glowing(0xb23cff, 1.4), rough(0x3a2340)];
  /** A band around the ball, tilted, so that turning it makes it wobble */
  const band = (radius: number, tilt: number, speed: number): Limb => ({ motion: turning(speed), shapes: [[violet, ring(radius, 0.035).rotateX(Math.PI / 2).rotateZ(tilt)]] });
  return new Sculpture({
    height: 2.4,
    limbs: [{
      at: [0, 1.1, 0], motion: floating(1, 0.07), shapes: [],
      limbs: [
        { motion: turning(0.5), shapes: [[light, ball(0.46, 3)]] },
        { shapes: [[shell, ball(0.66, 3)]] },
        band(0.8, 0.5, 1.9), band(0.88, -0.75, -1.4), band(0.96, 1.35, 1.1),
        /* splinters of the construct that circle around it */
        { motion: turning(-0.9), shapes: [[stone, ...around(7, (angle, index) => shard(0.11, 0.38, 0.09).rotateZ(0.5).translate(1.18, Math.sin(index * 2.1) * 0.32, 0).rotateY(angle))]] },
      ],
      flames: [{ at: [0, -0.85, 0], width: 1.9, height: 2.6, colors: [0x9a4dff, 0xffe6fb], opacity: 0.55, speed: 0.7 }],
    }],
  }, scale);
}

/** A swirl of ley energy that opens in the floor, with broken stones around it that point to its middle. The core has to go through it. */
function leyRift(scale: number): Sculpture {
  const [light, pale, hole, stone] = [glowing(0xc054ff, 1.5), glowing(0xf4d8ff, 1.6), smooth(0x14041f, { emissive: 0x2a0650, emissiveIntensity: 0.8 }), rough(0x35243f)];
  /** Arms that wind to the middle */
  const arms = (count: number, radius: number, width: number, height: number) => around(count, (angle) => join(
    ring(radius * 0.5, width, Math.PI).rotateX(Math.PI / 2).translate(radius * 0.5, height, 0),
    ring(radius * 0.32, width * 0.7, Math.PI * 0.8).rotateX(Math.PI / 2).rotateY(Math.PI).translate(radius * 0.32, height, 0),
  ).rotateY(angle));
  /** Small pieces that rise out of it and start again */
  const rising = (index: number): Limb => ({
    motion: (part, { time }) => {
      const share = (time * 0.35 + index / 6) % 1;
      part.position.set(Math.cos(index * 2.4 + time) * 0.5 * (1 - share), share * 2.8, Math.sin(index * 2.4 + time) * 0.5 * (1 - share));
      part.scale.setScalar(1 - share);
    },
    shapes: [[pale, shard(0.09, 0.28, 0.08)]],
  });
  return new Sculpture({
    height: 2.6,
    limbs: [
      { shapes: [[hole, rod(1.05, 1.05, 0.04, 40).translate(0, 0.03, 0)]] },
      { motion: turning(1.8), shapes: [[light, ...arms(4, 1.0, 0.045, 0.08), ring(1.08, 0.05).rotateX(Math.PI / 2).translate(0, 0.08, 0)]] },
      { motion: turning(-2.6), shapes: [[pale, ...arms(3, 0.62, 0.03, 0.11), ball(0.16).scale(1, 0.6, 1).translate(0, 0.12, 0)]] },
      { shapes: [
        [stone, ...around(5, (angle, index) => join(shard(0.16, 0.85 + (index % 2) * 0.3, 0.13).rotateZ(0.55).translate(1.38, 0.3, 0), shard(0.1, 0.42, 0.09).rotateZ(0.2).translate(1.52, 0.16, 0.24)).rotateY(angle))],
        [light, ...around(5, (angle, index) => shard(0.045, 0.3 + (index % 2) * 0.1, 0.04).rotateZ(0.55).translate(1.14, 0.69 + (index % 2) * 0.1, 0).rotateY(angle))],
      ], flames: [{ at: [0, 0, 0], width: 1.8, height: 4.2, colors: [0xd86bff, 0x5a2aff], opacity: 0.55, speed: 0.9 }, { at: [0, 0, 0], width: 0.8, height: 3, colors: [0xffe6ff, 0xb060ff], opacity: 0.65, speed: 1.4 }] },
      ...Array.from({ length: 6 }, (_, index) => rising(index)),
    ],
  }, scale);
}

const WHITE_MANTLE: Look = { outfit: "Guardian", ...colors(0xb9b2a0, 0x4a443a, 0xffd27a), weapons: ["Sword", "Shield"] };

/** A crystal of red magic that grows out of the ground */
export function bloodstone(scale: number): Sculpture {
  const [rock, light] = [rough(0x3c2630), glowing(0xff2a5c, 1.3)];
  return new Sculpture({
    height: 1.7,
    limbs: [{ shapes: [
      [light, cone(0.24, 1.5, 5).translate(0, 0.85, 0), ...around(5, (angle, index) => cone(0.13, 0.7 + (index % 3) * 0.2, 5).translate(0, 0.35, 0).rotateZ(-0.5).translate(0.16, 0.08, 0).rotateY(angle))],
      [rock, boulder(0.95, 0.4, 0.9, 77).translate(0, 0.08, 0)],
    ] }],
  }, scale);
}

export const STRONGHOLD: LookTable = [
  [[16235], { build: keepConstruct, scale: 2.9 }],
  [[16261], { build: constructCore, scale: 1.7 }],
  [[16277], { build: leyRift, scale: 1.5 }],
  [[16249], { outfit: "Mesmer", ...colors(0xe6defa, 0x9f92c8, 0xffffff), weapons: ["", ""], opacity: 0.45 }],
  [[16228, 16236, 16244, 16248, 16264, 16274, 16278, 16282], { outfit: "Elementalist", ...colors(0xfff4e2, 0xd9c8c0, 0xffffff), weapons: ["Greatsword", ""], opacity: 0.65, scale: 1.8 }],
  [[16257], { outfit: "Mesmer", ...colors(0xff4a4a, 0xa01c28, 0xff8a7a), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16259], { outfit: "Mesmer", ...colors(0xffffff, 0xcfc8d8, 0xffffff), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16237], { costume: XERA, weapons: ["", ""], opacity: 0.6 }],
  [[16246, 16286], { costume: XERA, weapons: ["", ""], scale: 1.6 }],
  [[16232], { kind: "orb", ...colors(0xffc8f4, 0xc86ad0, 0xff9cf0), scale: 0.9 }],
  [[16253, 16241, 16234], { ...WHITE_MANTLE, weapons: ["Hammer", ""], scale: 1.4 }],
  [[16220, 16265, 16281, 16272, 16288, 16240, 16287, 16221, 16251, 16283, 16226, 16238], WHITE_MANTLE],
  [[16222], { kind: "beast", ...colors(0x4a4038, 0x201b17, 0xff9a4a), scale: 1.2 }],
  [[16247], { kind: "ghost", ...colors(0x8a8478, 0x3a3630, 0xff6aa0) }],
];
