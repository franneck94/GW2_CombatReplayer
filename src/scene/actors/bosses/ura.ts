/* Ura: a titan of round stones like those around hot springs. The springs themselves are on its back and on one shoulder. */
import { BufferGeometry, Float32BufferAttribute } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, boulder, cone, mirror, shard, tinted, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { burning, glowing, painted, rough, smooth } from "../creature.ts";
import { both, crawling, floating, nodding, Sculpture, type Limb, type Motion } from "../sculpture.ts";
import { curved, mirrored, pointTo, stones, type Point } from "./bones.ts";

/** From the middle of the water to its edge */
const WATER: [part: number, color: number][] = [[0, 0x0a2468], [0.32, 0x0d4a86], [0.52, 0x0d7f78], [0.7, 0x3a9e52], [0.85, 0x9dbd55], [1, 0xe9d592]];
const EDGE_POINTS = 14;

/** The outline of a spring is never quite round. */
const waveAt = (angle: number, seed: number) => 1 + Math.sin(angle * 3 + seed) * 0.1 + Math.sin(angle * 5 + seed * 2.3) * 0.05;

/** Like an egg, without the flat sides of other stones */
export const pebble = (width: number, height: number, depth: number, seed: number) => boulder(width, height, depth, seed, 0.17, 5, 0.06);

/** A crater full of hot water that opens to a direction, with a thick edge */
export function spring(radius: number, at: Point, opensTo: Point, seed: number): { water: BufferGeometry; edge: BufferGeometry; wall: BufferGeometry } {
  const waved = (geometry: BufferGeometry) => {
    const { position } = geometry.attributes;
    for (let index = 0; index < position.count; index++) {
      const wave = waveAt(Math.atan2(position.getZ(index), position.getX(index)), seed);
      position.setXYZ(index, position.getX(index) * wave * radius, position.getY(index) * radius, position.getZ(index) * wave * radius);
    }
    return geometry;
  };
  const water = waved(tinted(turned([[0, -0.34], [0.3, -0.3], [0.52, -0.21], [0.7, -0.12], [0.86, -0.04], [1, 0.04]], 30), (x, _, z) => [Math.hypot(x, z), WATER]));
  const wall = waved(turned([[1.3, -1.1], [1.34, -0.7], [1.24, -0.3], [1.08, 0]], 22));
  const outline = Array.from({ length: EDGE_POINTS + 1 }, (_, index): Point => {
    const angle = (index / EDGE_POINTS) * Math.PI * 2;
    const reach = waveAt(angle, seed) * radius * 1.06;
    return [Math.cos(angle) * reach, 0, Math.sin(angle) * reach];
  });
  const edge = tube(outline, outline.map((_, index) => radius * (0.15 + 0.035 * Math.sin((index / EDGE_POINTS) * Math.PI * 6 + seed))), 9);
  const place = (geometry: BufferGeometry) => pointTo(geometry, opensTo).translate(...at);
  return { water: place(water), edge: place(edge), wall: place(wall) };
}

/** Fingers like strings of beads, with a pointed one at the end */
function claw(hand: Point, fingers: Point[], thickness: number, seed: number): BufferGeometry[] {
  return fingers.flatMap(([x, y, z], index) => {
    const [startX, startY, startZ] = hand;
    const end: Point = [startX + x, startY + y, startZ + z];
    const middle: Point = [startX + x * 0.62, startY + y * 0.12 + 0.1, startZ + z * 0.62];
    return [
      ...stones([hand, middle, end], [thickness, thickness * 0.85, thickness * 0.5], 5, seed + index * 9, 1.25, 0.16, 0.08),
      pointTo(cone(thickness * 0.5, thickness * 2.6, 7), [x * 0.3, -1, z * 0.3]).translate(end[0], end[1] - thickness * 0.7, end[2]),
    ];
  });
}

/** Steam Prison, which puts the rings around players. Both hands are raised high for it. */
const STEAM_PRISON = 74932;

/** From 0 to 1 while the hands go up, and back at the end */
function raised({ action }: ActorPose): number {
  if (action?.skill !== STEAM_PRISON) return 0;
  const part = Math.max(0, Math.min(1, action.progress / 0.2, (1 - action.progress) / 0.12));
  return part * part * (3 - 2 * part);
}

