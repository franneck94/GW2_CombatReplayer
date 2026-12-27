/* Cairn: pieces of black and crimson crystal that hang in the air, with a horned hood over a small face and long spikes like red glass */
import type { BufferGeometry } from "three";
import { boulder, crag, plate, shard, tube } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { all, both, floating, nodding, Sculpture, striking, type Limb } from "../sculpture.ts";
import { mirrored, type Point } from "./bones.ts";

interface Pieces {
  rock: BufferGeometry[];
  glass: BufferGeometry[];
}

/** It grows out of the rock and gets red to its end. */
function spike(points: [Point, Point, Point], radius: number): Pieces {
  const [from, middle, to] = points;
  const between = middle.map((value, axis) => (value + to[axis]) / 2 + (value - from[axis]) * 0.12) as Point;
  return { rock: [tube([from, middle], [radius, radius * 0.8], 6)], glass: [tube([middle, between, to], [radius * 0.82, radius * 0.5, 0.006], 6)] };
}

/** A long piece that gets thinner to its lower end, with a red edge */
function splinter(width: number, height: number, depth: number, seed: number, lean = 0, at: Point = [0, 0, 0]): Pieces {
  const place = <T extends BufferGeometry>(geometry: T) => geometry.rotateZ(lean).translate(...at);
  return {
    rock: [place(crag(width, height * 0.8, depth, seed, 11).translate(0, height * 0.08, 0)), place(shard(width * 0.62, height, depth * 0.62).rotateZ(Math.PI))],
    glass: [place(shard(width * 0.34, height * 0.5, depth * 0.34).rotateZ(Math.PI).translate(0, -height * 0.33, 0)), place(shard(width * 0.3, height * 0.42, depth * 0.3).translate(width * 0.18, height * 0.34, 0))],
  };
}

