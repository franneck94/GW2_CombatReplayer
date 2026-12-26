/* Cerus and his embodiments: a horned demon in thorny black armor with four arms. Two of them are huge and made of splinters that hang in the air. */
import type { BufferGeometry } from "three";
import { ball, boulder, box, join, plate, ring, shard, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { burning, glowing, metal, painted, rough } from "../creature.ts";
import { all, around, both, nodding, Sculpture, stepping, striking, turning, waving, type Limb, type Motion } from "../sculpture.ts";
import { chain, curved, mirrored, pointTo, type Point } from "./bones.ts";

/** How long he needs to bring his arms to where a skill needs them, in seconds */
const RAISING = 0.7;
/** The angles of his large arms for each skill, to the front and to the side */
const ARMS: Record<string, [front: number, side: number]> = { gaze: [-0.5, 0.95], rage: [-2.6, 0.1], hunger: [-0.9, 0.75], petrify: [-1.2, 0.4], smash: [-2.6, 0.1] };
/** When the smash hits the ground */
const SMASH_SECONDS = 0.76;

const largeArm = (side: 1 | -1): Motion => (part, moment) => {
  const { name = "", since = 0 } = moment.pose.state ?? {};
  const arms = ARMS[name];
  if (!arms) return striking(side, 1.4)(part, moment);
  const isDown = name === "smash" && since > SMASH_SECONDS * 0.85;
  const raised = Math.min(1, since / (name === "smash" ? 0.4 : RAISING));
  const down = isDown ? Math.min(1, (since - SMASH_SECONDS * 0.85) / 0.12) : 0;
  part.rotation.x = arms[0] * raised * (1 - down) - down * 0.7 + Math.sin(moment.time * 2.3 + side) * 0.05;
  part.rotation.z = side * arms[1] * raised * (1 - down);
};

/** The glowing ball over his head, from which the wall hangs */
const onlyWhile = (state: string): Motion => (part, { pose }) => {
  const isThere = pose.state?.name === state;
  part.visible = isThere;
  part.scale.setScalar(isThere ? Math.min(1, 0.05 + pose.state!.since / 1.2) : 0.01);
};

const COPPER = 0xd6926a;
const BARK = 0x2b2129;
/** From the ribs, which shine like copper, to the dark shoulders */
const CHEST: Gradient = [[0, COPPER], [0.3, 0xa4674f], [0.6, 0x5a3a3e], [0.9, BARK]];
const HORN: Gradient = [[0, 0x17131a], [0.65, 0x28232e], [1, 0x6c6078]];
/** From the elbow to the tips of the claws */
const LARGE: Gradient = [[0, 0x7a5042], [0.3, 0x46302f], [0.7, 0x2a2329], [1, 0x5c4c60]];

/** A bent horn that gets lighter to its tip */
function horn(points: Point[], radius: number): BufferGeometry {
  const [foot, tip] = [points[0], points.at(-1)!];
  const length = Math.hypot(tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]);
  return tinted(curved(points, radius, 6), (x, y, z) => [Math.hypot(x - foot[0], y - foot[1], z - foot[2]) / length, HORN]);
}

/** Ten horns that stand around his head like a crown, the outer ones like those of a bull */
const crown = (side: 1 | -1) => [
  horn(mirrored([[0.1, 0.1, 0.02], [0.36, 0.06, 0.02], [0.56, 0.12, 0.06], [0.62, 0.32, 0.08], [0.56, 0.5, 0.1]], side), 0.115),
  horn(mirrored([[0.08, 0.16, 0], [0.2, 0.3, -0.03], [0.3, 0.5, -0.04], [0.27, 0.74, 0.04]], side), 0.09),
  horn(mirrored([[0.16, 0.12, -0.02], [0.32, 0.24, -0.08], [0.42, 0.42, -0.1], [0.44, 0.56, -0.06]], side), 0.08),
  horn(mirrored([[0.05, 0.14, 0.08], [0.11, 0.26, 0.1], [0.16, 0.42, 0.06], [0.14, 0.54, 0.08]], side), 0.055),
  horn(mirrored([[0.12, 0.06, 0.08], [0.24, 0.08, 0.14], [0.34, 0.04, 0.2], [0.42, 0.1, 0.28]], side), 0.055),
  horn(mirrored([[0.08, 0.12, -0.08], [0.18, 0.2, -0.24], [0.26, 0.24, -0.4], [0.28, 0.36, -0.52]], side), 0.075),
];

