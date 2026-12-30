/* Samarog: a beast on four legs, with the horns of a ram, a long tail full of teeth, and two arms that hold a spear each */
import type { BufferGeometry } from "three";
import { ball, boulder, box, cone, crag, join, plate, ring, rod, tube } from "../../figure/geometry.ts";
import { glowing, metal, rough } from "../creature.ts";
import { all, around, both, nodding, Sculpture, stepping, striking, waving, type Limb, type Motion } from "../sculpture.ts";
import { chain, curved, mirrored, type Point } from "./bones.ts";

/** In a second, with both feet together */
const STOMPS = 3;
const rush = (share: number) => Math.min(1, Math.max(0, share));

/** While he has somebody below him, he lifts one foot after the other and rams it into the ground. */
const stomping = (side: 1 | -1): Motion => (part, { pose: { state } }) => {
  const isStomping = state?.name === "stomp";
  const cycle = isStomping ? (state.since * STOMPS * 0.5 + (side > 0 ? 0 : 0.5)) % 1 : 1;
  /* slowly up and fast down */
  const lift = cycle < 0.36 ? Math.sin((cycle / 0.36) * Math.PI * 0.5) : cycle < 0.5 ? 1 - rush((cycle - 0.36) / 0.14) ** 2 : 0;
  part.position.y = lift * 0.5;
  part.position.z = lift * 0.14;
  if (isStomping) part.rotation.x = -lift * 0.95;
  if (state?.name === "jump") part.rotation.x = Math.sin(rush(state.since / 0.9) * Math.PI) * 0.8;
};

/** Both arms go up, ram the spears into the ground, which sends out a shock wave, and pull them out again. In seconds. */
const SLAM = { up: 0.8, down: 1.1, held: 1.7, back: 2.1 };
const slamming: Motion = (part, { pose: { state } }) => {
  part.position.set(0, 0, 0);
  if (state?.name !== "slam") return;
  const t = state.since;
  const raised = Math.sin(rush(t / SLAM.up) * Math.PI * 0.5);
  const fallen = rush((t - SLAM.up) / (SLAM.down - SLAM.up)) ** 2;
  const rest = 1 - rush((t - SLAM.held) / (SLAM.back - SLAM.held));
  /* turned at the shoulders, so that the arms stay on the body; on the way up the points swing forward, and then they stick in the ground */
  part.position.y = (raised * 0.3 * (1 - fallen) - fallen * 0.25) * rest;
  part.rotation.set((-0.55 * raised * (1 - fallen) + 0.08 * fallen) * rest, 0, 0);
};

/** He lowers the right spear and swings it from his right to his left and back. The swings are when the log has the hits, in seconds. */
const SWEEP = { lowered: 1.2, wound: 1.6, there: [2.17, 2.41], back: [2.97, 3.25], rest: [3.3, 4] };
const during = (t: number, [from, to]: number[]) => rush((t - from) / (to - from));
/** How far the spear is lowered from 0 to 1, and to which side it is: -1 is his right and 1 his left */
function sweepAt(t: number): { lowered: number; side: number } {
  const rest = 1 - during(t, SWEEP.rest);
  return { lowered: rush(t / SWEEP.lowered) * rest, side: (2 * during(t, SWEEP.there) - 2 * during(t, SWEEP.back) - rush(t / SWEEP.wound)) * rest };
}
const sweeping = (side: 1 | -1): Motion => (part, { pose: { state } }) => {
  if (state?.name !== "sweep") return void (part.rotation.y = 0);
  const sweep = sweepAt(state.since);
  /* first forward and then around him, as the other order would tilt the spear */
  part.rotation.set(sweep.lowered * (side < 0 ? 1.6 : -0.25), side < 0 ? sweep.side * 0.7 : 0, 0, "YXZ");
};

