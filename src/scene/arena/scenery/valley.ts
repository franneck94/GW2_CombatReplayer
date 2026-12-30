/* Measured ground far below or around an arena: moss where it is even, bare rock where it is steep, and gravel along the water */
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial } from "three";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { heightOf, type GroundRows } from "../ground-rows.ts";
import { createCloudNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { still } from "./tools.ts";

export interface Valley {
  kind: "valley";
  ground: GroundRows;
  moss: [dark: number, light: number];
  rock: number;
  gravel: number;
  /** Up to this height above the floor there is gravel, in inches of the game */
  shore: number;
  /** Something large above it keeps the light away. It is around the middle of the ground, with its radius in inches. */
  shade?: number;
}

/** Between two points, in meters */
const SPACING = 2.2;
/** The noise repeats after so many inches. */
const PATTERN = 3900;
const [SHORE, EVEN, STEEP] = [90, 0.62, 1.05];
const part = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

export function buildValley({ ground, moss, rock, gravel, shore, shade }: Valley, site: Site): Parts {
  const { middle, west, north, step, rows } = ground;
  const [width, depth] = [(rows[0].length - 1) * step, (rows.length - 1) * step];
  const [columns, lines] = [width, depth].map((length) => Math.round((length * METERS) / SPACING));
  const noise = createCloudNoise(83, 14, 4);
  const [dark, light, bare, bed] = [...moss, rock, gravel].map((color) => new Color(color));
  const [positions, colors, indices] = [[] as number[], [] as number[], [] as number[]];
  const tint = new Color();
  for (let line = 0; line <= lines; line++) {
    for (let column = 0; column <= columns; column++) {
      const [east, south] = [west + (column / columns) * width, north + (line / lines) * depth];
      const [x, y] = [middle.x + east, middle.y - south];
      const height = heightOf(ground, x, y);
      const slope = Math.hypot(heightOf(ground, x + 60, y) - height, heightOf(ground, x, y - 60) - height) / 60;
      const cloud = noise(east / PATTERN + 0.5, south / PATTERN + 0.5);
      tint.copy(dark).lerp(light, part(cloud, 0.36, 0.64));
      tint.lerp(bed, 1 - part(height - shore + (cloud - 0.5) * 420, 0, SHORE));
      tint.lerp(bare, part(slope + (cloud - 0.5) * 0.6, EVEN, STEEP));
      if (shade) tint.multiplyScalar(0.5 + 0.5 * part(Math.hypot(east, south), shade * 0.72, shade * 1.25));
      const up = height + (cloud - 0.5) * 26 * Math.min(1, slope * 4);
      positions.push(x * METERS - site.center.x, site.floor + up * METERS, -y * METERS - site.center.z);
      colors.push(...tint.toArray());
      if (line === lines || column === columns) continue;
      const corner = line * (columns + 1) + column;
      indices.push(corner, corner + columns + 1, corner + 1, corner + 1, corner + columns + 1, corner + columns + 2);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)).setAttribute("color", new BufferAttribute(new Float32Array(colors), 3)).setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, addRelief(new MeshStandardMaterial({ roughness: 1, vertexColors: true }), { contrast: 1, depth: 1.2 }));
  mesh.position.set(site.center.x, 0, site.center.z);
  /* what is far below is outside of the area with shadows */
  mesh.receiveShadow = shade === undefined;
  return still(mesh);
}
