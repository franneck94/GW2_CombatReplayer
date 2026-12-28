/* Surfaces that lie around a body or a head, and what is sewn, painted or forged onto them */
import { Matrix4, Vector3, type BufferGeometry } from "three";
import { ball, join, mirror, plate, ring, sheet, tube, turned } from "../../figure/geometry.ts";
import type { Bone, Part } from "../../figure/armor.ts";
import type { Point } from "./bones.ts";

/** A place on a surface: how far around in radians, from the front to the left side, and how far along it from 0 to 1 */
export type Place = [angle: number, along: number];
/** The place in space, and how far above the surface it is */
export type Surface = (angle: number, along: number, lift?: number) => Point;

/** From one value to the next without corners */
function smoothly(values: number[], along: number): number {
  const place = Math.min(1, Math.max(0, along)) * (values.length - 1);
  const from = Math.min(values.length - 2, Math.floor(place));
  const [a, b, c, d] = [values[Math.max(0, from - 1)], values[from], values[from + 1], values[Math.min(values.length - 1, from + 2)]];
  const t = place - from;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** How near an angle is to another one: 1 at the same place and 0 far away */
export function near(angle: number, center: number, width: number): number {
  const away = Math.atan2(Math.sin(angle - center), Math.cos(angle - center)) / width;
  return Math.exp(-away * away);
}

export interface Cut {
  /** Moves the end of the surface up or down, for points and curved edges */
  end?: (angle: number) => number;
  /** The same for where it starts */
  start?: (angle: number) => number;
  /** Makes it wider at some places, like folds. 0 changes nothing. */
  swell?: (angle: number, along: number) => number;
}

/** Around the body, through sections with a height, half of the width, and the distance to the front and to the back */
export function wrap(sections: [height: number, side: number, front: number, back: number][], { end, start, swell }: Cut = {}): Surface {
  const [heights, sides, fronts, backs] = [0, 1, 2, 3].map((index) => sections.map((section) => section[index]));
  return (angle, along, lift = 0) => {
    const size = 1 + (swell?.(angle, along) ?? 0);
    const [side, depth] = [smoothly(sides, along) * size + lift, smoothly(Math.cos(angle) > 0 ? fronts : backs, along) * size + lift];
    const height = smoothly(heights, along) + (end?.(angle) ?? 0) * along ** 3 + (start?.(angle) ?? 0) * (1 - along) ** 3;
    return [Math.sin(angle) * side, height, Math.cos(angle) * depth];
  };
}

/** Around an arm, from pairs of a radius and the distance from the middle of the body. The angle 0 is in front, and a quarter further it is on top. */
export const aroundArm = (profile: [radius: number, x: number][], swell?: Cut["swell"]): Surface => (angle, along, lift = 0) => {
  const radius = smoothly(profile.map(([value]) => value), along) * (1 + (swell?.(angle, along) ?? 0)) + lift;
  return [smoothly(profile.map(([, x]) => x), along), 1.435 + Math.sin(angle) * radius, -0.068 + Math.cos(angle) * radius];
};
/** Around the left leg, from pairs of a radius and a height */
export const aroundLeg = (profile: [radius: number, y: number][], swell?: Cut["swell"]): Surface => (angle, along, lift = 0) => {
  const [radius, y] = [smoothly(profile.map(([value]) => value), along) * (1 + (swell?.(angle, along) ?? 0)) + lift, smoothly(profile.map(([, value]) => value), along)];
  /* the shins are further behind than the thighs */
  const depth = y > 0.55 ? 0.012 : y > 0.42 ? -0.012 + ((y - 0.42) / 0.13) * 0.024 : y > 0.12 ? -0.04 + ((y - 0.12) / 0.3) * 0.028 : -0.03;
  return [0.094 + Math.sin(angle) * radius, y, depth + Math.cos(angle) * radius];
};

/**
 * Around a head, with an opening for the face. The angle goes around the face, 0 is above it. `opening` tells how far the edge is from
 * the middle of the face, in radians, so that a hood and hair are the same kind of thing.
 */
export function shell(center: Point, size: { side: number; up: number; down: number; front: number; back: number }, opening: (angle: number) => number, swell?: Cut["swell"]): Surface {
  return (angle, along, lift = 0) => {
    const first = opening(angle);
    const away = first + (Math.PI - first) * along;
    const [x, y, z] = [Math.sin(angle) * Math.sin(away), Math.cos(angle) * Math.sin(away), Math.cos(away)];
    const more = 1 + (swell?.(angle, along) ?? 0);
    return [center[0] + x * (size.side * more + lift), center[1] + y * ((y > 0 ? size.up : size.down) * more + lift), center[2] + z * ((z > 0 ? size.front : size.back) * more + lift)];
  };
}

/** Makes the surface itself, all around or only a part of it */
export const skin = (surface: Surface, { from = 0, to = Math.PI * 2, columns = 40, rows = 14, first = 0, last = 1, lift = 0 } = {}): BufferGeometry =>
  sheet(columns, rows, (u, v) => surface(from + (to - from) * u, first + (last - first) * v, lift));

/** A cord, a seam or a painted line on a surface */
export const line = (surface: Surface, places: Place[], radius: number | number[], lift = 0.002, sides = 5): BufferGeometry =>
  tube(places.map(([angle, along]) => surface(angle, along, lift)), typeof radius === "number" ? places.map(() => radius) : radius, sides);
/** Along its whole edge, or a part of it */
export const edge = (surface: Surface, along: number, radius: number, { from = 0, to = Math.PI * 2, steps = 28, lift = 0.001, sides = 6 } = {}): BufferGeometry =>
  line(surface, Array.from({ length: steps + 1 }, (_, index): Place => [from + ((to - from) * index) / steps, along]), radius, lift, sides);

/** A band along a line on a surface, with its width in meters and a rounded or flat front */
export function ribbon(surface: Surface, places: Place[], width: number | number[], lift = 0.004, bulge = 0.004, columns = 4): BufferGeometry {
  const widths = typeof width === "number" ? [width, width] : width;
  const [angles, alongs] = [places.map(([angle]) => angle), places.map(([, along]) => along)];
  return sheet(columns, places.length * 6, (u, v) => {
    const [angle, along] = [smoothly(angles, v), smoothly(alongs, v)];
    const here = new Vector3(...surface(angle, along));
    const [perAngle, perAlong] = [here.distanceTo(new Vector3(...surface(angle + 0.02, along))) / 0.02, here.distanceTo(new Vector3(...surface(angle, along + (along > 0.5 ? -0.02 : 0.02)))) / 0.02];
    const [dx, dy] = [(smoothly(angles, Math.min(1, v + 0.01)) - smoothly(angles, Math.max(0, v - 0.01))) * perAngle, (smoothly(alongs, Math.min(1, v + 0.01)) - smoothly(alongs, Math.max(0, v - 0.01))) * perAlong];
    const across = ((u - 0.5) * smoothly(widths, v)) / (Math.hypot(dx, dy) || 1);
    const middle = 1 - (u * 2 - 1) ** 2;
    return surface(angle - (dy * across) / perAngle, along + (dx * across) / perAlong, lift + bulge * middle);
  });
}

/** Lays a flat shape onto a surface: its x and y become meters around and along it, from the given place. Its y points to where the surface starts. */
export function laid(shape: BufferGeometry, surface: Surface, [angle, along]: Place, turn = 0, lift = 0.004): BufferGeometry {
  const [here, aside, further] = [surface(angle, along), surface(angle + 0.02, along), surface(angle, along + (along > 0.5 ? -0.02 : 0.02))].map((point) => new Vector3(...point));
  const [perAngle, perAlong] = [here.distanceTo(aside) / 0.02, here.distanceTo(further) / 0.02];
  const geometry = turn ? shape.rotateZ(turn) : shape;
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) position.setXYZ(index, ...surface(angle + position.getX(index) / perAngle, along - position.getY(index) / perAlong, position.getZ(index) + lift));
  return geometry;
}