/** His whole body goes down with each of the stomps, jumps, or hangs forward after his bar is broken. */
const brutalizing: Motion = (part, { time, pose: { state } }) => {
  part.position.set(0, 0, 0);
  part.rotation.set(0, 0, 0);
  if (state?.name === "stomp") {
    const beat = (state.since * STOMPS) % 1;
    part.position.y = beat > 0.72 ? -0.08 : Math.sin((beat / 0.72) * Math.PI) * 0.1;
    part.rotation.x = 0.16 + Math.sin(beat * Math.PI) * 0.05;
    part.rotation.z = Math.sin(state.since * STOMPS * Math.PI) * 0.09;
  } else if (state?.name === "jump") {
    part.position.y = Math.sin(rush(state.since / 0.9) * Math.PI) * 1.5;
    part.rotation.x = -0.25 + rush(state.since / 0.9) * 0.5;
  } else if (state?.name === "slam") {
    /* he rears up and throws his weight onto the spears */
    const raised = Math.sin(rush(state.since / SLAM.up) * Math.PI * 0.5);
    const fallen = rush((state.since - SLAM.up) / (SLAM.down - SLAM.up)) ** 2;
    const rest = 1 - rush((state.since - SLAM.held) / (SLAM.back - SLAM.held));
    part.position.y = (raised * 0.25 * (1 - fallen) - fallen * 0.15) * rest;
    part.rotation.x = (-0.22 * raised * (1 - fallen) + 0.2 * fallen) * rest;
  } else if (state?.name === "sweep") {
    part.rotation.y = sweepAt(state.since).side * 0.75;
  } else if (state?.name === "stagger") {
    const share = rush(state.since / 0.5);
    part.position.y = -0.12 * share;
    part.rotation.x = 0.28 * share + Math.sin(time * 2.2) * 0.03;
  }
};

/** From its lower end: a rough stone with a pointed tip, a shaft with ropes around it, and a blade like a cut diamond on top */
const greatSpear = (length: number) => ({
  shaft: () => join(rod(0.045, 0.045, length, 8).translate(0, length / 2, 0)),
  ropes: () => join(...[0.27, 0.62, 0.92].map((part, index) => rod(0.066, 0.066, index === 1 ? 0.16 : 0.34, 8).translate(0, length * part, 0)), ...[0, 1, 2, 3].map((side) => plate([[0, 0], [0.06, 0.1], [0.23, 0.24], [0.07, 0.42], [0, 0.74]], 0.04).rotateY((side * Math.PI) / 2).translate(0, length, 0)), ring(0.07, 0.03).rotateX(Math.PI / 2).translate(0, length, 0)),
  stone: () => join(crag(0.34, 0.5, 0.34, 8, 10).translate(0, 0.52, 0), crag(0.24, 0.42, 0.24, 9, 9).translate(0.02, 0.3, 0), cone(0.1, 0.42, 6).rotateX(Math.PI).translate(0, 0.12, 0)),
});

/** Like the horn of a ram, with many rings */
const ramHorn = (side: number) => tube(Array.from({ length: 9 }, (_, index): Point => {
  const angle = 1.15 + index * 0.66;
  const radius = 0.34 - index * 0.022;
  return [side * (0.14 + index * 0.045), 0.06 + Math.sin(angle) * radius, -0.12 - Math.cos(angle) * radius];
}), Array.from({ length: 41 }, (_, index) => (0.125 + (index % 2) * 0.016) * (1 - index / 46)), 9);

const link = (radius: number, length: number, index: number) => ring(radius, radius * 0.3).scale(1, length / radius / 1.6, 1).rotateY((index * Math.PI) / 2);
const claws = (x: number, y: number, z: number, size: number): BufferGeometry[] => [-0.11, 0, 0.11].map((step) => curved([[x + step * size, y, z], [x + step * size * 1.3, y + 0.03, z + 0.12 * size], [x + step * size * 1.4, y - 0.06, z + 0.22 * size]], 0.045 * size, 5));

