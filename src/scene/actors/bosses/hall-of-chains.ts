/* Soulless Horror, the statues of Grenth, Dhuum, and all the undead with them */
import { pair, skirt } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, metal, rough, smooth } from "../creature.ts";
import type { Flame } from "../flames.ts";
import type { Costume, LookTable, Move } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, turning, waving, type Limb } from "../sculpture.ts";

/** Black leather with red straps, a wide collar, and red antlers */
const SOULLESS_HORROR: Costume = {
  colors: { body: 0xe4dcd6, joints: 0x1c1418, armor: 0x2a2126, cloth: 0x1f161b, accent: 0xb01a28, glow: 0xff3a4a },
  parts: [
    { bone: "head", finish: "cloth", build: () => join(bowl(0.147, Math.PI * 0.57).rotateX(-0.24).scale(0.97, 1.06, 1.06).translate(0, 1.69, -0.013), tube([[0, 1.66, -0.12], [0, 1.5, -0.15], [0, 1.34, -0.17]], [0.09, 0.08, 0.02])) },
    { bone: "head", finish: "accent", build: () => join(...both((side) => join(tube([[side * 0.07, 1.78, 0.02], [side * 0.18, 1.9, 0], [side * 0.2, 2.04, 0.02], [side * 0.12, 2.17, 0.05]], [0.028, 0.026, 0.02, 0.003], 6), tube([[side * 0.17, 1.88, 0], [side * 0.28, 1.94, -0.02], [side * 0.31, 2.04, 0]], [0.018, 0.016, 0.002], 5), tube([[side * 0.19, 1.98, 0.01], [side * 0.27, 2.06, 0.02]], [0.014, 0.002], 5)))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.13, 1.44], [0.2, 1.53], [0.25, 1.62]], 14, -2.4, 4.8).rotateY(Math.PI), turned([[0.15, 1.1], [0.158, 1.2], [0.188, 1.33], [0.15, 1.42]], 14).scale(1, 1, 0.8)) },
    { bone: "spine003", finish: "accent", build: () => join(...both((side) => plate([[side * 0.02, 0.2], [side * 0.14, 0.3], [side * 0.16, 0.2], [side * 0.07, 0]], 0.014).translate(0, 1.12, 0.152)), ...[1.16, 1.22, 1.28].map((y) => box(0.1, 0.014, 0.02).translate(0, y, 0.165))) },
    ...pair("upper_arm", "cloth", () => turned([[0.07, 0], [0.075, 0.2]], 10).rotateZ(-Math.PI / 2).translate(0.28, 1.46, -0.02)),
    ...pair("forearm", "armor", () => join(rod(0.062, 0.048, 0.2, 10).rotateZ(-Math.PI / 2).translate(0.6, 1.46, -0.02), cone(0.03, 0.16, 4).rotateZ(0.9).translate(0.52, 1.54, -0.02))),
    ...skirt(0.72, 0.27),
    { bone: "hips", finish: "accent", build: () => join(ring(0.162, 0.03).scale(1, 0.82, 1.4).rotateX(Math.PI / 2).translate(0, 1, 0.01), ...[-2.5, -1.9, -1.25, 1.25, 1.9, 2.5].map((angle, index) => plate([[-0.05, 0], [0.05, 0], [0.07, -0.55], [0.01, -0.86 - (index % 2) * 0.08], [-0.05, -0.6]], 0.008).rotateX(-0.24).translate(0, 0.99, 0.17).rotateY(angle))) },
    ...pair("shin", "armor", () => rod(0.05, 0.07, 0.38, 10).translate(0.098, 0.29, -0.005)),
  ],
};

/** Slice, Vortex Slash, Corrupt the Living, both sets of Quad Slash, Death Bloom and Howling Death */
const HORROR_MOVES: Record<number, Move> = {
  48642: { swings: 0.7 },
  47327: { turns: 2, during: [0.1, 1] },
  48327: { turns: 3, during: [0.35, 1], rises: 0.15 },
  48363: { turns: 1, bends: 0.45, during: [0.2, 0.9] },
  47915: { turns: 1, bends: 0.45, during: [0.2, 0.9] },
  48500: { turns: 1, rises: 0.7, bends: 0.5 },
  48662: { rises: 0.3, trembles: true, upper: "Spell_Simple_Idle_Loop" },
};

