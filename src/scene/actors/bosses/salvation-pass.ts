/* Slothasor, Matthias, the bandits, and those who are with them */
import { ball, boulder, bowl, box, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { Group } from "three";
import { pair, skirt } from "../../figure/armor.ts";
import type { FigureModel } from "../../figure/figure.ts";
import type { ActorPose, Body } from "../body.ts";
import { dress } from "../costume.ts";
import { glowing, rough, smooth } from "../creature.ts";
import type { Humanoid } from "../humanoid.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { around, Sculpture, turning, waving, type Limb } from "../sculpture.ts";
import { face, top } from "./clothes.ts";
import { slothasor, slubling } from "./slothasor.ts";

/** Ruby shards that grow from a place: each with its lean to the side, its lean to the back, its length and its thickness */
const cluster = ([x, y, z]: [number, number, number], shards: [side: number, back: number, length: number, thick: number][]) =>
  join(...shards.map(([side, back, length, thick]) => shard(thick, length, thick * 0.8, 6).translate(0, length * 0.42, 0).rotateX(-back).rotateZ(-side).translate(x, y, z)));

/** Matthias as he turned into an abomination: bare chest, and huge red crystals on his back, his left arm and in his skin */
const ABOMINATION: Costume = {
  colors: { body: 0xa08478, joints: 0x5a2a26, armor: 0x6b6460, cloth: 0xcfc6b6, accent: 0x7a161c, glow: 0xb00a14, shine: 0.3 },
  proportions: { spine003: 1.38, head: 0.82, handL: 1.7, handR: 1.45, forearmL: 1.15 },
  parts: [
    { bone: "spine003", finish: "glow", build: () => cluster([0.13, 1.36, -0.12], [[0.42, 0.55, 0.78, 0.28], [0.85, 0.5, 0.62, 0.24], [0.1, 0.75, 0.62, 0.25], [0.62, 0.95, 0.56, 0.23], [1.2, 0.6, 0.44, 0.19], [-0.3, 0.8, 0.44, 0.19], [0.3, 1.25, 0.42, 0.18], [0.62, 0.3, 0.46, 0.18]]) },
    /* small ones in his chest and shoulders */
    { bone: "spine003", finish: "glow", build: () => join(...[[-0.08, 1.37, 0.135], [-0.02, 1.31, 0.145], [0.05, 1.39, 0.14], [0.1, 1.32, 0.13], [-0.11, 1.28, 0.125], [0.02, 1.24, 0.135], [0.15, 1.4, 0.1], [-0.16, 1.42, 0.09], [0.09, 1.23, 0.12]].map(([x, y, z], index) => ball(0.024 + (index % 3) * 0.006, 1).scale(1, 1.3, 0.7).rotateZ(index).translate(x, y, z)), ...[[-0.22, 1.46], [-0.26, 1.42], [0.24, 1.46]].map(([x, y], index) => shard(0.05, 0.13, 0.045, 5).rotateZ(index === 2 ? -0.6 : 0.5).translate(x, y + 0.02, 0))) },
    { bone: "forearmL", finish: "glow", build: () => join(cluster([0.52, 1.47, -0.02], [[0.55, 0.3, 0.32, 0.12], [1.0, 0.1, 0.27, 0.1], [0.2, 0.7, 0.26, 0.1]]), cluster([0.68, 1.46, -0.02], [[0.9, 0.2, 0.25, 0.09], [1.4, 0.5, 0.22, 0.08]]), rod(0.062, 0.075, 0.24, 7).rotateZ(-Math.PI / 2).translate(0.62, 1.455, -0.02)) },
    { bone: "forearmL", finish: "glow", build: () => join(...[-0.07, -0.035, 0, 0.035].map((z, index) => shard(0.034, 0.24 + (index % 2) * 0.04, 0.03, 5).rotateZ(-Math.PI / 2 - 0.12).translate(0.88, 1.475, z))) },
    /* the rest of his robe over the shoulder, with red stripes */
    { bone: "spine003", finish: "cloth", build: () => join(tube([[-0.2, 1.47, 0.02], [-0.05, 1.33, 0.15], [0.12, 1.17, 0.13]], [0.05, 0.045, 0.04], 6), tube([[-0.2, 1.47, 0], [-0.06, 1.34, -0.14], [0.1, 1.17, -0.11]], [0.06, 0.05, 0.045], 6), bowl(0.12).scale(1.1, 0.75, 1.1).rotateZ(0.5).translate(-0.25, 1.44, -0.01)) },
    { bone: "spine003", finish: "accent", build: () => join(...[0.09, 0.105].map((radius, index) => ring(radius, 0.012).scale(1.1, 1.1, 1).rotateX(Math.PI / 2).rotateZ(0.5).translate(-0.275 + index * 0.05, 1.455 + index * -0.005, -0.01))) },
    /* red and white bands at the wrist */
    { bone: "forearmR", finish: "cloth", build: () => rod(0.078, 0.058, 0.2, 10).rotateZ(Math.PI / 2).translate(-0.63, 1.46, -0.02) },
    { bone: "forearmR", finish: "accent", build: () => join(...[0.55, 0.61, 0.67, 0.73].map((x, index) => ring(0.064 + index * 0.006, 0.012).rotateY(Math.PI / 2).translate(-x, 1.46, -0.02))) },
    /* a mane of small shards, and a face without a nose that glows */
    { bone: "head", finish: "glow", build: () => join(...[-1, 1].map((side) => ball(0.017).translate(side * 0.036, 1.695, 0.108)), ...around(9, (angle, index) => shard(0.045, 0.15 + (index % 2) * 0.05, 0.04, 5).rotateX(-0.75).translate(0, 1.79, -0.06).rotateY(angle * 0.5 - Math.PI / 2 + 0.17))) },
    { bone: "head", finish: "accent", build: () => join(...[-1, 1].map((side) => tube([[side * 0.015, 1.712, 0.115], [side * 0.05, 1.73, 0.1], [side * 0.09, 1.765, 0.05]], [0.014, 0.014, 0.006], 5)), tube([[-0.05, 1.625, 0.09], [0, 1.62, 0.115], [0.05, 1.625, 0.09]], [0.008, 0.014, 0.008], 5)) },
    ...skirt(0.68, 0.24),
    { bone: "hips", finish: "armor", build: () => join(ring(0.17, 0.034).scale(1, 0.85, 1.4).rotateX(Math.PI / 2).translate(0, 1.0, 0.01), ball(0.05, 1).scale(1, 1, 0.5).translate(0, 1.0, 0.17)) },
    { bone: "hips", finish: "accent", build: () => join(...[-0.62, 0, 0.62, Math.PI - 0.4, Math.PI + 0.4].map((angle, index) => plate([[-0.06, 0], [0.06, 0], [0.075, index === 1 ? -0.62 : -0.44], [0.02, index === 1 ? -0.7 : -0.5], [-0.03, index === 1 ? -0.6 : -0.42], [-0.075, index === 1 ? -0.68 : -0.5]], 0.012).rotateX(-0.2).translate(0, 0.98, 0.175).rotateY(angle))) },
    ...pair("shin", "armor", () => rod(0.066, 0.085, 0.36, 10).translate(0.098, 0.28, -0.005)),
  ],
};

/** The man before that: a long coat of red leather with rows of studs, a red sash over his shoulder, bronze gauntlets, a painted mask, and his staff on his back */
const MATTHIAS: Costume = {
  colors: { body: 0xa8765a, joints: 0x3a1410, armor: 0x9a5c38, cloth: 0x6a2018, accent: 0x1a0d0c, glow: 0x9a0e14, shine: 0.2 },
  slim: 0.008,
  parts: [
    ...face({ skin: 0xa8765a, iris: 0x8a4a1a, lips: 0x6a2a24, brows: 0x140a08 }),
    /* short black hair, and a mask below his eyes with dark swirls */
    { bone: "head", finish: "accent", build: () => join(bowl(0.137, Math.PI * 0.5).rotateX(-0.34).scale(0.96, 1.08, 1.05).translate(0, 1.705, -0.01), ...[-0.06, -0.02, 0.02, 0.06].map((x) => shard(0.05, 0.07, 0.04, 4).rotateX(0.7).translate(x, 1.83, 0.06)), ...[-1, 1].map((side) => ball(0.011, 1).scale(1.4, 0.8, 0.8).translate(side * 0.036, 1.703, 0.118))) },
    { bone: "head", finish: "cloth", build: () => plate([[-0.092, 1.685], [-0.03, 1.69], [0, 1.68], [0.03, 1.69], [0.092, 1.685], [0.065, 1.6], [0, 1.565], [-0.065, 1.6]], 0.02).translate(0, 0, 0.11) },
    { bone: "head", finish: "accent", build: () => join(...[-1, 1].map((side) => join(tube([[side * 0.008, 1.69, 0.124], [side * 0.022, 1.65, 0.128], [side * 0.06, 1.64, 0.124], [side * 0.08, 1.665, 0.11]], [0.004, 0.011, 0.009, 0.002], 5), tube([[side * 0.006, 1.58, 0.122], [side * 0.03, 1.615, 0.128], [side * 0.012, 1.645, 0.128]], [0.008, 0.007, 0.002], 5))), tube([[0, 1.73, 0.12], [0, 1.68, 0.132], [0, 1.6, 0.128]], [0.004, 0.008, 0.002], 5)) },
    /* the closed coat with a high collar */
    ...top("cloth"),
    { bone: "spine003", finish: "cloth", build: () => turned([[0.085, 1.47], [0.09, 1.54], [0.13, 1.61]], 14, 0.5, Math.PI * 2 - 1) },
    ...pair("upper_arm", "cloth", () => join(rod(0.082, 0.07, 0.3, 10).rotateZ(Math.PI / 2).translate(0.34, 1.46, -0.01), ball(0.082, 2).translate(0.21, 1.455, -0.01))),
    ...pair("forearm", "cloth", () => rod(0.07, 0.055, 0.22, 10).rotateZ(Math.PI / 2).translate(0.55, 1.46, -0.02)),
    ...skirt(0.86, 0.23),
    /* the sash over his right shoulder */
    { bone: "spine003", finish: "glow", build: () => join(bowl(0.13).scale(1.15, 0.8, 1.15).rotateZ(0.5).translate(-0.23, 1.46, -0.01), tube([[-0.22, 1.5, 0.04], [-0.1, 1.43, 0.15], [0.02, 1.38, 0.17], [0.1, 1.45, 0.13]], [0.05, 0.042, 0.028, 0.012], 8), tube([[-0.2, 1.46, 0.07], [-0.16, 1.32, 0.16], [-0.17, 1.2, 0.13]], [0.04, 0.035, 0.008], 6)) },
    /* straps with buckles down the front, and studs */
    { bone: "spine003", finish: "armor", build: () => join(...[1.18, 1.26, 1.34].map((y) => join(box(0.11, 0.022, 0.014).translate(-0.03, y, 0.165), ...[-0.085, 0.045, 0.085].map((x) => shard(0.024, 0.024, 0.02, 4).translate(x, y, 0.168))))) },
    { bone: "spine002", finish: "armor", build: () => join(...[1.04, 1.11].map((y) => join(box(0.11, 0.022, 0.014).translate(-0.03, y, 0.15), ...[-0.085, 0.045, 0.085].map((x) => shard(0.024, 0.024, 0.02, 4).translate(x, y, 0.154))))) },
    ...pair("thigh", "armor", () => join(...[0.84, 0.72, 0.6, 0.48, 0.36, 0.24].flatMap((y) => { const out = 0.19 + (0.94 - y) * 0.06; return [box(0.07, 0.02, 0.014).rotateY(0.2).translate(out * 0.2, y, out * 0.96), shard(0.026, 0.026, 0.022, 4).translate(out * 0.5, y, out * 0.86), shard(0.026, 0.026, 0.022, 4).translate(out * 0.78, y + 0.04, out * 0.62)]; }))),
    ...pair("thigh", "glow", () => turned([[0.232, 0.19], [0.238, 0.14]], 14, -0.16, Math.PI + 0.32).scale(1, 1, 0.94)),
    /* the belt with its shield */
    { bone: "hips", finish: "armor", build: () => join(ring(0.172, 0.03).scale(1, 0.88, 1.2).rotateX(Math.PI / 2).translate(0, 1.0, 0.008), plate([[-0.14, 1.04], [-0.04, 1.05], [-0.035, 0.94], [-0.09, 0.87], [-0.135, 0.93]], 0.03).translate(0, 0, 0.165), ball(0.028, 1).translate(-0.088, 0.975, 0.185)) },
    /* bronze gauntlets, and boots */
    ...pair("forearm", "armor", () => join(turned([[0.048, 0], [0.058, 0.1], [0.09, 0.22]], 10).rotateZ(Math.PI / 2).translate(0.74, 1.46, -0.02), plate([[0, 0], [-0.06, 0.09], [-0.14, 0.02]], 0.014).translate(0.62, 1.5, -0.02))),
    ...pair("shin", "cloth", () => rod(0.06, 0.08, 0.42, 10).translate(0.098, 0.3, -0.005)),
    ...pair("foot", "glow", () => join(box(0.11, 0.085, 0.23).translate(0.1, 0.045, 0.03), ball(0.056, 2).scale(1, 0.75, 1.15).translate(0.1, 0.043, 0.14))),
    /* the staff across his back, with its head of curved blades over his left shoulder */
    { bone: "spine003", finish: "armor", build: () => join(
      tube([[-0.36, 0.78, -0.22], [0.36, 1.82, -0.22]], [0.022, 0.022], 6), ball(0.055, 1).translate(-0.38, 0.76, -0.22),
      ...[-0.9, -0.3, 0.5].map((lean) => tube([[-0.38, 0.76, -0.22], [-0.42 + Math.sin(lean) * 0.12, 0.7 - Math.cos(lean) * 0.07, -0.22], [-0.46 + Math.sin(lean) * 0.2, 0.66 - Math.cos(lean) * 0.12, -0.22]], [0.028, 0.018, 0.003], 5)),
      ...[-1, 1].flatMap((side) => [0, 1, 2].map((row) => {
        const [x, y] = [0.24 + row * 0.1, 1.65 + row * 0.145];
        return tube([[x, y, -0.22], [x + side * 0.13 - 0.01, y + side * -0.09 + 0.07, -0.22], [x + side * 0.15 + 0.05, y + side * -0.1 + 0.24, -0.22]], [0.04, 0.028, 0.003], 5);
      })),
    ) },
    { bone: "spine003", finish: "glow", build: () => shard(0.09, 0.34, 0.07, 6).rotateZ(-0.6).translate(0.56, 2.12, -0.22) },
  ],
};

/** He starts as the man, and from 40 % on he is the abomination that the log lets him grow into. */
class Matthias implements Body {
  readonly root = new Group();
  readonly height: number;
  private readonly forms: Humanoid[];

  constructor(scale: number, model: FigureModel) {
    this.forms = [MATTHIAS, ABOMINATION].map((costume) => dress(model, costume, scale));
    this.forms[1].root.visible = false;
    this.root.add(...this.forms.map((form) => form.root));
    this.height = this.forms[0].height;
  }

  update(pose: ActorPose, elapsed: number): void {
    const isChanged = (pose.size ?? 1) > 1.2;
    this.forms.forEach((form, index) => (form.root.visible = (index === 1) === isChanged));
    this.forms[isChanged ? 1 : 0].update(pose, elapsed);
  }

  setOpacity(opacity: number): void {
    for (const form of this.forms) form.setOpacity(opacity);
  }
}

/** A flower with a thick stem that spits at everybody */
function plant(scale: number): Sculpture {
  const [stem, leaf, light] = [rough(0x55702a), rough(0x7a9a2e), glowing(0xd6ff5a, 1.6)];
  return new Sculpture({
    height: 1.6,
    limbs: [
      { shapes: [[leaf, ...[0, 1, 2, 3, 4].map((index) => plate([[0, 0], [0.16, 0.3], [0, 0.75], [-0.16, 0.3]], 0.02).rotateX(1.2).rotateY(index * 1.26))]] },
      { motion: waving("z", 0.1, 1.4), shapes: [[stem, tube([[0, 0, 0], [0.08, 0.5, 0], [0, 1.05, 0.1]], [0.16, 0.1, 0.14])], [leaf, bowl(0.34, Math.PI * 0.6).rotateX(Math.PI / 2 + 0.3).translate(0, 1.2, 0.12)], [light, ball(0.17, 1).translate(0, 1.2, 0.18)]] },
    ],
  }, scale);
}

/** Slippery ice on the floor */
function icyPatch(scale: number): Sculpture {
  const [ice, light] = [smooth(0x9fd4f2, { roughness: 0.12, metalness: 0.2, opacity: 0.6, depthWrite: false }), rough(0xd8f0fc, { roughness: 0.3 })];
  return new Sculpture({ height: 0.4, limbs: [{ shapes: [[ice, plate(around(17, (angle, index): [number, number] => { const radius = 0.86 + ((index * 7) % 5) * 0.05; return [Math.cos(angle) * radius, Math.sin(angle) * radius]; }), 0.02).rotateX(-Math.PI / 2).translate(0, 0.03, 0)], [light, ...around(9, (angle, index) => shard(0.07, 0.24 + (index % 3) * 0.1, 0.06, 4).rotateX(0.3).translate(0, 0.05, 0.68 + (index % 2) * 0.14).rotateY(angle))]] }] }, scale);
}
/** A dark cloud with lightning, a bit above the heads */
function stormCloud(scale: number): Sculpture {
  const [cloud, light] = [rough(0x4a4a58, { opacity: 0.85 }), glowing(0xb8c8ff, 1.8)];
  return new Sculpture({
    height: 2.4,
    limbs: [
      { at: [0, 1.9, 0], motion: turning(0.3), shapes: [[cloud, boulder(1.3, 0.5, 1, 611).translate(0, 0, 0), ...around(6, (angle, index) => boulder(0.6, 0.36, 0.5, 612 + index).translate(0, 0.06 + (index % 2) * 0.12, 0.6).rotateY(angle))]] },
      ...[0, 1, 2].map((index): Limb => ({ at: [Math.cos(index * 2.1) * 0.42, 1.7, Math.sin(index * 2.1) * 0.42], motion: (part, { time }) => void (part.visible = Math.sin(time * 9 + index * 2.4) > 0.55), shapes: [[light, box(0.03, 0.6, 0.03).rotateZ(0.4).translate(0, -0.25, 0), box(0.03, 0.6, 0.03).rotateZ(-0.4).translate(0.02, -0.75, 0), box(0.03, 0.5, 0.03).rotateZ(0.35).translate(0.02, -1.24, 0)]] })),
    ],
  }, scale);
}

export const SALVATION_PASS: LookTable = [
  [[16123], { build: slothasor, scale: 2.7 }],
  [[16071, 16104, 16077, 16064], { build: slubling, scale: 1.3 }],
  [[16088], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[16137], { outfit: "Ranger", weapons: ["Rifle", ""], scale: 1.4 }],
  [[16125], { outfit: "Elementalist", weapons: ["Torch", "Torch"], scale: 1.4 }],
  [[16115], { build: (scale, model) => new Matthias(scale, model), scale: 1.9 }],
  [[16068], { kind: "tornado", ...colors(0xc2501c, 0x5a1c0c, 0xff8a2a), scale: 1.5 }],
  [[16139], { build: icyPatch, scale: 1.9 }],
  [[16108], { build: stormCloud, scale: 2 }],
  [[16097], { build: plant, scale: 1.2 }],
];