export function cairn(scale: number): Sculpture {
  const rock = rough(0x380a14, { metalness: 0.55, roughness: 0.25 }, { contrast: 1.3, depth: 1.1 });
  /* the light that lies on its faces like on wet glass */
  const sheen = rough(0x767a92, { metalness: 0.6, roughness: 0.22 }, { contrast: 1.2 });
  const glass = rough(0xb0062e, { roughness: 0.18, metalness: 0.2, emissive: 0xc00430, emissiveIntensity: 0.45 }, { contrast: 1 });
  const [mask, eyes] = [rough(0x14080c, { roughness: 0.5 }), glowing(0xff9a20, 2.6)];
  const cluster = (...pieces: Pieces[]): Limb["shapes"] => [[rock, ...pieces.flatMap((piece) => piece.rock)], [glass, ...pieces.flatMap((piece) => piece.glass)]];
  const spikes = (list: [Point, Point, Point, number][]) => list.map(([from, middle, to, radius]) => spike([from, middle, to], radius));

  const arms = both((side): Limb => ({
    at: [side * 0.76, 2.16, 0], motion: striking(side, 1.1), shapes: [],
    limbs: [
      { motion: floating(side), shapes: cluster(splinter(0.36, 0.95, 0.34, 21 + side, side * 0.14, [side * 0.06, -0.12, 0]), ...spikes([[[side * 0.08, 0.2, 0], [side * 0.18, 0.46, -0.04], [side * 0.1, 0.78, -0.08], 0.12], [[side * 0.1, 0.1, 0.06], [side * 0.32, 0.26, 0.04], [side * 0.42, 0.52, 0], 0.09]])) },
      { at: [side * 0.24, -0.78, 0.1], motion: floating(side + 1), shapes: cluster(splinter(0.27, 0.62, 0.26, 25 + side, side * 0.35), ...spikes([[[side * 0.06, 0.02, 0], [side * 0.2, 0.12, -0.04], [side * 0.26, 0.32, -0.06], 0.07]])) },
      /* a hand with long claws */
      { at: [side * 0.42, -1.36, 0.24], motion: floating(side + 2), shapes: cluster({ rock: [crag(0.44, 0.4, 0.34, 31 + side, 10)], glass: [] }, ...spikes([-0.15, -0.03, 0.09, 0.19].map((x, index): [Point, Point, Point, number] => [[x, -0.1, 0.04], [x * 1.25, -0.34 + index * 0.02, 0.12], [x * 0.9, -0.56 + index * 0.03, 0.02], 0.065])), ...spikes([[[-side * 0.16, 0.02, 0.06], [-side * 0.3, -0.12, 0.12], [-side * 0.24, -0.3, 0.14], 0.06], [[side * 0.06, 0.1, -0.04], [side * 0.14, 0.32, -0.08], [side * 0.08, 0.52, -0.1], 0.08]])) },
    ],
  }));

  const horns = both((side) => spikes([
    [mirrored([[0.42, 2.35, -0.1]], side)[0], [side * 0.72, 2.66, -0.16], [side * 0.7, 3.2, -0.2], 0.17],
    [mirrored([[0.5, 2.2, 0.08]], side)[0], [side * 0.82, 2.36, 0.12], [side * 1.02, 2.68, 0.08], 0.13],
    [mirrored([[0.22, 2.5, -0.2]], side)[0], [side * 0.4, 2.86, -0.3], [side * 0.34, 3.24, -0.36], 0.13],
  ])).flat();

  return new Sculpture({
    height: 3,
    limbs: [
      { motion: floating(0, 0.05), shapes: cluster(
        { rock: [crag(1.24, 1.05, 0.86, 7, 16, 8).translate(0, 2.08, 0), crag(0.86, 0.9, 0.62, 12, 12).translate(0, 1.6, 0.02), shard(0.46, 0.95, 0.42).rotateZ(Math.PI).translate(0, 1.2, 0), ...both((side) => crag(0.5, 0.72, 0.5, 14 + side, 10).rotateZ(-side * 0.5).translate(side * 0.42, 2.24, 0.06))], glass: [shard(0.2, 0.42, 0.2).rotateZ(Math.PI).translate(0, 0.92, 0)] },
        ...horns,
        ...spikes([[[-0.1, 1.62, 0.3], [-0.14, 1.4, 0.44], [-0.1, 1.16, 0.4], 0.08], [[0.2, 1.74, 0.3], [0.24, 1.52, 0.46], [0.18, 1.3, 0.44], 0.07]]),
        /* one great spike over its left shoulder, much longer than the others */
        ...spikes([[[0.55, 2.4, -0.05], [1.0, 2.85, -0.1], [1.45, 3.3, -0.05], 0.2], [[0.72, 2.2, 0.05], [1.12, 2.4, 0.1], [1.42, 2.72, 0.12], 0.13]]),
        /* jagged crystal over its chest */
        ...spikes([[[-0.4, 2.3, 0.3], [-0.52, 2.42, 0.5], [-0.66, 2.6, 0.54], 0.11], [[0.36, 2.0, 0.34], [0.56, 2.0, 0.52], [0.76, 2.14, 0.54], 0.1], [[-0.32, 1.86, 0.34], [-0.48, 1.76, 0.52], [-0.68, 1.8, 0.56], 0.09]]),
      ), limbs: arms },
      /* two uneven legs that do not reach the ground */
      { at: [-0.24, 0.92, 0], motion: floating(2, 0.05), shapes: cluster(splinter(0.36, 0.72, 0.32, 41, -0.12), ...spikes([[[-0.08, 0.1, 0], [-0.24, 0.24, 0], [-0.26, 0.46, -0.02], 0.08]])) },
      { at: [0.26, 0.94, 0], motion: floating(3.1, 0.05), shapes: cluster(splinter(0.36, 0.78, 0.32, 43, 0.1), ...spikes([[[0.08, 0.14, 0], [0.18, 0.34, 0], [0.12, 0.56, -0.02], 0.08]])) },
      { at: [-0.02, 0.46, 0.02], motion: floating(4.4, 0.06), shapes: cluster(splinter(0.24, 0.34, 0.22, 45, 0.5), splinter(0.15, 0.34, 0.14, 46, 0.1, [0.26, 0.02, 0])) },
      { at: [0.06, 0.14, 0], motion: floating(5.2, 0.05), shapes: cluster(splinter(0.2, 0.56, 0.18, 47, -0.12)) },
      { at: [0, 2.42, 0.4], motion: all(floating(0.2, 0.03), nodding(0.2)), shapes: [
        /* the hood ends in a horn that bends to the front */
        ...cluster({ rock: [crag(0.62, 0.62, 0.56, 51, 12).translate(0, 0.08, -0.14)], glass: [] }, ...spikes([[[0, 0.3, -0.16], [0.02, 0.62, -0.14], [0.2, 0.84, 0.06], 0.18], [[-0.18, 0.2, 0.04], [-0.32, 0.38, 0.06], [-0.34, 0.6, 0.02], 0.08], [[0.2, 0.2, 0.04], [0.34, 0.36, 0.06], [0.38, 0.54, 0.02], 0.08]])),
        [sheen, crag(0.4, 0.3, 0.34, 57, 9).translate(0.08, 0.34, -0.06), crag(0.2, 0.16, 0.18, 58, 8).translate(-0.18, 0.26, 0.04)],
        [mask, plate([[-0.17, 0.16], [0, 0.07], [0.17, 0.16], [0.13, -0.08], [0, -0.32], [-0.13, -0.08]], 0.05).translate(0, 0, 0.16), boulder(0.22, 0.34, 0.12, 5, 0.14).translate(0, -0.04, 0.12)],
        [eyes, ...both((side) => [plate([[side * 0.02, 0], [side * 0.1, 0.045], [side * 0.105, 0.012], [side * 0.05, -0.02]], 0.02).translate(0, 0.01, 0.2), plate([[side * 0.03, -0.03], [side * 0.075, -0.012], [side * 0.07, -0.032], [side * 0.04, -0.05]], 0.02).translate(0, -0.015, 0.2), plate([[side * 0.02, -0.07], [side * 0.055, -0.052], [side * 0.05, -0.075], [side * 0.026, -0.095]], 0.02).translate(0, -0.015, 0.2)]).flat()],
      ] },
    ],
  }, scale);
}