/** An arm stands on its claw. It is lifted for a strike, and for each step. */
const leaning = (side: 1 | -1): Motion => (part, { time, stride, strike, pose }) => {
  const step = Math.max(0, Math.sin((stride + (side > 0 ? 1 : 0)) * Math.PI)) * 0.3;
  const up = raised(pose);
  /* while the hands are up, they do not strike */
  const hit = pose.action?.skill === STEAM_PRISON ? 0 : strike;
  part.rotation.x = -step - hit * (side > 0 ? 0.5 : 1) - up * 2.4;
  part.rotation.z = side * (hit * 0.14 + up * 0.25 + Math.sin(time * 1.1 + side) * 0.012);
};

export function ura(scale: number): Sculpture {
  const [skin, brown, pale, wet] = [rough(0xb58460, { roughness: 0.8 }), rough(0x8f6348, { roughness: 0.85 }), rough(0xe2c594, { roughness: 0.75 }), painted({ roughness: 0.32 }, { depth: 1.6 })];
  const [sulfur, eyes] = [smooth(0xd9a514, { emissive: 0xd99a10, emissiveIntensity: 0.35, roughness: 0.4 }), glowing(0xffa626, 1.5)];
  const core = glowing(0x59c4ff, 1.1);

  const back = spring(0.56, [0, 2.6, 0.36], [0, 0.7, 0.72], 1);
  const shoulder = spring(0.48, [1.33, 2.42, 0.56], [0.24, 0.72, 0.65], 4);
  const small = ([[[0.52, 1.86, 0.52], [0.5, 0.3, 0.8], 0.15], [[-0.5, 1.82, 0.56], [-0.4, 0.3, 0.8], 0.17], [[-0.62, 2.5, -0.1], [-0.8, 0.5, 0.2], 0.16], [[0.66, 2.46, -0.16], [0.8, 0.5, 0], 0.14], [[0.3, 2.86, -0.3], [0.3, 0.9, 0], 0.13]] as [Point, Point, number][])
    .map(([at, opensTo, radius], index) => spring(radius, at, opensTo, 6 + index));
  /* rows of stones like eggs, up to the pointed top of the back */
  const hump = [[5, 0.84, 1.05, 0.64, 1.25], [6, 0.8, 1.55, 0.62, 1.15], [5, 0.66, 2.05, 0.58, 0.95], [3, 0.42, 2.5, 0.5, 0.6]].flatMap(([count, reach, height, size, width], row) =>
    Array.from({ length: count }, (_, index) => {
      const angle = Math.PI * (1 + ((index + 0.5) / count - 0.5) * width) + (row % 2) * 0.15;
      return pebble(size, size * 1.35, size * 0.9, 400 + row * 10 + index).translate(Math.sin(angle) * reach, height, Math.cos(angle) * reach * 0.92 - 0.18);
    }));

  const arm = (side: 1 | -1): Limb => {
    const [hand, elbow]: Point[] = side > 0 ? [[0.42, -1.42, 0.62], [0.34, -0.72, 0.3]] : [[-0.5, -1.32, 0.78], [-0.42, -0.62, 0.32]];
    const fingers: Point[] = side > 0 ? [[0.3, -0.3, 0.42], [-0.02, -0.3, 0.52], [-0.3, -0.3, 0.3]] : [[-0.42, -0.4, 0.36], [-0.12, -0.4, 0.62], [0.2, -0.4, 0.56], [0.36, -0.4, 0.16]];
    return {
      at: [side * 0.86, 1.86, 0.02], motion: leaning(side),
      shapes: [
        [skin, pebble(1.12, 1.24, 1.08, 420 + side).translate(side * 0.24, -0.06, 0.02), ...(side > 0 ? [shoulder.wall.translate(-0.86, -1.86, -0.02)] : []), ...stones([[side * 0.28, -0.3, 0.1], elbow, hand], [0.36, 0.34, 0.26], 3, 430 + side, 1.55, 0.17, 0.08), ...claw(hand, fingers, side > 0 ? 0.12 : 0.15, 440 + side * 20)],
        ...(side > 0
          ? [[pale, shoulder.edge.translate(-0.86, -1.86, -0.02)], [wet, shoulder.water.translate(-0.86, -1.86, -0.02)]] as Limb["shapes"]
          : [[pale, ...([[-0.62, 0.5, 0.12, 0.8], [-0.36, 0.72, -0.12, 0.95], [-0.74, 0.22, -0.2, 0.72], [-0.12, 0.72, 0.26, 0.7], [-0.52, 0.34, 0.44, 0.62], [-0.3, 0.56, -0.46, 0.66], [-0.82, 0.02, 0.22, 0.5]] as [number, number, number, number][])
              .map(([x, y, z, length]) => pointTo(curved([[0, -0.2, 0], [0, length * 0.3, 0.02], [0.03, length * 0.62, 0.05], [0.09, length, 0.05]], 0.15), [x - 0.1, y + 0.25, z]).translate(-0.24 + x * 0.62, y * 0.62, z * 0.7))]] as Limb["shapes"]),
        [sulfur, ...[0, 1, 2].map((index) => pointTo(shard(0.16, 0.42, 0.1, 4), [side * (index - 1), 0.4, 1]).translate(side * (0.12 + index * 0.16), -0.5 - index * 0.22, 0.42))],
      ],
    };
  };

  return new Sculpture({
    height: 3.1,
    limbs: [
      /* like egg-shaped pillars, with a row of stones up to the body */
      ...both((side): Limb => ({
        at: [side * 0.5, 1.3, -0.6], motion: crawling(side > 0 ? 0 : Math.PI, side),
        shapes: [
          [skin, pebble(0.72, 1.35, 0.76, 450 + side).translate(side * 0.95, -0.62, -0.5), pointTo(cone(0.24, 0.5, 9), [-side * 0.1, -1, 0]).translate(side * 0.93, -1.14, -0.5)],
          [brown, ...stones(mirrored([[0, 0, 0], [0.4, 0.22, -0.2], [0.86, 0.06, -0.44]], side), [0.36, 0.3, 0.3], 4, 452 + side, 1.4, 0.17, 0.06)],
        ],
      })),
      {
        motion: floating(0, 0.025),
        shapes: [
          [skin, pebble(1.5, 1.35, 1.35, 401).translate(0, 1, -0.2), pebble(1.42, 1.4, 1.3, 402).translate(0, 1.85, -0.2), back.wall, ...small.map(({ wall }) => wall)],
          [brown, ...hump],
          [pale, back.edge, ...small.map(({ edge }) => edge)],
          [wet, back.water, ...small.map(({ water }) => water)],
          [sulfur, ...([[0.62, 1.42, 0.55], [-0.62, 1.4, 0.55], [0.42, 1.05, 0.62], [-0.4, 1, 0.64], [0.72, 2.2, 0.2], [-0.7, 2.24, 0.24]] as Point[]).map((at, index) => pointTo(shard(0.2, 0.5, 0.12, 4), [at[0], 0.3, 0.8]).rotateY(index).translate(...at))],
        ],
        limbs: [
          arm(1), arm(-1),
          { at: [0, 0.8, 0.4], motion: floating(1, 0.03), shapes: [[core, ball(0.17, 3).scale(1.3, 0.8, 0.8)]] },
          {
            at: [0, 1.4, 0.62], motion: nodding(0.35),
            shapes: [
              [skin, boulder(0.66, 0.5, 0.62, 460, 0.18).translate(0, 0, 0.08), ...both((side) => boulder(0.3, 0.28, 0.32, 462 + side, 0.18, 3).translate(side * 0.28, 0, 0.18))],
              /* a crown of thorns, the beak, and the jaws next to it */
              [pale, ...[-2, -1, 0, 1, 2].map((index) => pointTo(cone(0.12 - Math.abs(index) * 0.012, 0.52 - Math.abs(index) * 0.06, 6), [index * 0.42, 1, 0.55]).translate(index * 0.15, 0.32 - Math.abs(index) * 0.05, 0.24)),
                pointTo(cone(0.17, 0.62, 6).scale(1, 1, 0.75), [0, -0.75, 0.75]).translate(0, -0.18, 0.52),
                ...both((side) => { const jaw = curved([[0.2, -0.08, 0.3], [0.34, -0.2, 0.5], [0.3, -0.36, 0.62], [0.12, -0.5, 0.66]], 0.09); return side > 0 ? jaw : mirror(jaw); }),
                ...both((side) => pointTo(cone(0.09, 0.4, 6), [side, 0.2, 0.3]).translate(side * 0.44, 0.02, 0.26))],
              [eyes, ...both((side) => ball(0.055, 2).scale(1.3, 0.8, 0.8).translate(side * 0.17, 0.08, 0.43))],
            ],
          },
        ],
      },
    ],
  }, scale);
}