/** Black spikes all over, a crown like horns, and the cold light of the underworld in his chest */
const DHUUM: Costume = {
  colors: { body: 0x1a1f20, joints: 0x0a0d0e, armor: 0x23292b, cloth: 0x0d3f3a, accent: 0x31403f, glow: 0x36ffc0 },
  proportions: { spine003: 1.22, head: 0.92, handL: 1.25, handR: 1.25 },
  parts: [
    { bone: "head", finish: "armor", build: () => join(turned([[0.125, 1.56], [0.14, 1.68], [0.11, 1.8], [0.05, 1.9], [0.01, 1.96]], 9), ...both((side) => tube([[side * 0.1, 1.72, -0.01], [side * 0.24, 1.82, 0], [side * 0.27, 1.98, 0.02], [side * 0.19, 2.14, 0.04]], [0.05, 0.05, 0.032, 0.004], 6)), cone(0.05, 0.34, 5).translate(0, 2.02, 0.02), ...both((side) => cone(0.026, 0.2, 4).rotateZ(-side * 0.35).translate(side * 0.08, 1.95, 0.02)), plate([[-0.05, 0], [0.05, 0], [0, -0.16]], 0.02).translate(0, 1.58, 0.11)) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => plate([[side * 0.012, -0.012], [side * 0.09, 0.028], [side * 0.07, -0.01]], 0.012).translate(0, 1.69, 0.13)), plate([[-0.03, 0], [0.03, 0], [0, -0.09]], 0.01).translate(0, 1.64, 0.128)) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.165, 1.12], [0.2, 1.28], [0.21, 1.4], [0.12, 1.5]], 10).scale(1, 1, 0.86), ...both((side) => join(...[0, 1, 2, 3].map((index) => cone(0.05, 0.36 - index * 0.05, 5).rotateZ(-side * (0.35 + index * 0.4)).translate(side * (0.2 + index * 0.045), 1.62 - index * 0.055, -0.03)))), ...[0, 1, 2].map((row) => cone(0.04, 0.26, 4).rotateX(-0.9 - row * 0.3).translate(0, 1.52 - row * 0.14, -0.22))) },
    { bone: "spine003", finish: "glow", build: () => join(plate([[-0.09, 0.09], [-0.03, 0.03], [0, 0.11], [0.03, 0.03], [0.09, 0.09], [0.06, -0.07], [0, -0.2], [-0.06, -0.07]], 0.014).translate(0, 1.36, 0.185), ...both((side) => ball(0.03).translate(side * 0.2, 1.46, 0.13))) },
    ...pair("upper_arm", "armor", () => join(bowl(0.14).scale(1.2, 0.9, 1.1).rotateZ(-0.45).translate(0.27, 1.46, -0.01), rod(0.078, 0.07, 0.18, 8).rotateZ(-Math.PI / 2).translate(0.4, 1.46, -0.02))),
    ...pair("forearm", "armor", () => join(rod(0.082, 0.062, 0.24, 8).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02), ...[0, 1, 2].map((index) => cone(0.026, 0.16, 4).rotateZ(-0.6).translate(0.53 + index * 0.07, 1.57, -0.02)))),
    ...pair("thigh", "armor", () => join(rod(0.1, 0.11, 0.32, 8).translate(0.1, 0.76, 0), cone(0.035, 0.2, 4).rotateZ(-0.9).translate(0.21, 0.82, 0))),
    ...pair("shin", "armor", () => join(rod(0.075, 0.092, 0.38, 8).translate(0.098, 0.29, -0.005), cone(0.045, 0.22, 4).rotateX(0.5).translate(0.098, 0.56, 0.09))),
    { bone: "hips", finish: "armor", build: () => join(ring(0.175, 0.036).scale(1, 0.85, 1.4).rotateX(Math.PI / 2).translate(0, 1, 0.01), ...[-0.75, 0.75].map((angle) => plate([[-0.07, 0], [0.07, 0], [0.06, -0.28], [0, -0.38], [-0.06, -0.28]], 0.02).rotateX(-0.14).translate(0, 0.98, 0.18).rotateY(angle))) },
    { bone: "hips", finish: "cloth", build: () => join(plate([[-0.07, 0], [0.07, 0], [0.1, -0.42], [0.03, -0.6], [-0.02, -0.5], [-0.09, -0.62]], 0.008).rotateX(-0.06).translate(0, 0.98, 0.185), plate([[-0.14, 0], [0.14, 0], [0.2, -0.6], [0.06, -0.8], [-0.04, -0.66], [-0.18, -0.78]], 0.008).rotateX(0.12).translate(0, 1, -0.17)) },
  ],
};

