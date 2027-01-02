/*
 * Simple models for all weapon types. The grip is at the origin. Blades and shafts point along +y,
 * and what points away from the body, like a barrel or the front of a bow, along +z.
 */
import { CatmullRomCurve3, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry, type Material } from "three";
import { ball, box, cone, join, plate, ring, rod, shard, tube, turned } from "./geometry.ts";

/** How it is held: like a sword, on the forearm, or pointing forward like a gun */
export type Hold = "grip" | "forearm" | "aim" | "bow" | "float";

interface WeaponModel {
  hold: Hold;
  metal?: () => BufferGeometry;
  wood?: () => BufferGeometry;
  glow?: () => BufferGeometry;
  ice?: () => BufferGeometry;
  /** Dark steel, where the silver of the metal would be too bright for a large blade */
  steel?: () => BufferGeometry;
  /** A quieter green light than a glow, for large areas that would blind else */
  soul?: () => BufferGeometry;
  /** The same light, but one can see through it */
  mist?: () => BufferGeometry;
  /** Parts with a color of their own, and how much of a metal they are */
  dyed?: [color: number, metalness: number, build: () => BufferGeometry][];
}

const handle = (length: number, offset = 0) => rod(0.016, 0.016, length).translate(0, offset, 0);

/** Carried upright beside the body with the blade to the front, so that it does not hide the face */
const upright = (...parts: BufferGeometry[]) => join(...parts).rotateY(Math.PI).rotateZ(-0.95).rotateX(-0.25);

/** The same blade at both sides of a shaft */
const crescents = (outer: [number, number][], inner: [number, number][], thickness: number, edge: number) => {
  const outline = [outer, inner].flatMap((line) => new CatmullRomCurve3(line.map(([x, y]) => new Vector3(x, y, 0))).getPoints(18).map(({ x, y }): [number, number] => [x, y]));
  return join(...[1, -1].map((side) => plate(outline.map(([x, y]): [number, number] => [x * side, y]), thickness, edge)));
};

/** How far the blade of Dhuum's scythe is turned around the pole, so that his wrists stay straight when it hangs down at his side */
export const BLADE_TURN = 1.8;
/** Compared with the model of the game, the shapes below are this much too large for him. */
const REAPED = 0.84;
/** The hands are on the wood, above the bone at its end. */
const reaping = (...parts: BufferGeometry[]) => join(...parts).translate(0, 0.14, 0).scale(REAPED, REAPED, REAPED).rotateY(BLADE_TURN);
/** Its middle, and where the fangs around it stand */
const VORTEX = { x: 0.06, y: 0.779, fangs: [[0.018, 0.93], [-0.074, 0.866], [-0.1, 0.768], [-0.075, 0.67], [-0.012, 0.625], [0.075, 0.625], [0.175, 0.66], [0.13, 0.9]] };

