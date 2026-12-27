/*
 * Ura: a titan of crusted round stones like those around hot springs. The springs themselves are on her back and on her left arm.
 * The places are traced from docs/bosses/real_pics/ura.png and are given in its pixels, the depth in meters at the scale 1.
 * The left side of the picture is the right side of Ura.
 */
import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, boulder, cone, ring, shard, tinted, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { burning, glowing, painted, rough, smooth } from "../creature.ts";
import { both, crawling, floating, nodding, Sculpture, type Motion } from "../sculpture.ts";
import { pointTo, stones, type Point } from "./bones.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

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

/** Of the picture in one meter */
const PIXELS = 230;
const at = picture(PIXELS, 560, 830);

/** The crust of the stones, from their dark undersides to the yellow sulfur on top */
const CRUST: [part: number, color: number][] = [[0, 0x4e3324], [0.28, 0x8a5434], [0.5, 0xbd7a3c], [0.72, 0xcf9d4a], [0.88, 0xb9b45a], [1, 0xd9cd8e]];

type Surface = "crust" | "pale" | "horn" | "water" | "lava" | "hot" | "eyes" | "dark";

/** Colors a stone by the height in the body, a bit patchy */
const crusted = (geometry: BufferGeometry, shift = 0) =>
  tinted(geometry, (x, y, z) => [Math.max(0, Math.min(1, y / 3 + Math.sin(x * 7.3 + z * 5.1) * 0.09 + Math.sin(z * 11 - x * 4 + y * 6) * 0.07 + shift)), CRUST]);

/** A round stone at a place, its width and height in pixels of the picture, with the pale rings of barnacles on its front and top */
function knob(place: Point, width: number, height: number, seed: number, bumps = 12, shift = 0): Pieces<Surface> {
  const random = createRandom(seed);
  const [w, h] = [width / PIXELS, height / PIXELS];
  const d = w * 0.9;
  const crusts = Array.from({ length: bumps }, () => {
    const [around, up] = [(random() - 0.5) * Math.PI * 1.5, random() * 1.5 - 0.45];
    const out = new Vector3(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up));
    const size = 0.022 + random() * 0.04;
    const spot: Point = [place[0] + out.x * w * 0.49, place[1] + out.y * h * 0.49, place[2] + out.z * d * 0.49];
    const normal = new Vector3(out.x / w, out.y / h, out.z / d).normalize().toArray() as Point;
    return pointTo(ring(size, size * 0.32).rotateX(Math.PI / 2), normal).translate(...spot);
  });
  return { crust: [crusted(pebble(w, h, d, seed).translate(...place), shift)], pale: crusts };
}

/** A crater of hot water on a stone */
function crater(pixels: number, place: Point, opensTo: Point, seed: number): Pieces<Surface> {
  const { water, edge, wall } = spring(pixels / PIXELS, place, opensTo, seed);
  return { water: [water], pale: [edge], crust: [crusted(wall, 0.08)] };
}

/** A pointed spike of horn, from a place of the picture to another */
function spike(from: Point, to: Point, width: number): BufferGeometry {
  const along = new Vector3(...to).sub(new Vector3(...from));
  return pointTo(cone(width / PIXELS, along.length(), 6).translate(0, along.length() / 2, 0), along.normalize().toArray() as Point).translate(...from);
}

/** Stones in a row, with glowing lava where they meet */
function chainOf(points: Point[], sizes: number[], seed: number): Pieces<Surface> {
  const links = sizes.map((size, index): Pieces<Surface> => {
    const [start, end] = [new Vector3(...points[index]), new Vector3(...points[index + 1])];
    const middle = start.clone().lerp(end, 0.5).toArray() as Point;
    return collect(knob(middle, size, size * 1.08, seed + index, 5, -0.05), { lava: [ball((size / PIXELS) * 0.28, 1).translate(...points[index + 1])] });
  });
  return collect(...links);
}

