/* Mount Balrior: the three titans, and what they bring with them */
import { Color, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, boulder, box, cone, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough, smooth } from "../creature.ts";
import type { LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, turning, type Limb, type Motion } from "../sculpture.ts";
import { mirrored, stones, type Point } from "./bones.ts";
import { decima } from "./decima.ts";
import { greer } from "./greer.ts";
import { ura } from "./ura.ts";

/** Its columns grow on the rock */
const COLUMNS: [x: number, height: number, z: number][] = [[0.1, 0.5, 0.1], [0.26, 0.44, 0], [-0.08, 0.5, 0.02], [0.12, 0.4, -0.14], [0.36, 0.3, 0.12]];

/** A crater with a jet of hot water */
export const geyser = (color: number) => (scale: number): Sculpture => {
  const [stone, light, crystal] = [rough(0x4a3a2c), glowing(color, 1.2), rough(0xb06a34, { roughness: 0.6 })];
  const water = new Color(color);
  const [deep, bright] = [water.clone().multiplyScalar(0.55).getHex(), water.clone().lerp(new Color(0xffffff), 0.45).getHex()];
  return new Sculpture({
    height: 1.7,
    limbs: [
      { shapes: [
        [stone, turned([[1.05, 0], [0.84, 0.14], [0.56, 0.34], [0.4, 0.36], [0.32, 0.16]], 15), ...around(11, (angle, index) => boulder(0.3, 0.2 + (index % 3) * 0.12, 0.24, 340 + index).translate(0, 0.2, 0.58 + (index % 2) * 0.16).rotateY(angle))],
        [crystal, ...around(5, (angle, index) => shard(0.17, 0.5 + (index % 2) * 0.2, 0.14, 5).rotateX(0.5).translate(0, 0.34, 0.66).rotateY(angle + 0.3))],
        [light, rod(0.37, 0.37, 0.03, 16).translate(0, 0.24, 0)],
      ] },
      {
        /* it only comes out while the geyser is active */
        motion: (part, { time, pose }) => {
          const { name, since } = pose.state ?? { name: "active", since: 9 };
          const strength = name === "active" ? Math.min(1, since / 0.8) : Math.max(0, 1 - since / 0.8);
          part.visible = strength > 0.01;
          part.scale.set(0.6 + strength * 0.4, strength * (0.93 + 0.07 * Math.sin(time * 5.3)), 0.6 + strength * 0.4);
        },
        shapes: [],
        flames: [
          { at: [0, 0.2, 0], width: 0.95, height: 6.4, colors: [bright, color], opacity: 0.95, speed: 3.6 },
          { at: [0, 0.2, 0], width: 1.2, height: 4.2, colors: [color, deep], opacity: 0.6, speed: 2.6 },
          { at: [0, 0.1, 0], width: 2.6, height: 1.5, colors: [bright, color], opacity: 0.55, speed: 1.8 },
        ],
      },
    ],
  }, scale);
};

/** Jumps to another place many times in a second, like a spark */
const sparking = (speed: number, seed: number): Motion => (part, { time }) => {
  const step = Math.floor(time * speed) + seed;
  part.rotation.set(step * 2.1, step * 1.3, step * 0.7);
  part.scale.setScalar(0.85 + 0.35 * ((step * 0.618) % 1));
};

/** Bent lines around a ball */
function sparks(radius: number, count: number, seed: number): BufferGeometry[] {
  const random = createRandom(seed);
  return around(count, (angle) => {
    const line = Array.from({ length: 5 }, (_, index): Point => {
      const [turn, height, away] = [angle + index * 0.36, (random() - 0.5) * 1.5, radius * (0.8 + random() * 0.45)];
      return [Math.cos(turn) * Math.cos(height) * away, Math.sin(height) * away, Math.sin(turn) * Math.cos(height) * away];
    });
    return tube(line, [0.004, 0.02, 0.014, 0.018, 0.004], 4);
  });
}

/** A star of lightning at the foot of a pale spire. In meters */
function conduit(scale: number): Sculpture {
  const [stone, spire] = [rough(0x5d6266), rough(0xb3a586, { roughness: 0.7 })];
  const [star, haze, bolts] = [glowing(0xf4f6ff, 5), smooth(0x9fc0ff, { emissive: 0x86a8ff, emissiveIntensity: 0.9, opacity: 0.22, depthWrite: false }), glowing(0xbcd2ff, 3)];
  return new Sculpture({
    height: 2.7,
    limbs: [
      { shapes: [[stone, ...around(5, (angle, index) => boulder(0.6, 0.42 + (index % 2) * 0.2, 0.5, 620 + index).translate(0, 0.12, 0.36).rotateY(angle))], [spire, shard(0.42, 3.3, 0.34, 5).rotateZ(0.24).translate(-0.3, 1.5, -0.12), shard(0.3, 2.3, 0.26, 5).rotateZ(-0.16).rotateX(-0.2).translate(0.16, 1, -0.2), shard(0.24, 1.6, 0.2, 5).rotateX(0.3).translate(0, 0.7, 0.2)]] },
      { at: [0.06, 1.6, 0.06], motion: floating(0, 0.05), shapes: [[star, ball(0.4, 3)], [haze, ball(0.66, 3)]], limbs: [0, 1].map((index): Limb => ({ motion: sparking(9 + index * 4, index * 17), shapes: [[bolts, ...sparks(0.6, 5, 640 + index)]] })) },
    ],
  }, scale);
}