/** Stands something up on a surface: its z points away from it, and its y to where the surface starts */
export function standing(shape: BufferGeometry, surface: Surface, [angle, along]: Place, lift = 0): BufferGeometry {
  const at = new Vector3(...surface(angle, along, lift));
  const across = new Vector3(...surface(angle + 0.02, along)).sub(new Vector3(...surface(angle - 0.02, along))).normalize();
  const up = new Vector3(...surface(angle, along - 0.02)).sub(new Vector3(...surface(angle, along + 0.02))).normalize();
  const out = new Vector3().crossVectors(across, up).normalize();
  if (out.dot(new Vector3(...surface(angle, along, 0.05)).sub(at)) < 0) out.negate();
  return shape.applyMatrix4(new Matrix4().makeBasis(new Vector3().crossVectors(up, out).normalize(), up, out).setPosition(at));
}

/** Pointed at both ends, with a fold along its middle. It starts at the origin and hangs down. */
export function leaf(width: number, length: number, thickness = 0.004, bend = 0): BufferGeometry {
  return sheet(4, 7, (u, v) => {
    const half = Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06) ** 0.8) * width * 0.5;
    const x = (u - 0.5) * 2;
    return [x * half, -v * length, (1 - Math.abs(x)) * thickness * 2 + v * v * bend];
  });
}
/** Four, five or more points around a middle */
export const star = (points: number, outer: number, inner: number, thickness = 0.008) => plate(Array.from({ length: points * 2 }, (_, index): [number, number] => {
  const [angle, radius] = [(index / (points * 2)) * Math.PI * 2, index % 2 ? inner : outer];
  return [Math.sin(angle) * radius, Math.cos(angle) * radius];
}), thickness);
/** A frame: the outline of a shape as a cord */
export const frame = (outline: [x: number, y: number][], radius: number) => tube([...outline, outline[0]].map(([x, y]): Point => [x, y, 0]), [...outline, outline[0]].map(() => radius), 5);