/** A spirit in a hood, with two embroidered bands and a trail of light instead of legs. They are on the side of the players. */
function reaper(scale: number): Sculpture {
  const [cloth, skull, band, light, mist] = [rough(0x9a8a6c), smooth(0x1d2a28), smooth(0x1f7a58, { metalness: 0.4 }), glowing(0x7affe6, 2.2), glowing(0x9af4ff, 0.7)];
  const arms = both((side): Limb => ({
    at: [side * 0.34, 1.62, 0], motion: striking(side, 1.4),
    shapes: [[skull, tube([[0, 0, 0], [side * 0.14, -0.3, 0.02], [side * 0.16, -0.62, 0.16]], [0.075, 0.06, 0.05]), rod(0.1, 0.075, 0.26, 7).rotateX(-0.3).translate(side * 0.16, -0.52, 0.11), ...[-0.06, 0, 0.06].map((x) => cone(0.022, 0.2, 4).rotateX(Math.PI - 0.4).translate(side * 0.16 + x, -0.78, 0.22))], [band, ring(0.1, 0.018).rotateX(Math.PI / 2 - 0.3).translate(side * 0.16, -0.44, 0.09)]],
  }));
  return new Sculpture({
    height: 2.25, motion: floating(0, 0.07),
    limbs: [
      { shapes: [
        [cloth, bowl(0.24, Math.PI * 0.66).rotateX(-0.78).scale(0.95, 1.15, 1.3).translate(0, 1.93, -0.02), bowl(0.27, Math.PI * 0.42).rotateX(-0.2).scale(0.9, 1, 1.35).translate(0, 1.93, 0.02), turned([[0.52, 1.2], [0.46, 1.42], [0.34, 1.62], [0.16, 1.8]], 11).scale(1, 1, 0.75), ...around(11, (angle, index) => cone(0.1, 0.24 + (index % 3) * 0.07, 4).rotateX(Math.PI).translate(Math.sin(angle) * 0.49, 1.14, Math.cos(angle) * 0.37))],
        [skull, ball(0.17, 1).scale(0.85, 1.15, 0.9).translate(0, 1.89, 0.08), plate([[-0.07, 0.02], [0.07, 0.02], [0.045, -0.13], [-0.045, -0.13]], 0.05).translate(0, 1.82, 0.19), turned([[0.1, 1.05], [0.2, 1.3], [0.24, 1.6]], 9)],
        [light, ...both((side) => ball(0.032).scale(1.3, 0.75, 0.6).translate(side * 0.06, 1.92, 0.225)), box(0.075, 0.03, 0.02).translate(0, 1.795, 0.235)],
        [band, ...both((side) => tube([[side * 0.14, 1.66, 0.22], [side * 0.17, 1.3, 0.38], [side * 0.15, 0.85, 0.36], [side * 0.2, 0.42, 0.48]], [0.07, 0.07, 0.07, 0.06], 4).scale(1, 1, 0.96))],
      ] },
      { at: [0, 1.25, 0], motion: waving("z", 0.09, 1.8), shapes: [[mist, turned([[0.27, 0], [0.31, -0.25], [0.24, -0.62], [0.1, -0.98], [0.01, -1.2]], 9)], [light, ...around(5, (angle) => tube([[Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2], [Math.cos(angle + 0.9) * 0.32, -0.5, Math.sin(angle + 0.9) * 0.32], [Math.cos(angle + 1.9) * 0.12, -1.05, Math.sin(angle + 1.9) * 0.12]], [0.02, 0.035, 0.004], 4))]] },
      ...arms,
    ],
  }, scale);
}

