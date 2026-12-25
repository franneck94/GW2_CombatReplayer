/* Large things around an arena, in the style of the places in the game */
import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type Texture } from "three";
import { box, cone, join, rod } from "../figure/geometry.ts";
import { buildHall, circle, rectangle, type HallLook } from "./hall.ts";
import { addDetail } from "./platform.ts";
import { createCloudNoise, createRandom } from "./random.ts";
import type { Site } from "./site.ts";
import { buildStream, type Stream, type StreamKind } from "./streams.ts";

const UP = new Vector3(0, 1, 0);

/** All lengths are in meters, and gaps are the distance from the edge of the platform. */
export type Scenery =
  /** A wall of rock all around. With peaks it looks like mountains. */
  | { kind: "cliffs"; color: number; moss?: number; gap: number; height: number; peaks?: number }
  /** The walls of a building. The shape is that of the platform. */
  | { kind: "hall"; look: HallLook; gap: number }
  /** They hold the platform from above. */
  | { kind: "chains"; color: number; count: number }
  /** Towers of wood and metal, with fires on them */
  | { kind: "scaffolds"; color: number; fire: number; count: number; gap: number }
  /** Where they start is the height above the floor. */
  | { kind: "streams"; stream: StreamKind; color: number; count: number; gap: [from: number, to: number]; width: number; height: number; start: number };

interface Built {
  group: Group;
  streams: Stream[];
}

function facingCenter(angle: number): Quaternion {
  return new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - angle);
}

function buildCliffs({ color, moss, gap, height, peaks = 0 }: Extract<Scenery, { kind: "cliffs" }>, site: Site, detail: Texture): Mesh {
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
      const point = site.at(angle, gap + Math.max(0, ledge + rough + slope + shiftOut) + away, base + (top - base) * Math.max(0, up + shiftUp / rows) - away * (0.15 + peaks * 0.5));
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
  return new Mesh(geometry, addDetail(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), detail, 0.8));
}

function buildChains({ color, count }: Extract<Scenery, { kind: "chains" }>, site: Site): InstancedMesh {
  const length = 58;
  const step = 2.3;
  const links = Math.round(length / step);
  const link = new TorusGeometry(0.92, 0.3, 6, 10).scale(0.75, 1.55, 1);
  const mesh = new InstancedMesh(link, new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.55 }), count * links);
  for (let chain = 0; chain < count; chain++) {
    const angle = ((chain + 0.3) / count) * Math.PI * 2;
    const place = (index: number) => {
      const part = index / links;
      /* it hangs through a bit */
      return site.at(angle, -0.6 + part * length * 0.82, site.floor - 0.4 + part * length * 0.62 - Math.sin(part * Math.PI) * 3);
    };
    for (let index = 0; index < links; index++) {
      const [from, to] = [place(index), place(index + 1)];
      const rotation = new Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize());
      if (index % 2 === 1) rotation.multiply(new Quaternion().setFromAxisAngle(UP, Math.PI / 2));
      mesh.setMatrixAt(chain * links + index, new Matrix4().compose(from.lerp(to, 0.5), rotation, new Vector3(1, 1, 1)));
    }
  }
  mesh.castShadow = true;
  return mesh;
}

/** A crooked tower that is 1 meter below the floor of its upper deck at the height 0 */
function scaffold(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const parts: BufferGeometry[] = [];
  for (const [x, z] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) {
    const top = 4 + random() * 7;
    parts.push(rod(0.24, 0.18, top + 34, 5).rotateZ(x * 0.018).rotateX(-z * 0.018).translate(x, (top - 34) / 2, z), cone(0.3, 1.6, 5).translate(x * 0.82, top + 0.5, z * 0.82));
  }
  for (let y = -30; y < 0; y += 5) {
    for (const side of [-1, 1]) {
      parts.push(box(5, 0.28, 0.2).rotateZ(side * 0.75).translate(0, y + 2.5, side * 2.2), box(0.2, 0.28, 5).rotateX(side * 0.75).translate(side * 2.2, y + 2.5, 0));
      parts.push(box(4.8, 0.3, 0.3).translate(0, y, side * 2.2), box(0.3, 0.3, 4.8).translate(side * 2.2, y, 0));
    }
  }
  for (let board = 0; board < 6; board++) parts.push(box(0.82, 0.16, 5.4 + random()).rotateY((random() - 0.5) * 0.08).translate(-2.2 + board * 0.88, 0, (random() - 0.5) * 0.6));
  for (let spike = 0; spike < 4; spike++) parts.push(rod(0.13, 0.05, 6 + random() * 4, 5).rotateZ((random() - 0.5) * 1.1).rotateX((random() - 0.5) * 1.1).translate((random() - 0.5) * 4, 2 + random() * 2, (random() - 0.5) * 4));
  return join(...parts);
}

