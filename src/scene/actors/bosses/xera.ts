/* The giant shape of Xera: a woman of pale bronze with a horned crown and wings of blades. Long ribbons hang from her hips instead of a skirt. */
import { Color, DoubleSide } from "three";
import { boulder, box, cone, plate, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, metal, rough } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { band, curved, type Point } from "./bones.ts";

interface GiantColors {
  body: number;
  shade: number;
  ribbon: number;
  edge: number;
  /** Only of the phantoms, which are made of light */
  glow?: number;
}

const HIPS = 2.9;
const SECONDS = 3.2;
const swing = (share: number) => Math.sin(Math.min(1, Math.max(0, share)) * Math.PI) ** 0.7;

/** Both hands come down in front of her as soon as she attacks. */
const attacking = (side: number): Motion => (part, { time, pose: { state } }) => {
  const share = state?.name.startsWith("cast") ? swing(state.since / SECONDS) : 0;
  part.rotation.set(-share * 1.5 + Math.sin(time * 0.7 + side) * 0.05, 0, side * (0.16 + share * 0.3));
};

/** It gets narrower to its end and turns around her while it falls. */
function streamer(angle: number, length: number, index: number): Point[] {
  return Array.from({ length: 9 }, (_, step): Point => {
    const share = step / 8;
    const turn = angle + share * (index % 2 ? 3.4 : -3.1);
    const reach = 0.16 + Math.sin(share * Math.PI) * (0.5 + (index % 3) * 0.1) + share * 0.12;
    return [Math.cos(turn) * reach, HIPS - share * length, Math.sin(turn) * reach - 0.05];
  });
}

