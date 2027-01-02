/* The land around an arena as it was measured, with cliffs: ledges and broken blocks where it is steep, and colors that belong to certain places */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { boulder } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { landAt, type Land } from "../land.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

type Shades = [dark: number, light: number];

export interface Highland {
  kind: "highland";
  land: Land;
  /** Where it is steep, and where it is even */
  rock: Shades;
  ground: Shades;
  /** Other colors around certain places. All places and lengths are in inches of the game. The last one is on top. */
  zones?: { at: [east: number, south: number]; reach: number; rock?: Shades; ground?: Shades }[];
  /** How high the ledges of the cliffs are, in meters. 0 is for soft slopes. */
  ledge?: number;
  /** How many broken blocks there are on 100 square meters of a cliff, and how large they are in meters. Some rock is not broken, but ran down in drops, or water made it round. */
  blocks?: { count: number; size: number; shape?: "slabs" | "drops" | "bulges" };
  /** Layers in another color, each as high as the size in meters */
  layers?: { color: number; size: number };
  /** Moss or sand that lies on ledges, or only on the blocks so that even ground keeps its color */
  cover?: { color: number; amount: number; size?: number; isOnlyOnBlocks?: boolean };
  /** Something else is there. */
  isFree?: (east: number, south: number) => boolean;
  /** Whether water has made the rock smooth */
  isSmooth?: boolean;
  /** Holes in the measured heights are not deeper than this. */
  bottom?: number;
  /** The arena stands on its own: around these places nothing is higher than this, in inches. */
  flat?: { at: [east: number, south: number]; reach: number; up: number }[];
  /** How much of the rock is steep enough for its color, 1 without it */
  bare?: number;
}