/** A heavy minion with a horn on its nose, made of raw flesh. It walks bent over. */
export const fleshGolem = (flesh: number, bone: number, glow?: number) => (scale: number) => {
  const [skin, horn, dark] = [rough(flesh, glow === undefined ? {} : { emissive: glow, emissiveIntensity: 0.07 }), rough(bone), smooth(0x1a0d0c)];
  const arms = both((side): Limb => ({
    at: [side * 0.36, 1.56, 0.12], motion: striking(side, 1.5),
    shapes: [
      [skin, ball(0.2, 1), tube([[0, 0, 0], [side * 0.2, -0.38, -0.08], [side * 0.24, -0.62, 0.06], [side * 0.22, -1, 0.24]], [0.16, 0.12, 0.17, 0.09], 8)],
      [horn, ...[-0.55, -0.7, -0.85].map((y) => cone(0.05, 0.26, 4).rotateZ(-side * 1.9).translate(side * 0.38, y, 0.08)), ...[-0.08, 0, 0.08].map((x) => cone(0.03, 0.26, 4).rotateX(Math.PI - 0.35).translate(side * 0.22 + x, -1.14, 0.3))],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.2, 0.92, -0.12], motion: stepping(side > 0 ? 0 : 1, 0.55),
    shapes: [[skin, tube([[0, 0, 0], [side * 0.08, -0.36, 0.24], [side * 0.08, -0.66, -0.06], [side * 0.08, -0.88, 0.06]], [0.18, 0.14, 0.08, 0.08], 8)], [horn, ...[-0.05, 0.05].map((x) => cone(0.04, 0.2, 4).rotateX(Math.PI / 2).translate(side * 0.08 + x, -0.88, 0.18))]],
  }));
  return new Sculpture({
    height: 2.05,
    limbs: [
      { shapes: [[skin, tube([[0, 0.88, -0.24], [0, 1.18, -0.24], [0, 1.6, 0], [0, 1.68, 0.34]], [0.19, 0.27, 0.36, 0.19], 10)], [horn, ...[0, 1, 2, 3].map((index) => ring(0.3 - Math.abs(index - 1.4) * 0.05, 0.03, Math.PI).rotateX(-0.9 + index * 0.35).translate(0, 1.72 - index * 0.17, 0.06 - index * 0.13))]] },
      ...arms, ...legs,
      {
        at: [0, 1.66, 0.46], motion: nodding(0.4),
        shapes: [
          [skin, tube([[0, 0.02, -0.12], [0, 0.03, 0.12], [0, -0.08, 0.34]], [0.18, 0.18, 0.1], 8), box(0.13, 0.05, 0.26).rotateX(0.35).translate(0, -0.2, 0.2), ...both((side) => cone(0.05, 0.2, 4).rotateX(-0.9).rotateZ(-side * 0.4).translate(side * 0.12, 0.2, -0.06))],
          [horn, tube([[0, 0, 0.3], [0, 0.08, 0.52], [0, 0.3, 0.72]], [0.09, 0.07, 0.004], 7), ...[-0.05, 0, 0.05].map((x) => cone(0.014, 0.07, 4).translate(x, -0.14, 0.32))],
          [dark, ...both((side) => ball(0.026).translate(side * 0.12, 0.07, 0.2))],
        ],
      },
    ],
  }, scale);
};

/** A large skeleton with an axe and a round shield */
function enforcer(scale: number): Sculpture {
  const [bone, iron, soul] = [rough(0x5c6a5e), metal(0x6a6e70), glowing(0x2cff9a, 1.5)];
  const limb = (...points: [number, number, number][]) => points.slice(1).map((point, index) => tube([points[index], point], [0.045, 0.035], 6));
  const arms = both((side): Limb => ({
    at: [side * 0.27, 1.52, 0], motion: striking(side, 1.7),
    shapes: [
      [bone, ball(0.07, 1), ...limb([0, 0, 0], [side * 0.08, -0.36, 0.02], [side * 0.06, -0.62, 0.24]), ball(0.055, 1).translate(side * 0.06, -0.64, 0.26)],
      [soul, ball(0.05).translate(side * 0.08, -0.36, 0.02)],
      side < 0
        ? [iron, rod(0.02, 0.02, 0.95, 6).rotateX(Math.PI / 2 - 0.35).translate(-0.06, -0.52, 0.42), plate([[0, 0.02], [0.2, -0.06], [0.26, 0.12], [0.18, 0.3], [0, 0.16]], 0.02).rotateY(-Math.PI / 2).rotateX(-0.35).translate(-0.06, -0.38, 0.74)]
        : [iron, rod(0.34, 0.34, 0.04, 14).rotateX(Math.PI / 2 - 0.2).translate(0.08, -0.52, 0.34), bowl(0.1).rotateX(Math.PI / 2 - 0.2).translate(0.08, -0.52, 0.35)],
    ],
  }));
  const legs = both((side): Limb => ({ at: [side * 0.12, 0.92, 0], motion: stepping(side > 0 ? 0 : 1), shapes: [[bone, ...limb([0, 0, 0], [side * 0.05, -0.44, 0.05], [side * 0.05, -0.86, -0.02]), box(0.09, 0.05, 0.24).translate(side * 0.05, -0.89, 0.06)], [soul, ball(0.05).translate(side * 0.05, -0.44, 0.05)]] }));
  return new Sculpture({
    height: 1.95,
    limbs: [
      { shapes: [
        [bone, tube([[0, 0.92, 0], [0, 1.2, -0.05], [0, 1.6, -0.02]], [0.05, 0.045, 0.045], 6), ...[0, 1, 2, 3].map((row) => ring(0.2 - row * 0.02, 0.022, Math.PI * 1.7).rotateZ(Math.PI * 0.65).rotateX(Math.PI / 2 + 0.2).scale(1, 1, 0.8).translate(0, 1.5 - row * 0.09, 0.01)), ring(0.12, 0.045).rotateX(Math.PI / 2).translate(0, 0.94, 0), box(0.44, 0.05, 0.06).translate(0, 1.56, 0)],
        [soul, ball(0.13, 1).scale(1, 1.4, 0.8).translate(0, 1.36, 0)],
      ] },
      ...arms, ...legs,
      { at: [0, 1.68, 0.03], motion: nodding(0.2), shapes: [[bone, ball(0.135, 2).scale(0.9, 1, 1.05).translate(0, 0.08, 0), box(0.12, 0.08, 0.1).translate(0, -0.05, 0.05)], [soul, ...both((side) => ball(0.032).translate(side * 0.05, 0.09, 0.115)), box(0.07, 0.02, 0.02).translate(0, -0.02, 0.105)]] },
    ],
  }, scale);
}