/** Thorns along a line that point away from it */
const thorns = (points: Point[], away: Point, count: number, size: number) =>
  chain(points, [size, size * 0.8], count, (radius) => ball(radius * 0.1, 0)).map((dot, index) => {
    dot.computeBoundingSphere();
    const { x, y, z } = dot.boundingSphere!.center;
    return join(dot, pointTo(curved([[0, 0, 0], [0, size * 0.4, 0.01], [0, size * 0.75, 0.05], [0, size * (1 + (index % 2) * 0.35), 0.12]], size * 0.2, 5), away).translate(x, y, z));
  });

/** Splinters around a line, with gaps between them */
function splinters(points: Point[], radii: number[], rows: number, each: number, stretch: number): BufferGeometry[] {
  return chain(points, radii, rows, (radius, length, row) => join(...around(each, (angle, index) => {
    const size = 0.75 + ((row * 7 + index * 5) % 6) * 0.09;
    return shard(radius * 1.05 * size, length * stretch * size, radius * 0.5, 4).rotateZ(((index % 3) - 1) * 0.16).translate(0, ((index % 3) - 1) * length * 0.24, radius * 0.72).rotateY(angle + row * 0.5);
  })));
}

const painting = (parts: BufferGeometry[], foot: Point, reach: number, gradient: Gradient) =>
  tinted(join(...parts), (x, y, z) => [Math.hypot(x - foot[0], y - foot[1], z - foot[2]) / reach, gradient]);

/** From the shoulder to the elbow it is almost gone. Its hand is three long bent blades. */
function giantArm(side: 1 | -1): BufferGeometry {
  const at = (points: Point[]) => mirrored(points, side);
  return painting([
    ...splinters(at([[0.06, 0.02, -0.04], [0.3, 0.06, -0.1], [0.56, -0.06, -0.08]]), [0.08, 0.14, 0.13], 4, 5, 1.2),
    ...splinters(at([[0.58, -0.08, -0.06], [0.72, -0.34, 0.02], [0.76, -0.66, 0.14]]), [0.17, 0.21, 0.17], 5, 7, 1.5),
    boulder(0.3, 0.32, 0.26, 311, 0.3, 4, 0.7).translate(side * 0.76, -0.72, 0.17),
    ...[[-0.13, 0.06, 0.86], [0.02, 0.15, 1], [0.15, 0.04, 0.9]].map(([x, z, long], index) => tube(at([[0.76 + x, -0.72, 0.17 + z], [0.8 + x * 1.7, -0.72 - 0.34 * long, 0.24 + z * 1.6], [0.76 + x * 1.7, -0.72 - 0.66 * long, 0.2 + z * 2.1], [0.6 + x * 1.3, -0.72 - 0.92 * long, 0.12 + z * 2.4]]), [0.085, 0.1 - index * 0.008, 0.062, 0.005], 5)),
    tube(at([[0.62, -0.62, 0.2], [0.5, -0.8, 0.34], [0.48, -1.02, 0.4]]), [0.07, 0.055, 0.005], 5),
    /* spikes at the shoulder and the elbow */
    ...[[0.18, 0.1, 0.3, 0.42], [0.4, 0.08, 0.62, 0.36], [0.6, 0, 0.94, 0.3], [0.76, -0.24, 1.08, 0]].map(([x, y, tipX, tipY]) => curved(at([[x, y, -0.1], [x + (tipX - x) * 0.4, y + (tipY - y) * 0.3, -0.16], [x + (tipX - x) * 0.85, y + (tipY - y) * 0.65, -0.2], [tipX, tipY, -0.18]]), 0.062, 5)),
  ], [0, 0, 0], 1.7, LARGE);
}

