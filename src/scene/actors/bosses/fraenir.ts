/*
 * The Fraenir of Jormag: the leader of the Sons of Svanir, a bare-chested norn under a purple hood and a helm with antlers. Shards of ice
 * grow out of his chest, his left arm is all ice, and crystal of a dark purple covers the other one. After docs/bosses/real_boss_models/fraenir.png.
 */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, join, mirror, plate, ring, shard, sheet, tube } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { aroundArm, aroundLeg, bareArms, edge, line, near, own, owns, ribbon, shell, shoe, skin, standing, wrap, type Place, type Surface } from "./shapes.ts";

const SKIN = 0xb39d94;
const HOOD = 0x3d2d5a;
const STEEL = 0x6f6c70;
const HORN = 0x57483a;
const LEATHER = 0x43352c;
const RAG = 0x34302a;
const CRYSTAL = 0x4c4288;
const SHEEN = 0x9f8ff0;
const [DEEP, ICE, FROST] = [0x1670b8, 0x2aa4e0, 0x9fe6ff];

const CHEST = wrap([[1.1, 0.158, 0.14, 0.126], [1.2, 0.176, 0.152, 0.146], [1.3, 0.204, 0.168, 0.172], [1.39, 0.214, 0.158, 0.182], [1.46, 0.176, 0.118, 0.158], [1.51, 0.1, 0.08, 0.11]], {
  swell: (angle, along) => 0.1 * Math.exp(-(((along - 0.52) / 0.2) ** 2)) * (near(angle, 0.52, 0.42) + near(angle, -0.52, 0.42)) + 0.05 * Math.exp(-(((along - 0.6) / 0.24) ** 2)) * (near(angle, Math.PI - 0.6, 0.4) + near(angle, Math.PI + 0.6, 0.4)) - 0.03 * near(angle, 0, 0.12) - 0.04 * near(angle, Math.PI, 0.16),
});
const CORSET = wrap([[1.215, 0.18, 0.16, 0.152], [1.14, 0.168, 0.152, 0.142], [1.05, 0.176, 0.158, 0.152], [0.96, 0.19, 0.164, 0.17]], { swell: (angle, along) => 0.012 * Math.sin(along * 34 + Math.sin(angle * 3)) });
const DRAPE = wrap([[1.0, 0.192, 0.168, 0.176], [0.9, 0.212, 0.196, 0.2], [0.78, 0.22, 0.212, 0.212], [0.7, 0.214, 0.206, 0.2]], { swell: (angle, along) => 0.028 * Math.sin(along * 15 + Math.cos(angle) * 2.4), end: (angle) => 0.12 * (near(angle, 1.3, 0.5) + near(angle, -1.3, 0.5) + near(angle, Math.PI - 1.3, 0.4) + near(angle, 1.3 - Math.PI, 0.4)) });
const COWL = shell([0, 1.688, -0.012], { side: 0.13, up: 0.172, down: 0.19, front: 0.128, back: 0.152 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.92 + low * 0.16; }, (angle, along) => 0.03 * Math.sin(angle * 7 + along * 6) * along);
const SCARF = wrap([[1.6, 0.112, 0.092, 0.142], [1.55, 0.13, 0.118, 0.16], [1.49, 0.212, 0.162, 0.196], [1.43, 0.262, 0.182, 0.212]], { swell: (angle, along) => 0.05 * Math.sin(along * 11 + angle * 2) * (0.3 + along) + 0.02 * Math.sin(angle * 9), end: (angle) => -0.035 * near(angle, 0, 0.7) - 0.06 * near(angle, Math.PI, 0.7) });
const HELM = shell([0, 1.692, 0], { side: 0.112, up: 0.162, down: 0.15, front: 0.133, back: 0.13 }, (angle) => 0.85 * Math.max(0, -Math.cos(angle)));
const SLEEVE = aroundArm([[0.063, 0.34], [0.06, 0.44], [0.062, 0.54], [0.05, 0.75]]);
const THIGH = aroundLeg([[0.106, 0.92], [0.104, 0.78], [0.092, 0.64], [0.08, 0.53]]);
const BOOT = aroundLeg([[0.088, 0.53], [0.092, 0.42], [0.082, 0.26], [0.066, 0.11]], (angle, along) => 0.02 * Math.sin(along * 40 + angle));