/** A soul that became a spider: black, with long legs like blades and a light inside */
export const spider = (shell: number, soul: number) => (scale: number) => {
  const [chitin, light] = [smooth(shell, { roughness: 0.35, metalness: 0.35 }), glowing(soul, 2)];
  const legs = [0.5, 1.05, 1.75, 2.45].flatMap((turn, row) => both((side): Limb => {
    const [x, z] = [side * Math.sin(turn), Math.cos(turn)];
    return {
      at: [x * 0.14, 0.52, z * 0.14], motion: crawling(row * 1.7 + (side > 0 ? 0 : Math.PI), side),
      shapes: [[chitin, tube([[0, 0, 0], [x * 0.32, 0.3, z * 0.32], [x * 0.62, 0.42, z * 0.62], [x * 0.92, -0.02, z * 0.92], [x * 1.12, -0.52, z * 1.12]], [0.06, 0.05, 0.055, 0.045, 0.004], 5), cone(0.03, 0.2, 4).rotateZ(-side * 0.6).translate(x * 0.62, 0.5, z * 0.62)]],
    };
  }));
  return new Sculpture({
    height: 1.3,
    limbs: [
      { shapes: [[chitin, ball(0.24, 1).scale(1, 0.8, 1.15).translate(0, 0.54, 0), cone(0.26, 0.8, 7).rotateX(-0.45).translate(0, 0.9, -0.26), ...both((side) => tube([[side * 0.08, 0.46, 0.22], [side * 0.14, 0.42, 0.42], [side * 0.05, 0.3, 0.54]], [0.04, 0.035, 0.004], 5))], [light, ball(0.13, 1).translate(0, 0.62, 0.2), ...both((side) => ball(0.025).translate(side * 0.09, 0.56, 0.27))]] },
      ...legs,
    ],
  }, scale);
};

