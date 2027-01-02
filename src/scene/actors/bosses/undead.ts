/* The undead of the Hall of Chains: skeletons, reapers, spiders and demons of flesh, and the horrors at the River of Souls */
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import type { Flame } from "../flames.ts";
import type { Costume } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];

/** A bone is thicker at both ends. */
const bone = (from: Point, to: Point, width: number) => {
  const at = (part: number): Point => [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, from[2] + (to[2] - from[2]) * part];
  return tube([from, at(0.15), at(0.85), to], [width * 1.5, width, width, width * 1.4], 6);
};

/** Thin and dark brown, with green light in its eyes and joints */
export function skeleton(scale: number): Sculpture {
  const [bones, dark, soul] = [rough(0x4a382b), rough(0x241c17), glowing(0x35e04c, 1.3)];
  const arms = both((side): Limb => ({
    at: [side * 0.24, 1.6, 0], motion: striking(side, 1.8),
    shapes: [
      [bones, bone([0, 0, 0], [side * 0.13, -0.36, 0], 0.024), bone([side * 0.13, -0.38, 0], [side * 0.22, -0.7, 0.14], 0.018), bone([side * 0.15, -0.38, -0.02], [side * 0.24, -0.7, 0.12], 0.014)],
      [dark, ...[-0.05, -0.017, 0.017, 0.05].map((x) => tube([[side * 0.23 + x * 0.6, -0.72, 0.14], [side * 0.25 + x, -0.82, 0.2], [side * 0.25 + x, -0.92, 0.2]], [0.012, 0.012, 0.003], 4))],
      [soul, ball(0.033, 1).translate(side * 0.13, -0.37, 0), ball(0.027, 1).translate(side * 0.23, -0.71, 0.14)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.13, 0.98, 0], motion: stepping(side > 0 ? 0 : 1),
    shapes: [
      [bones, bone([0, 0, 0], [side * 0.03, -0.45, 0.04], 0.03), bone([side * 0.03, -0.48, 0.04], [side * 0.04, -0.9, -0.02], 0.024), bone([side * 0.06, -0.48, 0.02], [side * 0.065, -0.9, -0.03], 0.012), ...[-0.03, 0, 0.03].map((x) => tube([[side * 0.04, -0.93, -0.03], [side * 0.05 + x, -0.95, 0.1], [side * 0.06 + x * 1.6, -0.97, 0.18]], [0.025, 0.017, 0.008], 4))],
      [soul, ball(0.036, 1).translate(side * 0.03, -0.465, 0.06)],
    ],
  }));
  return new Sculpture({
    height: 2,
    limbs: [
      { shapes: [
        [bones,
          ...[...Array(11).keys()].map((index) => rod(0.036, 0.03, 0.05, 6).translate(0, 1.02 + index * 0.062, -0.04 - Math.sin(index * 0.3) * 0.03)),
          ...[...Array(7).keys()].map((row) => ring(0.165 - Math.abs(row - 2.6) * 0.012, 0.013, Math.PI * 1.72).rotateZ(-Math.PI * 1.36).rotateX(Math.PI / 2 - 0.22).scale(1, 1, 0.72).translate(0, 1.6 - row * 0.058, 0)),
          box(0.036, 0.27, 0.02).translate(0, 1.47, 0.13), bone([-0.23, 1.62, 0], [0.23, 1.62, 0], 0.017),
          ...both((side) => ball(0.12, 1).scale(0.75, 0.95, 0.4).rotateY(side * 0.5).translate(side * 0.09, 1.03, 0.01)), ...both((side) => plate([[0, 0], [0.12, 0.03], [0.1, -0.16]], 0.014).rotateY(Math.PI * (side > 0 ? 1 : 0)).translate(side * 0.2, 1.6, -0.1))],
        [soul, ...[1.24, 1.36, 1.5].map((y) => ball(0.022, 1).translate(0, y, -0.02))],
      ] },
      ...arms, ...legs,
      { at: [0, 1.7, 0.01], motion: nodding(0.2), shapes: [
        [bones, ball(0.115, 2).scale(0.86, 1, 1.04).translate(0, 0.16, 0), box(0.12, 0.06, 0.1).translate(0, 0.075, 0.045), box(0.085, 0.045, 0.075).translate(0, 0.02, 0.055)],
        [dark, ...both((side) => ball(0.034, 1).translate(side * 0.045, 0.15, 0.088)), cone(0.016, 0.04, 3).translate(0, 0.105, 0.108), box(0.075, 0.008, 0.012).translate(0, 0.05, 0.096)],
        [soul, ...both((side) => ball(0.022, 1).scale(1.4, 0.7, 0.6).translate(side * 0.045, 0.15, 0.116))],
      ] },
    ],
  }, scale);
}

/**
 * A spirit with a black skull under a ragged hood that falls down its back. It is bent forward, holds its long hands before its belly and trails a tail of pale blue
 * light. The places follow the model of the game. They are on the side of the players.
 */
export function reaper(scale: number): Sculpture {
  const [linen, inside, skull, iron, green, light, ghost] = [rough(0x9b8a70, {}, { contrast: 0.7 }), glowing(0x1f9aa0, 0.55), smooth(0x17161c), rough(0x2a2420, { metalness: 0.3 }), glowing(0x25c860, 0.7), glowing(0x5ff4ff, 2.2), smooth(0x14414f, { emissive: 0x1d6a84, emissiveIntensity: 0.75, opacity: 0.88 })];
  /* the light is torn by dark and by pale streaks */
  const [dark, pale] = [smooth(0x07161c, { roughness: 0.4 }), glowing(0xa9dcf0, 0.75)];
  const shoulder: Point = [0.22, 1.5, 0.18];
  const arms = both((side): Limb => {
    /* places of the whole body, as seen from its shoulder */
    const at = (x: number, y: number, z: number): Point => [side * (x - shoulder[0]), y - shoulder[1], z - shoulder[2]];
    const [elbow, wrist] = [at(0.43, 1.18, 0.16), at(0.44, 0.9, 0.46)];
    return {
      at: [side * shoulder[0], shoulder[1], shoulder[2]], motion: striking(side, 1.2),
      shapes: [
        [skull, tube([[0, 0, 0], at(0.37, 1.36, 0.14), elbow], [0.1, 0.1, 0.085], 7), ...[-0.06, -0.02, 0.02, 0.06].map((x) => tube([at(0.47 + x * 0.6, 0.76, 0.54), at(0.46 + x, 0.64, 0.61), at(0.42 + x, 0.55, 0.59)], [0.022, 0.018, 0.003], 4)), ball(0.07, 1).translate(...at(0.46, 0.79, 0.53))],
        [iron, tube([elbow, at(0.43, 1.02, 0.28), wrist, at(0.46, 0.81, 0.52)], [0.1, 0.13, 0.1, 0.06], 7), ...[0, 1, 2].map((index) => cone(0.035, 0.2, 4).rotateZ(side * -1.15).translate(...at(0.54, 1.15 - index * 0.09, 0.16 + index * 0.08)))],
      ],
    };
  });
  /* the tail swings from the hips */
  const hips: Point = [0, 0.88, 0.1];
  const behind = (x: number, y: number, z: number): Point => [x - hips[0], y - hips[1], z - hips[2]];
  const tail = [behind(0, 0.9, 0.16), behind(-0.02, 0.62, 0.34), behind(-0.04, 0.42, 0.26), behind(0.08, 0.36, 0.02), behind(0.24, 0.34, -0.26), behind(0.4, 0.28, -0.64), behind(0.5, 0.3, -0.98)];
  return new Sculpture({
    height: 2.1, motion: floating(0, 0.07),
    limbs: [
      { shapes: [
        /* the body of light, from the hips up to the neck */
        [ghost, tube([[0, 0.9, 0.16], [0, 0.9, 0.31], [0, 0.99, 0.16], [0, 1.18, 0.09], [0, 1.38, 0.07], [0, 1.55, 0.06], [0, 1.7, 0.06]], [0.26, 0.3, 0.31, 0.29, 0.26, 0.28, 0.14], 10)],
        [pale, ...both((side) => tube([[side * 0.1, 1.5, 0.31], [side * 0.22, 1.28, 0.33], [side * 0.17, 1.02, 0.43], [side * 0.27, 0.86, 0.36]], [0.01, 0.045, 0.03, 0.004], 4))],
        [dark, ...both((side) => join(tube([[side * 0.2, 1.4, 0.22], [side * 0.3, 1.14, 0.18], [side * 0.28, 0.9, 0.24]], [0.01, 0.055, 0.008], 4), tube([[side * 0.08, 1.08, 0.46], [side * 0.2, 0.86, 0.46], [side * 0.18, 0.6, 0.44]], [0.008, 0.05, 0.006], 4)))],
        /* the hood goes on as a cape over its back */
        [linen, tube([[0, 1.74, 0.16], [0, 1.64, 0], [0, 1.46, -0.15], [0, 1.22, -0.2], [0, 1.02, -0.28]], [0.14, 0.27, 0.31, 0.25, 0.12], 10).scale(1.35, 1, 0.72), ...around(7, (_, index) => cone(0.075, 0.2 + ((index * 5) % 3) * 0.08, 4).rotateX(Math.PI + 0.25).translate((index - 3) * 0.085, 0.98 - (index % 2) * 0.04, -0.22))],
        [green, ...both((side) => tube([[side * 0.08, 1.74, 0.34], [side * 0.15, 1.56, 0.36], [side * 0.13, 1.3, 0.4], [side * 0.11, 1.02, 0.44], [side * 0.1, 0.78, 0.42]], [0.022, 0.032, 0.032, 0.026, 0.004], 4))],
      ] },
      { at: [0, 1.73, 0.3], motion: nodding(0.12), shapes: [
        [linen, bowl(0.2, Math.PI * 0.55).rotateX(-0.75).scale(0.95, 1.2, 1.1).translate(0, 0.08, -0.03)],
        [inside, bowl(0.18, Math.PI * 0.54).rotateX(-0.75).scale(0.93, 1.18, 1.04).translate(0, 0.08, -0.01)],
        [skull, ball(0.12, 2).scale(0.9, 1.15, 0.95).translate(0, 0.06, 0.07), box(0.1, 0.07, 0.08).translate(0, -0.08, 0.13)],
        [iron, ring(0.135, 0.028).rotateX(Math.PI / 2 + 0.35).translate(0, 0.15, 0.04), ...[-1.1, -0.65, -0.2, 0.2, 0.65, 1.1].map((angle) => cone(0.028, 0.13, 4).rotateX(0.35).translate(0, 0.21, 0.16).rotateY(angle))],
        [green, ball(0.022, 1).translate(0, 0.15, 0.185)],
        [light, ...both((side) => ball(0.026, 1).scale(1.3, 0.7, 0.5).rotateZ(side * 0.25).translate(side * 0.045, 0.06, 0.18)), box(0.06, 0.04, 0.02).translate(0, -0.06, 0.17)],
      ] },
      { at: hips, motion: waving("y", 0.08, 1.8), shapes: [[ghost, tube(tail, [0.3, 0.33, 0.35, 0.34, 0.29, 0.2, 0.02], 10), ...[3, 4, 5].flatMap((index) => { const [x, y, z] = tail[index]; return both((side) => cone(0.09, 0.42, 4).rotateX(-Math.PI / 2).rotateY(side * 0.5).translate(x + side * 0.2, y - 0.08, z - 0.22)); })], [dark, ...[1, 3, 5].flatMap((index) => { const [x, y, z] = tail[index]; return both((side) => cone(0.11, 0.55, 3).scale(1, 1, 0.25).rotateX(-1.9).rotateY(side * 0.7).translate(x + side * 0.28, y + 0.02, z - 0.1)); })]] },
      ...arms,
    ],
  }, scale);
}

/** A tall demon of dark red flesh: its face sits in a neck like a hood, a second mouth is on its belly, and its forearms are pale claws. */
export function tormentedDead(scale: number): Sculpture {
  const [flesh, dark, claw, pale, maw] = [rough(0x4c211a, { roughness: 0.75 }, { contrast: 1 }), rough(0x2b1613, { roughness: 0.8 }), rough(0xa8653a, { roughness: 0.6 }), rough(0xc9ab7c), smooth(0x140808)];
  const arms = both((side): Limb => ({
    at: [side * 0.38, 1.38, 0], motion: striking(side, 1.7),
    shapes: [
      [flesh, ball(0.16, 1).scale(1, 0.95, 1), tube([[0, 0, 0], [side * 0.12, -0.26, -0.02], [side * 0.19, -0.44, 0.02]], [0.15, 0.115, 0.095], 8), ...[0, 1].map((index) => cone(0.035, 0.12, 4).rotateZ(-side * 1).translate(side * (0.1 + index * 0.05), 0.06 - index * 0.12, 0))],
      [claw, tube([[side * 0.18, -0.4, 0.01], [side * 0.27, -0.6, 0.08], [side * 0.34, -0.86, 0.2]], [0.1, 0.13, 0.085], 8), ...[-0.06, 0, 0.06].map((x) => tube([[side * 0.34 + x, -0.86, 0.2], [side * 0.38 + x, -1, 0.28], [side * 0.34 + x, -1.12, 0.28]], [0.035, 0.03, 0.004], 5)), cone(0.05, 0.28, 4).rotateZ(-side * 0.5).translate(side * 0.38, -0.56, 0.04)],
      [dark, tube([[side * 0.36, -0.9, 0.22], [side * 0.36, -1.06, 0.33], [side * 0.3, -1.2, 0.33]], [0.05, 0.04, 0.004], 5)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.15, 0.9, 0], motion: stepping(side > 0 ? 0 : 1),
    shapes: [[dark, tube([[0, 0.08, 0], [side * 0.03, -0.2, 0.05], [side * 0.03, -0.42, 0.04], [side * 0.04, -0.68, -0.05], [side * 0.05, -0.82, 0]], [0.16, 0.16, 0.1, 0.07, 0.075], 9)], [claw, ...[-0.045, 0.045].map((x) => ball(0.055, 1).scale(0.8, 0.8, 1.5).translate(side * 0.05 + x, -0.84, 0.06))]],
  }));
  return new Sculpture({
    height: 2.1,
    limbs: [
      { shapes: [
        [flesh, turned([[0.02, 0.76], [0.29, 0.84], [0.23, 1], [0.26, 1.16], [0.37, 1.34], [0.3, 1.5], [0.2, 1.54]], 12).scale(1, 1, 0.68)],
        [dark, ...[0, 1, 2].map((row) => ring(0.27 + row * 0.035, 0.018, Math.PI).rotateZ(Math.PI).rotateX(-0.15).scale(1, 0.35, 1).translate(0, 1.36 + row * 0.05, 0.02 + row * 0.01)), tube([[0, 1.5, -0.08], [0, 1.3, -0.2], [0, 1, -0.16]], [0.07, 0.08, 0.02], 6)],
        [maw, ball(0.12, 1).scale(1.35, 0.4, 0.4).translate(0, 1.1, 0.165)],
        [pale, ...[-0.12, -0.07, -0.02, 0.03, 0.08, 0.13].flatMap((x) => [cone(0.014, 0.055, 4).rotateX(Math.PI).translate(x, 1.135, 0.2 - Math.abs(x) * 0.3), cone(0.014, 0.045, 4).translate(x - 0.02, 1.07, 0.2 - Math.abs(x) * 0.3)])],
      ] },
      ...arms, ...legs,
      { at: [0, 1.46, 0.02], motion: nodding(0.22), shapes: [
        [dark, turned([[0.19, -0.04], [0.235, 0.12], [0.225, 0.3], [0.17, 0.48], [0.06, 0.6]], 12).scale(1, 1, 0.92)],
        [flesh, ball(0.17, 2).scale(0.92, 1.45, 0.8).translate(0, 0.3, 0.12), ...both((side) => tube([[side * 0.13, 0.08, 0.17], [side * 0.18, 0.3, 0.17], [side * 0.1, 0.5, 0.15]], [0.035, 0.045, 0.02], 6))],
        [pale, ball(0.085, 1).scale(0.85, 1.65, 0.6).translate(0, 0.3, 0.235)],
        [maw, box(0.012, 0.2, 0.02).translate(0, 0.27, 0.285), ...[0.21, 0.26, 0.31, 0.36].map((y) => box(0.09, 0.009, 0.02).translate(0, y, 0.282)), ball(0.04, 1).scale(1, 1.3, 0.5).translate(0, 0.16, 0.25)],
        [claw, tube([[0, 0.56, 0], [0, 0.68, 0.02], [0, 0.78, 0.07]], [0.06, 0.035, 0.003], 6)],
      ] },
    ],
  }, scale);
}

/** A violet spider whose abdomen stands up like a thorn, on long thin legs */
export function deathling(scale: number): Sculpture {
  const [shell, violet, soul] = [smooth(0x211f26, { roughness: 0.55 }), smooth(0x45406a, { roughness: 0.45 }), glowing(0x3cffb0, 1.1)];
  const legs = [0.42, 1.0, 1.75, 2.45].flatMap((turn, row) => both((side): Limb => {
    const [x, z] = [side * Math.sin(turn), Math.cos(turn)];
    return {
      at: [x * 0.1, 0.42, z * 0.1], motion: crawling(row * 1.7 + (side > 0 ? 0 : Math.PI), side),
      shapes: [
        [violet, tube([[0, 0, 0], [x * 0.25, 0.02, z * 0.25], [x * 0.52, 0.14, z * 0.52]], [0.04, 0.045, 0.06], 5), tube([[x * 0.52, 0.14, z * 0.52], [x * 0.82, -0.02, z * 0.82], [x * 1.12, -0.42, z * 1.12]], [0.062, 0.045, 0.004], 5)],
        [shell, cone(0.03, 0.13, 4).rotateZ(-side * 0.5).translate(x * 0.53, 0.22, z * 0.53)],
      ],
    };
  }));
  return new Sculpture({
    height: 1.35,
    limbs: [
      { shapes: [
        [violet, ball(0.17, 1).scale(1, 0.75, 1.3).translate(0, 0.44, 0.08), ...both((side) => tube([[side * 0.05, 0.4, 0.24], [side * 0.08, 0.32, 0.36], [side * 0.03, 0.2, 0.42]], [0.028, 0.025, 0.003], 5))],
        [soul, ...both((side) => ball(0.016, 1).translate(side * 0.045, 0.47, 0.29))],
      ] },
      { at: [0, 0.5, -0.08], motion: waving("x", 0.06, 2), shapes: [[shell, turned([[0.05, -0.04], [0.17, 0.1], [0.19, 0.24], [0.11, 0.5], [0.035, 0.78], [0.002, 0.95]], 9).rotateX(-0.12), ...[0.16, 0.3, 0.44].map((y) => ring(0.185 - Math.abs(y - 0.2) * 0.26, 0.014).rotateX(Math.PI / 2).translate(0, y, -y * 0.12))]] },
      ...legs,
    ],
  }, scale);
}

/** A torn black shape that floats next to the river, with green light in its middle */
export function enervator(scale: number): Sculpture {
  const [black, moss, soul] = [rough(0x0d0f0c), rough(0x25260f), glowing(0x46e08a, 1.2)];
  /* shreds that hang from the edge of its wide top */
  const shreds: Limb[] = Array.from({ length: 11 }, (_, index) => {
    const angle = (index / 11) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const size = 0.55 + ((index * 5) % 4) * 0.12;
    return { at: [x * 0.34, 1.62, z * 0.3], motion: waving(index % 2 === 0 ? "x" : "z", 0.1, 1.1 + (index % 3) * 0.3), shapes: [[index % 3 === 0 ? moss : black, tube([[0, 0, 0], [x * 0.4 * size, 0.05, z * 0.4 * size], [x * 0.85 * size, -0.12, z * 0.85 * size], [x * 1.15 * size, -0.34, z * 1.15 * size]], [0.13, 0.12, 0.065, 0.004], 4), cone(0.03, 0.36, 4).rotateX(Math.PI).translate(x * 0.55 * size, -0.2, z * 0.55 * size)]] };
  });
  const arms = both((side): Limb => ({ at: [side * 0.2, 1.8, 0.05], motion: striking(side, 0.7), shapes: [[black, tube([[0, 0, 0], [side * 0.28, 0.3, 0.05], [side * 0.36, 0.66, 0.02], [side * 0.55, 0.9, 0.1]], [0.09, 0.06, 0.035, 0.004], 5), tube([[side * 0.33, 0.5, 0.03], [side * 0.22, 0.78, 0.1], [side * 0.26, 0.95, 0.1]], [0.03, 0.02, 0.003], 4)]] }));
  return new Sculpture({
    height: 2.3, motion: floating(0, 0.12),
    limbs: [
      { shapes: [
        [black, turned([[0.02, 1.98], [0.26, 1.86], [0.42, 1.66], [0.3, 1.5], [0.2, 1.2], [0.24, 0.8], [0.13, 0.4]], 9), ...around(8, (angle, index) => cone(0.09, 0.5 + (index % 3) * 0.16, 4).rotateX(Math.PI).translate(Math.sin(angle) * 0.15, 0.42 - (index % 2) * 0.1, Math.cos(angle) * 0.15)), ball(0.16, 1).scale(0.9, 1.15, 1).translate(0, 2.06, 0.1)],
        [soul, ball(0.15, 1).scale(0.8, 1.5, 0.6).translate(0.05, 1.6, 0.36), ball(0.08, 1).translate(-0.12, 1.36, 0.24), ...both((side) => ball(0.026, 1).translate(side * 0.06, 2.08, 0.245))],
      ] },
      ...shreds, ...arms,
    ],
  }, scale);
}

/** Not a creature but a wall of green fire over a frame of twisted roots, as large as it is dangerous. In meters, half of the width and half of the depth */
export const burningWall = (half: number, deep: number) => (scale: number): Sculpture => {
  const root = glowing(0xff6a1a, 1.05);
  const steps = Math.round(half * 1.6);
  /* twisted roots around the edge, two next to each other */
  const strand = (from: Point, to: Point, count: number, turn: number) => tube(Array.from({ length: count + 1 }, (_, index): Point => {
    const part = index / count;
    const [x, z] = [from[0] + (to[0] - from[0]) * part, from[2] + (to[2] - from[2]) * part];
    const bend = Math.sin(index * 2.1 + turn) * 0.13;
    return [x + (from[0] === to[0] ? bend : 0), 0.16 + Math.cos(index * 2.1 + turn) * 0.1, z + (from[0] === to[0] ? 0 : bend)];
  }), Array.from({ length: count + 1 }, () => 0.05), 4);
  const corners: Point[] = [[-half, 0, -deep], [half, 0, -deep], [half, 0, deep], [-half, 0, deep]];
  const frame = corners.flatMap((corner, index) => [0, Math.PI].map((turn) => strand(corner, corners[(index + 1) % 4], index % 2 === 0 ? steps * 2 : Math.round(deep * 3), turn)));
  const curls = corners.flatMap(([x, , z]) => [0, 1].map((index) => tube([[x, 0.2, z], [x + Math.sign(x) * 0.35, 0.4, z + Math.sign(z) * (index * 0.4)], [x + Math.sign(x) * 0.15, 0.62, z + Math.sign(z) * 0.4]], [0.07, 0.05, 0.004], 4)));
  const count = Math.round(half * 1.4);
  const fire = (index: number): Flame => ({ at: [-half * 0.88 + (index / (count - 1)) * half * 1.76, 0.1, -deep * 0.55 + (index % 2) * 0.5], width: 4.2 + ((index * 7) % 5) * 0.4, height: 4.6 + ((index * 7) % 5) * 0.7, colors: [0xc8f41e, 0x6cc810], opacity: 1, speed: 0.9 + (index % 3) * 0.2 });
  return new Sculpture({ height: 4, limbs: [{ shapes: [[root, ...frame, ...curls]], flames: Array.from({ length: count }, (_, index) => fire(index)) }] }, scale);
};

/** The soul of one of the undead, in the middle of the rift where it died */
export function restlessSoul(scale: number): Sculpture {
  const [core, rays] = [glowing(0xffc4b0, 2.4), glowing(0xff2430, 1.7)];
  return new Sculpture({
    height: 1.4, motion: floating(0, 0.1),
    limbs: [
      { at: [0, 0.8, 0], motion: all(waving("x", 0.7, 0.9), waving("z", 0.7, 1.3)), shapes: [[core, ball(0.2, 1)], [rays, ...around(9, (angle, index) => cone(0.05, 0.75 + (index % 3) * 0.22, 4).translate(0, 0.45, 0).rotateZ(0.5 + (index % 4) * 0.7).rotateY(angle))]] },
    ],
  }, scale);
}

/** A gaunt dead body with bandages around its arms and legs, and the bomb under its skin */
export const HOLLOWED: Costume = {
  colors: { body: 0x6e6154, joints: 0x3d342c, armor: 0x2f2822, cloth: 0x35241c, accent: 0x4a3f36, glow: 0xff8a2a },
  parts: [
    { bone: "hips", finish: "cloth", build: () => join(ring(0.15, 0.035).scale(1, 0.85, 1.6).rotateX(Math.PI / 2).translate(0, 0.98, 0), plate([[-0.13, 0], [0.13, 0], [0.1, -0.36], [0.02, -0.5], [-0.05, -0.4], [-0.15, -0.62]], 0.01).rotateX(-0.08).translate(-0.03, 0.98, 0.15), plate([[-0.14, 0], [0.14, 0], [0.12, -0.4], [0, -0.34], [-0.12, -0.5]], 0.01).rotateX(0.1).translate(0, 0.98, -0.14)) },
    { bone: "spine003", finish: "accent", build: () => join(...[0, 1, 2, 3, 4].map((row) => ring(0.15 - row * 0.006, 0.012, Math.PI * 1.6).rotateZ(-Math.PI * 1.3).rotateX(Math.PI / 2 - 0.2).scale(1, 1, 0.78).translate(0, 1.42 - row * 0.055, 0.005))) },
    { bone: "spine003", finish: "glow", build: () => ball(0.1, 1).scale(1, 1.2, 0.6).translate(0, 1.26, 0.09) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => ball(0.017, 1).translate(side * 0.036, 1.66, 0.105))) },
  ],
};