/** A shard with its foot at one place and its tip at another one */
const shoot = (from: Point, to: Point, width: number, flat = 0.6): BufferGeometry => {
  const way: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const length = Math.hypot(...way);
  return pointTo(shard(width, length, width * flat, 5).translate(0, length * 0.38, 0), way).translate(...from);
};
type Shard = [from: Point, to: Point, width: number];
/** Ice is deep blue at its foot and like frost at its tips. */
const tips = (shards: Shard[]) => join(...shards.map(([from, to, width]) => shoot(from.map((value, axis) => value + (to[axis] - value) * 0.52) as Point, from.map((value, axis) => value + (to[axis] - value) * 1.01) as Point, width * 0.62)));
const cores = (shards: Shard[]) => join(...shards.map(([from, to, width]) => shoot(from, to, width)));

const CLAWS: Shard[] = [[[-0.15, 1.2, 0.15], [-0.2, 1.46, 0.23], 0.062], [[-0.085, 1.2, 0.17], [-0.095, 1.56, 0.25], 0.07], [[-0.015, 1.19, 0.175], [0.005, 1.5, 0.255], 0.06], [[0.05, 1.2, 0.17], [0.07, 1.57, 0.25], 0.07], [[0.115, 1.2, 0.16], [0.155, 1.49, 0.235], 0.062], [[0.16, 1.2, 0.13], [0.225, 1.4, 0.2], 0.052], [[-0.05, 1.14, 0.17], [-0.045, 1.32, 0.225], 0.05], [[0.085, 1.14, 0.165], [0.1, 1.31, 0.22], 0.05]];
/** On the left arm, which stretches to the side in the rest pose. Its upper side is the outer one when the arm hangs down. */
const SHOULDER: Shard[] = [[[0.21, 1.46, -0.05], [0.13, 1.72, -0.05], 0.11], [[0.27, 1.47, -0.04], [0.22, 1.76, -0.02], 0.12], [[0.26, 1.46, -0.12], [0.2, 1.68, -0.19], 0.1], [[0.33, 1.46, -0.03], [0.32, 1.66, 0.02], 0.11], [[0.36, 1.46, -0.1], [0.35, 1.65, -0.14], 0.1], [[0.24, 1.45, 0.02], [0.16, 1.58, 0.1], 0.09], [[0.4, 1.46, -0.05], [0.42, 1.59, -0.05], 0.08]];
const FOREARM: Shard[] = [[[0.52, 1.46, -0.06], [0.4, 1.66, -0.06], 0.1], [[0.58, 1.46, -0.03], [0.49, 1.66, 0.0], 0.1], [[0.57, 1.46, -0.12], [0.48, 1.62, -0.17], 0.09], [[0.65, 1.46, -0.05], [0.58, 1.64, -0.05], 0.09], [[0.71, 1.45, -0.09], [0.66, 1.58, -0.12], 0.075], [[0.62, 1.42, 0.0], [0.52, 1.5, 0.08], 0.07], [[0.74, 1.45, -0.03], [0.71, 1.56, 0.0], 0.065]];
/** What he holds in it is a part of the arm. */
const BLADE: Shard[] = [[[0.78, 1.43, -0.05], [1.17, 1.4, 0.02], 0.12], [[0.8, 1.47, -0.05], [1.0, 1.51, -0.02], 0.08], [[0.8, 1.39, -0.05], [1.02, 1.33, 0.01], 0.08], [[0.86, 1.43, -0.02], [1.04, 1.42, 0.08], 0.07]];