const MODELS: Record<string, WeaponModel> = {
  Sword: {
    hold: "grip",
    metal: () => join(plate([[-0.028, 0.1], [0.028, 0.1], [0.022, 0.78], [0, 0.9], [-0.022, 0.78]], 0.006), box(0.2, 0.03, 0.035).translate(0, 0.09, 0), ball(0.024).translate(0, -0.11, 0)),
    wood: () => handle(0.2),
  },
  Greatsword: {
    hold: "grip",
    metal: () =>
      join(
        plate([[-0.06, 0.18], [0.06, 0.18], [0.045, 0.5], [0.055, 1.25], [0, 1.52], [-0.055, 1.25], [-0.045, 0.5]], 0.01),
        plate([[-0.2, 0.16], [0.2, 0.16], [0.13, 0.22], [0, 0.19], [-0.13, 0.22]], 0.03),
        ball(0.036).translate(0, -0.27, 0),
      ),
    wood: () => handle(0.44, -0.04),
    glow: () => box(0.012, 0.95, 0.026).translate(0, 0.76, 0),
  },
  /* that of Guldhem: a notched blade with shining runes, wrapped in straps above two curled horns */
  Jotunsword: {
    hold: "grip",
    dyed: [
      [0x5e4c38, 0.55, () => join(plate([[-0.085, 0.36], [0.075, 0.36], [0.085, 0.53], [0.14, 0.51], [0.15, 0.63], [0.1, 0.7], [0.175, 0.69], [0.18, 0.84], [0.1, 0.9], [0.095, 0.95], [0.16, 0.91], [0.145, 1.06], [0.1, 1.11], [0.02, 1.19], [-0.05, 1.25], [-0.14, 1.33], [-0.11, 1.18], [-0.09, 0.98]], 0.022, 0.014), ring(0.034, 0.008).translate(0, -0.44, 0))],
      [0x3a2b20, 0.05, () => join(
        rod(0.018, 0.02, 0.62, 9).translate(0, -0.1, 0), ...Array.from({ length: 13 }, (_, index) => ring(0.02, 0.006).rotateX(Math.PI / 2 + 0.2).translate(0, -0.38 + index * 0.045, 0)),
        ...[-1, 1].flatMap((side) => [0.3, 0.38, 0.46].map((y) => box(0.24, 0.04, 0.075).rotateZ(side * 0.75).translate(0, y, 0))), box(0.11, 0.12, 0.08).translate(0, 0.24, 0),
      )],
      [0x8a7458, 0.1, () => join(...[-1, 1].flatMap((side) => [
        tube([[side * 0.04, 0.2, 0], [side * 0.13, 0.215, 0], [side * 0.22, 0.14, 0], [side * 0.27, 0.17, 0], [side * 0.285, 0.29, 0]], [0.04, 0.046, 0.04, 0.028, 0.004], 8),
        ...[0.28, 0.37, 0.46].map((y) => cone(0.016, 0.09, 5).rotateZ(-side * 1.2).translate(side * 0.13, y, 0)),
      ]))],
    ],
    glow: () => join(...[-1, 1].flatMap((face) => [[0.02, 1.05, 0.062], [0.02, 0.79, 0.068], [0.01, 0.6, 0.05]].flatMap(([x, y, size]) => [ring(size, 0.005).translate(x, y, face * 0.025), ring(size * 0.6, 0.004).translate(x, y, face * 0.025), ...[0, 1, 2].map((turn) => box(size * 1.1, 0.005, 0.006).rotateZ((turn * Math.PI) / 3).translate(x, y, face * 0.025))]))),
  },
  Axe: {
    hold: "grip",
    metal: () => plate([[0.01, 0.42], [0.16, 0.34], [0.2, 0.5], [0.17, 0.66], [0.01, 0.56], [-0.07, 0.5]], 0.016),
    wood: () => handle(0.7, 0.24),
  },
  Mace: {
    hold: "grip",
    metal: () => join(ball(0.075, 0).translate(0, 0.52, 0), ...[0, 1, 2, 3].map((side) => box(0.022, 0.17, 0.19).rotateY((side * Math.PI) / 4).translate(0, 0.52, 0)), ball(0.022).translate(0, -0.09, 0)),
    wood: () => handle(0.55, 0.18),
  },
  Dagger: {
    hold: "grip",
    metal: () => join(plate([[-0.024, 0.07], [0.024, 0.07], [0.02, 0.26], [0, 0.38], [-0.02, 0.26]], 0.005), box(0.11, 0.022, 0.03).translate(0, 0.065, 0)),
    wood: () => handle(0.14),
  },
  Hammer: {
    hold: "grip",
    metal: () => join(box(0.36, 0.2, 0.18).translate(0, 0.86, 0), box(0.06, 0.26, 0.24).translate(0.17, 0.86, 0), box(0.06, 0.26, 0.24).translate(-0.17, 0.86, 0), ball(0.034).translate(0, -0.38, 0)),
    wood: () => rod(0.022, 0.022, 1.2).translate(0, 0.25, 0),
  },
  Staff: {
    hold: "grip",
    metal: () => join(ring(0.1, 0.014, Math.PI * 1.45).rotateZ(-Math.PI * 0.22).translate(0, 0.98, 0), cone(0.028, 0.12).rotateX(Math.PI).translate(0, -0.84, 0)),
    wood: () => rod(0.02, 0.024, 1.68).translate(0, 0.04, 0),
    glow: () => ball(0.055, 2).translate(0, 0.98, 0),
  },
  Scepter: {
    hold: "grip",
    metal: () => join(turned([[0.02, 0.32], [0.05, 0.38], [0.03, 0.44]], 8), cone(0.02, 0.07).rotateX(Math.PI).translate(0, -0.13, 0)),
    wood: () => handle(0.46, 0.12),
    glow: () => ball(0.05, 1).translate(0, 0.48, 0),
  },
  /* only for bosses */
  Sidearm: {
    hold: "aim",
    dyed: [
      [0x8f8c5e, 0.7, () => join(rod(0.013, 0.015, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0.055, 0.14), ...[0.06, 0.15, 0.235].map((z) => ring(0.0165, 0.004).translate(0, 0.055, z)), rod(0.024, 0.024, 0.055, 12).rotateX(Math.PI / 2).translate(0, 0.05, 0.02), ring(0.018, 0.003).rotateY(Math.PI / 2).translate(0, 0.022, 0.03), ball(0.017, 1).translate(0, -0.085, -0.075))],
      [0x4e535a, 0.7, () => join(box(0.02, 0.03, 0.1).translate(0, 0.045, 0.05), tube([[0, 0.07, -0.01], [0, 0.092, -0.026], [0, 0.098, -0.05]], [0.006, 0.006, 0.003], 6))],
      [0x5a3a1c, 0.05, () => tube([[0, 0.045, 0.02], [0, 0.036, -0.025], [0, -0.02, -0.052], [0, -0.08, -0.072]], [0.014, 0.018, 0.0155, 0.016], 9)],
    ],
    glow: () => rod(0.009, 0.009, 0.09, 8).rotateX(Math.PI / 2).translate(0, 0.084, 0.075),
  },
  /* that of Sabetha: a thick barrel with a wide mouth and a small flame below it, and a red tank of fuel behind the hand */
  Flamethrower: {
    hold: "aim",
    dyed: [
      [0x4e535a, 0.7, () => join(rod(0.032, 0.032, 0.46, 10).rotateX(Math.PI / 2).translate(0, 0.07, 0.24), rod(0.058, 0.036, 0.09, 12).rotateX(Math.PI / 2).translate(0, 0.07, 0.5), box(0.045, 0.06, 0.2).translate(0, 0.045, 0.03), box(0.026, 0.09, 0.03).translate(0, -0.005, 0.24))],
      [0xb98a48, 0.7, () => join(...[0.12, 0.28, 0.44].map((z) => ring(0.036, 0.007).translate(0, 0.07, z)), tube([[0.04, -0.02, -0.06], [0.06, -0.04, 0.08], [0.04, 0.03, 0.2]], [0.01, 0.01, 0.01], 6))],
      [0x761905, 0.3, () => join(rod(0.062, 0.062, 0.24, 12).rotateX(Math.PI / 2).translate(0, -0.03, -0.14), ball(0.062, 2).translate(0, -0.03, -0.26))],
      [0x5a3a1c, 0.05, () => box(0.032, 0.12, 0.045).rotateX(-0.3).translate(0, -0.02, -0.01)],
    ],
    glow: () => ball(0.022, 1).translate(0, 0.02, 0.5),
  },
  /* the axes of Kanaxai: two crescents of dark steel at each side of the shaft, with blue feathers and bands of embers */
  Emberaxe: {
    hold: "grip",
    dyed: [
      [0x6f7076, 0.75, () => crescents([[0.155, 0.3], [0.235, 0.36], [0.29, 0.49], [0.292, 0.63], [0.235, 0.77], [0.115, 0.875]], [[0.115, 0.875], [0.178, 0.76], [0.165, 0.67], [0.09, 0.625], [0, 0.615], [0, 0.45], [0.08, 0.44], [0.135, 0.385], [0.155, 0.3]], 0.01, 0.004)],
      [0x6f9698, 0.85, () => crescents([[0.15, 0.29], [0.242, 0.35], [0.305, 0.485], [0.307, 0.635], [0.245, 0.785], [0.105, 0.895]], [[0.105, 0.895], [0.23, 0.767], [0.287, 0.632], [0.285, 0.488], [0.228, 0.363], [0.15, 0.29]], 0.013, 0.002)],
      [0x12233f, 0.45, () => join(
        plate([[-0.05, 0.4], [0.05, 0.4], [0.075, 0.46], [0.07, 0.6], [0.045, 0.65], [-0.045, 0.65], [-0.07, 0.6], [-0.075, 0.46]], 0.02, 0.006),
        ...[-1, 1].flatMap((side) => [-0.75, -0.4, -0.05, 0.3, 0.65].map((turn, index) => plate([[-0.012, 0], [-0.02, 0.05], [-0.016, 0.11], [0.008, 0.185 - Math.abs(index - 2) * 0.02], [0.006, 0.12], [0.018, 0.06], [0.012, 0]], 0.02, 0.003).rotateZ(-side * (Math.PI / 2) + side * turn).translate(side * 0.065, 0.53 + turn * 0.07, 0))),
        cone(0.028, 0.13, 5).translate(0, 0.71, 0), cone(0.026, 0.12, 5).rotateX(Math.PI).translate(0, -0.29, 0), ball(0.03, 1).translate(0, -0.22, 0), rod(0.024, 0.032, 0.06, 8).translate(0, 0.38, 0),
      )],
      [0x7a5a36, 0.05, () => join(rod(0.015, 0.016, 0.62, 10).translate(0, 0.08, 0), ...Array.from({ length: 22 }, (_, index) => ring(0.0165, 0.0045).rotateX(Math.PI / 2 + 0.15).translate(0, -0.19 + index * 0.025, 0)))],
    ],
    glow: () => join(...[-1, 1].flatMap((face) => [
      ...[-1, 1].flatMap((side) => [0.062, 0.093].map((x, index) => tube([[side * x, 0.42, face * 0.01], [side * (x + 0.014), 0.49, face * 0.013], [side * (x - 0.004), 0.56, face * 0.013], [side * (x + 0.02), 0.65, face * 0.009]], [0.007, 0.012 - index * 0.002, 0.012 - index * 0.002, 0.005], 6))),
      ...([[0, 0.53, 0.026], [0, 0.45, 0.014], [0.036, 0.6, 0.014], [-0.036, 0.6, 0.014], [0.13, 0.5, 0.013], [-0.13, 0.5, 0.013], [0.14, 0.57, 0.011], [-0.14, 0.57, 0.011]] as const).map(([x, y, size]) => ball(size, 2).scale(1, 1, 0.4).translate(x, y, face * (Math.abs(x) > 0.1 ? 0.013 : 0.018))),
    ])),
  },
  Rapier: {
    hold: "grip",
    dyed: [
      [0xb4c4c4, 0.8, () => join(plate([[-0.011, 0.1], [0.011, 0.1], [0.007, 0.8], [0, 1.02], [-0.007, 0.8]], 0.005), rod(0.011, 0.009, 0.05).translate(0, 0.12, 0))],
      /* bows around the hand */
      [0x86a09a, 0.7, () => join(ring(0.058, 0.0055).rotateX(Math.PI / 2 - 0.25).translate(0.008, 0.075, 0), ring(0.04, 0.005).rotateX(Math.PI / 2 + 0.3).translate(0, 0.108, 0), tube([[0.05, 0.08, 0], [0.074, 0.0, 0], [0.05, -0.08, 0], [0.006, -0.1, 0]], [0.005, 0.007, 0.006, 0.004], 7), tube([[-0.075, 0.09, 0], [0, 0.072, 0], [0.075, 0.09, 0]], [0.004, 0.008, 0.004], 7), rod(0.017, 0.02, 0.03, 8).translate(0, -0.125, 0))],
      [0x8a6a38, 0.2, () => join(rod(0.012, 0.014, 0.17, 10).translate(0, -0.02, 0), ...[-0.08, -0.05, -0.02, 0.01, 0.04].map((y) => ring(0.0135, 0.0025).rotateX(Math.PI / 2).translate(0, y, 0)))],
    ],
  },
  Scythe: {
    hold: "grip",
    metal: () => join(plate([[-0.06, 1.12], [0.05, 1.3], [0.34, 1.36], [0.66, 1.2], [0.9, 0.86], [0.98, 0.5], [0.76, 0.84], [0.5, 1.04], [0.2, 1.1]], 0.02), ...[0, 1, 2].map((index) => cone(0.035, 0.22, 4).rotateZ(0.5 - index * 0.5).translate(0.02 + index * 0.13, 1.42, 0)), cone(0.03, 0.2, 5).rotateX(Math.PI).translate(0, -0.98, 0)),
    wood: () => rod(0.024, 0.028, 2.2).translate(0, 0.14, 0),
    glow: () => join(ball(0.09, 1).translate(0.06, 1.2, 0), plate([[0.2, 1.13], [0.5, 1.07], [0.76, 0.87], [0.95, 0.56], [0.72, 0.8], [0.48, 0.98], [0.2, 1.05]], 0.008)),
  },
  /*
   * That of Dhuum: a bent pole of bone and wood with a skull at its end, from which a long broken blade hangs down. Fangs reach into a green
   * vortex above it, and its light runs down through the blade. The places are read off docs/bosses/real_boss_models/dhuum.png.
   */
  Soulscythe: {
    hold: "grip",
    dyed: [
      [0x5c6878, 0.5, () => reaping(
        plate([[0.24, 0.69], [0.31, 0.75], [0.422, 0.734], [0.638, 0.667], [0.851, 0.593], [0.98, 0.526], [1.032, 0.394], [1.059, 0.263], [0.945, 0.393], [0.783, 0.508], [0.7, 0.525], [0.603, 0.577], [0.53, 0.57], [0.441, 0.605], [0.36, 0.575], [0.298, 0.592]], 0.02, 0.012),
        plate([[0.21, 0.677], [0.09, 0.62], [0.027, 0.545], [0.095, 0.585], [0.128, 0.485], [0.17, 0.55], [0.226, 0.565], [0.28, 0.633]], 0.03),
        plate([[0.19, 0.936], [0.3, 0.92], [0.33, 0.89], [0.456, 0.867], [0.457, 0.79], [0.34, 0.8], [0.181, 0.87]], 0.03), plate([[0.6, 0.78], [0.74, 0.735], [0.877, 0.661], [0.97, 0.56], [0.736, 0.665], [0.622, 0.716]], 0.026),
        plate([[0.04, 0.29], [0.02, 0.4], [-0.08, 0.53], [-0.17, 0.7], [-0.19, 0.76], [-0.25, 0.72], [-0.2, 0.56], [-0.1, 0.42], [-0.07, 0.3], [-0.02, 0.24]], 0.035),
      )],
      /* its sharp edge is lighter, and so are the bones */
      [0xaeb6bc, 0.55, () => reaping(tube([[0.3, 0.588, 0], [0.45, 0.598, 0], [0.61, 0.57, 0], [0.785, 0.5, 0], [0.945, 0.385, 0], [1.062, 0.255, 0]], [0.012, 0.014, 0.014, 0.013, 0.01, 0.002], 5))],
      [0xa08a68, 0.05, () => reaping(
        tube([[-0.2, 0.86, 0], [-0.27, 0.9, 0], [-0.33, 0.93, 0], [-0.4, 0.955, 0]], [0.05, 0.036, 0.026, 0.004], 7), ball(0.045, 1).translate(0.51, 0.84, 0), ball(0.036, 1).translate(0.575, 0.775, 0),
        plate([[-0.158, 1.018], [0.127, 0.951], [0.116, 0.9], [-0.163, 0.965]], 0.03), tube([[0, -0.72, 0], [0.006, -0.88, 0], [0.05, -0.99, 0], [0.09, -1.0, 0]], [0.026, 0.034, 0.04, 0.02], 7), tube([[0, -0.88, 0], [-0.03, -0.98, 0], [-0.07, -1.04, 0]], [0.03, 0.03, 0.012], 6),
      )],
      [0xb8763a, 0.05, () => reaping(...VORTEX.fangs.flatMap(([x, y]) => [0.028, -0.028].map((z) => {
        const [dx, dy] = [VORTEX.x - x, VORTEX.y - y];
        return cone(0.02, 0.11, 5).rotateZ(Math.atan2(-dx, dy)).translate(x + dx * 0.2, y + dy * 0.2, z);
      })))],
      [0x4c3a30, 0.05, () => reaping(
        tube([[0, -0.8, 0], [0.004, -0.4, 0], [-0.004, 0, 0], [0, 0.24, 0]], [0.024, 0.023, 0.022, 0.026], 9), ball(0.044, 1).scale(1, 1.5, 1).translate(-0.01, 0.27, 0), tube([[-0.01, 0.28, 0], [-0.08, 0.44, 0], [-0.16, 0.62, 0], [-0.2, 0.78, 0]], [0.034, 0.04, 0.045, 0.05], 7),
        /* the skull */
        ball(0.09, 1).scale(1.1, 0.95, 0.75).translate(-0.17, 0.83, 0), ball(0.06, 1).scale(1.2, 0.8, 0.8).translate(-0.12, 0.93, 0), ...[-1, 1].map((z) => cone(0.02, 0.09, 4).rotateZ(1.4).translate(-0.24, 0.8, z * 0.04)),
      )],
      [0x3a4250, 0.5, () => reaping(shard(0.06, 0.2, 0.05, 5).rotateX(Math.PI).rotateZ(0.2).translate(0.05, -1.16, 0))],
    ],
    /* the vortex: arms of light that turn around its middle, and the light in the blade */
    soul: () => reaping(
      rod(0.112, 0.112, 0.02, 20).rotateX(Math.PI / 2).translate(VORTEX.x, VORTEX.y, 0),
      tube([[0.14, 0.77, 0], [0.24, 0.775, 0], [0.36, 0.765, 0], [0.521, 0.72, 0], [0.736, 0.65, 0], [0.941, 0.556, 0]], [0.07, 0.04, 0.026, 0.02, 0.014, 0.002], 6), ball(0.035, 1).translate(0.52, 0.76, 0),
    ),
    glow: () => reaping(ball(0.034, 2).scale(1, 1, 0.8).translate(VORTEX.x, VORTEX.y, 0), ...[0, 1, 2, 3, 4].flatMap((arm) => [0.014, -0.014].map((z) => tube([0.3, 1.2, 2.1, 3.0].map((turn, index): [number, number, number] => {
      const [angle, radius] = [arm * Math.PI * 0.4 + turn, 0.026 + index * 0.027];
      return [VORTEX.x + Math.cos(angle) * radius, VORTEX.y + Math.sin(angle) * radius, z];
    }), [0.012, 0.012, 0.008, 0.001], 4)))),
    mist: () => reaping(
      ...([[[0.45, 0.88], [0.52, 0.95], [0.6, 0.93], [0.7, 0.99]], [[0.75, 0.74], [0.86, 0.78], [0.9, 0.73], [1.0, 0.75]], [[0.95, 0.4], [0.9, 0.3], [0.97, 0.24], [0.93, 0.14]], [[1.05, 0.4], [1.12, 0.36], [1.12, 0.26], [1.2, 0.18]], [[-0.2, 0.62], [-0.3, 0.6], [-0.33, 0.68], [-0.44, 0.67]], [[0.6, 0.57], [0.58, 0.48], [0.66, 0.44], [0.64, 0.36]]] as [number, number][][])
        .map((points, index) => tube(points.map(([x, y], place): [number, number, number] => [x, y, Math.sin(index * 2 + place) * 0.03]), [0.02, 0.03, 0.02, 0.002], 5)),
    ),
  },
  Blade: {
    hold: "grip",
    metal: () => join(plate([[-0.05, 0.16], [0.06, 0.14], [0.12, 0.5], [0.16, 0.95], [0.04, 1.36], [-0.02, 1.0], [-0.06, 0.55]], 0.016), plate([[0.12, 0.5], [0.22, 0.62], [0.15, 0.72]], 0.012)),
    wood: () => handle(0.34),
    glow: () => join(ring(0.075, 0.018).translate(0, 0.12, 0), ball(0.035).translate(0, -0.18, 0)),
  },
  /* a broad, carved blade of ice, like the ones of the largos */
  Tideblade: {
    hold: "grip",
    metal: () => join(rod(0.02, 0.024, 0.2, 8), ring(0.045, 0.012).translate(0, 0.12, 0), tube([[0, -0.1, 0], [0.03, -0.17, 0], [0.09, -0.19, 0]], [0.022, 0.016, 0.004], 6)),
    ice: () => join(
      plate([[-0.035, 0.12], [0.04, 0.12], [0.1, 0.24], [0.06, 0.32], [0.09, 0.5], [0.13, 0.72], [0.1, 0.92], [-0.02, 1.08], [0.01, 0.9], [-0.03, 0.66], [-0.06, 0.4]], 0.014),
      ...[0.3, 0.46, 0.62, 0.78].map((y, index) => ring(0.034 - index * 0.004, 0.009, Math.PI * 1.4).rotateZ(index).translate(0.03 + index * 0.014, y, 0)),
    ),
  },
  /* thin and a little curved, with a round guard and a long dark grip */
  Katana: {
    hold: "grip",
    metal: () => plate([[-0.014, 0.1], [0.012, 0.1], [0.011, 0.35], [0.004, 0.6], [-0.012, 0.84], [-0.034, 1.02], [-0.032, 0.84], [-0.02, 0.6], [-0.014, 0.35]], 0.004),
    dyed: [
      [0x9a7a3c, 0.8, () => join(rod(0.044, 0.044, 0.012, 16).translate(0, 0.095, 0), rod(0.016, 0.018, 0.03, 8).translate(0, 0.115, 0), rod(0.019, 0.017, 0.026, 8).translate(0, -0.17, 0))],
      [0x1a1a26, 0.1, () => join(rod(0.015, 0.016, 0.26, 8).translate(0, -0.035, 0), ...Array.from({ length: 7 }, (_, index) => ring(0.0155, 0.0035).rotateX(Math.PI / 2 + (index % 2 ? 0.45 : -0.45)).translate(0, -0.14 + index * 0.035, 0)))],
    ],
  },
  /* that of Minister Li: a long curved blade that glows, a firing block above a round guard, and a long wound grip */
  Gunsaber: {
    hold: "grip",
    dyed: [
      [0x4e86aa, 0.5, () => join(turned([[0.02, 0.125], [0.1, 0.13], [0.108, 0.142], [0.1, 0.154], [0.02, 0.156]], 18).scale(1, 1, 0.75), plate([[-0.028, 0.27], [0.03, 0.27], [0.024, 0.3], [-0.03, 0.31]], 0.05))],
      [0x26364e, 0.55, () => join(box(0.06, 0.13, 0.055).translate(0.004, 0.215, 0), rod(0.02, 0.02, 0.2, 10).translate(0.046, 0.28, 0), box(0.03, 0.05, 0.062).translate(0.03, 0.2, 0), box(0.05, 0.055, 0.045).translate(0, -0.27, 0))],
      [0x8a6a2c, 0.3, () => join(rod(0.016, 0.018, 0.36, 10).translate(0, -0.06, 0), ...Array.from({ length: 12 }, (_, index) => ring(0.0175, 0.004).rotateX(Math.PI / 2 + 0.2).translate(0, -0.22 + index * 0.027, 0)))],
      [0x5a4038, 0.8, () => plate([[-0.03, 0.31], [-0.016, 0.31], [-0.012, 0.6], [-0.024, 0.9], [-0.062, 1.2], [-0.078, 1.2], [-0.046, 0.9], [-0.03, 0.6]], 0.008)],
    ],
    glow: () => plate([[-0.018, 0.31], [0.022, 0.31], [0.026, 0.6], [0.012, 0.9], [-0.03, 1.16], [-0.09, 1.29], [-0.064, 1.16], [-0.028, 0.9], [-0.014, 0.6]], 0.006),
  },
  /* one of the two of the Mindblade: curved green jade with a black back that has thorns */
  Jadesaber: {
    hold: "grip",
    dyed: [
      [0x17181c, 0.5, () => join(plate([[-0.03, 0.1], [-0.012, 0.1], [-0.012, 0.4], [-0.03, 0.7], [-0.068, 0.9], [-0.06, 0.7], [-0.04, 0.4]], 0.014), ...[0.2, 0.32, 0.44, 0.56, 0.68].map((y, index) => cone(0.016, 0.07, 4).rotateZ(1.1).translate(-0.05 - index * 0.005, y, 0)))],
      [0xb08a3a, 0.75, () => join(ring(0.038, 0.01).rotateX(Math.PI / 2).translate(0, 0.085, 0), plate([[-0.05, 0.075], [0.05, 0.075], [0.07, 0.11], [0, 0.1], [-0.05, 0.12]], 0.02), ball(0.022, 1).translate(0, -0.12, 0))],
      [0x241f22, 0.1, () => handle(0.2)],
    ],
    glow: () => plate([[-0.012, 0.1], [0.026, 0.1], [0.034, 0.4], [0.02, 0.7], [-0.03, 0.92], [-0.085, 1.0], [-0.05, 0.86], [-0.026, 0.7], [-0.01, 0.4]], 0.008),
  },
  /* that of the Enforcer: a long blade of green jade between black and gold */
  Jadesword: {
    hold: "grip",
    dyed: [
      [0x17181c, 0.5, () => join(plate([[-0.05, 0.17], [0.05, 0.17], [0.04, 0.42], [0.02, 0.56], [0, 0.44], [-0.02, 0.56], [-0.04, 0.42]], 0.03), plate([[-0.18, 0.12], [-0.05, 0.13], [0.05, 0.13], [0.18, 0.12], [0.21, 0.2], [0.08, 0.19], [-0.08, 0.19], [-0.21, 0.2]], 0.028))],
      [0xb08a3a, 0.75, () => join(ball(0.036, 1).translate(0, -0.27, 0), ring(0.045, 0.012).translate(0, 0.16, 0), ...[-0.2, -0.06, 0.1].map((y) => ring(0.019, 0.006).rotateX(Math.PI / 2).translate(0, y, 0)), ...[-1, 1].map((side) => cone(0.02, 0.1, 5).rotateZ(-side * 0.5).translate(side * 0.21, 0.24, 0)))],
      [0x241f22, 0.1, () => handle(0.44, -0.04)],
    ],
    glow: () => plate([[-0.036, 0.3], [0.036, 0.3], [0.05, 0.6], [0.044, 1.2], [0.062, 1.36], [0, 1.58], [-0.05, 1.3], [-0.044, 1.2], [-0.05, 0.6]], 0.012),
  },
  /* that of the Ritualist: two black dragons around a golden disc with a green stone, and a smaller disc at the lower end */
  Dragonstaff: {
    hold: "grip",
    dyed: [
      [0xc09a40, 0.75, () => join(
        rod(0.115, 0.115, 0.036, 26).rotateX(Math.PI / 2).translate(0, 1.0, 0), ring(0.108, 0.014).translate(0, 1.0, 0), ring(0.066, 0.01).translate(0, 1.0, 0.02), ring(0.066, 0.01).translate(0, 1.0, -0.02), ...Array.from({ length: 14 }, (_, index) => cone(0.012, 0.03, 4).translate(0, 0.128, 0).rotateZ((index / 14) * Math.PI * 2).translate(0, 1.0, 0)),
        turned([[0.02, 0.62], [0.045, 0.68], [0.03, 0.74], [0.05, 0.84], [0.03, 0.9]], 10), tube([[-0.03, 0.66, 0], [-0.09, 0.72, 0], [-0.12, 0.82, 0]], [0.02, 0.016, 0.003], 6), turned([[0.024, -0.5], [0.05, -0.56], [0.03, -0.7], [0.02, -0.72]], 10), ring(0.062, 0.016).translate(0, -0.79, 0), ...Array.from({ length: 10 }, (_, index) => cone(0.01, 0.026, 4).translate(0, 0.084, 0).rotateZ((index / 10) * Math.PI * 2).translate(0, -0.79, 0)),
        ...Array.from({ length: 20 }, (_, index) => ring(0.021, 0.0035).rotateX(Math.PI / 2 + 0.5).translate(0, -0.44 + index * 0.054, 0)),
      )],
      [0x1a1b20, 0.55, () => join(
        rod(0.019, 0.021, 1.3, 9).translate(0, 0.06, 0),
        /* each of them winds halfway around the disc and looks away from it, with an open mouth and horns */
        ...[1, -1].map((side) => join(
          tube([[side * 0.02, 0.78, 0.03 * side], [side * 0.14, 0.84, 0.03 * side], [side * 0.19, 0.98, 0], [side * 0.13, 1.13, -0.02 * side], [side * 0.05, 1.2, 0], [side * 0.08, 1.28, 0], [side * 0.15, 1.3, 0]], [0.02, 0.032, 0.036, 0.034, 0.03, 0.032, 0.03], 7),
          ball(0.04, 1).scale(1.3, 0.85, 0.8).translate(side * 0.17, 1.305, 0), plate([[0, 0], [0.085, 0.01], [0.09, -0.004], [0, -0.024]], 0.026).scale(side, 1, 1).translate(side * 0.19, 1.315, 0), plate([[0, 0], [0.07, -0.03], [0.064, -0.044], [-0.01, -0.02]], 0.022).scale(side, 1, 1).translate(side * 0.18, 1.285, 0),
          ...[-1, 1].map((end) => tube([[side * 0.15, 1.33, end * 0.018], [side * 0.09, 1.37, end * 0.03], [side * 0.05, 1.42, end * 0.03]], [0.012, 0.009, 0.001], 5)), ...[0, 1, 2, 3].map((index) => cone(0.014, 0.05, 4).rotateZ(-side * (1.9 - index * 0.55)).translate(side * (0.2 - index * 0.022), 0.93 + index * 0.085, 0)),
        )),
      )],
    ],
    glow: () => join(...[1, -1].map((face) => ball(0.05, 2).scale(1, 1, 0.5).translate(0, 1.0, face * 0.016)), ball(0.04, 2).scale(1, 1, 0.6).translate(0, -0.79, 0), ...[1, -1].map((side) => ball(0.008, 1).translate(side * 0.18, 1.32, 0.03))),
  },
  /* that of the Sniper: dark red wood with golden ends, and a barrel of jade */
  Jaderifle: {
    hold: "aim",
    dyed: [
      [0x4a1a1a, 0.15, () => join(tube([[0, 0.05, 0.12], [0, 0.035, -0.06], [0, 0.0, -0.2], [0, -0.04, -0.38]], [0.028, 0.03, 0.038, 0.052], 8), box(0.042, 0.05, 0.4).translate(0, 0.035, 0.3))],
      [0xb08a3a, 0.75, () => join(rod(0.056, 0.05, 0.04, 10).rotateX(Math.PI / 2 - 0.25).translate(0, -0.044, -0.4), rod(0.036, 0.028, 0.1, 12).rotateX(Math.PI / 2).translate(0, 0.085, 1.0), ...[0.3, 0.52, 0.74].map((z) => ring(0.027, 0.008).translate(0, 0.085, z)), rod(0.016, 0.016, 0.22, 10).rotateX(Math.PI / 2).translate(0, 0.15, 0.16), ...[0.08, 0.24].map((z) => box(0.014, 0.05, 0.02).translate(0, 0.125, z)))],
      [0x202126, 0.5, () => join(box(0.046, 0.065, 0.24).translate(0, 0.07, 0.12), plate([[0, 0], [0.05, -0.02], [0.02, -0.06], [-0.04, -0.02]], 0.02).rotateY(Math.PI / 2).translate(0, 0.02, 0.62))],
    ],
    glow: () => rod(0.02, 0.022, 0.74, 10).rotateX(Math.PI / 2).translate(0, 0.085, 0.6),
  },
  /* that of Artsariiv: a broad blade of dark red with teeth on its inner edge, on a bent pole */
  Bloodscythe: {
    hold: "grip",
    dyed: [
      [0x54142a, 0.45, () => upright(
        plate([[-0.1, 1.24], [0.0, 1.42], [0.2, 1.38], [0.44, 1.24], [0.64, 1.0], [0.78, 0.68], [0.82, 0.34], [0.7, 0.6], [0.63, 0.66], [0.62, 0.78], [0.52, 0.84], [0.49, 0.97], [0.36, 1.0], [0.3, 1.12], [0.17, 1.08], [0.08, 1.16]], 0.02),
        plate([[-0.1, 1.24], [-0.2, 1.3], [-0.02, 1.44], [0.03, 1.4]], 0.03),
      )],
      [0x8a3a50, 0.5, () => upright(tube([[0.02, 1.41, 0.012], [0.22, 1.37, 0.012], [0.46, 1.22, 0.012], [0.65, 0.98, 0.012], [0.79, 0.66, 0.012], [0.825, 0.36, 0.012]], [0.008, 0.012, 0.012, 0.011, 0.008, 0.002], 5))],
      [0x4a2226, 0.1, () => upright(tube([[0.02, 1.36, 0], [0, 0.9, 0], [0.025, 0.4, 0], [0, 0, 0], [-0.02, -0.4, 0], [0.01, -0.86, 0]], [0.026, 0.024, 0.026, 0.022, 0.026, 0.032], 8), ...[0.55, 0.68, -0.5].map((y) => ring(0.03, 0.009).rotateX(Math.PI / 2).translate(0.01, y, 0)), rod(0.034, 0.05, 0.09, 8).translate(0.01, -0.88, 0))],
    ],
  },
  /* that of Skorvald: a broken ring of stone in golden frames, with light inside and stones that hang in the air around it */
  Dwarfstaff: {
    hold: "grip",
    dyed: [
      [0x5e2e16, 0.1, () => join(rod(0.02, 0.022, 1.72, 10).translate(0, -0.12, 0), ...Array.from({ length: 24 }, (_, index) => ring(0.0205, 0.0028).rotateX(Math.PI / 2).translate(0, -0.94 + index * 0.069, 0)), ...([[-0.16, 1.33, 0.7], [0.1, 1.4, -0.5], [0.24, 1.2, 0.4], [-0.25, 1.12, 0.2]] as const).map(([x, y, turn], index) => shard(0.075 - index * 0.012, 0.19 - index * 0.03, 0.05, 5).rotateZ(turn).translate(x, y, index % 2 ? 0.05 : -0.04)))],
      [0x8a5522, 0.55, () => join(
        ...[-0.62, -0.3, 0.06, 0.4].map((y) => turned([[0.024, -0.045], [0.036, -0.03], [0.036, 0.03], [0.024, 0.045]], 6).translate(0, y, 0)), turned([[0.022, 0.68], [0.05, 0.72], [0.056, 0.8], [0.036, 0.84]], 6), turned([[0.012, -1.06], [0.034, -1.02], [0.03, -0.95], [0.024, -0.9]], 6), ...[0, 1, 2, 3].map((side) => cone(0.012, 0.07, 4).rotateZ(2.4).translate(0.04, -1.0, 0).rotateY((side * Math.PI) / 2)),
        ...[-1, 1].map((side) => ring(0.142, 0.017, Math.PI * 1.55).rotateZ(-Math.PI * 0.42).translate(0, 0.99, side * 0.032)), ...[-1.15, -0.45, 0.25, 0.95, 1.65, 2.35, 3.05].map((angle) => box(0.062, 0.05, 0.096).translate(0.146, 0, 0).rotateZ(angle).translate(0, 0.99, 0)), tube([[0.05, 0.76, 0], [0.12, 0.76, 0], [0.165, 0.82, 0], [0.15, 0.9, 0]], [0.011, 0.012, 0.011, 0.008], 6),
      )],
      [0x6e6558, 0.1, () => ring(0.15, 0.028, Math.PI * 1.5).rotateZ(-Math.PI * 0.4).translate(0, 0.99, 0)],
    ],
    glow: () => join(shard(0.05, 0.085, 0.05, 4).translate(0, 1.0, 0), ...[0, 1, 2, 3, 4].map((ray) => shard(0.014, 0.13, 0.01, 4).rotateZ(ray * 0.63).translate(0, 1.0, 0)), tube([[-0.02, 0.96, 0], [-0.07, 0.88, 0.01], [-0.09, 0.8, 0]], [0.016, 0.011, 0.001], 5)),
  },
  /* that of the Eternal Tyrant, with a blade of lightning at both ends */
  Stormspear: {
    hold: "grip",
    dyed: [
      [0x9a968e, 0.3, () => join(...[-0.36, 0.42].map((y) => rod(0.021, 0.021, 0.42, 8).translate(0, y, 0)), ...[-0.5, -0.36, -0.22, 0.28, 0.42, 0.56].map((y) => shard(0.05, 0.12, 0.05, 6).translate(0, y, 0)))],
      [0x15171d, 0.7, () => join(...[1, -1].map((end) => join(...[0.12, 0.66, 0.72].map((y) => turned([[0.022, -0.022], [0.036, -0.01], [0.036, 0.01], [0.022, 0.022]], 10).translate(0, y, 0)), plate([[-0.012, 0.72], [0.012, 0.72], [0.022, 0.84], [0.01, 0.92], [0.024, 1.02], [0, 1.2], [-0.024, 1.02], [-0.01, 0.92], [-0.022, 0.84]], 0.022)).scale(1, end > 0 ? 1 : 0.8, 1).rotateZ(end > 0 ? 0 : Math.PI)))],
    ],
    glow: () => join(rod(0.016, 0.016, 0.3, 8), ...[1, -1].map((end) => join(plate([[-0.02, 0.76], [0.02, 0.76], [0.06, 0.84], [0.034, 0.9], [0.066, 1.0], [0.044, 1.08], [0, 1.27], [-0.044, 1.08], [-0.066, 1.0], [-0.034, 0.9], [-0.06, 0.84]], 0.008), tube([[0.05, 0.86, 0.01], [0.09, 0.93, 0.03], [0.07, 1.0, 0.0], [0.12, 1.08, -0.02]], [0.006, 0.005, 0.004, 0.0005], 4), tube([[-0.05, 0.95, 0], [-0.1, 0.98, -0.03], [-0.08, 1.07, 0], [-0.13, 1.12, 0.02]], [0.006, 0.005, 0.004, 0.0005], 4)).scale(1, end > 0 ? 1 : 0.8, 1).rotateZ(end > 0 ? 0 : Math.PI))),
  },
  Spear: {
    hold: "grip",
    metal: () => join(plate([[-0.03, 0.95], [0.03, 0.95], [0.055, 1.08], [0, 1.4], [-0.055, 1.08]], 0.01), cone(0.022, 0.12).rotateX(Math.PI).translate(0, -0.86, 0)),
    wood: () => rod(0.019, 0.019, 1.8).translate(0, 0.06, 0),
    glow: () => ring(0.035, 0.01).rotateX(Math.PI / 2).translate(0, 0.93, 0),
  },
  Shield: {
    hold: "forearm",
    metal: () => plate([[-0.26, 0.32], [0, 0.4], [0.26, 0.32], [0.27, 0], [0.16, -0.3], [0, -0.44], [-0.16, -0.3], [-0.27, 0]], 0.03),
    glow: () => join(ball(0.06, 1).translate(0, 0.02, 0.04), box(0.018, 0.55, 0.012).translate(0, 0, 0.045)),
  },
  Torch: {
    hold: "grip",
    metal: () => turned([[0.02, 0.2], [0.055, 0.3], [0.045, 0.34]], 8),
    wood: () => handle(0.4, 0.06),
    glow: () => join(ball(0.055, 1).translate(0, 0.38, 0), cone(0.045, 0.18).translate(0, 0.48, 0)),
  },
  Focus: {
    hold: "float",
    metal: () => join(ring(0.09, 0.012).rotateX(Math.PI / 2), ring(0.09, 0.012)),
    glow: () => ball(0.05, 2),
  },
  Warhorn: {
    hold: "grip",
    wood: () => turned([[0.012, -0.12], [0.022, 0.05], [0.04, 0.2], [0.09, 0.33], [0.085, 0.33], [0.03, 0.2]], 12),
    metal: () => join(ring(0.09, 0.01).rotateX(Math.PI / 2).translate(0, 0.33, 0), ring(0.03, 0.008).rotateX(Math.PI / 2).translate(0, 0.12, 0)),
  },
  Pistol: {
    hold: "aim",
    metal: () => join(rod(0.017, 0.02, 0.26).rotateX(Math.PI / 2).translate(0, 0.055, 0.13), box(0.03, 0.05, 0.16).translate(0, 0.045, 0.02)),
    wood: () => box(0.028, 0.12, 0.045).rotateX(-0.3).translate(0, -0.02, -0.03),
  },
  Rifle: {
    hold: "aim",
    metal: () => join(rod(0.018, 0.022, 0.75).rotateX(Math.PI / 2).translate(0, 0.075, 0.5), box(0.04, 0.07, 0.3).translate(0, 0.05, 0.12), rod(0.02, 0.02, 0.18).rotateX(Math.PI / 2).translate(0, 0.13, 0.15)),
    wood: () => join(box(0.036, 0.11, 0.32).rotateX(-0.12).translate(0, -0.01, -0.2), box(0.04, 0.045, 0.3).translate(0, 0.02, 0.4)),
    glow: () => ball(0.022, 1).translate(0, 0.075, 0.88),
  },
  Longbow: {
    hold: "bow",
    wood: () => ring(0.72, 0.018, Math.PI * 0.72).rotateZ(-Math.PI * 0.36).rotateY(-Math.PI / 2).translate(0, 0, -0.72),
    metal: () => join(rod(0.024, 0.024, 0.16), box(0.006, 1.31, 0.006).translate(0, 0, -0.42)),
    glow: () => join(ball(0.028).translate(0, 0.64, -0.4), ball(0.028).translate(0, -0.64, -0.4)),
  },
  "Short bow": {
    hold: "bow",
    wood: () => ring(0.44, 0.016, Math.PI * 0.8).rotateZ(-Math.PI * 0.4).rotateY(-Math.PI / 2).translate(0, 0, -0.44),
    metal: () => join(rod(0.022, 0.022, 0.14), box(0.006, 0.84, 0.006).translate(0, 0, -0.3)),
  },
};
MODELS.Shortbow = MODELS["Short bow"];
MODELS.Trident = MODELS.Spear;
MODELS.Speargun = MODELS.Rifle;