export function ura(scale: number): Sculpture {
  const surfaces = {
    crust: painted({ roughness: 0.8 }, { depth: 1.5 }),
    pale: rough(0xdcc7a0, { roughness: 0.75 }, { depth: 1.2 }),
    horn: rough(0x9a7256, { roughness: 0.6 }, { depth: 1.3 }),
    water: painted({ roughness: 0.3 }, { depth: 1.6 }),
    lava: rough(0xff8a0c, { emissive: 0xf05800, emissiveIntensity: 0.9, roughness: 0.4 }, { contrast: 1.4 }),
    hot: glowing(0xffc222, 1.1),
    eyes: glowing(0xff7a12, 1.3),
    dark: rough(0x3c261c, { roughness: 0.7 }),
  };
  const limb = jointed<Surface>(surfaces);
  const horns = (list: [fromX: number, fromY: number, toX: number, toY: number, width: number, z: number, toZ: number][]) =>
    list.map(([fromX, fromY, toX, toY, width, z, toZ]) => spike(at(fromX, fromY, z), at(toX, toY, toZ), width));

  /* stubby legs, two in front and two behind */
  const legs = both((side) => {
    const front = side > 0 ? { hip: at(720, 600, 0.3), foot: at(830, 760, 0.62) } : { hip: at(440, 590, 0.3), foot: at(345, 765, 0.66) };
    const back = { hip: at(560 + side * 110, 560, -0.5), foot: at(560 + side * 270, 760, -0.75) };
    return [front, back].map(({ hip, foot }, index) => limb(hip, crawling((side > 0 ? 0 : Math.PI) + index * Math.PI, side), collect(
      chainOf([hip, at(560 + (foot[0] * PIXELS) * 0.82, 670, foot[2] * 0.9), foot], [130, 150], 500 + index * 10 + side),
      knob([foot[0], 0.24, foot[2] + 0.04], 165, 115, 505 + index * 10 + side, 7, -0.12),
      { horn: [0, 1, 2].map((toe) => pointTo(cone(0.09, 0.26, 5), [(toe - 1) * 0.5, -0.45, 1]).translate(foot[0] + (toe - 1) * 0.17, 0.11, foot[2] + 0.36)) },
    )));
  }).flat();

  /* the arm on her left carries a large spring */
  const loaded = limb(at(740, 450, 0.1), leaning(1), collect(
    chainOf([at(740, 450, 0.1), at(855, 560, 0.35), at(880, 665, 0.75)], [150, 140], 520),
    knob(at(898, 520, 0.18), 265, 260, 523, 34, 0.05),
    crater(82, at(876, 378, 0.34), [-0.16, 0.7, 0.7], 4),
    { crust: claw(at(880, 660, 0.8), [[-0.4, -0.42, 0.25], [0.02, -0.5, 0.4], [0.3, -0.42, 0.25]], 0.13, 530).map((shape) => crusted(shape, -0.05)) },
    { horn: horns([[830, 650, 778, 700, 24, 1.05, 1.15], [905, 690, 915, 800, 28, 1.15, 1.25], [940, 670, 962, 760, 24, 0.95, 1.05]]), lava: [ball(0.09, 1).translate(...at(865, 620, 0.85))] },
  ));

  /* the other one is long, full of thorns, and ends in a claw */
  const thorned = limb(at(400, 460, 0.1), leaning(-1), collect(
    chainOf([at(400, 460, 0.1), at(295, 470, 0.45), at(235, 560, 0.85)], [145, 135], 540),
    knob(at(345, 440, 0.2), 150, 135, 543, 10),
    { crust: claw(at(235, 565, 0.9), [[-0.38, -0.12, 0.2], [-0.15, -0.55, 0.45], [0.18, -0.4, 0.5], [0.3, -0.05, 0.3]], 0.11, 550).map((shape) => crusted(shape, -0.08)) },
    {
      horn: horns([
        [285, 445, 205, 340, 30, 0.4, 0.45], [255, 455, 150, 425, 28, 0.55, 0.65], [230, 490, 110, 478, 24, 0.75, 0.9], [330, 430, 300, 345, 24, 0.35, 0.3],
        [175, 575, 130, 605, 22, 1.1, 1.25], [205, 665, 158, 762, 28, 1.3, 1.45], [265, 640, 262, 740, 22, 1.35, 1.5],
      ]),
      lava: [ball(0.08, 1).translate(...at(268, 560, 0.75))],
    },
  ));

  const head = limb(at(565, 500, 0.6), nodding(0.3), collect({
    crust: [crusted(boulder(0.66, 0.46, 0.5, 560, 0.14).translate(...at(565, 472, 0.72)), 0.14), ...both((side) => crusted(boulder(0.26, 0.22, 0.34, 562 + side, 0.16, 3).translate(...at(565 + side * 56, 488, 0.84))))],
    horn: [
      ...horns([
        [572, 450, 575, 385, 22, 0.86, 0.9], [550, 445, 522, 392, 16, 0.86, 0.85], [596, 445, 628, 392, 16, 0.86, 0.85], [520, 455, 462, 418, 18, 0.8, 0.7], [612, 455, 672, 418, 18, 0.8, 0.7],
        [530, 488, 478, 515, 16, 0.85, 0.85], [604, 488, 655, 515, 16, 0.85, 0.85], [566, 470, 566, 545, 26, 0.96, 1.1],
      ]),
      ...both((side) => tube([at(565 + side * 14, 445, 0.98), at(565 + side * 46, 448, 0.99), at(565 + side * 70, 434, 0.93)], [0.045, 0.035, 0.012], 5)),
    ],
    dark: both((side) => ball(0.07, 2).scale(1.3, 0.75, 0.6).rotateZ(side * 0.4).translate(...at(565 + side * 34, 466, 0.95))),
    eyes: both((side) => ball(0.026, 2).scale(1.6, 0.7, 0.8).rotateZ(side * 0.4).translate(...at(565 + side * 30, 469, 1.0))),
    pale: both((side) => [0, 1, 2].map((index) => cone(0.018, 0.09, 5).rotateX(Math.PI).translate(...at(565 + side * (18 + index * 20), 512 - index * 4, 0.94)))).flat(),
  }));

  /* the molten throat below the face */
  const throat: Pieces<Surface> = {
    lava: [pointTo(shard(0.52, 0.56, 0.3, 6), [0, -1, 0.15]).translate(...at(566, 540, 0.72)), ...both((side) => ball(0.12, 1).scale(1.3, 0.8, 0.8).translate(...at(565 + side * 58, 520, 0.68)))],
    hot: [pointTo(shard(0.24, 0.34, 0.1, 5), [0, -1, 0.15]).translate(...at(566, 540, 0.86))],
  };

  const ridge: Pieces<Surface> = {
    horn: horns([
      [400, 380, 338, 262, 34, -0.1, -0.1], [440, 350, 405, 215, 36, -0.2, -0.25], [470, 330, 462, 225, 26, -0.35, -0.45], [375, 420, 290, 348, 30, 0, 0],
      [368, 468, 300, 432, 22, 0.15, 0.2], [430, 395, 385, 305, 24, 0.12, 0.2], [395, 345, 340, 320, 20, -0.3, -0.4],
    ]),
  };

  const body = limb([0, 0, 0], floating(0, 0.025), collect(
    knob(at(560, 620, -0.05), 330, 260, 570, 14, -0.1),
    knob(at(560, 500, -0.2), 350, 300, 571, 12),
    /* the tall spring on her back */
    knob(at(575, 336, -0.22), 265, 275, 572, 44, 0.05),
    crater(74, at(572, 186, -0.06), [-0.08, 0.72, 0.69], 1),
    knob(at(715, 370, -0.05), 165, 175, 573, 18, 0.08),
    knob(at(410, 420, -0.1), 180, 165, 574, 10, -0.08),
    knob(at(522, 405, 0.3), 120, 110, 575, 10),
    knob(at(648, 415, 0.3), 110, 100, 576, 10, 0.06),
    knob(at(705, 475, 0.35), 95, 90, 577, 8, -0.1),
    knob(at(660, 565, 0.45), 90, 100, 578, 8, -0.18),
    knob(at(470, 580, 0.45), 95, 105, 579, 8, -0.18),
    knob(at(560, 660, 0.5), 110, 110, 580, 8, -0.2),
    crater(36, at(465, 345, 0.4), [-0.35, 0.55, 0.76], 6),
    crater(27, at(622, 385, 0.62), [0.15, 0.5, 0.85], 7),
    ridge,
    throat,
  ));
  body.limbs = [loaded, thorned, head];

  return new Sculpture({ height: 3.1, limbs: [...legs, body] }, scale);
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
