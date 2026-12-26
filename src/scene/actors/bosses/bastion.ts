/* Cairn, Mursaat Overseer, Samarog, Deimos, and the prisoners with them */
import type { Group } from "three";
import { ball, bowl, box, cone, join, plate, ring, rod, shard, tube } from "../../figure/geometry.ts";
import type { Body } from "../body.ts";
import { glowing, metal, rough } from "../creature.ts";
import { colors, type LookTable } from "../look.ts";
import { all, both, floating, nodding, Sculpture, striking, stepping, waving, type Limb, type Motion } from "../sculpture.ts";
import { DeimosBody } from "./deimos.ts";
import { jadeScout, overseer } from "./overseer.ts";

type Place = [x: number, y: number, z: number];

/** Black shards with burning tips. There is nothing between them. */
function cairn(scale: number): Sculpture {
  const [dark, tips, eyes] = [rough(0x1a2030, { metalness: 0.4, roughness: 0.4 }), glowing(0xff1c30, 1.1), glowing(0xffb030, 2.4)];
  /** The tips are a bit larger than the shard at the same place. */
  const splinter = (width: number, height: number, depth: number, lean = 0, turn = 0, at: Place = [0, 0, 0]) => {
    const place = <T extends ReturnType<typeof shard>>(geometry: T) => geometry.rotateY(turn).rotateZ(lean).translate(...at);
    const [up, down] = [height * 0.62, height * 0.38];
    return {
      dark: place(shard(width, height, depth)),
      tips: [place(cone(0.5, 1, 5).translate(0, -0.5, 0).scale(width * 0.42, up * 0.4, depth * 0.42).translate(0, up * 1.01, 0)), place(cone(0.5, 1, 5).rotateX(Math.PI).rotateY(Math.PI).translate(0, 0.5, 0).scale(width * 0.42, down * 0.4, depth * 0.42).translate(0, -down * 1.02, 0))],
    };
  };
  const cluster = (...splinters: ReturnType<typeof splinter>[]): Limb["shapes"] => [[dark, ...splinters.map((part) => part.dark)], [tips, ...splinters.flatMap((part) => part.tips)]];
  const arms = both((side): Limb => ({
    at: [side * 0.62, 2.1, 0], motion: striking(side, 1.1), shapes: [],
    limbs: [
      { motion: floating(side), shapes: cluster(splinter(0.42, 0.9, 0.34, -side * 0.75, 0.3), splinter(0.26, 0.6, 0.22, -side * 1.2, 0, [side * 0.1, -0.22, 0])) },
      { at: [side * 0.26, -0.62, 0.05], motion: floating(side + 1), shapes: cluster(splinter(0.26, 0.6, 0.24, side * 0.15, 0.5)) },
      { at: [side * 0.3, -1.16, 0.1], motion: floating(side + 2), shapes: cluster(splinter(0.3, 0.5, 0.28, Math.PI + side * 0.2), splinter(0.18, 0.46, 0.16, Math.PI + side * 0.5, 0, [side * 0.16, -0.14, 0.04]), splinter(0.18, 0.44, 0.16, Math.PI - side * 0.35, 0, [-side * 0.14, -0.14, 0.06])) },
    ],
  }));
  return new Sculpture({
    height: 3,
    limbs: [
      { motion: floating(0, 0.05), shapes: cluster(splinter(0.95, 1.5, 0.62, Math.PI, 0.3, [0, 1.92, 0]), splinter(0.4, 0.7, 0.34, 0.3, 0.8, [0.22, 1.5, 0.18]), splinter(0.36, 0.62, 0.3, -0.35, 0.2, [-0.24, 1.42, 0.16])), limbs: arms },
      { at: [0, 0.86, 0], motion: floating(2, 0.05), shapes: cluster(splinter(0.44, 0.62, 0.36, Math.PI + 0.1, 0.5, [0, 0.22, 0]), splinter(0.32, 0.95, 0.28, Math.PI, 0, [0.02, -0.34, 0]), splinter(0.2, 0.5, 0.18, Math.PI - 0.6, 0, [0.2, 0.06, 0.05])) },
      {
        at: [0, 2.36, 0.16], motion: all(floating(3, 0.03), nodding(0.2)),
        shapes: [
          ...cluster(splinter(0.44, 0.6, 0.4, 0, 0.4), splinter(0.26, 0.86, 0.2, 0.42, 0, [-0.24, 0.22, -0.16]), splinter(0.26, 0.86, 0.2, -0.42, 0, [0.24, 0.22, -0.16]), splinter(0.22, 0.72, 0.2, 0, 0, [0, 0.3, -0.2]), splinter(0.2, 0.62, 0.16, -0.95, 0, [0.36, 0.02, -0.12]), splinter(0.2, 0.62, 0.16, 0.95, 0, [-0.36, 0.02, -0.12])),
          [eyes, ...both((side) => shard(0.09, 0.15, 0.05).rotateZ(-side * 0.7).translate(side * 0.09, 0.04, 0.19)), box(0.18, 0.05, 0.04).translate(0, -0.12, 0.16)],
        ],
      },
    ],
  }, scale);
}