/** A piece of dark crystal: a broad plate with ragged edges that lies on something, with lighter flakes on it */
function scales(surface: Surface, places: [angle: number, along: number, width: number, length: number, turn: number][], lift: number): BufferGeometry {
  return join(...places.map(([angle, along, width, length, turn]) => standing(plate([[-width * 0.5, length * 0.3], [-width * 0.12, length * 0.5], [width * 0.4, length * 0.36], [width * 0.55, -length * 0.1], [width * 0.14, -length * 0.5], [-width * 0.34, -length * 0.3]], 0.016).rotateZ(turn), surface, [angle, along], lift)));
}
const flakes = (surface: Surface, count: number, [angle, along]: Place, [wide, long]: [number, number], lift: number, seed: number) => {
  const random = createRandom(seed);
  return join(...Array.from({ length: count }, () => standing(shard(0.012 + random() * 0.018, 0.03 + random() * 0.05, 0.01, 4).rotateZ(random() * 3), surface, [angle + (random() - 0.5) * wide, along + (random() - 0.5) * long], lift)));
};

/** Cloth in shreds, which hangs down from the drape */
function shreds(angle: number, width: number, length: number, seed: number): BufferGeometry {
  const random = createRandom(seed);
  const [x, y, z] = DRAPE(angle, 0.8);
  const threads = Array.from({ length: 9 }, () => 0.5 + random() * 0.5);
  return sheet(16, 12, (u, v) => {
    const down = v * threads[Math.min(8, Math.floor(u * 9))];
    const reach = (u - 0.5) * width * (1 - down * 0.2) + Math.sin(down * 9 + u * 20) * 0.008;
    return [x + reach * Math.cos(angle), y - down * length, z - reach * Math.sin(angle) + Math.cos(angle) * (0.012 * Math.sin(u * 19) - down * 0.03)];
  });
}
const antler = (side: number) => join(
  tube([[side * 0.09, 1.76, 0.0], [side * 0.17, 1.775, 0.01], [side * 0.235, 1.83, 0.02], [side * 0.255, 1.91, 0.02], [side * 0.29, 1.98, 0.01]], [0.036, 0.033, 0.027, 0.02, 0.004], 8),
  tube([[side * 0.25, 1.88, 0.02], [side * 0.235, 1.935, 0.03], [side * 0.215, 1.985, 0.035]], [0.018, 0.013, 0.003], 6),
  ...[0, 1, 2].map((index) => ring(0.034 - index * 0.002, 0.004).rotateY(Math.PI / 2).rotateZ(side * index * 0.3).translate(side * (0.12 + index * 0.03), 1.768 + index * 0.007, 0.005)),
);
const crossed = (surface: Surface, turns: number, first: number, last: number) => both((side) => Array.from({ length: turns }, (_, index) => {
  const [from, to] = [first + ((last - first) * index) / turns, first + ((last - first) * (index + 1)) / turns];
  return ribbon(surface, [0, 1, 2, 3, 4].map((step): Place => [side * (step / 4) * Math.PI, index % 2 ? to - ((to - from) * step) / 4 : from + ((to - from) * step) / 4]), 0.032, 0.004 + index * 0.0006, 0.004);
})).flat();

