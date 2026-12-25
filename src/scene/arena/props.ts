/* Things that stand around an arena. Each kind has a few shapes that are repeated in different sizes. */
import { Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, OctahedronGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, rod } from "../figure/geometry.ts";
import { METERS } from "../space.ts";
import type { Blueprint } from "./blueprint.ts";
import { addDetail } from "./platform.ts";
import { createRandom } from "./random.ts";

export type PropKind = "trees" | "rocks" | "pillars" | "crystals" | "floatingRocks";
type Random = () => number;

function rock(random: Random): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 2);
  const { array } = geometry.attributes.position;
  /* the same corner of different faces has to move in the same way */
  const moves = new Map<string, number>();
  for (let index = 0; index < array.length; index += 3) {
    const key = [0, 1, 2].map((axis) => array[index + axis].toFixed(3)).join();
    if (!moves.has(key)) moves.set(key, 0.72 + random() * 0.5);
    for (let axis = 0; axis < 3; axis++) array[index + axis] *= moves.get(key)!;
  }
  return join(geometry.scale(1, 0.8, 1));
}

function tree(random: Random): BufferGeometry[] {
  const trunk = rod(0.34, 0.16, 6, 7).translate(0, 3, 0);
  const branches = [0, 1, 2].map((index) => rod(0.12, 0.05, 2.6, 5).rotateZ(0.8).rotateY((index * Math.PI * 2) / 3 + random()).translate(0, 4.6 + index * 0.5, 0));
  const leaves = Array.from({ length: 6 }, () => rock(random).scale(1.5 + random(), 1.1 + random() * 0.6, 1.5 + random()).translate((random() - 0.5) * 3.4, 5.6 + random() * 2.6, (random() - 0.5) * 3.4));
  return [join(trunk, ...branches), join(...leaves)];
}

function pillar(random: Random, isBroken: boolean): BufferGeometry {
  const height = isBroken ? 2.5 + random() * 3 : 8;
  const parts = [box(1.7, 0.5, 1.7).translate(0, 0.25, 0), rod(0.72, 0.68, 0.35, 12).translate(0, 0.66, 0), rod(0.6, 0.52, height, 12).translate(0, height / 2 + 0.7, 0)];
  if (!isBroken) parts.push(rod(0.55, 0.78, 0.5, 12).translate(0, height + 0.9, 0), box(1.7, 0.35, 1.7).translate(0, height + 1.3, 0));
  return join(...parts);
}

function crystal(random: Random): BufferGeometry {
  return join(
    ...Array.from({ length: 5 }, (_, index) => {
      const size = index === 0 ? 1 : 0.35 + random() * 0.4;
      return new OctahedronGeometry(0.5).scale(0.75, 3.4, 0.75).scale(size, size, size).rotateZ((random() - 0.5) * (index === 0 ? 0.2 : 1.3)).rotateY(random() * 6).translate((random() - 0.5) * index * 0.5, size * 1.3, (random() - 0.5) * index * 0.5);
    }),
  );
}

interface Shape {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
}

/** All shapes of one variant are placed together, like the trunk and the leaves of a tree. */
function shapesOf(kind: PropKind, color: number, random: Random, detail: Texture): Shape[][] {
  const material = (tint: Color | number, extra = {}) => addDetail(new MeshStandardMaterial({ color: tint, roughness: 0.92, flatShading: true, ...extra }), detail, 0.7);
  switch (kind) {
    case "trees": {
      const bark = material(0x4a3a2a);
      const leaves = material(color);
      return [0, 1, 2].map(() => tree(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: leaves }]);
    }
    case "pillars": {
      const marble = material(color);
      return [pillar(random, false), pillar(random, true), pillar(random, true)].map((geometry) => [{ geometry, material: marble }]);
    }
    case "crystals": {
      const glow = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1, flatShading: true });
      return [crystal(random), crystal(random)].map((geometry) => [{ geometry, material: glow }]);
    }
    default: {
      const ground = material(color);
      return [0, 1, 2, 3].map(() => [{ geometry: rock(random), material: ground }]);
    }
  }
}

function sizeOf(kind: PropKind, random: Random): number {
  switch (kind) {
    case "rocks":
      return 0.8 + random() ** 2 * 4.5;
    case "floatingRocks":
      return 1.2 + random() ** 2 * 6;
    case "crystals":
      return 0.8 + random() * 1.4;
    case "pillars":
      return 1 + random() * 0.35;
    case "trees":
      return 0.9 + random() * 0.9;
  }
}

/** Places them around the ground, but never on it. The level is the height of the surface where they stand, in meters. */
export function buildProps(kinds: { kind: PropKind; count: number; color: number }[], blueprint: Blueprint, level: number, floorLevel: number, detail: Texture): Group {
  const group = new Group();
  const [minX, minY, maxX, maxY] = blueprint.rect;
  const [centerX, centerY] = [(minX + maxX) / 2, (minY + maxY) / 2];
  const [radiusX, radiusY] = [(maxX - minX) / 2, (maxY - minY) / 2];
  kinds.forEach(({ kind, count, color }, kindIndex) => {
    const random = createRandom(31 + kindIndex * 17);
    const variants = shapesOf(kind, color, random, detail);
    const places: Matrix4[][] = variants.map(() => []);
    for (let index = 0; index < count; index++) {
      const angle = ((index + random() * 0.8) / count) * Math.PI * 2;
      const distance = 1.12 + random() ** 1.6 * (kind === "pillars" ? 0.35 : 1.3);
      const x = centerX + Math.cos(angle) * (radiusX * distance + 150);
      const y = centerY + Math.sin(angle) * (radiusY * distance + 150);
      if (blueprint.isGround(x, y)) continue;
      const size = sizeOf(kind, random);
      const height = kind === "floatingRocks" ? floorLevel - 10 + (random() - 0.4) * 26 : level - 0.15 * size;
      const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI * 2);
      places[Math.floor(random() * variants.length)].push(new Matrix4().compose(new Vector3(x * METERS, height, -y * METERS), rotation, new Vector3(size, size, size)));
    }
    variants.forEach((shapes, variant) => {
      for (const { geometry, material } of shapes) {
        const mesh = new InstancedMesh(geometry, material, places[variant].length);
        places[variant].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    });
  });
  return group;
}
