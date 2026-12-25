import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial, type Texture } from "three";
import type { Parts } from "../fixtures/parts.ts";
import { addDetail } from "../platform.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, still } from "./tools.ts";

/** A wall of rock all around. With peaks it looks like mountains. */
export interface Cliffs {
  kind: "cliffs";
  color: number;
  moss?: number;
  gap: number;
  height: number;
  peaks?: number;
}

export function buildCliffs({ color, moss, gap, height, peaks = 0 }: Cliffs, site: Site, detail: Texture): Parts {
  const seed = Math.round(gap * 7 + height);
  const shape = createCloudNoise(seed, 9, 4);
  const crest = createCloudNoise(seed + 1, 7, 4);
  /* narrow and high, for the edges and gaps in the rock */
  const pillars = createCloudNoise(seed + 2, 41, 2);
  const patches = createCloudNoise(seed + 3, 26, 3);
  const random = createRandom(seed);
  const around = (site.radius + gap) * Math.PI * 2;
  const columns = Math.min(260, Math.max(90, Math.round(around / 2.4)));
  /* the noise is as high as it is wide */
  const tall = height / around;
  const rows = 13;
  const base = Math.min(site.surface, site.floor) - 3;
  const positions: number[] = [];
  for (let column = 0; column <= columns; column++) {
    const part = (column % columns) / columns;
    const angle = part * Math.PI * 2;
    const jagged = crest(part, 0.3);
    const pillar = pillars(part, 0.5) - 0.5;
    /* the rock stands on the hills around the arena */
    const foot = site.at(angle, gap, 0);
    const rise = site.groundAt(foot.x, foot.z) - site.surface;
    const top = site.floor + height * (0.7 + (jagged - 0.5) * 1.1 + pillar * 0.35) * (1 - peaks) + height * peaks * Math.max(0.12, (jagged - 0.28) * 2.2);
    for (let row = 0; row <= rows; row++) {
      /* the last row leads away, so that the top is not a thin edge */
      const up = Math.min(1, row / (rows - 1));
      const ledge = Math.floor(up * 3 + shape(part, 0.8) * 3) * height * 0.03 * (1 - peaks);
      const rough = (shape(part, up * tall) - 0.35) * height * 0.5 + (pillars(part, up * tall * 0.6) - 0.5) * height * 0.5;
      const slope = up * height * (0.1 + peaks * 0.75);
      const isInside = row > 0 && row < rows && column % columns > 0;
      const [shiftOut, shiftUp] = isInside ? [(random() - 0.5) * 1.5, (random() - 0.5) * 0.7] : [0, 0];
      const away = row === rows ? height * 0.35 : 0;
      const point = site.at(angle, gap + Math.max(0, ledge + rough + slope + shiftOut) + away, rise + base + (top - base) * Math.max(0, up + shiftUp / rows) - away * (0.15 + peaks * 0.5));
      positions.push(point.x, point.y, point.z);
    }
  }
  const indices: number[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const start = column * (rows + 1) + row;
      indices.push(start, start + rows + 1, start + 1, start + 1, start + rows + 1, start + rows + 2);
    }
  }
  const smooth = new BufferGeometry();
  smooth.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  smooth.setIndex(indices);
  const geometry = smooth.toNonIndexed();
  geometry.computeVertexNormals();

  const colors: number[] = [];
  const { normal, position } = geometry.attributes;
  for (let index = 0; index < normal.count; index += 3) {
    const part = Math.atan2(position.getZ(index) - site.center.z, position.getX(index) - site.center.x) / (Math.PI * 2) + 0.5;
    const isMossy = normal.getY(index) * 0.75 + patches(part, position.getY(index) / (height * 5)) + (random() - 0.5) * 0.2 > 0.95;
    const tint = new Color(moss !== undefined && isMossy ? moss : color).multiplyScalar(0.75 + random() * 0.42);
    for (let corner = 0; corner < 3; corner++) colors.push(tint.r, tint.g, tint.b);
  }
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  return still(new Mesh(geometry, clearView(addDetail(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), detail, 0.8), site.center)));
}