/** The ball that players have to take. In meters */
function green(scale: number): Sculpture {
  const [core, haze, swirl] = [glowing(0xffe6fb, 2.6), smooth(0xd070ff, { emissive: 0xa040e0, emissiveIntensity: 0.7, opacity: 0.35, depthWrite: false }), smooth(0x4a1470, { emissive: 0x6a1ca0, emissiveIntensity: 0.5, opacity: 0.8 })];
  return new Sculpture({
    height: 1.7,
    limbs: [{ at: [0, 1.1, 0], motion: all(floating(0, 0.1), turning(0.8)), shapes: [[core, ball(0.26, 3)], [haze, ball(0.42, 3)], [swirl, ...around(3, (angle) => shard(0.22, 0.95, 0.1, 5).rotateZ(1.1).translate(0.44, -0.12, 0).rotateY(angle))]] }],
  }, scale);
}

/** A block of rock full of lightning */
function chargedBoulder(scale: number): Sculpture {
  const [stone, light, crystal] = [rough(0x363d49, { roughness: 0.6 }), glowing(0xb070ff, 1.7), rough(0xbdb398, { roughness: 0.6 })];
  return new Sculpture({
    height: 1.9,
    limbs: [
      { shapes: [[stone, boulder(1.6, 1.5, 1.5, 351, 0.35).translate(0, 0.72, 0), ...around(5, (angle, index) => shard(0.4, 0.9 + (index % 2) * 0.4, 0.3, 4).rotateX(0.7).translate(0, 0.4, 0.75).rotateY(angle))], [light, ...around(7, (angle, index) => box(0.05, 0.7, 0.04).rotateZ(index % 2 ? 0.5 : -0.6).translate(0, 0.7 + (index % 3) * 0.14, 0.76).rotateY(angle))], [crystal, ...COLUMNS.map(([x, height, z]) => box(0.16, height * 1.4, 0.16).translate(x, 1.4 + height * 0.5, z))]] },
      { at: [0, 1, 0], motion: turning(2), shapes: [[light, ring(1.05, 0.016).rotateX(1.2), ring(0.98, 0.012).rotateX(1.9)]] },
    ],
  }, scale);
}

/** A lizard of stones with a hot chimney on its back */
function fumaroller(scale: number): Sculpture {
  const [skin, fire] = [rough(0x7a5e42), burning(0xffb818, 0x8a2440)];
  return new Sculpture({
    height: 1.4,
    limbs: [
      { shapes: [[skin, ...stones([[0, 0.55, -0.6], [0, 0.72, 0], [0, 0.62, 0.55]], [0.3, 0.46, 0.3], 4, 36), turned([[0.34, 1.02], [0.24, 1.34], [0.16, 1.34], [0.14, 1.2]], 9)], [fire, tube([[0, 0.55, -0.6], [0, 0.72, 0], [0, 0.62, 0.55]], [0.24, 0.38, 0.24], 7), rod(0.15, 0.15, 0.03, 9).translate(0, 1.26, 0)]] },
      { at: [0, 0.62, 0.72], motion: nodding(0.5), shapes: [[skin, boulder(0.42, 0.3, 0.5, 361).translate(0, 0, 0.14), ...both((side) => cone(0.06, 0.24, 4).rotateZ(-side * 0.7).translate(side * 0.18, 0.2, 0))], [fire, ...both((side) => ball(0.04).translate(side * 0.13, 0.07, 0.34))]] },
      ...both((side) => [0.34, -0.36].map((z, index): Limb => ({ at: [side * 0.3, 0.6, z], motion: crawling(index * Math.PI + (side > 0 ? Math.PI : 0), side), shapes: [[skin, ...stones(mirrored([[0, 0, 0], [0.28, 0, 0.05], [0.4, -0.5, 0.1]], side), [0.17, 0.15, 0.11], 3, 365 + index)]] }))).flat(),
    ],
  }, scale);
}

export const BALRIOR: LookTable = [
  [[26725], { build: greer({ bark: 0x3c3226, fibers: 0x8f7e5e, fungus: 0x6f5c80 }), scale: 2.9 }],
  [[26742, 26859], { build: greer({ bark: 0x40331f, fibers: 0x9a7844, fungus: 0x7a4f86, hasCurl: true }), scale: 2.2 }],
  [[26771], { build: greer({ bark: 0x35302c, fibers: 0x837a70, fungus: 0x5a4a9a }), scale: 2.2 }],
  [[26774, 26867], { build: decima, scale: 2.8 }],
  [[26709, 26826], { build: conduit, scale: 1 }],
  [[26798, 26884, 26783, 26813, 26727, 26871], { build: green, scale: 1 }],
  [[26856], { build: chargedBoulder, scale: 2.6 }],
  [[26712], { build: ura, scale: 3.4 }],
  [[26744, 26797, 26766, 26795, 26799], { build: fumaroller, scale: 1.6 }],
  /* the ends of beams */
  [[26708, 26793, 26858, 26845], { kind: "none" }],
  /* it is where the gadget of the titanspawn geyser is */
  [[26741], { kind: "none" }],
];
