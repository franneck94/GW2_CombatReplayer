/* Vloxx, a giant without a head who is made of the night sky, their weapons that fight on their own, and the beings of the cosmos */
import { Vector3, type BufferGeometry } from "three";
import { ball, crag, plate, ring, rod, shard, tube } from "../../figure/geometry.ts";
import { glowing, metal, smooth, starry } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, turning, type Limb } from "../sculpture.ts";
import { chain, mirrored, pointTo, type Point } from "./bones.ts";

/** Lines of light from star to star */
function constellation(stars: Point[], size = 0.024): BufferGeometry[] {
  const lines = stars.slice(1).map((to, index) => {
    const [start, way] = [new Vector3(...stars[index]), new Vector3(...to).sub(new Vector3(...stars[index]))];
    const middle = start.clone().addScaledVector(way, 0.5);
    return pointTo(rod(size * 0.26, size * 0.26, way.length(), 4), way.toArray() as Point).translate(middle.x, middle.y, middle.z);
  });
  return [...lines, ...stars.map((star, index) => ball(size * (index % 2 ? 0.8 : 1.2), 1).translate(...star))];
}

/** Broken pieces of crystal along a line, like an arm */
const splinters = (points: Point[], radii: number[], count: number, seed: number) =>
  chain(points, radii, count, (radius, length, index) => crag(radius * 2.3, length * 2.3, radius * 2, seed * 11 + index, 9, 4).rotateZ((index % 2 ? 1 : -1) * 0.14).rotateY(index * 1.3));

/** Pointed pieces that stand off from a surface, each with its direction */
const thorns = (places: [at: Point, facing: Point, length: number][], width = 0.34) =>
  places.map(([at, facing, length], index) => pointTo(shard(length * width, length, length * width * 0.6, 4 + (index % 2)), facing).translate(...at));