/** Bent to the front, with ribs like the legs of a centipede */
function fleshWurm(scale: number): Sculpture {
  const [flesh, bone, gum, ember] = [rough(0x33201d, { roughness: 0.7 }, { contrast: 1, layers: { color: 0x5a2a22, size: 0.16 } }), rough(0x5a4a3c), rough(0x6a1f1c, { roughness: 0.5 }), glowing(0xff7a1e, 1.3)];
  const spine: [number, number, number][] = [[0, -0.2, 0.1], [0, 0.7, -0.16], [0, 1.5, -0.24], [0, 2.3, 0.02], [0, 2.85, 0.4], [0, 3, 0.75]];
  const along = (part: number): [number, number, number] => {
    const [index, rest] = [Math.min(4, Math.floor(part * 5)), Math.min(1, part * 5 - Math.min(4, Math.floor(part * 5)))];
    return [0, spine[index][1] + (spine[index + 1][1] - spine[index][1]) * rest, spine[index][2] + (spine[index + 1][2] - spine[index][2]) * rest];
  };
  /* rings around the body, each with a crest of spikes */
  const rings = Array.from({ length: 11 }, (_, index) => {
    const [part, lean] = [0.06 + index * 0.08, index < 5 ? -0.1 : (index - 4) * 0.16];
    return { place: along(part), lean, size: 0.5 - part * 0.16 + (index % 2) * 0.02 };
  });
  const onRing = <Shape extends { rotateX(angle: number): Shape; translate(x: number, y: number, z: number): Shape }>(shape: Shape, { place, lean }: (typeof rings)[number]) => shape.rotateX(lean).translate(...place);
  return new Sculpture({
    height: 3.3,
    limbs: [{
      motion: all(waving("x", 0.07, 0.9), waving("z", 0.05, 0.7), (part, { strike }) => void (part.rotation.x += strike * 0.45)),
      shapes: [
        [flesh, tube(spine, [0.56, 0.43, 0.42, 0.41, 0.37, 0.3], 11), ...rings.map((entry) => onRing(turned([[entry.size * 0.9, -0.12], [entry.size * 1.08, -0.02], [entry.size * 0.94, 0.12]], 11), entry))],
        [bone, ...rings.flatMap((entry, index) => [-0.8, -0.28, 0.28, 0.8].map((angle) => onRing(cone(0.055, 0.3 + (index % 3) * 0.06, 4).rotateX(-0.95).translate(0, 0.08, -entry.size * 1.08).rotateY(angle), entry))), ...around(9, (angle, index) => cone(0.13, 0.5 + (index % 2) * 0.2, 4).rotateX(0.5).translate(0, 0.1, 0.58).rotateY(angle))],
        [ember, ring(0.6, 0.05).rotateX(Math.PI / 2).translate(0, 0.03, 0.08)],
      ],
      limbs: [{
        at: [0, 3, 0.74], motion: nodding(0.3),
        shapes: [
          [flesh, ball(0.33, 2).scale(1, 0.95, 1.05), ...around(6, (angle) => tube([[0, 0.24, 0.05], [0, 0.46, 0.28], [0, 0.42, 0.62], [0, 0.2, 0.82]], [0.13, 0.12, 0.075, 0.01], 6).rotateZ(angle))],
          [gum, ball(0.24, 2).scale(1, 1, 0.5).translate(0, 0, 0.3)],
          [bone, ...around(6, (angle) => cone(0.035, 0.24, 4).rotateX(2.4).translate(0, 0.34, 0.5).rotateZ(angle)), ...around(9, (angle) => cone(0.025, 0.16, 4).rotateX(1.8).translate(0, 0.17, 0.42).rotateZ(angle))],
        ],
      }],
    }],
  }, scale);
}

/** Not a creature but a wall of green fire over a frame of twisted roots, as wide as it is dangerous. In meters */
function surgingWall(scale: number): Sculpture {
  const root = glowing(0xff6a1a, 1.05);
  const [half, deep] = [7.6, 2];
  const strand = (row: number) => tube(Array.from({ length: 12 }, (_, index): [number, number, number] => [-half + (index / 11) * half * 2, 0.24 + Math.sin(index * 1.7 + row) * 0.16, Math.sin(index * 1.15 + row * 2.1) * deep * 0.55 + (row - 1.5) * 0.45]), Array.from({ length: 12 }, (_, index) => 0.05 + Math.sin((index / 11) * Math.PI) * 0.1), 5);
  const ends = both((side) => around(3, (angle) => tube([[0, 0.2, 0], [side * 0.7, 0.34, Math.sin(angle) * 0.9], [side * 1.1, 0.16, Math.sin(angle) * 1.6]], [0.12, 0.09, 0.01], 5).translate(side * half * 0.92, 0, 0))).flat();
  const fire = (x: number, z: number, size: number, index: number): Flame => ({ at: [x, 0.1, z], width: 5.4 * size, height: 6.8 * size, colors: [0xc8f41e, 0x6cc810], opacity: 1, speed: 0.9 + (index % 3) * 0.2 });
  return new Sculpture({
    height: 4,
    limbs: [{ shapes: [[root, ...[0, 1, 2, 3].map(strand), ...ends]], flames: Array.from({ length: 10 }, (_, index) => fire(-half * 0.86 + (index / 9) * half * 1.72, index % 2 === 0 ? 0.5 : -0.6, 0.8 + ((index * 7) % 5) * 0.09, index)) }],
  }, scale);
}

/** Turns in the air above the place that it cuts */
function spinningScythe(scale: number): Sculpture {
  const [wood, light] = [rough(0x3a2c28), glowing(0xff3a48, 1.6)];
  return new Sculpture({ height: 1.6, limbs: [{ at: [0, 1, 0], motion: turning(14), shapes: [[wood, rod(0.03, 0.03, 1.5, 6).rotateZ(Math.PI / 2)], [light, plate([[0, 0], [0.12, 0.05], [0.42, -0.12], [0.62, -0.42], [0.3, -0.16], [0, -0.1]], 0.02).rotateX(Math.PI / 2).translate(0.7, 0, 0)]] }] }, scale);
}