/** From its upper end, with a head like a cut diamond and a blade of ice at the bottom */
const greatSpear = (length: number) => ({
  shaft: () => join(rod(0.045, 0.05, length, 8).translate(0, length / 2, 0), ...[0.3, 0.52, 0.8].map((part) => rod(0.075, 0.075, 0.12, 8).translate(0, length * part, 0))),
  head: () => join(rod(0.06, 0.1, 0.16, 6), ...[0, 1, 2, 3].map((side) => plate([[0, 0.02], [0.11, 0.2], [0.24, 0.26], [0.1, 0.38], [0, 0.64]], 0.03).rotateY((side * Math.PI) / 2))).translate(0, length, 0),
  blade: () => join(shard(0.22, 0.95, 0.13).rotateZ(Math.PI).translate(0, 0.34, 0), shard(0.16, 0.5, 0.12).rotateZ(2.7).translate(0.1, 0.44, 0), shard(0.16, 0.5, 0.12).rotateZ(3.6).translate(-0.1, 0.52, 0)),
});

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
  } else if (state?.name === "stagger") {
    const share = rush(state.since / 0.5);
    part.position.y = -0.12 * share;
    part.rotation.x = 0.28 * share + Math.sin(time * 2.2) * 0.03;
  }
};

/** A huge beast with the horns of a ram and a spear in each hand */
function samarog(scale: number): Sculpture {
  const [hide, armor, horn, blade, eyes] = [rough(0x6a4d44), metal(0x4a4c54), rough(0x9a8a74), rough(0xaebccb, { metalness: 0.3, roughness: 0.35 }), glowing(0xff7a2a, 2)];
  const spear = greatSpear(3.3);
  const arms = both((side): Limb => ({
    at: [side * 0.52, 1.78, 0.12], motion: striking(side, 0.8),
    shapes: [
      [hide, tube([[0, 0, 0], [side * 0.4, 0.02, 0.06], [side * 0.6, 0.12, 0.22], [side * 0.74, 0.42, 0.42]], [0.22, 0.17, 0.15, 0.1], 8), ball(0.13, 1).translate(side * 0.76, 0.48, 0.44)],
      [armor, bowl(0.32, Math.PI * 0.55).rotateZ(-side * 0.5).translate(side * 0.06, 0.02, 0), ...[0, 1, 2].map((index) => tube([[side * (0.06 + index * 0.1), 0.24 - index * 0.06, -0.06], [side * (0.14 + index * 0.16), 0.46 - index * 0.08, -0.12], [side * (0.08 + index * 0.18), 0.68 - index * 0.12, -0.1]], [0.07, 0.05, 0.005], 5)), rod(0.16, 0.13, 0.26, 7).rotateZ(-side * 0.55).rotateX(0.5).translate(side * 0.66, 0.26, 0.31), spear.shaft().translate(side * 0.78, -1.72, 0.48), spear.head().translate(side * 0.78, -1.72, 0.48)],
      [blade, spear.blade().translate(side * 0.78, -1.72, 0.48)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.36, 1.1, -0.08], motion: all(stepping(side > 0 ? 0 : 1, 0.4), stomping(side)),
    shapes: [
      [hide, tube([[0, 0.05, 0], [side * 0.1, -0.35, 0.22], [side * 0.12, -0.68, 0], [side * 0.12, -1, 0.08]], [0.29, 0.24, 0.13, 0.15], 8), ...[-0.1, 0.06, 0.2].map((x) => ball(0.09, 1).scale(1, 0.7, 1.7).translate(side * x, -1.03, 0.22))],
      [armor, plate([[-0.13, 0.14], [0.13, 0.14], [0.1, -0.16], [0, -0.26], [-0.1, -0.16]], 0.05).rotateX(0.2).translate(side * 0.11, -0.3, 0.44), cone(0.06, 0.24, 5).rotateX(1.2).translate(side * 0.11, -0.26, 0.56)],
    ],
  }));
  /** Like the horn of a ram */
  const curl = (side: number) => tube(Array.from({ length: 8 }, (_, index): Place => { const angle = 0.9 + index * 0.72; const radius = 0.24 - index * 0.014; return [side * (0.12 + index * 0.035), 0.1 + Math.sin(angle) * radius, -0.16 - Math.cos(angle) * radius]; }), Array.from({ length: 29 }, (_, index) => (0.085 + (index % 2) * 0.014) * (1 - index / 33)), 7);
  return new Sculpture({
    height: 2.9,
    motion: brutalizing,
    limbs: [
      { shapes: [
        [hide, tube([[0, 0.98, -0.42], [0, 1.2, -0.22], [0, 1.6, 0.08], [0, 1.7, 0.36]], [0.3, 0.42, 0.54, 0.3], 10)],
        [armor, ...[0, 1, 2, 3].map((index) => plate([[-0.3 + index * 0.04, 0], [0, 0.12], [0.3 - index * 0.04, 0], [0, -0.16]], 0.05).rotateX(-0.9 - index * 0.2).translate(0, 1.98 - index * 0.2, -0.16 - index * 0.16)), ...[0, 1, 2, 3].map((index) => cone(0.07, 0.32, 5).rotateX(-0.7 - index * 0.2).translate(0, 2.16 - index * 0.22, -0.22 - index * 0.17)), ring(0.42, 0.06).rotateX(Math.PI / 2 - 0.35).translate(0, 1.16, -0.2)],
      ] },
      ...arms, ...legs,
      {
        at: [0, 1.06, -0.46], motion: waving("y", 0.22, 0.9),
        shapes: [[hide, tube([[0, 0, 0], [0, -0.24, -0.5], [0.05, -0.62, -0.95], [0.02, -0.86, -1.5], [0.1, -0.9, -2]], Array.from({ length: 21 }, (_, index) => (0.2 + (index % 2) * 0.03) * (1 - index / 23)), 7)], [horn, ...[0.14, 0.3, 0.46, 0.62].map((part) => cone(0.045, 0.2, 4).rotateX(-0.9).translate(0, -part * 1.1 + 0.16, -part * 2.05))]],
      },
      {
        at: [0, 1.74, 0.74], size: 1.28, motion: nodding(0.35),
        shapes: [
          [hide, tube([[0, 0.12, -0.12], [0, 0.06, 0.1], [0, -0.2, 0.28], [0, -0.4, 0.34]], [0.2, 0.21, 0.14, 0.09], 8)],
          [horn, curl(1), curl(-1), ...both((side) => cone(0.03, 0.14, 4).rotateX(Math.PI).translate(side * 0.05, -0.46, 0.36))],
          [armor, plate([[-0.1, 0.2], [0.1, 0.2], [0.07, -0.18], [0, -0.26], [-0.07, -0.18]], 0.03).rotateX(-0.7).translate(0, 0.1, 0.28), ...[-0.06, 0.06].map((x) => cone(0.035, 0.24, 4).translate(x, 0.36, 0.04))],
          [eyes, ...both((side) => ball(0.032).translate(side * 0.13, -0.02, 0.24))],
        ],
      },
    ],
  }, scale);
}

/** One that Samarog threw: it stays in the ground until somebody destroys it. */
export function spear(scale: number): Sculpture {
  const [iron, light] = [metal(0x6d717c), glowing(0xff5a2a, 1.5)];
  const { shaft, head } = greatSpear(3.1);
  return new Sculpture({
    height: 3.7,
    limbs: [{ shapes: [[iron, shaft(), head()], [light, ring(0.1, 0.02).rotateX(Math.PI / 2).translate(0, 2.95, 0), ring(0.3, 0.03).rotateX(Math.PI / 2).translate(0, 0.05, 0)]] }],
  }, scale);
}

const deimos = (scale: number): Body => new DeimosBody(scale, { skin: 0x4a3029, quills: 0x37332f });
/** Next to the platform in the last phase. His feet are below the ground. */
export const deimosGiant = (scale: number): Body => new DeimosBody(scale, { skin: 0xb0683a, quills: 0x402819 }, 19.7);

/** Holds one of the chains of the prisoner */
export function bond(scale: number): Sculpture {
  const [iron, light] = [metal(0x3c3a40), glowing(0x4ae4ff, 1.8)];
  const spin = (part: Group, time: number) => void (part.rotation.y = time * 0.9);
  return new Sculpture({
    height: 1.5,
    limbs: [
      { shapes: [[iron, rod(0.42, 0.3, 0.2, 6).translate(0, 0.1, 0), ...[0, 1, 2, 3].map((side) => tube([[0.34, 0.1, 0], [0.4, 0.55, 0], [0.16, 0.95, 0]], [0.07, 0.06, 0.01], 5).rotateY((side * Math.PI) / 2))]] },
      { at: [0, 0.72, 0], motion: (part, { time }) => spin(part, time), shapes: [[light, shard(0.34, 0.8, 0.34), ring(0.3, 0.025).rotateX(Math.PI / 2)]] },
    ],
  }, scale);
}

export const BASTION: LookTable = [
  [[17194], { build: cairn, scale: 1.9 }],
  [[17172], { build: overseer, scale: 2.55 }],
  [[17181], { build: jadeScout, scale: 1 }],
  [[17188], { build: samarog, scale: 2.1 }],
  [[17208], { outfit: "Warrior", weapons: ["Axe", "Axe"], scale: 2.2 }],
  [[17124], { outfit: "Thief", weapons: ["Dagger", "Dagger"], scale: 1.3 }],
  [[17154, 17133], { build: deimos, scale: 3 }],
  [[17126], { outfit: "Guardian", ...colors(0xe0d4b8, 0x5a4a34, 0xffd884), weapons: ["", ""], scale: 1.1 }],
  [[17206, 17335, 17163, 17161, 17355], { outfit: "Revenant", ...colors(0x5a2a30, 0x1e0f12, 0xff4a30), weapons: ["Sword", "Dagger"], scale: 2 }],
  [[17213, 17233], { kind: "ghost", ...colors(0x4a2024, 0x1c0c0e, 0xff5a3a), scale: 1.05 }],
  [[17221], { kind: "hands", ...colors(0x0f0b0c, 0x050404, 0xff2a3c), scale: 1.15 }],
  [[17303], { kind: "orb", ...colors(0x3a1a40, 0x241028, 0xd050ff), scale: 1.1 }],
  [[17332, 17212], { kind: "none" }],
];