/** The weapons where both hands are used */
export const TWO_HANDED = new Set(["Greatsword", "Jotunsword", "Hammer", "Staff", "Rifle", "Longbow", "Shortbow", "Short bow", "Spear", "Trident", "Speargun", "Scythe", "Soulscythe", "Bloodscythe", "Dwarfstaff", "Stormspear", "Jadesword", "Dragonstaff", "Jaderifle"]);

export function holdOf(weapon: string): Hold {
  return MODELS[weapon]?.hold ?? "grip";
}

/** Builds weapons. All of the same type share their shapes. */
export class Armory {
  private readonly metal = new MeshStandardMaterial({ color: 0xaab2bd, metalness: 0.85, roughness: 0.32 });
  private readonly wood = new MeshStandardMaterial({ color: 0x4a3220, metalness: 0.05, roughness: 0.75 });
  private readonly ice = new MeshStandardMaterial({ color: 0xa9c9ea, metalness: 0.35, roughness: 0.25, emissive: 0x3f7fc0, emissiveIntensity: 0.35 });
  private readonly steel = new MeshStandardMaterial({ color: 0x465458, metalness: 0.45, roughness: 0.6 });
  private readonly soul = new MeshStandardMaterial({ color: 0x0c5c3e, emissive: 0x12c87c, emissiveIntensity: 0.45, roughness: 0.4 });
  private readonly mist = new MeshStandardMaterial({ color: 0x0a4438, emissive: 0x18d8a0, emissiveIntensity: 0.5, roughness: 0.6, transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide });
  private readonly geometries = new Map<string, BufferGeometry>();
  private readonly dyes = new Map<number, MeshStandardMaterial>();