export function cerus(scale: number): Sculpture {
  const flesh = painted({ roughness: 0.7, emissive: 0x6a2a18, emissiveIntensity: 0.05 }, { contrast: 0.9, depth: 0.9, grain: [1, 0.35, 1] });
  const bark = painted({ roughness: 0.62 }, { contrast: 0.9, depth: 0.8, grain: [1, 0.3, 1] });
  const armor = metal(0x3b382c, { roughness: 0.55, metalness: 0.5 }, { contrast: 0.7 });
  const edges = metal(0x6d6138, { roughness: 0.5 });
  const [pale, cloth, light] = [rough(0x8b686c), rough(0x26211d), glowing(0xff7a3a, 1.8)];
  const ribs = both((side) => [
    ball(0.17, 3).scale(1.25, 0.72, 0.62).rotateZ(side * -0.12).translate(side * 0.165, 1.55, 0.13),
    ...[1.43, 1.35, 1.27].map((y, index) => tube(mirrored([[0.03, y - 0.02, 0.2 - index * 0.015], [0.14, y, 0.19 - index * 0.015], [0.23 - index * 0.02, y + 0.05, 0.07]], side), [0.03, 0.036, 0.022], 6)),
  ]).flat();
  return new Sculpture({
    height: 2.45,
    limbs: [
      { at: [0, 2.78, 0], motion: all(onlyWhile("gaze"), turning(0.6)), shapes: [[burning(0xff4a26, 0x360308, 0.55, 0.6), ball(0.36, 4)]], flames: around(6, (angle) => ({ at: [Math.cos(angle) * 0.3, -0.1 + Math.sin(angle * 2) * 0.2, Math.sin(angle) * 0.3], width: 0.34, height: 0.42, colors: [0xff8a90, 0xff2038], opacity: 0.75, speed: 1.4 })) },
      { shapes: [
        [flesh, tinted(join(tube([[0, 1, -0.02], [0, 1.2, 0], [0, 1.45, 0.01], [0, 1.66, 0], [0, 1.84, 0.02]], [0.19, 0.165, 0.27, 0.27, 0.09], 14), ...ribs, ...both((side) => ball(0.17, 3).scale(1.15, 0.85, 0.95).translate(side * 0.33, 1.62, -0.02))), (x, y, z) => [Math.hypot(x * 1.6, (y - 1.42) * 1.5, (z - 0.24) * 1.4) / 0.72, CHEST])],
        [bark, ...both((side) => [horn(mirrored([[0.34, 1.7, -0.04], [0.42, 1.82, -0.08], [0.46, 1.94, -0.06], [0.42, 2.04, -0.02]], side), 0.05), ...[1.72, 1.58, 1.42].map((y, index) => horn(mirrored([[0.14, y, -0.2], [0.2, y + 0.06, -0.34], [0.24, y + 0.16, -0.44], [0.22, y + 0.28 - index * 0.04, -0.5]], side), 0.045))]).flat()],
        [armor,
          turned([[0.2, 1.22], [0.235, 1.12], [0.25, 1.02], [0.29, 0.88], [0.27, 0.8]], 18),
          ...around(11, (angle, index) => plate([[-0.08, 0.02], [0.08, 0.02], [0.09, -0.08], [0, -0.2 - (index % 2) * 0.07], [-0.09, -0.08]], 0.025).rotateX(-0.16).translate(0, 1.08, 0.25).rotateY(angle)),
          ...both((side) => thorns(mirrored([[0.24, 1.18, 0.06], [0.29, 1.02, 0.04], [0.3, 0.86, 0.02]], side), [side, 0.35, 0.1], 4, 0.13)).flat(),
          ...[-2, -1, 0, 1, 2].map((index) => curved([[0, 0, 0], [0, 0.07, 0.03], [0, 0.13, 0.05], [0, 0.22 - Math.abs(index) * 0.03, 0.05]], 0.035, 5).translate(0, 1.2, 0.2).rotateY(index * 0.5))],
        [edges, ring(0.212, 0.018).rotateX(Math.PI / 2).translate(0, 1.205, 0), plate([[-0.07, 0.14], [0.07, 0.14], [0.09, 0], [0, -0.2], [-0.09, 0]], 0.03).translate(0, 1.05, 0.29)],
        [cloth, plate([[-0.12, 0], [0.12, 0], [0.1, -0.5], [0.03, -0.42], [-0.02, -0.55], [-0.1, -0.44]], 0.015).rotateX(-0.05).translate(0, 0.95, 0.24), plate([[-0.14, 0], [0.14, 0], [0.1, -0.62], [0, -0.5], [-0.11, -0.66]], 0.015).rotateX(0.08).translate(0, 0.98, -0.25)],
      ] },
      { at: [0, 1.88, 0.06], motion: nodding(0.3), shapes: [
        [bark, tinted(join(ball(0.125, 3).scale(0.9, 1.15, 1).translate(0, 0.05, 0.02), plate([[-0.07, 0.03], [0.07, 0.03], [0.05, -0.08], [0, -0.14], [-0.05, -0.08]], 0.07).translate(0, -0.03, 0.08)), () => [0.75, CHEST]), ...both(crown).flat(), horn([[0, 0.14, 0.1], [0, 0.22, 0.14], [0, 0.32, 0.13], [0, 0.42, 0.1]], 0.05)],
        [light, ...both((side) => ball(0.021, 2).scale(1.5, 0.6, 0.6).rotateZ(side * 0.4).translate(side * 0.05, 0.07, 0.135))],
      ] },
      ...both((side): Limb => ({ at: [side * 0.4, 1.7, -0.06], motion: largeArm(side), shapes: [[bark, giantArm(side)]] })),
      /* the small arms */
      ...both((side): Limb => ({
        at: [side * 0.36, 1.6, 0.02], motion: all(waving("z", 0.04, 1, side), (part, { strike }) => void (part.rotation.x = -strike * 0.5)),
        shapes: [
          [flesh, tinted(tube(mirrored([[0, 0, 0], [0.1, -0.18, -0.02], [0.14, -0.32, 0]], side), [0.085, 0.07, 0.055], 9), () => [0.8, CHEST])],
          [armor, pointTo(turned([[0.075, -0.17], [0.09, -0.12], [0.08, 0], [0.115, 0.15], [0.1, 0.18]], 10), [-side * 0.32, 1, -0.16]).translate(side * 0.2, -0.45, 0.03), ...thorns(mirrored([[0.24, -0.3, 0.02], [0.3, -0.44, 0.03], [0.3, -0.6, 0.06]], side), [side, 0.7, 0], 3, 0.13)],
          [pale, tube(mirrored([[0.225, -0.54, 0.05], [0.26, -0.66, 0.08]], side), [0.045, 0.04], 7), boulder(0.1, 0.15, 0.06, 312, 0.15, 3).translate(side * 0.27, -0.7, 0.08), ...[-0.04, 0, 0.04].map((x, index) => curved([[side * 0.27 + x, -0.75, 0.08], [side * 0.28 + x * 1.4, -0.84, 0.1], [side * 0.28 + x * 1.5, -0.91 - (index % 2) * 0.02, 0.09], [side * 0.27 + x * 1.4, -0.98, 0.06]], 0.018, 5))],
        ],
      })),
      ...both((side): Limb => ({ at: [side * 0.15, 0.96, 0], motion: stepping(side > 0 ? 0 : 1, 0.4), shapes: [
        [armor,
          tube(mirrored([[0, 0.04, 0], [0.03, -0.22, 0.03], [0.045, -0.4, 0.02]], side), [0.15, 0.135, 0.1], 10), turned([[0.085, -0.86], [0.09, -0.72], [0.125, -0.5], [0.12, -0.4], [0.09, -0.36]], 12).translate(side * 0.05, 0, 0),
          shard(0.19, 0.3, 0.14, 5).translate(side * 0.045, -0.36, 0.09), boulder(0.19, 0.13, 0.32, 313, 0.12, 3).translate(side * 0.055, -0.9, 0.06),
          ...thorns(mirrored([[0.14, -0.3, 0], [0.16, -0.52, -0.02], [0.14, -0.74, -0.02]], side), [side, 0.6, -0.2], 4, 0.12),
          ...[-0.05, 0.01, 0.07].map((x) => curved([[side * 0.05 + x, -0.9, 0.18], [side * 0.05 + x * 1.2, -0.88, 0.24], [side * 0.05 + x * 1.3, -0.91, 0.29], [side * 0.05 + x * 1.3, -0.95, 0.31]], 0.03, 5))],
        [edges, ...[-0.41, -0.82].map((y) => ring(0.115 + (y < -0.5 ? -0.02 : 0), 0.013).rotateX(Math.PI / 2).translate(side * 0.05, y, 0)), box(0.02, 0.24, 0.02).translate(side * 0.05, -0.62, 0.12)],
      ] })),
    ],
  }, scale);
}