const build = ({ body, shade, ribbon, edge, glow }: GiantColors) => (scale: number): Sculpture => {
  const paint = (color: number, shine = false) => {
    const surface = shine && glow === undefined ? metal(color) : rough(color);
    if (glow !== undefined) Object.assign(surface, { emissive: new Color(color), emissiveIntensity: 0.28, transparent: true, opacity: 0.82, roughness: 0.4 });
    surface.side = DoubleSide;
    return surface;
  };
  const [bronze, dark, cloth, hem] = [paint(body, true), paint(shade, true), paint(ribbon), paint(edge)];
  const arms = both((side): Limb => ({
    at: [side * 0.34, 3.78, 0], motion: attacking(side), shapes: [
      [bronze, boulder(0.2, 0.17, 0.19, 5, 0.05), tube([[0, 0, 0], [side * 0.03, -0.22, 0], [side * 0.02, -0.42, 0.01]], [0.065, 0.055, 0.045], 8), tube([[side * 0.02, -0.46, 0.01], [side * 0.03, -0.62, 0.04], [side * 0.02, -0.82, 0.08]], [0.075, 0.06, 0.035], 8), ...[-1, 0, 1, 2].map((finger) => curved([[side * 0.02 + finger * 0.018, -0.84, 0.08], [side * 0.03 + finger * 0.026, -0.94, 0.1], [side * 0.02 + finger * 0.026, -1.04, 0.09]], 0.013, 5))],
      [dark, plate([[-0.03, 0], [0.04, 0.02], [0.02, 0.5], [-0.05, 0.62]], 0.02).rotateY(Math.PI / 2).translate(side * 0.08, -0.86, -0.02)],
    ],
  }));
  const wings = both((side): Limb => ({
    at: [side * 0.26, 3.82, -0.1], motion: waving("z", 0.04, 0.8), shapes: [[dark, ...[0, 1, 2, 3].map((blade) => {
      const [lean, length] = [0.5 + blade * 0.33, 1.05 - blade * 0.17];
      return curved([[0, 0, 0], [side * Math.sin(lean) * length * 0.5, Math.cos(lean) * length * 0.42, -0.1], [side * Math.sin(lean) * length, Math.cos(lean) * length, -0.05]], 0.055, 5);
    })], [bronze, ...[0, 1].map((row) => plate([[0, 0.05], [side * 0.34, 0.12], [side * 0.42, 0.02], [side * 0.05, -0.08]], 0.03).rotateX(-0.3).translate(0, -row * 0.09, 0.05 - row * 0.02))]],
  }));
  const legs = both((side) => [
    turned([[0.06, 0], [0.09, 0.2], [0.13, 0.55], [0.12, 0.72], [0.04, 0.8]], 10).translate(side * 0.14, 2.12, 0),
    ...[0, 1].map((row) => box(0.15, 0.06, 0.15).rotateY(Math.PI / 4).translate(side * 0.145, 2.1 - row * 0.09, 0.02)),
    turned([[0.005, 0], [0.04, 0.25], [0.075, 0.6], [0.09, 0.78], [0.05, 0.86]], 8).translate(side * 0.15, 1.12, 0.02),
  ]);
  const lines = around(7, (angle, index) => ({ points: streamer(angle, 2.3 + (index % 3) * 0.75, index), index }));
  return new Sculpture({
    height: 4.3,
    motion: floating(1, 0.05),
    limbs: [
      { shapes: [
        [bronze, turned([[0.07, 3.12], [0.13, 3.24], [0.2, 3.52], [0.24, 3.72], [0.12, 3.86], [0.06, 3.94], [0.055, 4.02]], 14).scale(1.15, 1, 0.75), ...[-1, 1].map((side) => boulder(0.2, 0.19, 0.17, 3, 0.03).translate(side * 0.1, 3.62, 0.12)), turned([[0.05, 2.78], [0.2, 2.86], [0.21, 2.98], [0.12, 3.08]], 12).scale(1.1, 1, 0.8), ...legs.flat()],
        [dark, ...[3.2, 3.29, 3.38].map((y) => plate([[-0.16, 0.05], [0, 0], [0.16, 0.05], [0.16, 0.08], [0, 0.03], [-0.16, 0.08]], 0.015).translate(0, y, 0.14)), rod(0.05, 0.05, 0.2, 7).translate(0, 3.08, 0), ...[-1, 1].map((side) => plate([[0, 0], [0.09, -0.05], [0.07, -0.42], [0.01, -0.5]], 0.02).scale(side, 1, 1).rotateY(side * 0.5).translate(side * 0.12, 3.0, 0.13))],
      ], limbs: [...arms, ...wings] },
      { at: [0, 4.0, 0], motion: nodding(0.05), shapes: [
        [bronze, boulder(0.21, 0.29, 0.23, 9, 0.03).translate(0, 0.1, 0.01), cone(0.022, 0.08, 4).translate(0, 0.09, 0.13), plate([[-0.03, 0], [0.03, 0], [0, 0.34]], 0.03).translate(0, 0.2, 0.08)],
        [dark, turned([[0.13, 0.17], [0.15, 0.22], [0.11, 0.3], [0.03, 0.4]], 12), ...[-1, 1].flatMap((side) => [curved([[side * 0.1, 0.2, 0.02], [side * 0.22, 0.16, 0.02], [side * 0.23, 0.3, 0.02], [side * 0.13, 0.37, 0.02]], 0.035, 6), curved([[side * 0.09, 0.02, -0.04], [side * 0.17, 0.02, -0.04], [side * 0.2, 0.12, -0.05]], 0.028, 5)])],
        [glowing(glow ?? 0xffc070, 1.6), ...[-1, 1].map((side) => box(0.045, 0.012, 0.012).translate(side * 0.045, 0.125, 0.122))],
      ] },
      ...lines.map(({ points, index }): Limb => {
        const widths = [0.05, 0.16, 0.22, 0.24, 0.22, 0.18, 0.14, 0.09, 0.01];
        return { motion: all((part, { time }) => part.rotation.set(0, Math.sin(time * 0.35 + index) * 0.16, 0)), shapes: [[cloth, band(points, widths, "outward", 0.012)], [hem, band(points, widths.map((width) => width + 0.03), "outward", 0.006)]] };
      }),
    ],
  }, scale);
};

/** Next to the tower that she attacks while the squad glides from one to the next */
export const giantXera = build({ body: 0xa8987c, shade: 0x6d5a34, ribbon: 0x9c1614, edge: 0x7a5a22 });
/** One of the four around the main tower */
export const phantomXera = build({ body: 0xe07ad8, shade: 0x9a2f8e, ribbon: 0xb43ae6, edge: 0xffa8f4, glow: 0xffd8ff });