  build(weapon: string, glow: Material): Group {
    const group = new Group();
    const model = MODELS[weapon];
    if (!model) return group;
    for (const [part, material] of [["metal", this.metal], ["wood", this.wood], ["ice", this.ice], ["steel", this.steel], ["soul", this.soul], ["mist", this.mist], ["glow", glow]] as const) {
      const build = model[part];
      if (!build) continue;
      const mesh = new Mesh(this.geometryOf(`${weapon} ${part}`, build), material);
      mesh.castShadow = part !== "glow" && part !== "soul" && part !== "mist";
      group.add(mesh);
    }
    for (const [index, [color, metalness, build]] of (model.dyed ?? []).entries()) {
      const mesh = new Mesh(this.geometryOf(`${weapon} dyed ${index}`, build), this.dyeOf(color, metalness));
      mesh.castShadow = true;
      group.add(mesh);
    }
    return group;
  }

  private dyeOf(color: number, metalness: number): MeshStandardMaterial {
    let material = this.dyes.get(color);
    if (!material) this.dyes.set(color, (material = new MeshStandardMaterial({ color, metalness, roughness: 0.75 - metalness * 0.45 })));
    return material;
  }

  private geometryOf(key: string, build: () => BufferGeometry): BufferGeometry {
    let geometry = this.geometries.get(key);
    if (!geometry) this.geometries.set(key, (geometry = build()));
    return geometry;
  }
}