/** One of the eyes: a large eyeball on a black tentacle */
function eye(scale: number): Sculpture {
  const [white, skin, iris, pupil] = [smooth(0xc8d8c8, { roughness: 0.3 }), rough(0x14241f), glowing(0x5aa8ff, 0.9), smooth(0x06080a)];
  return new Sculpture({
    height: 2.3, motion: floating(0, 0.06),
    limbs: [
      { at: [0, 1.1, 0], motion: waving("x", 0.16, 1.3), shapes: [[skin, tube([[0, 0.3, 0], [0, -0.1, -0.06], [0.05, -0.55, 0.05], [0, -0.9, 0.24]], [0.3, 0.2, 0.13, 0.01], 8)]] },
      ...both((side): Limb => ({ at: [side * 0.2, 1.2, 0], motion: striking(side, 1), shapes: [[skin, tube([[0, 0, 0], [side * 0.36, -0.08, 0], [side * 0.46, -0.46, 0.2]], [0.08, 0.06, 0.03]), ...[-0.05, 0.05].map((x) => cone(0.02, 0.16, 4).rotateX(Math.PI).translate(side * 0.46 + x, -0.52, 0.22))]] })),
      { at: [0, 1.8, 0], motion: nodding(0.15), shapes: [[white, ball(0.46, 3)], [iris, rod(0.2, 0.2, 0.04, 16).rotateX(Math.PI / 2).translate(0, 0, 0.43)], [pupil, ball(0.12, 1).scale(1.3, 0.7, 0.4).translate(0, 0, 0.46)], [skin, bowl(0.5, Math.PI * 0.34).rotateX(Math.PI)]] },
    ],
  }, scale);
}

/** A king of green crystal with a spear */
function brokenKing(scale: number): Sculpture {
  const [crystal, dark, light] = [smooth(0x2f9a6a, { metalness: 0.4, roughness: 0.25 }), rough(0x16332a), glowing(0x4affc0, 1.6)];
  const spikes = (count: number, size: number) => around(count, (angle, index) => cone(size * 0.18, size * (1 + (index % 2) * 0.5), 4).rotateZ(-0.5).translate(size * 0.35, 0, 0).rotateY(angle));
  const arms = both((side): Limb => ({
    at: [side * 0.32, 1.52, 0], motion: striking(side, 0.9),
    shapes: [
      [crystal, ...spikes(5, 0.2), tube([[0, 0, 0], [side * 0.22, -0.34, 0.02], [side * 0.36, -0.56, 0.24]], [0.08, 0.07, 0.06], 5), rod(0.1, 0.06, 0.3, 5).rotateX(-0.5).translate(side * 0.3, -0.46, 0.14)],
      ...(side < 0 ? [[dark, rod(0.025, 0.025, 2.3, 6).translate(-0.4, -0.4, 0.3)], [light, plate([[0, 0], [0.12, 0.16], [0.04, 0.2], [0, 0.5], [-0.04, 0.2], [-0.12, 0.16]], 0.02).translate(-0.4, 0.7, 0.3)]] as Limb["shapes"] : []),
    ],
  }));
  const legs = both((side): Limb => ({ at: [side * 0.16, 0.92, 0], motion: stepping(side > 0 ? 0 : 1), shapes: [[crystal, rod(0.07, 0.12, 0.42, 5).translate(0, -0.2, 0), rod(0.06, 0.1, 0.46, 5).translate(side * 0.02, -0.64, 0), box(0.14, 0.08, 0.3).translate(side * 0.02, -0.88, 0.07)], [light, ball(0.06).translate(0, -0.42, 0.05)]] }));
  return new Sculpture({
    height: 2.5,
    limbs: [
      { shapes: [[crystal, turned([[0.16, 0.92], [0.12, 1.12], [0.24, 1.4], [0.26, 1.56], [0.1, 1.64]], 7).scale(1, 1, 0.8)], [dark, turned([[0.22, 0.7], [0.18, 0.98]], 7)], [light, ball(0.12, 1).translate(0, 1.42, 0.14)]] },
      ...arms, ...legs,
      { at: [0, 1.72, 0.03], motion: nodding(0.15), shapes: [[crystal, ball(0.14, 1).scale(0.9, 1.1, 1), ...[-0.12, -0.06, 0, 0.06, 0.12].map((x) => cone(0.035, 0.7 - Math.abs(x) * 3.4, 4).rotateZ(-x * 2).translate(x, 0.42 - Math.abs(x) * 1.2, 0))], [light, ...both((side) => ball(0.026).translate(side * 0.05, 0.02, 0.125))]] },
    ],
  }, scale);
}