export function vloxx(scale: number): Sculpture {
  const night = starry(0x343c6e, 0x7f86e0, { stars: 0.12, shine: 0.5, emissive: 0x161c4c, emissiveIntensity: 0.45 }, { contrast: 1.1 });
  const dusk = starry(0x7278ac, 0xbcbcff, { stars: 0.2, shine: 0.5, emissive: 0x2a2e6a, emissiveIntensity: 0.4 }, { contrast: 1 });
  const lines = glowing(0x58e8ff, 1.3);
  const [orb, halo, figure] = [glowing(0x1fd6de, 1.45), glowing(0xc8f4ff, 1), glowing(0xf2ffff, 1.7)];
  const [wood, grip, leaf] = [metal(0x1b2036, { emissive: 0x141a3c, emissiveIntensity: 0.4 }), smooth(0xb9c4d8), glowing(0x2fd6c0, 1.2)];

  const arms = both((side): Limb => {
    const bones: Point[] = [[0, 0, 0], [0.12, -0.36, -0.04], [0.17, -0.78, -0.02], [0.12, -1.16, 0.13], [0.08, -1.46, 0.22]];
    const staff = (geometry: BufferGeometry) => geometry.rotateX(1.05).rotateY(0.35).translate(-0.08, -1.62, 0.3);
    return {
      at: [side * 0.74, 2.02, 0.02], motion: striking(side, 1.2),
      shapes: [
        [dusk, crag(0.6, 0.54, 0.56, 700 + side, 14, 6).translate(side * -0.02, 0.04, 0), ...thorns([[[side * 0.14, 0.22, -0.06], [side * 0.7, 1, -0.4], 0.46], [[side * 0.26, 0.06, 0.02], [side * 1, 0.45, -0.1], 0.36], [[side * 0.02, 0.26, 0.06], [side * 0.2, 1, 0.1], 0.36]])],
        [night, ...splinters(mirrored(bones, side), [0.17, 0.15, 0.13, 0.145, 0.1], 6, 720 + side), crag(0.24, 0.27, 0.24, 730 + side, 10, 4).translate(side * 0.07, -1.58, 0.25), ...[-0.08, -0.02, 0.04, 0.1].map((x, finger) => pointTo(shard(0.07, 0.34, 0.06, 4), [x, -1, 0.35 + (finger % 2) * 0.25]).translate(side * 0.07 + x, -1.76, 0.31)), ...thorns([[[side * 0.24, -0.84, -0.06], [side * 0.6, 0.6, -0.7], 0.36], [[side * 0.2, -1.12, 0.02], [side * 0.7, 0.5, -0.5], 0.3]])],
        [lines, ...constellation(mirrored([[0.03, -0.18, 0.17], [0.17, -0.44, 0.11], [0.13, -0.8, 0.13], [0.22, -1.04, 0.2], [0.09, -1.34, 0.34]], side))],
        /* in the right hand a long staff with leaves of light at both ends */
        ...(side < 0 ? [
          [wood, staff(tube([[0, -1.25, 0], [0.02, -0.4, 0.01], [-0.02, 0.5, 0], [0, 1.2, 0]], [0.02, 0.036, 0.036, 0.028], 7)), ...around(3, (angle) => staff(tube([[0.02, 0.98, 0], [0.15, 1.1, 0], [0.12, 1.3, 0]], [0.03, 0.024, 0.004], 5).rotateY(angle)))],
          [grip, staff(rod(0.043, 0.043, 0.42, 8).translate(0, 0.02, 0))],
          [leaf, staff(shard(0.2, 0.52, 0.09, 5).translate(0, 1.38, 0)), ...around(3, (angle) => staff(shard(0.11, 0.32, 0.05, 4).rotateZ(-0.6).translate(0.15, 1.24, 0).rotateY(angle + 0.5))), staff(shard(0.1, 0.36, 0.07, 4).rotateX(Math.PI).translate(0, -1.32, 0))],
        ] as Limb["shapes"] : []),
      ],
    };
  });

  return new Sculpture({
    height: 2.5,
    limbs: [
      {
        motion: floating(0, 0.02),
        shapes: [
          [dusk, crag(1.5, 0.96, 0.8, 701, 18, 7).translate(0, 1.94, -0.18), ...around(9, (angle, index) => crag(0.34, 0.42, 0.34, 710 + index, 10, 4).rotateZ(angle).translate(Math.cos(angle) * 0.42, 1.98 + Math.sin(angle) * 0.42, 0.06)), ...thorns([[[0.32, 2.3, -0.24], [0.3, 1, -0.5], 0.5], [[-0.3, 2.32, -0.22], [-0.35, 1, -0.45], 0.56], [[0.06, 2.3, -0.36], [0.05, 1, -0.7], 0.5], [[0.5, 1.66, 0.14], [0.8, -0.6, 0.4], 0.32], [[-0.5, 1.66, 0.14], [-0.8, -0.6, 0.4], 0.32]])],
          [night, crag(0.92, 0.78, 0.6, 702, 14, 6).translate(0, 1.5, -0.08), crag(0.58, 0.6, 0.44, 703, 12, 5).translate(0, 1.18, -0.02), ...thorns([[[0.2, 1.02, 0.12], [0.35, -1, 0.3], 0.34], [[-0.2, 1.02, 0.12], [-0.35, -1, 0.3], 0.34], [[0, 0.98, 0.16], [0, -1, 0.3], 0.42], [[0, 0.98, -0.16], [0, -1, -0.3], 0.42]])],
          [lines, ...constellation([[-0.26, 1.6, 0.22], [-0.1, 1.42, 0.24], [0.12, 1.5, 0.24], [0.24, 1.32, 0.2], [0.05, 1.16, 0.22]])],
          [orb, ball(0.36, 4).translate(0, 1.98, 0.2)],
          [halo, ring(0.375, 0.022).translate(0, 1.98, 0.26)],
          [figure, ball(0.052, 2).translate(0, 2.06, 0.55), ball(0.075, 2).scale(0.95, 1.3, 0.6).translate(0, 1.93, 0.54)],
        ],
        flames: [
          { at: [0, 2.08, -0.2], width: 1.7, height: 1.6, colors: [0xeefaff, 0xa4b0e4], opacity: 0.85 },
          { at: [0.3, 2.04, -0.24], width: 1.1, height: 1.15, colors: [0xdceeff, 0x929cd8], opacity: 0.6 },
          { at: [-0.32, 2.02, -0.22], width: 1.1, height: 1.2, colors: [0xdceeff, 0x929cd8], opacity: 0.6 },
          { at: [0, 2.1, 0.16], width: 0.86, height: 0.95, colors: [0xf2fbff, 0xb6bcf4], opacity: 0.5 },
        ],
        limbs: arms,
      },
      ...both((side): Limb => {
        const bones: Point[] = [[0, 0.04, 0], [0.08, -0.3, 0.09], [0.1, -0.56, 0.03], [0.1, -0.94, -0.03]];
        return {
          at: [side * 0.19, 1.08, 0], motion: stepping(side > 0 ? 0 : 1, 0.45),
          shapes: [
            [night, ...splinters(mirrored(bones, side), [0.18, 0.16, 0.12, 0.09], 5, 740 + side), crag(0.22, 0.14, 0.36, 750 + side, 10, 4).translate(side * 0.1, -1.0, 0.08), ...thorns([[[side * 0.12, -0.5, 0.14], [side * 0.2, 0.7, 0.8], 0.26]])],
            [lines, ...constellation(mirrored([[0.04, -0.12, 0.17], [0.13, -0.36, 0.2], [0.07, -0.62, 0.13], [0.12, -0.9, 0.08]], side), 0.021)],
          ],
        };
      }),
    ],
  }, scale);
}

