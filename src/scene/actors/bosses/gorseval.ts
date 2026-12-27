/* Gorseval: a body of twisted roots on two long arms, with a shining web on its back, a skull with a wide crest, and spines of vertebrae */
import { BufferGeometry, Float32BufferAttribute } from "three";
import { ball, cone, join, ring, tube } from "../../figure/geometry.ts";
import { createRandom } from "../../arena/random.ts";
import { cracked, glowing, rough, smooth } from "../creature.ts";
import { vein } from "./traced.ts";
import { all, both, nodding, Sculpture, stepping, striking, waving, type Limb, type Moment, type Motion } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];

/** How far the crest reaches at an angle from its middle. It consists of two halves with a gap between them. */
function crestReach(angle: number): number {
  const away = Math.abs(angle);
  return (0.5 + 0.55 * Math.min(1, (away / 0.42) ** 0.8)) * (1 - 0.42 * Math.max(0, (away - 0.9) / 0.9) ** 1.5) * (1 + Math.sin(angle * 17) * 0.025);
}

/** A curved shell with ridges from the forehead to its edge */
function crest(): BufferGeometry {
  const [columns, rows, width] = [44, 12, 1.75];
  const corners: Point[][] = Array.from({ length: columns + 1 }, (_, column) => {
    const angle = (column / columns - 0.5) * 2 * width;
    return Array.from({ length: rows + 1 }, (_, row): Point => {
      const part = row / rows;
      const reach = crestReach(angle) * part;
      const ridge = Math.cos(angle * 15) * 0.028 * part;
      return [Math.sin(angle) * (0.1 + reach * 0.74), Math.cos(angle) * reach + 0.05, 0.2 - Math.sin(part * 1.9) * 0.52 + part ** 3 * 0.2 + ridge - Math.abs(Math.sin(angle)) * 0.14 * part];
    });
  });
  const positions: number[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [a, b, c, d] = [corners[column][row], corners[column + 1][row], corners[column + 1][row + 1], corners[column][row + 1]];
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3)).setAttribute("uv", new Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Bones on a string, thick and thin in turns */
const vertebrae = (count: number, thick: number) => Array.from({ length: count }, (_, index) => (index % 2 ? 0.55 : 1) * thick * (1 - (index / count) ** 2 * 0.8));

/** Short twigs that grow out of an arm or a leg */
function twigs(random: () => number, places: Point[], size: number): BufferGeometry[] {
  return places.map(([x, y, z]) => {
    const [turn, lean] = [random() * Math.PI * 2, 0.4 + random() * 0.5];
    const out = (length: number): Point => [x + Math.cos(turn) * length * lean, y + length * (random() < 0.3 ? -0.8 : 0.8), z + Math.sin(turn) * length * lean];
    return tube([[x, y, z], out(size * 0.55), out(size)], [size * 0.28, size * 0.17, size * 0.02], 5);
  });
}

/** Three strands that wind around each other along a line */
function strands(line: Point[], thick: number[], phase: number): BufferGeometry[] {
  return [0, 1, 2].map((strand) => {
    const points = line.map(([x, y, z], index): Point => {
      const [angle, away] = [phase + strand * 2.1 + index * 1.15, thick[index] * 0.62];
      return [x + Math.cos(angle) * away, y + Math.sin(angle) * away * 0.7, z + Math.sin(angle + 0.8) * away];
    });
    return tube(points, thick.map((radius) => radius * 0.55), 9);
  });
}

/** Ghastly Rampage. While his defiance bar is up, he stamps on the ground. */
const RAMPAGE = 31834;
/** For each leg, in a second */
const STAMPS = 1.5;

/** 1 while he stamps, with a soft start and end */
function rampaging({ pose }: Moment): number {
  const { action } = pose;
  return action?.skill === RAMPAGE ? Math.max(0, Math.min(1, action.progress * 8, (1 - action.progress) * 8)) : 0;
}

/** How high a limb is, from 0 on the ground to 1. It rises slowly and slams down. `phase` says which half of the beat it has. */
function stamp(moment: Moment, phase: number): number {
  const beat = (moment.time * STAMPS + phase) % 1;
  const height = beat < 0.7 ? Math.sin((beat / 0.7) * (Math.PI / 2)) : beat < 0.85 ? 1 - ((beat - 0.7) / 0.15) ** 2 : 0;
  return height * rampaging(moment);
}

/* A leg and the arm across from it go together. */
const stampingLeg = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0 : 0.5);
  part.position.y = height * 0.3;
  part.rotation.x -= height * 0.6;
};
/** Instead of the strike of a skill */
const stampingArm = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0.5 : 0);
  if (rampaging(moment) === 0) return;
  part.rotation.x = -height * 0.75;
  part.rotation.z += side * height * 0.3;
};
/** The body drops a bit each time that a foot lands. */
const shaking: Motion = (part, moment) => {
  const sinceLanding = ((moment.time * STAMPS + 0.15) % 0.5) / 0.5;
  part.position.y = -0.08 * Math.max(0, 1 - sinceLanding * 3) * rampaging(moment);
};