/** Between two points, in meters */
const SPACING = 1.35;
/** The noise repeats after so many inches. */
const PATTERN = 4200;
const [EVEN, STEEP] = [0.45, 0.95];
/** So far below the floor of the arena, so that both never flicker, but nearly even with its edge. The land around it comes up to its real height within so many meters. */
const [HIDDEN, EDGE, SHORE] = [0.4, 0.04, 2.5];
/** The edge of a cliff is that ragged, in inches. */
const RAGGED = 130;
const VARIANTS = 5;
/** Compared with the size of a block: how far it is in the rock, its width and height with how much they differ, and its depth */
const BLOCKS: Record<"slabs" | "drops" | "bulges", [inside: number, wide: [number, number], high: [number, number], deep: number]> = {
  slabs: [0.24, [1.1, 1.1], [0.6, 0.8], 0.9],
  drops: [0.12, [0.5, 0.4], [1, 1.1], 0.55],
  bulges: [0.34, [1.5, 1.3], [0.6, 0.6], 1.1],
};
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CORNERS = [...AROUND, [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
const part = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** A broken piece of rock with flat sides, about 1 in each direction */
function slab(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const sides = 5 + (seed % 3);
  const corners = Array.from({ length: sides }, (_, side) => {
    const [angle, away] = [((side + (random() - 0.5) * 0.55) / sides) * Math.PI * 2, 0.42 + random() * 0.16];
    return [Math.cos(angle) * away, Math.sin(angle) * away];
  });
  const tilt = [random() - 0.5, random() - 0.5].map((value) => value * 0.35);
  const ring = (height: number, wide: number) => corners.map(([x, z]) => new Vector3(x * wide, height + (x * tilt[0] + z * tilt[1]) * Math.sign(height), z * wide));
  const rings = [ring(-0.5, 0.82), ring(-0.36, 1), ring(0.02 + random() * 0.1, 0.94 + random() * 0.1), ring(0.4, 0.9 + random() * 0.1), ring(0.5, 0.74)];
  const positions: number[] = [];
  const add = (...points: Vector3[]) => points.forEach((point) => positions.push(point.x, point.y, point.z));
  rings.slice(1).forEach((upper, index) => corners.forEach((_, side) => {
    const [next, lower] = [(side + 1) % sides, rings[index]];
    add(lower[side], upper[side], lower[next], lower[next], upper[side], upper[next]);
  }));
  const top = rings[rings.length - 1];
  for (let side = 1; side < sides - 1; side++) add(top[0], top[side + 1], top[side]);
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildHighland({ land, rock, ground, zones = [], ledge = 4, blocks, layers, cover, isFree, flat, isSmooth, bottom = -Infinity, bare = 1 }: Highland, site: Site): Parts {
  const { middle, west, north, step, rows } = land;
  const [width, depth] = [(rows[0].length - 1) * step, (rows.length - 1) * step];
  const [columns, lines] = [width, depth].map((length) => Math.round((length * METERS) / SPACING));
  const [clouds, bumps, tears] = [createCloudNoise(83, 14, 4), createCloudNoise(84, 45, 3), createCloudNoise(85, 26, 3)];
  const random = createRandom(rows.length * step);
  const noise = (from: typeof clouds, east: number, south: number) => from(east / PATTERN + 0.5, south / PATTERN + 0.5) - 0.5;
  const shades = ([dark, light]: Shades) => [new Color(dark), new Color(light)];
  const [stone, soil] = [shades(rock), shades(ground)];
  const places = zones.map(({ at, reach, rock: own, ground: below }) => ({ at, reach, stone: own && shades(own), soil: below && shades(below) }));
  const slopeAt = (east: number, south: number) => Math.hypot(landAt(land, east + 70, south) - landAt(land, east - 70, south), landAt(land, east, south + 70) - landAt(land, east, south - 70)) / 140;

  /** The height in inches, with ledges and bumps. The noise moves the edges of the cliffs, so that they are not as straight as the steps they were measured in. */
  const shapeAt = (east: number, south: number): { up: number; slope: number } => {
    const [tornX, tornY] = [noise(tears, east, south), noise(tears, south + 900, east)];
    const [x, y] = [east + tornX * RAGGED * 2, south + tornY * RAGGED * 2];
    const [height, slope] = [landAt(land, x, y), slopeAt(x, y)];
    const steep = part(slope, 0.5, 1.4);
    let up = height + noise(bumps, east, south) * (20 + steep * 150);
    if (ledge > 0) {
      const size = ledge / METERS;
      const layer = (up + noise(clouds, east, south) * size * 3) / size;
      const inside = layer - Math.floor(layer);
      up += (part(inside, 0.32, 0.68) - inside) * size * 0.85 * steep;
    }
    return { up, slope };
  };

  const [positions, colors, indices] = [[] as number[], [] as number[], [] as number[]];
  const [tint, other] = [new Color(), new Color()];
  const isLeft: boolean[] = [];
  const cliffs: Matrix4[][] = Array.from({ length: VARIANTS }, () => []);
  const chance = blocks ? (blocks.count / 100) * SPACING ** 2 : 0;
  for (let line = 0; line <= lines; line++) {
    for (let column = 0; column <= columns; column++) {
      const [east, south] = [west + (column / columns) * width, north + (line / lines) * depth];
      const [x, z] = [(middle.x + east) * METERS, (south - middle.y) * METERS];
      const { up, slope } = shapeAt(east, south);
      const cloud = noise(clouds, east, south);
      const fine = noise(bumps, east, south);
      let height = Math.max(up, bottom) * METERS;
      const away = Math.hypot(x - site.center.x, z - site.center.z) < site.radius + SHORE * 2 ? site.distanceTo({ x, z }) : SHORE;
      const level = flat?.find(({ at, reach }) => Math.hypot(east - at[0], south - at[1]) < reach);
      if (flat) height = level ? Math.min(height, level.up * METERS) : height;
      else if (away < SHORE) {
        /* the floor itself can be uneven */
        const edge = site.floorAt(x, z) - site.floor - EDGE;
        if (away > 0) height = edge + (height - edge) * part(away, SPACING / 2, SHORE);
        else height = AROUND.every(([right, down]) => site.isGround({ x: x + right * SHORE, z: z + down * SHORE })) ? edge + EDGE - HIDDEN : edge;
      }
      const steep = level ? 0 : part(slope * bare + cloud * 0.5 + fine * 0.3, EVEN, STEEP);
      const light = part(cloud * 1.4 + fine * 0.9, -0.22, 0.22);
      const mix = ([dark, bright]: Color[], into: Color) => into.copy(dark).lerp(bright, light);
      mix(steep > 0.5 ? stone : soil, tint);
      if (steep > 0 && steep < 1) mix(soil, tint).lerp(mix(stone, other), steep);
      for (const { at, reach, stone: own, soil: below } of places) {
        const near = 1 - part(Math.hypot(east - at[0], south - at[1]) / reach + cloud * 0.9 + fine * 0.35, 0.82, 1.02);
        if (near === 0) continue;
        if (own && steep > 0) tint.lerp(mix(own, other), near * steep);
        if (below && steep < 1) tint.lerp(mix(below, other), near * (1 - steep));
      }
      positions.push(x - site.center.x, height, z - site.center.z);
      colors.push(tint.r, tint.g, tint.b);
      isLeft.push(isFree?.(east, south) ?? false);
      if (blocks && slope > 0.9 && away > SHORE / 3 && !level && !isLeft[isLeft.length - 1]) {
        /* a steep wall has more surface than it covers of the ground */
        for (let left = chance * Math.hypot(1, slope); random() < left; left--) {
          const size = blocks.size * (0.45 + random() ** 2 * 1.3);
          const own = height + (random() - 0.5) * Math.min(slope, 9) * SPACING - size * 0.1;
          if (own < -size * 0.3 && up > 0) continue;
          /* they lie along the wall and partly in it, as the cliffs have layers */
          const facing = Math.atan2(landAt(land, east + 70, south) - landAt(land, east - 70, south), landAt(land, east, south + 70) - landAt(land, east, south - 70));
          const turn = new Quaternion().setFromAxisAngle(UP, facing + (random() - 0.5) * 0.9).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (random() - 0.5) * 0.24));
          const [inside, wide, high, deep] = BLOCKS[blocks.shape ?? "slabs"];
          const scale = new Vector3(wide[0] + random() * wide[1], high[0] + random() * high[1], deep).multiplyScalar(size);
          /* nothing of it reaches into what is built there, smaller ones may still fit */
          const isBlocked = (reach: number) => !!isFree && CORNERS.some(([right, down]) => isFree(east + right * reach, south + down * reach));
          const fitting = [1, 0.65, 0.4].find((factor) => !isBlocked((scale.x * factor * 0.55) / METERS));
          if (!fitting) continue;
          scale.multiplyScalar(fitting);
          cliffs[Math.floor(random() * VARIANTS)].push(new Matrix4().compose(new Vector3(x + Math.sin(facing) * inside * size, site.floor + own, z + Math.cos(facing) * inside * size), turn, scale));
        }
      }
    }
  }
  const below: number[] = [];
  for (let line = 0; line < lines; line++) {
    for (let column = 0; column < columns; column++) {
      const corner = line * (columns + 1) + column;
      const corners = [corner, corner + 1, corner + columns + 1, corner + columns + 2];
      if (corners.every((index) => isLeft[index])) continue;
      /* the camera looks over the ground below an arena, so that this part always stays visible */
      const isBelow = flat && corners.every((index) => positions[index * 3 + 1] < 0);
      (isBelow ? below : indices).push(corner, corner + columns + 1, corner + 1, corner + 1, corner + columns + 1, corner + columns + 2);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)).setAttribute("color", new BufferAttribute(new Float32Array(colors), 3)).setIndex([...indices, ...below]);
  geometry.computeVertexNormals();
  geometry.setIndex(indices);
  const look = { contrast: isSmooth ? 0.6 : 1.1, depth: isSmooth ? 1 : 1.6, layers, cover };
  const surfaceOf = (extra: Parameters<typeof addRelief>[1]) => addRelief(new MeshStandardMaterial({ roughness: 1, vertexColors: true, side: DoubleSide }), { ...look, grain: isSmooth ? [0.45, 0.45, 0.45] : [1, 0.6, 1], ...(cover?.isOnlyOnBlocks && { cover: undefined }), ...extra });
  const meshes = [new Mesh(geometry, clearView(surfaceOf({}), site.view))];
  if (below.length > 0) {
    const sunken = new BufferGeometry().setIndex(below);
    for (const name of ["position", "color", "normal"]) sunken.setAttribute(name, geometry.getAttribute(name));
    meshes.push(new Mesh(sunken, surfaceOf({ cover: undefined, contrast: 0.7 })));
  }
  for (const mesh of meshes) {
    mesh.position.set(site.center.x, site.floor, site.center.z);
    mesh.receiveShadow = true;
  }
  if (!blocks) return still(...meshes);

  /* the blocks have the color of the land below them */
  const surface = clearView(addRelief(new MeshStandardMaterial({ roughness: 1 }), look), site.view, blocks.size * 1.3);
  const [shape, uneven] = [blocks.shape ?? "slabs", blocks.shape === "bulges" ? 0.025 : 0.08];
  const shapes = { slabs: slab, drops: (seed: number) => boulder(1, 1, 1, seed, 0.3, 2, 0.1), bulges: (seed: number) => boulder(1, 1, 1, seed, 0.36, 4, 0.2) };
  const pieces = cliffs.map((matrices, variant) => {
    const piece = repeat(shapes[shape](120 + variant), surface, matrices);
    matrices.forEach((matrix, index) => {
      const [column, line] = [((matrix.elements[12] / METERS - middle.x - west) / width) * columns, ((matrix.elements[14] / METERS + middle.y - north) / depth) * lines];
      const start = (Math.min(lines, Math.max(0, Math.round(line))) * (columns + 1) + Math.min(columns, Math.max(0, Math.round(column)))) * 3;
      piece.setColorAt(index, tint.setRGB(colors[start], colors[start + 1], colors[start + 2]).multiplyScalar(0.96 + ((index % 7) - 3) * uneven));
    });
    return piece;
  });
  return still(...meshes, ...pieces);
}