type Aspect = "staff" | "spear" | "sword";

/** A huge weapon that hangs in the air by itself */
export const aspect = (weapon: Aspect) => (scale: number): Sculpture => {
  const wood = metal(0x1b2036, { emissive: 0x141a3c, emissiveIntensity: 0.4 });
  const [grip, leaf, violet] = [smooth(0xb9c4d8), glowing(0x2fd6c0, 1.2), starry(0x3b36a4, 0xb0a8ff, { stars: 0.12, shine: 0.9, emissive: 0x2a24a0, emissiveIntensity: 0.7 })];
  /* strands that wind around each other */
  const strand = (start: number, from: number, to: number, reach: number, thickness: number) => tube(Array.from({ length: 9 }, (_, index): Point => {
    const part = index / 8;
    const away = reach * Math.sin(Math.PI * Math.min(1, part * 1.05)) ** 0.7;
    return [Math.cos(start + part * 7) * away, from + (to - from) * part, Math.sin(start + part * 7) * away];
  }), [0.004, thickness, thickness, thickness, 0.004], 5);
  const shapes: Record<Aspect, Limb["shapes"]> = {
    staff: [
      [wood, tube([[0, -1.5, 0], [0.03, -0.5, 0.01], [-0.03, 0.4, 0], [0, 1.1, 0]], [0.02, 0.05, 0.05, 0.045], 8), ...around(4, (angle) => tube([[0.03, 0.92, 0], [0.24, 1.06, 0], [0.24, 1.36, 0], [0.06, 1.56, 0]], [0.05, 0.045, 0.03, 0.004], 5).rotateY(angle))],
      [grip, rod(0.062, 0.062, 0.74, 9).translate(0, -0.14, 0)],
      [leaf, shard(0.2, 0.72, 0.16, 5).translate(0, 1.42, 0), ...around(4, (angle) => shard(0.13, 0.5, 0.05, 4).rotateZ(-0.35).translate(0.34, 1.34, 0).rotateY(angle + 0.7)), shard(0.12, 0.46, 0.09, 4).rotateX(Math.PI).translate(0, -1.56, 0)],
    ],
    spear: [
      [wood, ...[0, 2.1, 4.2].map((start) => strand(start, -1.7, 1.2, 0.13, 0.045))],
      [violet, ...[1, 3.1, 5.2].map((start) => strand(start, -1.4, 1.35, 0.11, 0.05)), plate([[-0.12, 0], [0.12, 0], [0.2, 0.34], [0.09, 0.7], [0, 1.15], [-0.09, 0.7], [-0.2, 0.34]], 0.05).translate(0, 0.98, 0)],
      [leaf, ...[0.6, 2.7, 4.8].map((start) => strand(start, -1.6, 1.5, 0.16, 0.02)), plate([[-0.025, 0.12], [0.025, 0.12], [0.05, 0.5], [0, 1.02], [-0.05, 0.5]], 0.09).translate(0, 0.98, 0)],
    ],
    sword: [
      [wood, rod(0.05, 0.05, 0.6, 8).translate(0, -1.02, 0), ball(0.1, 1).translate(0, -1.36, 0)],
      [violet, plate([[-0.17, 0], [0.17, 0], [0.22, 0.5], [0.17, 1.6], [0.1, 2.2], [0, 2.6], [-0.1, 2.2], [-0.17, 1.6], [-0.22, 0.5]], 0.05).translate(0, -0.66, 0), ...both((side) => tube([[side * 0.06, -0.72, 0], [side * 0.36, -0.7, 0], [side * 0.58, -0.44, 0]], [0.09, 0.07, 0.005], 5))],
      [leaf, ...constellation([[0, -0.5, 0.06], [0.07, -0.1, 0.06], [-0.06, 0.4, 0.06], [0.05, 0.9, 0.06], [-0.02, 1.4, 0.06], [0, 1.76, 0.05]], 0.03), ...constellation([[0, -0.5, -0.06], [-0.07, -0.1, -0.06], [0.06, 0.4, -0.06], [-0.05, 0.9, -0.06], [0, 1.6, -0.06]], 0.03)],
    ],
  };
  return new Sculpture({ height: 3, limbs: [{ at: [0, 1.75, 0], motion: all(turning(0.35), floating(0, 0.08), (part, { strike }) => void (part.rotation.x = 0.18 + strike * 0.9)), shapes: shapes[weapon] }] }, scale);
};

type Being = "piercer" | "bulwark" | "sunderer";

