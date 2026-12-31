/*
 * The Dragonvoid: a long dragon of the east that rises behind the edge of the platform, with a crown of antlers, a mane of blue flames,
 * whiskers, and scales in all the colors of oil on water. Its light is that of the dragon whose shape it takes.
 * After docs/bosses/real_boss_models/dragonvoid.png.
 */
import { Color, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, cone, ring, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { addAura, burning, glowing, painted, rough, smooth } from "../creature.ts";
import { both, floating, nodding, Sculpture, waving, type Limb } from "../sculpture.ts";
import { mirrored, type Point } from "./bones.ts";
import { frond, Spine } from "./serpent.ts";

/** How it shines in the shape of each of the dragons */
const DRAGONS: Record<string, number> = { jormag: 0x5ab8ff, primordus: 0xff7a24, kralkatorrik: 0xb45cff, mordremoth: 0x6be03a, zhaitan: 0xa8d84a, "soo-won": 0x3ce0d8 };
/** How far it is behind the edge of the platform, for a scale of 1 */
const BEHIND = 1;
const WHITE = new Color(0xffffff);

/** Teal, blue, violet, and here and there a bit of gold */
const OIL = [0x24464e, 0x2a4c58, 0x263a5c, 0x2c3a62, 0x3c385e, 0x2e5452, 0x26424e, 0x2b3f60, 0x4c5040, 0x44385a];
const FIN: [number, number] = [0x141c34, 0x5c5a86];
const MANE: [number, number] = [0x0f1734, 0x3c5290];
const SKIN: Gradient = [[-1, 0x3a464c], [0, 0x22303e], [1, 0x1c243c]];

const dyed = (shape: BufferGeometry, colors: Gradient = SKIN, size = 0.3) => tinted(shape, (_x, y) => [y / size, colors]);
const horny = (points: Point[], radii: number[], sides = 7) => tinted(tube(points, radii, sides), (_x, y) => [y, [[0.1, 0x2a3450], [0.7, 0x56607c], [1.4, 0x9aa0b4]]]);

/** Its left half is built, the other one is mirrored by its points */
function head(): { hide: BufferGeometry[]; fins: BufferGeometry[]; horn: BufferGeometry[]; light: BufferGeometry[]; wisps: BufferGeometry[]; dark: BufferGeometry[] } {
  const random = createRandom(77);
  const pairs = <T>(build: (at: (points: Point[]) => Point[], side: 1 | -1) => T[]) => both((side) => build((points) => mirrored(points, side), side)).flat();
  return {
    hide: [
      /* a long snout with a hump at the nose, and a heavy brow */
      dyed(tube([[0, 0.02, -0.42], [0, 0.1, -0.1], [0, 0.06, 0.26], [0, -0.04, 0.62], [0, -0.06, 0.92], [0, -0.1, 1.06]], [0.25, 0.33, 0.27, 0.2, 0.19, 0.08], 10).scale(1, 0.86, 1)),
      dyed(ball(0.13, 2).scale(1.3, 0.7, 1).translate(0, 0.08, 0.95)), ...pairs((at) => [dyed(tube(at([[0.08, 0.26, -0.12], [0.2, 0.24, 0.12], [0.19, 0.15, 0.36], [0.12, 0.1, 0.6]]), [0.09, 0.1, 0.08, 0.03], 7)), dyed(tube(at([[0.22, 0.02, -0.18], [0.3, -0.04, 0.08], [0.22, -0.08, 0.36], [0.14, -0.1, 0.7]]), [0.09, 0.12, 0.09, 0.05], 7)), dyed(ball(0.06, 2).translate(...at([[0.09, 0.1, 1.0]])[0]))]),
      new Spine([[0, 0.02, -0.4], [0, 0.09, -0.1], [0, 0.055, 0.26], [0, -0.035, 0.62], [0, -0.05, 0.86]], [0.24, 0.325, 0.265, 0.195, 0.18], [0, 1, 0], 0.88).scales({ rows: 24, count: 11, colors: OIL, reach: 1.5, lift: 0.016, seed: 44, long: -1.6 }),
      /* brows like flames over the eyes */
      ...pairs((at) => [0, 1, 2].map((index) => dyed(tube(at([[0.15 + index * 0.03, 0.2, 0.44 - index * 0.1], [0.24 + index * 0.03, 0.28 + index * 0.02, 0.3 - index * 0.1], [0.34 + index * 0.05, 0.42 + index * 0.05, 0.08 - index * 0.12]]), [0.04, 0.042, 0.004], 6)))),
      ...[0, 1, 2, 3, 4].map((index) => dyed(ball(0.05 - index * 0.005, 1).scale(1.4, 0.7, 1).translate(0, 0.21 - index * 0.022, 0.3 + index * 0.13))),
      /* the lower jaw */
      dyed(tube([[0, -0.18, -0.12], [0, -0.32, 0.2], [0, -0.4, 0.54], [0, -0.42, 0.8]], [0.19, 0.17, 0.12, 0.07], 8).scale(1.1, 1, 1)),
    ],
    dark: [ball(0.13, 2).scale(0.9, 0.5, 2.6).translate(0, -0.22, 0.42), ...pairs((at) => [ball(0.025, 1).translate(...at([[0.075, 0.08, 1.065]])[0])])],
    horn: [
      /* the antlers, with three branches each */
      ...pairs((at) => [
        horny(at([[0.14, 0.24, -0.16], [0.26, 0.56, -0.36], [0.3, 0.92, -0.42], [0.46, 1.24, -0.4], [0.5, 1.56, -0.52]]), [0.075, 0.066, 0.055, 0.042, 0.006]),
        horny(at([[0.28, 0.66, -0.38], [0.44, 0.84, -0.28], [0.48, 1.04, -0.2]]), [0.045, 0.032, 0.004]), horny(at([[0.32, 0.96, -0.42], [0.22, 1.18, -0.44], [0.24, 1.4, -0.5]]), [0.042, 0.03, 0.004]), horny(at([[0.46, 1.22, -0.4], [0.64, 1.36, -0.36], [0.68, 1.54, -0.38]]), [0.036, 0.025, 0.003]), horny(at([[0.24, 0.5, -0.32], [0.18, 0.66, -0.2], [0.2, 0.8, -0.14]]), [0.036, 0.024, 0.003]),
      ]),
      ...pairs((at) => [0, 1, 2, 3, 4, 5, 6].map((index) => dyed(cone(0.022, index === 1 || index === 6 ? 0.2 : 0.11, 5).rotateX(Math.PI).translate(...at([[0.17 - index * 0.013, -0.17 - index * 0.006, 0.34 + index * 0.1]])[0]), [[-1, 0xd8d4c0], [1, 0xb0a890]]))),
      ...pairs((at) => [0, 1, 2, 3, 4].map((index) => dyed(cone(0.02, index === 4 ? 0.17 : 0.1, 5).translate(...at([[0.13 - index * 0.012, -0.26 - index * 0.012, 0.4 + index * 0.09]])[0]), [[-1, 0xd8d4c0], [1, 0xb0a890]]))),
    ],
    fins: [
      /* the mane flows back from the brow and the cheeks */
      ...pairs((at, side) => Array.from({ length: 17 }, (_, index) => {
        const turn = (index / 16) * 2.5;
        const [x, y] = [Math.sin(turn) * 0.27, 0.06 + Math.cos(turn) * 0.24];
        const length = 0.55 + random() * 0.5 - index * 0.012;
        const out = 0.35 + random() * 0.35;
        return frond(at([[x, y, -0.08 - (index % 3) * 0.1], [x * (1 + out * 0.9), y * 1.3 + 0.1 * Math.cos(turn), -0.36], [x * (1.3 + out * 1.6), y + Math.cos(turn) * 0.34 + 0.06, -0.3 - length * 0.7], [x * (1.4 + out * 1.7), y + Math.cos(turn) * 0.4 + 0.2 + random() * 0.12, -0.34 - length]]), 0.17 + random() * 0.07, [side * Math.sin(turn), Math.cos(turn), 0.5], MANE, { fold: 0.2, rows: 12 });
      })),
      /* the fins at its jaw */
      ...pairs((at, side) => [0, 1, 2].map((index) => frond(at([[0.26, -0.08 - index * 0.06, -0.02], [0.42, -0.12 - index * 0.1, -0.12], [0.56, -0.1 - index * 0.14, -0.3], [0.62, -0.02 - index * 0.14, -0.46]]), 0.17, [side * 0.5, 0.4, 1], FIN, { teeth: 4, depth: 0.35, rows: 14 }))),
      /* the beard and the long whiskers */
      ...[-0.09, -0.045, 0, 0.045, 0.09].map((x, index) => dyed(tube([[x, -0.44, 0.7], [x * 1.5, -0.66, 0.74], [x * 2.2, -0.9 - (index % 2) * 0.1, 0.66], [x * 2.6, -1.06 - (index % 3) * 0.1, 0.72]], [0.026, 0.018, 0.012, 0.002], 5), [[-4, 0x2a3040], [0, 0x3a4460]])),
      ...pairs((at) => [dyed(tube(at([[0.13, 0.02, 0.98], [0.4, 0.12, 1.12], [0.72, -0.06, 1.0], [0.92, -0.42, 0.84], [1.2, -0.46, 0.7], [1.44, -0.24, 0.64]]), [0.024, 0.02, 0.016, 0.013, 0.01, 0.002], 5), [[-2, 0x6a7494], [1, 0x35406a]]), dyed(tube(at([[0.12, -0.02, 0.96], [0.32, -0.22, 1.1], [0.42, -0.56, 1.02], [0.36, -0.82, 0.96]]), [0.018, 0.015, 0.01, 0.002], 5), [[-3, 0x6a7494], [1, 0x35406a]]),
        frond(at([[1.4, -0.27, 0.65], [1.52, -0.18, 0.62], [1.66, -0.2, 0.58], [1.78, -0.08, 0.56]]), 0.14, [0, 0.4, 1], [0x5a6aa0, 0xa8b4d8], { rows: 10 })]),
    ],
    light: pairs((at, side) => [ball(0.085, 2).scale(0.8, 0.62, 1.3).rotateY(side * 0.4).translate(...at([[0.225, 0.11, 0.38]])[0])]),
    /* light that trails from its eyes like smoke */
    wisps: pairs((at, side) => [
      frond(at([[0.24, 0.12, 0.3], [0.38, 0.2, 0.08], [0.46, 0.18, -0.24], [0.6, 0.34, -0.52], [0.62, 0.62, -0.78]]), 0.13, [side, 0.5, 0.3], [0xffffff, 0xffffff], { rows: 16 }),
      frond(at([[0.24, 0.1, 0.28], [0.42, 0.06, 0.04], [0.6, 0.12, -0.18], [0.72, 0.02, -0.46], [0.94, 0.14, -0.66]]), 0.08, [side, 0.6, 0.3], [0xffffff, 0xffffff], { rows: 16 }),
    ]),
  };
}

/** A strong foreleg with four claws that holds on to the edge of the platform */
function foreleg(side: 1 | -1): { hide: BufferGeometry[]; horn: BufferGeometry[]; fins: BufferGeometry[] } {
  const line = mirrored([[-0.5, -0.8, -0.7], [-0.1, 0.05, -0.42], [0.1, 0.22, 0.02], [0.02, -0.06, 0.5], [0, -0.2, 0.74]], side);
  const leg = new Spine(line, [0.34, 0.3, 0.2, 0.14, 0.17], [0, 0.4, 1]);
  const toes = [-0.75, -0.25, 0.25, 0.75, 2.6].map((turn): Point[] => [0, 0.2, 0.4].map((reach): Point => [Math.sin(turn) * reach + line[4][0], [-0.2, -0.13, -0.24][Math.round(reach * 5)], 0.78 + Math.cos(turn) * reach]));
  return {
    hide: [leg.skin(12, 30).toNonIndexed(), leg.scales({ rows: 26, count: 11, colors: OIL, reach: 2.6, lift: 0.018, seed: 61 + side }), ...toes.map((points) => dyed(tube(points, [0.095, 0.08, 0.055], 6))), dyed(ball(0.18, 2).scale(1, 0.62, 1.1).translate(line[4][0], -0.2, 0.76))].map((shape) => (shape.attributes.color ? shape : dyed(shape))),
    horn: toes.map((points, index) => {
      const [x, y, z] = points[2];
      const turn = [-0.75, -0.25, 0.25, 0.75, 2.6][index];
      return dyed(tube([[x, y, z], [x + Math.sin(turn) * 0.12, y + 0.04, z + Math.cos(turn) * 0.12], [x + Math.sin(turn) * 0.26, y - 0.14, z + Math.cos(turn) * 0.26]], [0.05, 0.04, 0.003], 6), [[-1, 0x8a8a90], [1, 0x23262e]]);
    }),
    /* fins at its elbow */
    fins: [0, 1, 2].map((index) => frond(mirrored([[0.12, 0.12 + index * 0.06, -0.14 + index * 0.1], [0.32, 0.32 + index * 0.08, -0.32], [0.42, 0.5 + index * 0.1, -0.58 + index * 0.05], [0.44, 0.74 + index * 0.08, -0.74]], side), 0.2, [side, 0.3, 0.5], FIN, { rows: 12 })),
  };
}

/** All that has scales, plates on the belly and fins on the back */
function serpent(spine: Spine, rows: number, count: number, seed: number, fin: (part: number) => number): { hide: BufferGeometry[]; fins: BufferGeometry[] } {
  return {
    hide: [dyed(spine.skin(14, 50, -0.01)), spine.scales({ rows, count, colors: OIL, reach: 2.35, seed }), ...spine.belly({ count: Math.round(rows * 0.55), color: 0x5c6a68, dark: 0x18242c })],
    fins: spine.crest({ count: Math.round(rows * 0.26), height: fin, colors: FIN, lean: 0.75 }),
  };
}

/** The streaks of an orb that is no heart of a dragon, in the colors of oil on water */
const STREAKS = [0x3ce0d8, 0xd8b04a, 0xb45cff];
/** How each ring of streaks lies, and how fast it turns */
const RINGS: [tilt: number, lean: number, speed: number][] = [[0.3, 0.5, 0.7], [1.4, -0.3, -0.5], [-0.8, 1.1, 0.4]];

/**
 * A heart of the void, the orb that the group pushes around: a dark ball of 4 m with veins of light, in the color of the dragon whose heart
 * it is, or in all colors once it has no shell left. The one at the end is dark with streaks of several colors.
 * After the pictures of the wiki.
 */
export function voidHeart(scale: number): Sculpture {
  const core = burning(0x7a3cff, 0x0b0814, 0.9, 0.4);
  /* not so bright that the veins run into one another */
  core.emissiveIntensity = 0.8;
  const haze = smooth(0x0b0814, { opacity: 0.2, depthWrite: false, emissive: 0x7a3cff, emissiveIntensity: 0.3 });
  const streaks = STREAKS.map((color) => glowing(color, 1.1));
  const color = new Color();
  return new Sculpture({
    height: 4.4,
    motion: (_part, { time, pose }) => {
      const name = pose.state?.name;
      const dragon = name === "prismatic" ? color.setHSL((time * 0.3) % 1, 0.75, 0.45) : name ? color.set(DRAGONS[name]) : undefined;
      core.emissive.copy(dragon ?? color.set(0x5a2ca8));
      haze.emissive.copy(core.emissive);
      streaks.forEach((streak, index) => streak.emissive.set(dragon ?? STREAKS[index]));
    },
    limbs: [{ at: [0, 2.3, 0], motion: floating(0, 0.08), shapes: [], limbs: [
      { motion: (part, { time }) => void part.rotation.set(time * 0.23, time * 0.4, 0), shapes: [[core, ball(1.85, 3)], [haze, ball(2.15, 2)]] },
      ...RINGS.map(([tilt, lean, speed], index): Limb => ({
        motion: (part, { time }) => void part.rotation.set(tilt, time * speed, lean),
        shapes: [[streaks[index], ring(1.95 + index * 0.07, 0.035)]],
      })),
    ] }],
  }, scale);
}

export class DragonHead extends Sculpture {
  private readonly surfaces: [surface: MeshStandardMaterial, part: number, white: number][];

  constructor(scale: number) {
    const hide = painted({ metalness: 0.55, roughness: 0.3 }, { contrast: 0.35, depth: 0.4 });
    const fins = painted({ metalness: 0.25, roughness: 0.42 }, { contrast: 0.4, depth: 0.5, grain: [0.4, 1, 0.4] });
    const horn = painted({ metalness: 0.3, roughness: 0.4 }, { contrast: 0.7 });
    const [light, wisps, dark] = [glowing(DRAGONS.jormag, 3), smooth(0x101820, { opacity: 0.5, depthWrite: false }), rough(0x140c14)];
    addAura(hide, 0x6fa8d8, 0.16);
    const neck = new Spine([[0.3, -1.8, -0.7], [0.36, -0.6, -1.0], [0.22, 0.4, -1.36], [0.04, 1.3, -1.3], [0, 1.86, -0.86], [0, 1.9, -0.36]], [0.62, 0.58, 0.5, 0.41, 0.33, 0.26], [0, 0, -1]);
    const loop = new Spine([[0.7, -1.7, -1.9], [1.1, -0.2, -2.1], [1.8, 0.62, -2.15], [2.55, 0.1, -2.0], [2.7, -1.7, -1.8]], [0.48, 0.46, 0.42, 0.36, 0.32], [-1, 0, 0]);
    const tail = new Spine([[-1.0, -1.7, -1.7], [-1.5, -0.3, -1.9], [-2.1, 0.42, -1.8], [-2.55, 0.9, -1.5], [-2.4, 1.4, -1.3]], [0.36, 0.31, 0.22, 0.13, 0.04], [1, 0, 0]);
    const [upper, behind, end, face] = [serpent(neck, 62, 19, 41, (part) => 0.24 + part * 0.3), serpent(loop, 48, 17, 42, (part) => 0.36 + Math.sin(part * Math.PI) * 0.2), serpent(tail, 40, 15, 43, () => 0.26), head()];
    const flukes = [-0.8, -0.35, 0.1, 0.5, 0.95].map((turn, index) => {
      const [x, y] = [Math.sin(turn), Math.cos(turn)];
      return frond([[-2.42, 1.3, -1.32], [-2.4 + x * 0.3, 1.36 + y * 0.32, -1.26], [-2.4 + x * 0.52, 1.36 + y * 0.62, -1.2 + (index % 2) * 0.1], [-2.4 + x * 0.6 + 0.14, 1.36 + y * (0.9 + (index % 2) * 0.14), -1.16]], 0.26, [0, 0.2, 1], FIN, { rows: 14 });
    });
    const limb = (at: Point, motion: Limb["motion"], { hide: skin, fins: thin, horn: hard }: { hide: BufferGeometry[]; fins: BufferGeometry[]; horn?: BufferGeometry[] }): Limb => ({ at, motion, shapes: [[hide, ...skin], [fins, ...thin], ...(hard ? [[horn, ...hard] as Limb["shapes"][number]] : [])] });
    super({
      height: 3.2,
      motion: (part, { time, pose }) => {
        const isUp = pose.state && pose.state.name !== "gone";
        const progress = Math.min(1, (pose.state?.since ?? 0) / 1.6);
        part.position.y = (isUp ? progress - 1 : -progress) * 4.4 + Math.sin(time * 0.8) * 0.05;
        part.visible = part.position.y > -4.35;
      },
      limbs: [{ at: [0, 0, -BEHIND], shapes: [], limbs: [
        { ...limb([0, 0, 0], waving("z", 0.035, 0.7), upper), limbs: [{
          at: [0, 1.88, -0.3], motion: nodding(0.4),
          shapes: [[hide, ...face.hide], [fins, ...face.fins], [horn, ...face.horn], [dark, ...face.dark], [light, ...face.light], [wisps, ...face.wisps]],
        }] },
        limb([0, 0, 0], (part, { time }) => void (part.position.y = Math.sin(time * 0.6) * 0.12), behind),
        limb([0, 0, 0], (part, { time }) => void part.rotation.set(0, 0, Math.sin(time * 0.75) * 0.06), { hide: end.hide, fins: [...end.fins, ...flukes] }),
        ...both((side): Limb => limb([side * 1.2, -0.02, 0.1], (part, { time, strike }) => void (part.rotation.x = Math.sin(time * 0.9 + side) * 0.05 - strike * 0.7), foreleg(side))),
      ] }],
    }, scale);
    this.surfaces = [[hide, 0.03, 0], [fins, 0.13, 0], [light, 1.8, 0.55], [wisps, 1.1, 0.35]];
  }

  override update(...[pose, elapsed]: Parameters<Sculpture["update"]>): void {
    const color = new Color(DRAGONS[pose.state?.name ?? ""] ?? DRAGONS.jormag);
    if (pose.state?.name !== "gone") for (const [surface, part, white] of this.surfaces) surface.emissive.copy(color).lerp(WHITE, white).multiplyScalar(part);
    super.update(pose, elapsed);
  }
}