/** Along the length of a bloodstone shard: the place, and half of its height and depth there, in meters */
const CRYSTAL: [x: number, height: number, depth: number][] = [[-1.2, 0, 0], [-0.98, 0.25, 0.2], [-0.45, 0.4, 0.31], [0.4, 0.37, 0.29], [0.92, 0.25, 0.2], [1.22, 0, 0]];
const SIDES = 6;

/** The corners around each of those places, a bit uneven like a broken stone. At the tips they are all the same. */
function crystalCorners(): Point[][] {
  const random = createRandom(38);
  return CRYSTAL.map(([x, height, depth]) => Array.from({ length: SIDES }, (_, side): Point => {
    const angle = (side / SIDES) * Math.PI * 2;
    const [shift, reach] = [(random() - 0.5) * 0.22, 0.88 + random() * 0.24];
    return height === 0 ? [x, 0, 0] : [x + shift, Math.cos(angle) * height * reach, Math.sin(angle) * depth * reach];
  }));
}

/** Flat faces between the corners */
function facets(corners: Point[][]): BufferGeometry {
  const positions: number[] = [];
  const triangle = (...points: Point[]) => {
    if (new Set(points.map(String)).size === 3) positions.push(...points.flat());
  };
  for (let ring = 0; ring + 1 < corners.length; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const next = (side + 1) % SIDES;
      const [a, b, c, d] = [corners[ring][side], corners[ring][next], corners[ring + 1][next], corners[ring + 1][side]];
      triangle(a, b, c);
      triangle(a, c, d);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A line along each edge of the faces */
function edgesOf(corners: Point[][]): BufferGeometry[] {
  const line = (from: Point, to: Point) => tube([from, to], [0.005, 0.005], 4);
  return corners.slice(1).flatMap((ring, index) => ring.flatMap((corner, side) => [
    line(corners[index][side], corner),
    ...(index + 2 < corners.length ? [line(corner, ring[(side + 1) % SIDES])] : []),
  ]));
}

/** Thin red threads that arc over the crystal */
const threadsOf = (count: number, first: number): BufferGeometry[] =>
  Array.from({ length: count }, (_, index) => {
    const x = -0.75 + (first + index) * 0.36;
    return tube([[x - 0.34, -0.3, 0.36], [x - 0.08, 0.46, 0.42], [x + 0.18, 0.66, -0.04], [x + 0.46, 0.22, -0.5]], [0.002, 0.008, 0.006, 0.001], 5).rotateX(((index % 3) - 1) * 0.45);
  });
const swaying = (speed: number): Motion => (part, { time }) => {
  part.rotation.x = Math.sin(time * speed) * 0.3;
};

/** A bloodstone shard at Ura: a long crystal of red magic that lies on the ground where it was dropped, after the picture of the wiki */
export function bloodstoneShard(scale: number): Sculpture {
  const shell = smooth(0xe01828, { opacity: 0.36, emissive: 0xa0000c, emissiveIntensity: 0.55, roughness: 0.2, depthWrite: false });
  const core = burning(0xd00200, 0x580006, 0.8, 0.6);
  const [edges, streak, thread] = [glowing(0xff2c40, 1.1), glowing(0xff1c10, 1.5), glowing(0xf00018, 1.5)];
  const corners = crystalCorners();
  return new Sculpture({
    height: 0.95,
    limbs: [{
      /* its lower faces are on the ground */
      at: [0, 0.37, 0],
      shapes: [
        [core, facets(corners).scale(0.84, 0.66, 0.66)],
        [streak, tube([[-0.82, -0.06, 0.05], [-0.1, -0.12, -0.03], [0.82, -0.05, 0.02]], [0.012, 0.07, 0.012], 6)],
        [shell, facets(corners)],
        [edges, ...edgesOf(corners)],
      ],
      limbs: [
        { motion: swaying(1.3), shapes: [[thread, ...threadsOf(3, 0)]] },
        { motion: swaying(-0.9), shapes: [[thread, ...threadsOf(2, 3)]] },
      ],
    }],
  }, scale);
}