/** Splinters of bright crystal in the shape of a hunched body. Those of a bulwark are blocks, and a sunderer has blades instead of hands. */
export const cosmic = (being: Being) => (scale: number): Sculpture => {
  const isBlock = being === "bulwark";
  const bright = starry(isBlock ? 0x122a66 : 0x1450b0, 0x5cc0ff, { stars: 0.2, shine: 0.75, emissive: isBlock ? 0x0a1c58 : 0x0e40b0, emissiveIntensity: 0.5 }, { contrast: 1.7 });
  const dark = starry(0x101840, 0x4a7cff, { stars: 0.24, shine: 0.6 }, { contrast: 1 });
  const light = glowing(isBlock ? 0xffd820 : 0x6fe8ff, 1.4);
  const ribs = around(9, (angle, index): [Point, Point, number] => [[Math.cos(angle) * 0.24, 1.18 + (index % 3) * 0.17, Math.sin(angle) * 0.18 - 0.04], [Math.cos(angle), 0.45 + (index % 3) * 0.4, Math.sin(angle) - 0.3], 0.44 + (index % 2) * 0.18]);
  return new Sculpture({
    height: 2.1,
    motion: (part, { time }) => void (part.position.y = Math.sin(time * 1.4) * 0.04),
    limbs: [
      {
        shapes: [
          [dark, isBlock ? crag(0.94, 1.02, 0.72, 760, 12, 6).translate(0, 1.2, -0.02) : crag(0.56, 0.86, 0.48, 761, 11, 5).rotateX(0.35).translate(0, 1.26, 0)],
          [bright, ...(isBlock ? around(6, (angle, index) => crag(0.42, 0.5, 0.2, 770 + index, 8, 4).rotateX(-0.3).translate(0, 1.1 + (index % 2) * 0.34, 0.38).rotateY(angle)) : thorns(ribs, 0.36))],
          [light, ...(isBlock ? thorns([[[0.36, 1.6, 0.16], [0.8, 0.8, 0.4], 0.34], [[-0.3, 1.66, 0.2], [-0.6, 0.9, 0.5], 0.4], [[0.44, 1.1, 0.24], [1, 0.1, 0.6], 0.3], [[-0.46, 1.02, 0.2], [-1, -0.1, 0.5], 0.34], [[0.06, 1.3, 0.42], [0.1, 0.3, 1], 0.3], [[0, 1.7, -0.3], [0, 0.8, -0.8], 0.4]], 0.4) : [ball(0.09, 2).translate(0, 1.36, 0.26)])],
        ],
      },
      { at: [0, 1.62, 0.18], motion: nodding(0.3), shapes: [[bright, crag(0.26, 0.3, 0.34, 780, 9, 4).translate(0, 0.04, 0.06), ...thorns([[[0.1, 0.14, -0.02], [0.5, 1, -0.5], 0.44], [[-0.1, 0.14, -0.02], [-0.5, 1, -0.5], 0.44], [[0, 0.18, 0], [0, 1, -0.35], 0.54]])], [light, ...both((side) => ball(0.026, 1).translate(side * 0.07, 0.07, 0.22))]] },
      ...both((side): Limb => {
        const bones: Point[] = [[0, 0, 0], [0.24, -0.24, -0.03], [0.32, -0.62, 0.12]];
        return {
          at: [side * (isBlock ? 0.5 : 0.3), 1.5, 0.02], motion: all(floating(side, 0.03), striking(side, 1.4)),
          shapes: [
            [bright, ...splinters(mirrored(bones, side), isBlock ? [0.2, 0.18, 0.2] : [0.12, 0.1, 0.09], 3, 790 + side), crag(isBlock ? 0.34 : 0.17, isBlock ? 0.34 : 0.2, 0.2, 795 + side, 9, 4).translate(side * 0.32, -0.64, 0.13), ...(being === "sunderer" ? [pointTo(shard(0.16, 1.3, 0.05, 4), [side * 0.2, -1, 0.7]).translate(side * 0.38, -0.98, 0.34)] : [-1, 0, 1].map((finger) => pointTo(shard(0.09, 0.42, 0.07, 4), [side * 0.15 + finger * 0.3, -1, 0.4]).translate(side * 0.32 + finger * 0.07, -0.8, 0.17)))],
            [dark, ...thorns(mirrored([[0.2, -0.16, -0.06], [0.32, -0.44, -0.02]], side).map((at): [Point, Point, number] => [at, [side, 0.7, -0.5], 0.38]))],
          ],
        };
      }),
      ...both((side): Limb => ({ at: [side * (isBlock ? 0.26 : 0.17), 0.86, 0], motion: stepping(side > 0 ? 0 : 1, 0.4), shapes: [[isBlock ? dark : bright, ...splinters(mirrored([[0, 0.02, 0], [0.06, -0.4, 0.08], [0.04, -0.82, -0.02]], side), isBlock ? [0.2, 0.17, 0.15] : [0.14, 0.1, 0.05], 3, 800 + side), pointTo(shard(0.12, 0.34, 0.09, 4), [0, -0.3, 1]).translate(side * 0.04, -0.82, 0.12)]] })),
    ],
  }, scale);
};