export function gorseval(scale: number): Sculpture {
  const random = createRandom(12);
  const wood = rough(0x262c42, { roughness: 0.5, metalness: 0.3 }, { contrast: 1.15, grain: [0.5, 0.5, 0.5] });
  /* blue light that runs in cracks between the roots, and in the crest */
  const [sap, groove, coil] = [glowing(0x28b8ff, 1.7), glowing(0x1866e8, 1.1), rough(0x8a8672, {}, { contrast: 0.9 })];
  const bone = rough(0xc2ae8a, {}, { contrast: 1.05, grain: [2.2, 0.5, 1] });
  const dark = rough(0x1a1b2a);
  const tongue = smooth(0x6a3058, { roughness: 0.45 });
  const web = cracked(0x1e9cff, 0x0a1226, 2.4);
  web.emissiveIntensity = 2.6;

  const arms = both((side): Limb => {
    const line: Point[] = [[side * -0.1, -0.05, -0.1], [side * 0.46, 0.14, 0.08], [side * 1.0, -0.04, 0.24], [side * 1.28, -0.66, 0.44], [side * 1.46, -1.4, 0.6]];
    const thick = [0.27, 0.23, 0.2, 0.15, 0.1];
    return {
      at: [side * 0.32, 1.62, 0.16], motion: all(striking(side, 0.7), stampingArm(side)),
      shapes: [
        /* a little further out than the strands, so that they can be seen */
        [sap, ...[-0.5, 0.45, 1.5].map((angle, index) => vein(line, thick.map((radius) => radius * 1.12), angle * side, index * 5 + side, 0.022))],
        [
          wood, tube(line, thick.map((radius) => radius * 0.8), 14), ...strands(line, thick, side),
          ...twigs(random, [[side * 0.42, 0.3, 0], [side * 0.76, 0.22, 0.12], [side * 1.08, 0.1, 0.2], [side * 1.26, -0.3, 0.36], [side * 1.38, -0.82, 0.44], [side * 0.66, -0.12, 0.2]], 0.42),
          ...[-0.9, -0.3, 0.3, 0.85].map((turn) => {
            const [x, z] = [Math.sin(turn), Math.cos(turn)];
            return tube([[side * 1.46, -1.34, 0.6], [side * 1.47 + x * 0.17, -1.44, 0.6 + z * 0.19], [side * 1.48 + x * 0.3, -1.52, 0.6 + z * 0.36], [side * 1.48 + x * 0.34, -1.62, 0.6 + z * 0.46]], [0.09, 0.07, 0.05, 0.008], 6);
          }),
        ],
        [coil, tube([[side * 0.7, 0.1, -0.05], [side * 0.95, 0.55, -0.2], [side * 1.3, 0.72, -0.22], [side * 1.55, 0.52, -0.18], [side * 1.48, 0.34, -0.14], [side * 1.34, 0.42, -0.12]], vertebrae(25, 0.06), 6)],
      ],
    };
  });
  const legs = both((side): Limb => {
    const line: Point[] = [[0, 0.08, 0], [side * 0.14, 0.02, -0.12], [side * 0.16, -0.36, -0.2], [side * 0.18, -0.74, 0.02]];
    return {
      at: [side * 0.24, 0.82, -0.4], motion: all(stepping(side > 0 ? 0 : 1, 0.35), stampingLeg(side)),
      shapes: [[sap, ...[-0.4, 0.8].map((angle, index) => vein(line, [0.25, 0.21, 0.14, 0.13], angle * side, index * 3 + side, 0.014))], [
        wood, tube(line, [0.2, 0.17, 0.11, 0.1], 12), ...strands(line, [0.22, 0.18, 0.12, 0.11], side * 2),
        ...[-0.75, -0.25, 0.25, 0.75].map((turn) => tube([[side * 0.18, -0.68, 0], [side * 0.18 + Math.sin(turn) * 0.18, -0.77, Math.cos(turn) * 0.2], [side * 0.18 + Math.sin(turn) * 0.28, -0.8, Math.cos(turn) * 0.38]], [0.1, 0.075, 0.015], 6)),
      ]],
    };
  });
  /* dark at their foot, and bony tails that curl at their end */
  const spines = [[-0.6, 0.75, -0.55], [0.58, 0.9, -0.5], [-0.34, 1.2, -0.75], [0.3, 0.7, -0.95], [-0.9, 0.3, -0.6], [0.92, 0.35, -0.65]].map(([lean, up, back], index): Limb => {
    const curl = Math.sign(lean);
    const end: Point = [lean * 1.3, up, back * 1.2];
    return {
      at: [lean * 0.4, 1.4, -0.24], motion: waving(index % 2 ? "z" : "x", 0.09, 0.8 + index * 0.13, index * 1.3),
      shapes: [
        [wood, tube([[0, -0.1, 0.05], [lean * 0.35, up * 0.3, back * 0.35], [lean * 0.75, up * 0.62, back * 0.75]], [0.1, 0.07, 0.05], 7)],
        [coil, tube([[lean * 0.7, up * 0.56, back * 0.7], [lean, up * 0.88, back], end, [end[0] + curl * 0.24, end[1] - 0.14, end[2]], [end[0] + curl * 0.18, end[1] - 0.34, end[2]], [end[0] + curl * 0.02, end[1] - 0.28, end[2]]], vertebrae(33, 0.075), 7)],
      ],
    };
  });
  const belly = Array.from({ length: 15 }, (_, index) => {
    const [angle, length] = [index * 2.4, 0.24 + random() * 0.3];
    const [x, z] = [Math.cos(angle) * (0.08 + random() * 0.22), -0.1 + Math.sin(angle) * 0.32];
    return tube([[x * 1.5, 1.12, z], [x * 1.2, 0.98, z + 0.05], [x * 0.8, 0.95 - length * 0.6, z - 0.03], [x, 0.94 - length, z + 0.08]], [0.1, 0.085, 0.05, 0.008], 5);
  });
  const back: Point[] = [[0, 0.88, -0.6], [0, 1.18, -0.3], [0, 1.54, 0.08], [0, 1.9, 0.42]];
  return new Sculpture({
    height: 2.85,
    motion: shaking,
    limbs: [
      {
        shapes: [
          [wood, tube(back, [0.2, 0.34, 0.4, 0.22], 14), ...strands(back, [0.26, 0.42, 0.46, 0.26], 0.6), ...belly, ...twigs(random, [[0.3, 1.5, 0], [-0.3, 1.52, -0.05], [0.24, 1.3, -0.45], [-0.26, 1.28, -0.42]], 0.3)],
          [web, ball(0.34, 3).scale(1.15, 0.85, 1.2).translate(0, 1.5, -0.14)],
          [sap, vein(back, [0.27, 0.43, 0.47, 0.27], 2.4, 2, 0.02), vein(back, [0.27, 0.43, 0.47, 0.27], -2.4, 8, 0.02)],
        ],
      },
      ...arms, ...legs, ...spines,
      {
        at: [0, 2.04, 0.52], motion: nodding(0.3), size: 1.12,
        shapes: [
          /* grooves that run from the forehead to the edge of the crest */
          [groove, ...[-1.05, -0.6, -0.24, -0.08, 0.08, 0.24, 0.6, 1.05].map((angle) => tube([0.12, 0.4, 0.68, 0.94].map((part): Point => {
            const reach = crestReach(angle) * part;
            return [Math.sin(angle) * (0.1 + reach * 0.74), Math.cos(angle) * reach + 0.05, 0.228 - Math.sin(part * 1.9) * 0.52 + part ** 3 * 0.2 + Math.cos(angle * 15) * 0.028 * part - Math.abs(Math.sin(angle)) * 0.14 * part];
          }), [0.012, 0.016, 0.011, 0.002], 4))],
          [
            bone, crest(), ball(0.2, 3).scale(0.95, 0.72, 1.15).translate(0, 0.02, 0.24), ball(0.14, 2).scale(1.05, 0.62, 1).translate(0, -0.08, 0.38),
            ...both((side) => tube([[side * 0.12, 0.06, 0.2], [side * 0.22, -0.02, 0.22], [side * 0.16, -0.12, 0.36]], [0.06, 0.05, 0.03], 6)),
            ...[-0.13, -0.09, -0.045, 0, 0.045, 0.09, 0.13].map((x) => cone(0.018, 0.12, 5).rotateX(Math.PI).translate(x, -0.18, 0.47 - x * x * 7)),
          ],
          [
            dark, ball(0.15, 2).scale(1, 0.6, 1.2).translate(0, -0.17, 0.2), tube([[-0.13, -0.2, 0.18], [0, -0.27, 0.42], [0.13, -0.2, 0.18]], [0.05, 0.045, 0.05], 6),
            ...both((side) => ball(0.04, 1).scale(1.3, 0.7, 0.6).translate(side * 0.13, 0.03, 0.39)),
            /* holes in the crest */
            ...both((side) => join(...[[0.3, 0.55], [0.42, 0.72], [0.62, 0.6], [0.78, 0.72], [0.95, 0.55]].map(([angle, reach]) => ball(0.034, 1).scale(0.6, 1.5, 0.8).rotateZ(-angle * side).translate(Math.sin(angle) * (0.1 + reach * 0.72) * side, Math.cos(angle) * reach + 0.05, -0.26 - Math.sin(angle) * 0.05)))),
          ],
          [tongue, ...[[-0.09, 0.34, 0.24], [-0.04, 0.5, 0.34], [0.03, 0.62, 0.38], [0.08, 0.4, 0.3], [0.11, 0.28, 0.22]].map(([x, length, z]) => tube([[x * 0.7, -0.14, z - 0.05], [x, -0.14 - length * 0.4, z + 0.09], [x * 1.4, -0.14 - length, z + 0.02]], [0.045, 0.05, 0.006], 6))],
        ],
      },
      { shapes: [[web, ring(0.3, 0.02).rotateX(Math.PI / 2).translate(0, 1.42, -0.14)]] },
      /* the blue fire that surrounds him */
      { shapes: [], flames: ([
        /* a tall wall of it behind his back and along both arms, which reaches down to the ground */
        [-0.55, 1.5, -0.75, 1.35], [0.55, 1.5, -0.75, 1.35], [-1.2, 1.35, -0.45, 1.25], [1.2, 1.35, -0.45, 1.25],
        [-1.75, 0.8, -0.05, 1.1], [1.75, 0.8, -0.05, 1.1], [-1.95, 0.05, 0.2, 0.95], [1.95, 0.05, 0.2, 0.95], [0, 1.7, -0.85, 1.3],
      ] as const).map(([x, y, z, size], index) => ({ at: [x, y, z] as Point, width: size, height: size * 1.25, colors: [0x28b4ff, 0x0838d0] as [number, number], opacity: 0.75, speed: 0.55 + (index % 5) * 0.09 })) },
    ],
  }, scale);
}