export const FRAENIR: Costume = {
  colors: { body: SKIN, joints: SKIN, armor: STEEL, cloth: LEATHER, accent: HOOD, glow: ICE, shine: 0.6 },
  proportions: { spine003: 1.1, handL: 1.15 },
  openHands: 0.12,
  dyes: [[/(upper_arm|forearm|hand|f_|thumb).*L/, ICE], [/(f_|thumb|hand).*R/, 0x5a4a44], [/thigh|shin|foot|toe/, LEATHER], [/spine00[12]|spine$|hips/, LEATHER]],
  parts: [
    /* a pale face, a helm that covers it down to the nose, and light eyes behind it */
    own("head", 0x8e9494, () => join(ball(0.066, 3).scale(1.04, 0.86, 0.98).translate(0, 1.622, 0.03), tube([[-0.022, 1.632, 0.112], [0, 1.636, 0.118], [0.022, 1.632, 0.112]], [0.002, 0.005, 0.002], 5))),
    { bone: "head", finish: "armor", build: () => join(
      skin(HELM, { columns: 32, rows: 12, last: 0.56 }), plate([[-0.082, 0.05], [0, 0.066], [0.082, 0.05], [0.086, 0.01], [0.05, -0.028], [0.018, -0.02], [0, -0.052], [-0.018, -0.02], [-0.05, -0.028], [-0.086, 0.01]], 0.012).translate(0, 1.692, 0.124),
      ...[-0.4, 0, 0.4].map((turn) => tube([[Math.sin(turn) * 0.1, 1.745, Math.cos(turn) * 0.128], [Math.sin(turn) * 0.09, 1.82, Math.cos(turn) * 0.1], [Math.sin(turn) * 0.04, 1.862, 0.0]], [0.007, 0.008, 0.004], 5)),
    ) },
    own("head", 0x15131a, () => join(...both((side) => ball(0.0195, 2).scale(1.3, 0.8, 0.5).translate(side * 0.038, 1.7, 0.131)))), own("head", 0xe2ecf4, () => join(...both((side) => ball(0.0085, 2).translate(side * 0.037, 1.699, 0.137))), 0.8),
    own("head", HORN, () => join(antler(1), antler(-1))),
    { bone: "head", finish: "accent", build: () => skin(COWL, { columns: 44, rows: 14 }) }, { bone: "spine003", finish: "accent", build: () => join(skin(SCARF, { columns: 60, rows: 16 }), ...[0.35, 0.62].map((along, index) => line(SCARF, around(25, (angle): Place => [(angle * 25) / 24, along + 0.05 * Math.sin((angle * 25) / 24 + index)]), 0.014, 0.004))) },

    /* the bare chest with straps that cross on the back */
    own("spine003", SKIN, () => skin(CHEST, { columns: 72, rows: 22 })), ...bareArms(SKIN, 1.12).filter(({ bone }) => bone.endsWith("R")),
    own("spine003", 0x5a4438, () => join(...both((side) => ribbon(CHEST, [[side * 1.35, 0.92], [Math.PI - side * 0.55, 0.72], [Math.PI, 0.52], [Math.PI + side * 0.5, 0.3], [Math.PI + side * 0.95, 0.1]], 0.034, 0.005, 0.003)), ribbon(CHEST, [[-1.35, 0.92], [-1.0, 0.72], [-0.9, 0.4], [-0.95, 0.1]], 0.034, 0.005, 0.003))),
    { bone: "spine003", finish: "armor", build: () => standing(ring(0.034, 0.007), CHEST, [Math.PI, 0.52], 0.014) },
    own("spine003", ICE, () => cores(CLAWS), 0.4), own("spine003", FROST, () => tips(CLAWS), 0.5), own("spine003", DEEP, () => join(...CLAWS.slice(0, 6).map(([[x, y, z]], index) => shard(0.07, 0.12, 0.05, 5).rotateZ(index - 2).translate(x, y - 0.01, z)), ...[0.95, 1.3, 1.6].map((angle, index) => standing(shard(0.05, 0.14, 0.03, 4).rotateZ(index * 0.7), CHEST, [angle, 0.24 + index * 0.1], 0.006))), 0.4),

    /* leather around the waist, a broad belt, and layers of cloth below it */
    { bone: "spine002", finish: "cloth", build: () => skin(CORSET, { columns: 48, rows: 18 }) },
    own("spine002", 0x62503f, () => join(...both((side) => line(CORSET, [[side * 0.75, 0.05], [side * 0.3, 0.2], [-side * 0.3, 0.38], [-side * 0.75, 0.5]], 0.007, 0.004)), ...[0.06, 0.2].map((along, index) => line(CORSET, around(25, (angle): Place => [(angle * 25) / 24, along + 0.03 * Math.sin((angle * 25) / 12 + index * 2)]), 0.01, 0.002)))),
    own("hips", 0x6a4330, () => ribbon(CORSET, around(33, (angle): Place => [(angle * 33) / 32, 0.72]), 0.075, 0.008, 0.006)), own("hips", 0x8a7058, () => join(...[0.58, 0.86].map((along) => edge(CORSET, along, 0.005, { lift: 0.01 })), ...[-0.3, 0, 0.3].map((angle) => standing(ring(0.018, 0.004), CORSET, [angle, 0.72], 0.018)))),
    own("hips", RAG, () => join(skin(DRAPE, { columns: 56, rows: 20 }), ...both((side) => [0, 1, 2].map((row) => line(DRAPE, [[side * 1.1, 0.1 + row * 0.08], [side * 0.6, 0.36 + row * 0.15], [0, 0.46 + row * 0.18]], [0.004, 0.012, 0.014], 0.006))).flat())),
    own("hips", 0x2b2822, () => join(shreds(0, 0.24, 0.46, 1), shreds(0.55, 0.12, 0.34, 2), shreds(-0.55, 0.12, 0.36, 3), shreds(Math.PI, 0.3, 0.5, 4), shreds(Math.PI - 0.7, 0.16, 0.4, 5), shreds(Math.PI + 0.7, 0.16, 0.38, 6))),

    /* plates of purple crystal on the hips and the knees */
    ...owns("thigh", CRYSTAL, () => join(
      standing(plate([[-0.08, 0.16], [0.06, 0.18], [0.1, 0.02], [0.12, -0.16], [0.15, -0.34], [0.05, -0.24], [-0.02, -0.12], [-0.09, -0.2], [-0.07, 0.0]], 0.02), THIGH, [1.15, 0.2], 0.026), standing(plate([[-0.07, 0.12], [0.07, 0.12], [0.09, -0.04], [0.0, -0.17], [-0.08, -0.06]], 0.018), THIGH, [2.0, 0.22], 0.03),
      standing(plate([[-0.085, 0.05], [-0.03, 0.095], [0.05, 0.09], [0.09, 0.03], [0.07, -0.06], [0, -0.11], [-0.07, -0.05]], 0.022), THIGH, [0.05, 1.0], 0.024),
    )),
    ...owns("thigh", SHEEN, () => join(flakes(THIGH, 12, [1.2, 0.35], [0.9, 0.8], 0.042, 21), flakes(THIGH, 6, [0.05, 0.99], [0.8, 0.12], 0.042, 22))),
    ...owns("thigh", LEATHER, () => join(skin(THIGH), ...[0.42, 0.6, 0.76].map((along) => edge(THIGH, along, 0.007)))),
    ...owns("shin", 0x4b463c, () => skin(BOOT, { columns: 24, rows: 20 })), ...owns("shin", 0x6a6353, () => join(...crossed(BOOT, 4, 0.04, 0.98))),
    ...owns("foot", 0x4b463c, () => shoe(0.13)), ...owns("foot", 0x2f8d96, () => join(shoot([0.1, 0.05, 0.08], [0.105, 0.03, 0.26], 0.09, 0.9), shoot([0.075, 0.05, 0.1], [0.065, 0.025, 0.22], 0.055, 0.9), shoot([0.128, 0.05, 0.1], [0.142, 0.025, 0.22], 0.055, 0.9)), 0.25),

    /* the right arm: leather bands, and crystal with thorns on its outer side */
    own("upper_armR", LEATHER, () => mirror(join(...[0.1, 0.3, 0.5].map((along) => ribbon(SLEEVE, around(17, (angle): Place => [(angle * 17) / 16, along * 0.45]), 0.03, 0.01, 0.003, 2))))),
    own("forearmR", LEATHER, () => mirror(join(...[0.56, 0.66, 0.77, 0.88, 0.96].map((along, index) => ribbon(SLEEVE, around(17, (angle): Place => [(angle * 17) / 16, along + 0.02 * Math.sin((angle * 17) / 16 + index)]), 0.03, 0.006, 0.004, 2))))),
    own("upper_armR", CRYSTAL, () => mirror(join(bowl(0.12).scale(1.15, 0.6, 1.05).rotateZ(-0.25).translate(0.25, 1.47, -0.065), shoot([0.25, 1.5, -0.06], [0.14, 1.72, -0.06], 0.13, 0.5), shoot([0.3, 1.5, -0.02], [0.24, 1.64, 0.02], 0.1), shoot([0.33, 1.5, -0.1], [0.3, 1.62, -0.14], 0.09), scales(SLEEVE, [[Math.PI / 2, 0.02, 0.14, 0.16, 0.3], [Math.PI / 2 + 0.7, 0.12, 0.1, 0.13, -0.4], [Math.PI / 2 - 0.7, 0.14, 0.1, 0.13, 0.8]], 0.03)))),
    own("forearmR", CRYSTAL, () => mirror(join(shoot([0.6, 1.48, -0.06], [0.44, 1.62, -0.06], 0.12, 0.5), scales(SLEEVE, [[Math.PI / 2, 0.58, 0.13, 0.16, 0.2], [Math.PI / 2 + 0.6, 0.7, 0.11, 0.15, -0.5], [Math.PI / 2 - 0.6, 0.72, 0.11, 0.15, 0.7], [Math.PI / 2, 0.84, 0.11, 0.17, 0]], 0.022)))),
    own("upper_armR", SHEEN, () => mirror(flakes(SLEEVE, 10, [Math.PI / 2, 0.08], [1.9, 0.24], 0.046, 23))), own("forearmR", SHEEN, () => mirror(flakes(SLEEVE, 12, [Math.PI / 2, 0.72], [1.6, 0.4], 0.038, 24))),
    own("upper_armR", 0x3b3548, () => mirror(join(...([[0.28, 0.24, 0.1], [0.33, 0.33, 0.0], [0.38, 0.42, -0.12], [0.3, 0.3, -0.2]] as const).map(([x, to, z]) => tube([[x, 1.5, -0.06 + z * 0.3], [(x + to) / 2, 1.58, -0.06 + z * 0.7], [to, 1.68, -0.06 + z]], [0.012, 0.008, 0.001], 5))))),
    own("forearmR", 0x3b3548, () => mirror(join(...([[0.56, 0.5, 0.04], [0.61, 0.57, -0.1], [0.66, 0.66, 0.02], [0.58, 0.46, -0.12], [0.7, 0.72, -0.08]] as const).map(([x, to, z]) => tube([[x, 1.49, -0.06], [(x + to) / 2, 1.59, -0.06 + z * 0.6], [to, 1.72, -0.06 + z]], [0.013, 0.008, 0.001], 5))))),
    own("forearmR", ICE, () => mirror(join(shoot([0.8, 1.42, -0.04], [0.94, 1.4, 0.0], 0.06), shoot([0.82, 1.45, -0.04], [0.78, 1.52, 0.04], 0.05))), 1),

    /* the left arm of ice */
    ...bareArms(ICE, 1.14).filter(({ bone }) => bone.endsWith("L")).map((part) => ({ ...part, finish: "glow" as const, shine: 0.3 })),
    own("upper_armL", ICE, () => cores(SHOULDER), 0.4), own("upper_armL", FROST, () => tips(SHOULDER), 0.45), own("upper_armL", DEEP, () => join(bowl(0.115).scale(1.25, 0.65, 1.05).rotateZ(-0.2).translate(0.26, 1.45, -0.066), ...SHOULDER.map(([[x, y, z]], index) => shard(0.09, 0.11, 0.08, 5).rotateZ(index).translate(x, y + 0.02, z))), 0.35),
    own("forearmL", ICE, () => cores([...FOREARM, ...BLADE]), 0.42), own("forearmL", FROST, () => tips([...FOREARM, ...BLADE]), 0.5), own("forearmL", DEEP, () => join(...FOREARM.map(([[x, y, z]], index) => shard(0.085, 0.1, 0.08, 5).rotateZ(index).translate(x, y, z))), 0.35),
  ],
};
