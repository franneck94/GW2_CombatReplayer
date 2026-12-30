/* The walls of a cave or a valley: rock that rises along a measured line around the arena */
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { soften } from "../../figure/geometry.ts";
import { addRelief, type Relief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { scatter, sizeOf, type PropKind } from "../props.ts";
import { createRandom, createSpaceNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { addHoles } from "./holes.ts";
import { clearNearby, clearView, still, UP } from "./tools.ts";

export interface Hollow {
  kind: "hollow";
  color: number;
  /** Grows on what faces up. The growth is how much of it, from 0 to 1. */
  moss?: number;
  growth?: number;
  /** The size of round holes in the rock, in meters */
  holes?: number;
  grain?: Relief["grain"];
  layers?: Relief["layers"];
  /** Round lumps instead of edges */
  isSmooth?: boolean;
  /** Where it starts, in inches of the game, with its height above the floor. It leads around the arena, or only along one side. */
  foot: [x: number, y: number, height: number][];
  isOpen?: boolean;
  /** How far the top is behind the foot, in meters. Below 0 it hangs over the arena. */
  lean?: number;
  /** How far lumps stick out and how wide they are, in meters */
  bulge?: number;
  size?: number;
  vines?: { color: number; count: number };
  /** What grows on its top */
  rim?: { kind: PropKind; color: number; count: number }[];
}

/** In meters */
const STEP = 0.75;
const ROW = 0.95;
/** The top leads away from the arena, so that it is no thin edge. */
const TOP = [2, 5, 10, 18];
const NOISE_CELLS = 6;
/** Leaves that hang closer to the camera are left out. */
const NEAR: [number, number] = [5, 10];

interface Column {
  x: number;
  z: number;
  /** Away from the arena */
  outX: number;
  outZ: number;
  top: number;
}

function walk(foot: Hollow["foot"], isOpen: boolean, site: Site): Column[] {
  const points = foot.map(([x, y, height]) => ({ x: x * METERS, z: -y * METERS, top: site.floor + height * METERS }));
  const sides = isOpen ? points.length - 1 : points.length;
  const area = points.reduce((sum, { x, z }, index) => sum + x * points[(index + 1) % points.length].z - points[(index + 1) % points.length].x * z, 0);
  const side = Math.sign(area) || 1;
  const columns: Column[] = [];
  for (let index = 0; index < sides; index++) {
    const [from, to] = [points[index], points[(index + 1) % points.length]];
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const [outX, outZ] = [((to.z - from.z) / length) * side, (-(to.x - from.x) / length) * side];
    const count = Math.max(1, Math.round(length / STEP));
    for (let step = 0; step < count; step++) {
      const part = step / count;
      columns.push({ x: from.x + (to.x - from.x) * part, z: from.z + (to.z - from.z) * part, outX, outZ, top: from.top + (to.top - from.top) * part });
    }
  }
  /* round corners, so that the wall does not fold there */
  const near = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
  const at = (index: number) => (isOpen ? columns[Math.max(0, Math.min(columns.length - 1, index))] : columns[(index + columns.length) % columns.length]);
  return columns.map((column, index) => {
    const around = near.map((step) => at(index + step));
    const [outX, outZ] = [around.reduce((sum, own) => sum + own.outX, 0), around.reduce((sum, own) => sum + own.outZ, 0)];
    const length = Math.hypot(outX, outZ) || 1;
    const mean = (key: "x" | "z") => around.slice(4, 9).reduce((sum, own) => sum + own[key], 0) / 5;
    return { ...column, x: mean("x"), z: mean("z"), outX: outX / length, outZ: outZ / length };
  });
}

export function buildHollow(plan: Hollow, site: Site): Parts {
  const { color, moss, growth = 0.3, holes, grain, layers, isSmooth = false, foot, isOpen = false, lean = 5, bulge = 2.4, size = 15, vines, rim = [] } = plan;
  const seed = foot.length * 7 + Math.round(size * 3 + bulge * 10);
  const [lumps, fine] = [createSpaceNoise(seed, NOISE_CELLS, 2), createSpaceNoise(seed + 1, NOISE_CELLS, 3)];
  const columns = walk(foot, isOpen, site);
  const rows = Math.ceil(Math.max(...columns.map(({ x, z, top }) => top - site.groundAt(x, z))) / ROW);
  /* creases between round lumps, where the noise is in its middle */
  const billow = (noise: typeof lumps, x: number, y: number, z: number, wide: number) => Math.min(1, Math.abs(noise(x / (wide * NOISE_CELLS), y / (wide * NOISE_CELLS), z / (wide * NOISE_CELLS)) - 0.5) * 5);
  const place = ({ x, z, outX, outZ, top }: Column, up: number): Vector3 => {
    const base = Math.min(site.groundAt(x, z), top - 2) - 1;
    const y = base + (top - base) * up;
    const inside = billow(lumps, x, y * 0.8, z, size) * bulge + billow(fine, x, y, z, size * 0.34) * bulge * 0.3;
    /* at its foot it stays on its line, so that it does not stand on the floor */
    const free = Math.min(1, Math.max(0, (y - base - 1) / 5));
    const away = lean * up ** 1.4 + bulge * 0.45 - inside * (0.35 + free * 0.65) + (1 - free) * bulge * 0.35;
    return new Vector3(x + outX * away, y, z + outZ * away);
  };

  const { center } = site;
  const lines = columns.map((column) => {
    const wall = Array.from({ length: rows + 1 }, (_, row) => place(column, row / rows));
    const crest = wall[rows];
    const cap = TOP.map((away, index) => new Vector3(crest.x + column.outX * away, crest.y + (index === 0 ? 0.5 : -away * 0.16) + (fine(crest.x / 60, away / 40, crest.z / 60) - 0.5) * 4, crest.z + column.outZ * away));
    return [...wall, ...cap];
  });
  const high = rows + 1 + TOP.length;
  const positions = new Float32Array(lines.flatMap((line) => line.flatMap(({ x, y, z }) => [x - center.x, y - center.y, z - center.z])));
  const indices: number[] = [];
  for (let column = 0; column < lines.length - (isOpen ? 1 : 0); column++) {
    const next = (column + 1) % lines.length;
    for (let row = 0; row < high - 1; row++) indices.push(column * high + row, next * high + row, column * high + row + 1, column * high + row + 1, next * high + row, next * high + row + 1);
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(positions, 3)).setIndex(indices);
  geometry.computeVertexNormals();
  const stone = addRelief(new MeshStandardMaterial({ color, roughness: 1, side: DoubleSide }), { contrast: 1, depth: 1.35, grain, layers, cover: moss === undefined ? undefined : { color: moss, amount: growth, size: 5 } });
  const wall = new Mesh(isSmooth ? geometry : soften(geometry.toNonIndexed(), 0.5), clearView(holes ? addHoles(stone, holes) : stone, center));
  wall.position.copy(center);
  wall.receiveShadow = true;

  const random = createRandom(seed + 9);
  const pick = () => columns[Math.floor(random() * columns.length)];
  const plants = rim.flatMap(({ kind, color: own, count }) => scatter(kind, own, Array.from({ length: count }, () => {
    const [column, plant] = [pick(), sizeOf(kind, random)];
    const point = place(column, 1);
    const back = 3 + random() * 11;
    return new Matrix4().compose(point.add(new Vector3(column.outX * back, -back * 0.16 - plant * 0.2, column.outZ * back)), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(plant, plant, plant));
  }), center, random));
  const hanging = !vines ? [] : scatter("vines", vines.color, Array.from({ length: vines.count }, () => {
    const [column, own] = [pick(), 1.2 + random() ** 2 * 1.9];
    const point = place(column, 0.3 + random() * 0.7);
    return new Matrix4().compose(point.add(new Vector3(-column.outX * 0.35, 0, -column.outZ * 0.35)), new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(-column.outX, 0, -column.outZ)), new Vector3(own, own * 1.3, own));
  }), center, random);
  for (const material of new Set(hanging.map((mesh) => mesh.material as MeshStandardMaterial))) clearNearby(material, NEAR);
  return still(wall, ...plants, ...hanging);
}