function buildScaffolds({ color, fire, count, gap }: Extract<Scenery, { kind: "scaffolds" }>, site: Site, detail: Texture): Built {
  const group = new Group();
  const random = createRandom(67);
  const variants = [scaffold(3), scaffold(8), scaffold(15)];
  const places: Matrix4[][] = variants.map(() => []);
  const flames: Matrix4[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
    const place = site.at(angle, gap + random() * gap * 1.6, site.floor + (random() - 0.55) * 7);
    if (site.isGround(place)) continue;
    const rotation = new Quaternion().setFromAxisAngle(UP, random() * Math.PI);
    places[index % variants.length].push(new Matrix4().compose(place, rotation, new Vector3(1, 1, 1)));
    if (random() > 0.55) continue;
    const size = 2.4 + random() * 2.6;
    for (const turn of [0, Math.PI / 2]) flames.push(new Matrix4().compose(place, facingCenter(angle + turn), new Vector3(size, size * 1.7, 1)));
  }
  const material = addDetail(new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.15 }), detail, 0.9);
  variants.forEach((geometry, variant) => {
    const mesh = new InstancedMesh(geometry, material, places[variant].length);
    places[variant].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    group.add(mesh);
  });
  const stream = buildStream("fire", fire, flames, detail);
  group.add(stream.mesh);
  return { group, streams: [stream] };
}

function buildStreams({ stream: kind, color, count, gap, width, height, start }: Extract<Scenery, { kind: "streams" }>, site: Site, detail: Texture): Stream {
  const random = createRandom(count * 13 + Math.round(width));
  const places: Matrix4[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.7) / count) * Math.PI * 2;
    const place = site.at(angle, gap[0] + random() * (gap[1] - gap[0]), site.floor + start);
    if (site.isGround(place) && gap[0] >= 0) continue;
    const size = 0.7 + random() * 0.6;
    /* from all sides, except for water, which falls down a wall */
    for (const turn of kind === "water" ? [0] : [0, Math.PI / 2]) places.push(new Matrix4().compose(place, facingCenter(angle + turn), new Vector3(width * size, height * (0.8 + random() * 0.4), 1)));
  }
  return buildStream(kind, color, places, detail);
}

function build(plan: Scenery, site: Site, detail: Texture): Built {
  const group = new Group();
  switch (plan.kind) {
    case "cliffs":
      return { group: group.add(buildCliffs(plan, site, detail)), streams: [] };
    case "chains":
      return { group: group.add(buildChains(plan, site)), streams: [] };
    case "scaffolds":
      return buildScaffolds(plan, site, detail);
    case "streams": {
      const stream = buildStreams(plan, site, detail);
      return { group: group.add(stream.mesh), streams: [stream] };
    }
    case "hall": {
      const { x, z } = site.center;
      const [width, depth] = [site.halfWidth + plan.gap, site.halfDepth + plan.gap];
      const walls = site.isRound ? circle(x, z, site.radius + plan.gap) : rectangle(x - width, z - depth, x + width, z + depth);
      return { group: group.add(buildHall(walls, Math.min(site.surface, site.floor) - 0.2, plan.look, detail)), streams: [] };
    }
  }
}

export function buildScenery(plans: Scenery[], site: Site, detail: Texture): Built {
  const parts = plans.map((plan) => build(plan, site, detail));
  const group = new Group();
  if (parts.length > 0) group.add(...parts.map((part) => part.group));
  return { group, streams: parts.flatMap((part) => part.streams) };
}