/** Bare arms without the grooves that the mannequin has at its joints. `size` is 1 for those of the mannequin. */
export const bareArms = (tint: number, size = 1): Part[] => [
  ...owns("upper_arm", tint, () => join(ball(0.066 * size, 3).translate(0.2, 1.435, -0.068), skin(aroundArm([[0.064, 0.2], [0.064, 0.28], [0.058, 0.37], [0.055, 0.47]].map(([radius, x]): [number, number] => [radius * size, x])), { columns: 24 }), ball(0.055 * size, 3).translate(0.47, 1.435, -0.068))),
  ...owns("forearm", tint, () => skin(aroundArm([[0.055, 0.47], [0.057, 0.53], [0.05, 0.64], [0.041, 0.75]].map(([radius, x]): [number, number] => [radius * size, x])), { columns: 24 })),
];

/** Something with a color of its own. With a shine it gives off light. */
export const own = (bone: Bone, tint: number, build: Part["build"], shine?: number): Part => ({ bone, finish: shine ? "glow" : "cloth", tint, shine, build });
/** The same on both sides, given for the left one */
export const owns = (bone: "upper_arm" | "forearm" | "shin" | "thigh" | "foot", tint: number, build: Part["build"], shine?: number): Part[] => [own(`${bone}L`, tint, build, shine), own(`${bone}R`, tint, () => mirror(build()), shine)];

/** The left shoe, with a sole of its own and a shaft up to the ankle */
export const shoe = (height = 0.13) => join(tube([[0.094, 0.06, -0.085], [0.096, 0.066, -0.03], [0.1, 0.058, 0.06], [0.102, 0.042, 0.14], [0.102, 0.034, 0.2]], [0.036, 0.05, 0.047, 0.044, 0.014], 12), turned([[0.05, 0.05], [0.049, 0.09], [0.046, height]], 14).translate(0.092, 0, -0.034));
export const sole = (thickness = 0.022) => plate([[0.062, -0.1], [0.126, -0.1], [0.138, -0.02], [0.148, 0.1], [0.138, 0.19], [0.104, 0.216], [0.07, 0.19], [0.056, 0.1], [0.056, -0.02]], thickness, 0.005).rotateX(Math.PI / 2).translate(0, thickness / 2 + 0.002, 0);
/** Threads that hang from a knot */
export const tassel = (size: number) => join(ball(size * 0.3, 2), ring(size * 0.2, size * 0.07).rotateX(Math.PI / 2).translate(0, -size * 0.3, 0), ...Array.from({ length: 9 }, (_, index) => { const [x, z] = [Math.sin(index * 0.7) * size, Math.cos(index * 0.7) * size]; return tube([[x * 0.1, -size * 0.3, z * 0.1], [x * 0.3, -size * 0.7, z * 0.3], [x * 0.36, -size * 1.7, z * 0.36]], [size * 0.09, size * 0.12, size * 0.08], 5); }));