/** A fat ogre with a second mouth in its belly */
function eaterOfSouls(scale: number): Sculpture {
  const [skin, bone, cloth, light] = [rough(0x3c5360), rough(0x2a3036), smooth(0x5a4a2c), glowing(0x3a9aff, 1.6)];
  const arms = both((side): Limb => ({ at: [side * 0.5, 1.5, 0], motion: striking(side, 1.2), shapes: [[skin, tube([[0, 0, 0], [side * 0.2, -0.36, 0.04], [side * 0.2, -0.8, 0.14]], [0.22, 0.17, 0.13], 8)], [bone, ...[0, 1, 2].map((index) => cone(0.06, 0.4, 4).rotateZ(-side * (0.3 + index * 0.5)).translate(side * (0.02 + index * 0.1), 0.24 - index * 0.06, 0)), ring(0.17, 0.03).rotateX(Math.PI / 2).translate(side * 0.2, -0.6, 0.1)], [light, ...[-0.1, 0, 0.1].map((x) => cone(0.05, 0.24, 5).rotateX(Math.PI - 0.2).translate(side * 0.2 + x, -0.98, 0.18))]] }));
  const legs = both((side): Limb => ({ at: [side * 0.26, 0.66, 0], motion: stepping(side > 0 ? 0 : 1, 0.4), shapes: [[skin, tube([[0, 0.05, 0], [side * 0.04, -0.3, 0.05], [side * 0.04, -0.62, 0]], [0.24, 0.17, 0.15], 8), ball(0.16, 1).scale(1, 0.5, 1.4).translate(side * 0.04, -0.6, 0.08)]] }));
  return new Sculpture({
    height: 2.1,
    limbs: [
      { shapes: [[skin, ball(0.6, 2).scale(1.05, 1, 0.9).translate(0, 1.12, 0.02), ball(0.42, 1).scale(1.2, 0.7, 0.8).translate(0, 1.56, 0)], [cloth, turned([[0.5, 0.52], [0.52, 0.72]], 12)], [light, ball(0.36, 1).scale(1.05, 0.6, 0.4).translate(0, 1.16, 0.46)], [bone, ...[-0.28, -0.14, 0, 0.14, 0.28].flatMap((x) => [cone(0.04, 0.17, 4).rotateX(Math.PI).translate(x, 1.32 - Math.abs(x) * 0.3, 0.58), cone(0.04, 0.14, 4).translate(x, 1 + Math.abs(x) * 0.3, 0.58)])]] },
      ...arms, ...legs,
      { at: [0, 1.88, 0.1], motion: nodding(0.2), shapes: [[skin, ball(0.17, 1)], [light, ...both((side) => ball(0.025).translate(side * 0.06, 0.03, 0.15))]] },
    ],
  }, scale);
}

export const HALL_OF_CHAINS: LookTable = [
  [[19767, 19481], { costume: SOULLESS_HORROR, weapons: ["Mace", ""], moves: HORROR_MOVES, scale: 2 }],
  [[19422], { build: fleshGolem(0x661a18, 0xa8836a, 0xff2018), scale: 1.5 }],
  [[19464], { build: fleshWurm, scale: 1.75 }],
  [[19396], { build: spinningScythe, scale: 1.3 }],
  [[19474], { build: surgingWall, scale: 1 }],
  [[19691], { build: brokenKing, scale: 2.4 }],
  [[19536], { build: eaterOfSouls, scale: 2.3 }],
  [[19651, 19844], { build: eye, scale: 1.9 }],
  [[19450], { costume: DHUUM, weapons: ["Scythe", ""], scale: 3.9 }],
  [[19628], { costume: DHUUM, weapons: ["Scythe", ""], scale: 3.4, opacity: 0.55 }],
  [[19831, 19828], { build: reaper, scale: 1.7 }],
  [[19681], { build: enforcer, scale: 2.1 }],
  [[19807], { build: fleshGolem(0x6a4634, 0xd0b890), scale: 1.25 }],
  [[19759], { build: spider(0x15171f, 0x3cffb0), scale: 1.25 }],
];