export function samarog(scale: number): Sculpture {
  const hide = rough(0x46332c, { roughness: 0.8 }, { contrast: 1.1, depth: 1.3, grain: [1.6, 1, 1.6] });
  const [flesh, scales, armor, horn] = [rough(0x7a4638, { roughness: 0.85 }), rough(0xa8845c, { roughness: 0.7 }), rough(0x2a2625, { roughness: 0.55, metalness: 0.4 }), rough(0x8f7552, { roughness: 0.75 }, { contrast: 1 })];
  const [stone, wood, eyes] = [rough(0x74787a, { roughness: 0.8 }), metal(0x6f5a35), glowing(0xff8a2a, 2)];
  const spear = greatSpear(3);

  const arms = both((side): Limb => {
    const hand: Point = [side * 0.95, 0.42, 0.42];
    const held = <T extends BufferGeometry>(geometry: T) => geometry.translate(hand[0], -2.02, hand[2]);
    return {
      at: [side * 0.48, 2.0, 0.12], motion: all(striking(side, 0.7), slamming, sweeping(side)),
      shapes: [
        [flesh, tube(mirrored([[0, 0, 0], [0.36, 0.08, 0.04], [0.68, 0.06, 0.16]], side), [0.25, 0.2, 0.15], 9)],
        [hide, tube([[side * 0.62, 0.05, 0.14], [side * 0.84, 0.16, 0.3], hand], [0.16, 0.17, 0.11], 9), boulder(0.24, 0.24, 0.24, 6).translate(...hand)],
        [armor, plate([[-0.3, 0.16], [0.3, 0.16], [0.34, -0.12], [0, -0.26], [-0.34, -0.12]], 0.07).rotateX(-1.25).translate(side * 0.2, 0.24, 0.02), ...[0, 1, 2].map((index) => curved(mirrored([[0.02 + index * 0.15, 0.22, -0.08], [0.06 + index * 0.17, 0.42, -0.14], [0.02 + index * 0.18, 0.58, -0.08]], side), 0.055, 5)), rod(0.19, 0.17, 0.24, 8).rotateZ(-side * 0.9).translate(side * 0.78, 0.13, 0.26), ...around(4, (angle) => cone(0.04, 0.17, 5).translate(0, 0.2, 0).rotateX(angle).translate(side * 0.78, 0.13, 0.26))],
        [stone, held(spear.shaft()), held(spear.stone())], [wood, held(spear.ropes())],
      ],
    };
  });

  const frontLegs = both((side): Limb => ({
    at: [side * 0.42, 1.42, 0.5], motion: all(stepping(side > 0 ? 0 : 1, 0.3), stomping(side)),
    shapes: [
      [hide, tube([[0, 0.08, 0], [side * 0.16, -0.36, -0.06], [side * 0.18, -0.8, 0.1], [side * 0.16, -1.28, 0.14]], [0.29, 0.21, 0.13, 0.16], 10), boulder(0.36, 0.2, 0.42, 4).translate(side * 0.16, -1.31, 0.22), ...[0, 1, 2].map((index) => curved(mirrored([[0.26, -0.3 - index * 0.2, -0.08], [0.4, -0.24 - index * 0.2, -0.16], [0.46, -0.12 - index * 0.2, -0.2]], side), 0.05, 5))],
      [scales, ...[0, 1, 2, 3, 4].flatMap((row) => [-0.06, 0.03].map((x) => boulder(0.09, 0.07, 0.05, row + 2).translate(side * (0.12 + row * 0.012) + x, -0.2 - row * 0.13, 0.2 - row * 0.008)))],
      [armor, rod(0.18, 0.19, 0.16, 8).translate(side * 0.17, -0.92, 0.1), ...around(6, (angle) => cone(0.035, 0.15, 5).rotateX(Math.PI / 2.4).translate(0, 0, 0.2).rotateY(angle).translate(side * 0.17, -0.9, 0.1)), ...claws(side * 0.16, -1.34, 0.38, 1)],
    ],
  }));
  const hindLegs = both((side): Limb => ({
    at: [side * 0.38, 1.3, -0.72], motion: stepping(side > 0 ? 1 : 0, 0.3),
    shapes: [
      [hide, tube([[0, 0.04, 0], [side * 0.14, -0.4, 0.2], [side * 0.16, -0.78, -0.12], [side * 0.16, -1.18, 0.02]], [0.33, 0.27, 0.13, 0.15], 10), boulder(0.34, 0.18, 0.42, 5).translate(side * 0.16, -1.2, 0.1)],
      [armor, rod(0.17, 0.18, 0.13, 8).translate(side * 0.16, -0.94, -0.05), ...claws(side * 0.16, -1.22, 0.26, 1)],
    ],
  }));

  const spine: Point[] = [[0, 0, 0], [0, -0.1, -0.55], [0.04, -0.42, -1.05], [0.1, -0.78, -1.55], [0.3, -0.98, -2.1], [0.55, -1.0, -2.6]];
  return new Sculpture({
    height: 2.9,
    motion: brutalizing,
    limbs: [
      { shapes: [
        [hide, tube([[0, 1.36, -1.0], [0, 1.44, -0.62], [0, 1.58, -0.1], [0, 1.68, 0.36], [0, 1.56, 0.78]], [0.26, 0.45, 0.52, 0.56, 0.3], 14), boulder(1.1, 0.62, 0.8, 9, 0.14).translate(0, 1.88, 0.12)],
        [flesh, boulder(0.72, 0.5, 1.1, 12, 0.12).translate(0, 1.26, -0.05)],
        [armor, ...[0, 1, 2, 3, 4].map((index) => plate([[-0.36 + index * 0.03, 0], [0, 0.14], [0.36 - index * 0.03, 0], [0, -0.2]], 0.05).rotateX(-1.25 - index * 0.06).translate(0, 2.18 - index * 0.11, 0.1 - index * 0.24)), ...[0, 1, 2, 3, 4].flatMap((index) => both((side) => curved([[side * 0.16, 2.14 - index * 0.1, 0.12 - index * 0.24], [side * 0.22, 2.36 - index * 0.1, 0.02 - index * 0.24], [side * 0.18, 2.5 - index * 0.11, -0.12 - index * 0.24]], 0.05, 5))),
          /* the collar from which his chains hang */
          ring(0.42, 0.08).scale(1, 1.05, 1).rotateX(-0.12).translate(0, 1.56, 0.68), ...around(9, (angle) => cone(0.05, 0.2, 5).translate(0, 0.52, 0).rotateZ(angle).translate(0, 1.56, 0.68)), ...[-0.2, 0, 0.2].flatMap((x, index) => chain([[x, 1.12, 0.74], [x * 1.1, 0.9 - (index % 2) * 0.1, 0.76], [x * 1.05, 0.7 - (index % 2) * 0.2, 0.74]], [0.05, 0.05], 6, link)), box(0.5, 0.16, 0.12).translate(0, 1.13, 0.72)],
      ] },
      ...arms, ...frontLegs, ...hindLegs,
      { at: [0, 1.38, -0.94], motion: waving("y", 0.2, 0.9), shapes: [
        [hide, tube(spine, [0.32, 0.28, 0.21, 0.15, 0.09, 0.02], 9)],
        [horn, ...both((side) => Array.from({ length: 13 }, (_, index) => {
          const part = (index / 13) * (spine.length - 1);
          const [from, to] = [spine[Math.floor(part)], spine[Math.floor(part) + 1]];
          const at = from.map((value, axis) => value + (to[axis] - value) * (part % 1)) as Point;
          const width = 0.29 * (1 - index / 15);
          return cone(0.055 * (1 - index / 22), 0.17 * (1 - index / 24), 5).rotateZ(-side * 1.1).translate(at[0] + side * (width + 0.03), at[1] + 0.06, at[2]);
        })).flat()],
      ] },
      { at: [0, 1.5, 1.0], size: 1.18, motion: nodding(0.35), shapes: [
        [hide, boulder(0.42, 0.4, 0.44, 5).translate(0, 0.06, 0), tube([[0, 0.06, 0.08], [0, 0, 0.28], [0, -0.05, 0.42]], [0.18, 0.14, 0.1], 9), tube([[0, -0.1, 0.02], [0, -0.24, 0.2], [0, -0.3, 0.36]], [0.13, 0.09, 0.05], 8)],
        [flesh, boulder(0.17, 0.08, 0.3, 4).translate(0, -0.12, 0.2)],
        [horn, ramHorn(1), ramHorn(-1), ...both((side) => [0, 1, 2].map((index) => cone(0.02, 0.1, 4).rotateX(Math.PI).translate(side * (0.09 - index * 0.012), -0.12, 0.24 + index * 0.08))).flat(), ...both((side) => [0, 1].map((index) => cone(0.018, 0.09, 4).translate(side * 0.055, -0.18 - index * 0.03, 0.26 + index * 0.08))).flat()],
        [armor, plate([[-0.13, 0.16], [0.13, 0.16], [0.09, -0.16], [0, -0.26], [-0.09, -0.16]], 0.04).rotateX(-0.95).translate(0, 0.19, 0.18), ...both((side) => curved([[side * 0.1, 0.24, 0.02], [side * 0.14, 0.42, -0.02], [side * 0.1, 0.54, 0.06]], 0.045, 5))],
        [eyes, ...both((side) => ball(0.03).translate(side * 0.155, 0.04, 0.2))],
      ] },
    ],
  }, scale);
}

/** One that he threw: it stays in the ground until the others of them come back to him. */
export function spear(scale: number): Sculpture {
  const [stone, wood, light] = [rough(0x55585b), metal(0x5a4a30), glowing(0xff7a2a, 1.2)];
  const { shaft, ropes } = greatSpear(3);
  /* on its way back it lies in the air, with the blade ahead */
  const flying: Motion = (part, { pose }) => {
    const share = pose.state?.name === "recalled" ? Math.min(1, pose.state.since / 0.3) : 0;
    part.rotation.set(share * 1.45, 0, 0.06 * (1 - share));
  };
  return new Sculpture({ height: 3.7, limbs: [{ motion: flying, shapes: [[stone, shaft()], [wood, ropes()], [light, ring(0.16, 0.02).rotateX(Math.PI / 2).translate(0, 0.05, 0)]] }] }, scale);
}
