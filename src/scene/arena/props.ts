/* Things that stand around an arena. Each kind has a few shapes that are repeated in different sizes. */
import { Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, OctahedronGeometry, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { bowl, box, cone, join, rod, turned } from "../figure/geometry.ts";
import { addDetail } from "./platform.ts";
import { createRandom } from "./random.ts";
import type { Site } from "./site.ts";

export type PropKind =
  | "trees" | "palms" | "conifers" | "deadTrees" | "ferns" | "mushrooms"
  | "rocks" | "spires" | "crystals" | "pillars" | "vases" | "domes"
  | "floatingRocks" | "islands";

export interface Prop {
  kind: PropKind;
  count: number;
  color: number;
  /** How far away from the edge of the platform, in meters */
  distance?: [from: number, to: number];
}

const FLOATING: PropKind[] = ["floatingRocks", "islands"];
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

/** Long leaves that hang down, starting at the height 0 */
function fronds(random: Random, count: number, length: number): BufferGeometry {
  return join(
    ...Array.from({ length: count }, (_, index) => {
      const own = length * (0.8 + random() * 0.4);
      const leaf = new PlaneGeometry(own * 0.2, own, 2, 5).translate(0, own / 2, 0);
      const { array } = leaf.attributes.position;
      const rise = 0.35 + random() * 0.55;
      for (let point = 0; point < array.length; point += 3) {
        const along = array[point + 1];
        const part = along / own;
        array[point] *= Math.sin(Math.min(1, part * 1.15 + 0.12) * Math.PI) + 0.1;
        array[point + 2] = along * (1 - part * 0.25);
        array[point + 1] = along * rise - part ** 2 * own * (rise + 0.45) - Math.abs(array[point]) * 0.5;
      }
      return leaf.rotateY(((index + random() * 0.6) / count) * Math.PI * 2);
    }),
  );
}

function palm(random: Random): BufferGeometry[] {
  const bend = 0.5 + random() * 1.2;
  const height = 7 + random() * 3;
  const place = (part: number): [number, number, number] => [bend * part ** 2, height * part, 0];
  const trunk = Array.from({ length: 6 }, (_, index) => {
    const [fromX, fromY] = place(index / 6);
    const [toX, toY] = place((index + 1) / 6);
    return rod(0.3 - index * 0.025, 0.25 - index * 0.025, height / 6 + 0.1, 7).rotateZ(-Math.atan2(toX - fromX, toY - fromY)).translate((fromX + toX) / 2, (fromY + toY) / 2, 0);
  });
  return [join(...trunk), fronds(random, 11, 3.6).translate(...place(1))];
}

function conifer(random: Random): BufferGeometry[] {
  const crown = [0, 1, 2, 3, 4].map((index) => cone(2.5 - index * 0.45, 3.1, 8).rotateY(random() * 3).translate((random() - 0.5) * 0.2, 3.2 + index * 1.75, (random() - 0.5) * 0.2));
  return [rod(0.32, 0.2, 4, 6).translate(0, 2, 0), join(...crown)];
}

function deadTree(random: Random): BufferGeometry {
  const parts = [rod(0.42, 0.18, 6.5, 6).rotateZ(0.06).translate(0, 3.2, 0)];
  for (let index = 0; index < 8; index++) {
    const [height, turn, lean] = [2.6 + index * 0.5 + random() * 0.4, random() * Math.PI * 2, 0.6 + random() * 0.6];
    const length = 3.4 - index * 0.28;
    parts.push(rod(0.13, 0.05, length, 5).translate(0, length / 2, 0).rotateZ(lean).rotateY(turn).translate(0, height, 0));
    parts.push(rod(0.06, 0.02, length * 0.6, 4).translate(0, length * 0.3, 0).rotateZ(-0.7).translate(0, length * 0.65, 0).rotateZ(lean).rotateY(turn).translate(0, height, 0));
  }
  return join(...parts);
}

function mushroom(random: Random): BufferGeometry[] {
  const height = 1.4 + random() * 1.6;
  return [rod(0.22, 0.14, height, 8).translate(0, height / 2, 0), join(bowl(1, Math.PI / 2.2).scale(1, 0.62, 1).translate(0, height - 0.12, 0))];
}

/** Sharp black rocks, like towers */
function spire(random: Random): BufferGeometry {
  return join(
    ...Array.from({ length: 6 }, (_, index) => {
      const height = index === 0 ? 13 : 3 + random() * 7;
      return cone(height * 0.13 + 0.3, height, 5).rotateY(random() * 3).rotateZ((random() - 0.5) * 0.22).translate((random() - 0.5) * index * 0.9, height / 2 - 0.5, (random() - 0.5) * index * 0.9);
    }),
  );
}

function vase(): BufferGeometry {
  return join(turned([[0, 0], [0.9, 0], [0.6, 0.35], [1.7, 1.7], [2, 2.9], [1.5, 3.9], [0.75, 4.3], [0.7, 4.8], [1.1, 5.1], [0.9, 5.1], [0.5, 4.7]], 14));
}

/** A tower of sandstone with a golden roof */
function dome(random: Random): BufferGeometry[] {
  const height = 9 + random() * 7;
  const windows = Array.from({ length: 8 }, (_, index) => box(0.9, 3, 0.5).translate(0, height - 2.6, 3).rotateY((index / 8) * Math.PI * 2));
  return [
    join(rod(3.4, 3, height, 12).translate(0, height / 2, 0), rod(3.5, 3.6, 0.7, 12).translate(0, height, 0), rod(3.8, 3.8, 0.6, 12).translate(0, 0.3, 0), ...windows),
    join(turned([[2.9, 0], [3.3, 0.9], [3.2, 2], [2.3, 3.4], [0.9, 4.5], [0.25, 5.2], [0.2, 6.4], [0, 6.8]], 14).translate(0, height + 0.3, 0)),
  ];
}

/** A piece of a paved floor that broke off, with rock below */
function island(random: Random): BufferGeometry[] {
  const below = Array.from({ length: 7 }, () => rock(random).scale(1.1 + random() * 0.7, 0.9 + random() * 1.1, 1.1 + random() * 0.7).translate((random() - 0.5) * 2.8, -0.9 - random() * 0.6, (random() - 0.5) * 2.8));
  return [join(box(4.4, 0.35, 4.4)), join(...below)];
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
    case "palms": {
      const [bark, leaves] = [material(0x4d4030), material(color, { side: DoubleSide })];
      return [0, 1, 2].map(() => palm(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: leaves }]);
    }
    case "ferns": {
      const leaves = material(color, { side: DoubleSide });
      return [0, 1].map(() => [{ geometry: fronds(random, 9, 1.5), material: leaves }]);
    }
    case "conifers": {
      const [bark, needles] = [material(0x2e2620), material(color)];
      return [0, 1].map(() => conifer(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: needles }]);
    }
    case "deadTrees": {
      const wood = material(color);
      return [0, 1, 2].map(() => [{ geometry: deadTree(random), material: wood }]);
    }
    case "mushrooms": {
      const [stem, cap] = [material(0x6d6a7a), new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.5 })];
      return [0, 1].map(() => mushroom(random)).map(([foot, top]) => [{ geometry: foot, material: stem }, { geometry: top, material: cap }]);
    }
    case "spires": {
      const dark = material(color);
      return [0, 1, 2].map(() => [{ geometry: spire(random), material: dark }]);
    }
    case "vases":
      return [[{ geometry: vase(), material: material(color, { metalness: 0.35, roughness: 0.55, flatShading: false }) }]];
    case "domes": {
      const [walls, roof] = [material(color), new MeshStandardMaterial({ color: 0xc78a2c, metalness: 0.55, roughness: 0.38 })];
      return [0, 1, 2].map(() => dome(random)).map(([tower, top]) => [{ geometry: tower, material: walls }, { geometry: top, material: roof }]);
    }
    case "islands": {
      const [tiles, below] = [material(color, { flatShading: false }), material(0x2a2230)];
      return [0, 1].map(() => island(random)).map(([top, bottom]) => [{ geometry: top, material: tiles }, { geometry: bottom, material: below }]);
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
    case "spires":
      return 1 + random() * 1.8;
    case "islands":
      return 0.8 + random() * 1.4;
    default:
      return 0.8 + random() * 0.6;
  }
}

/** Places them around the ground, but never on it. */
export function buildProps(kinds: Prop[], site: Site, detail: Texture): Group {
  const group = new Group();
  const radius = Math.max(site.halfWidth, site.halfDepth);
  kinds.forEach(({ kind, count, color, distance: [from, to] = [4 + radius * 0.12, 4 + radius * (kind === "pillars" ? 0.47 : 1.42)] }, kindIndex) => {
    const random = createRandom(31 + kindIndex * 17);
    const variants = shapesOf(kind, color, random, detail);
    const places: Matrix4[][] = variants.map(() => []);
    for (let index = 0; index < count; index++) {
      const angle = ((index + random() * 0.8) / count) * Math.PI * 2;
      const size = sizeOf(kind, random);
      const height = site.floor - 10 + (random() - 0.4) * 26 + random() * (site.top - site.floor);
      const place = site.at(angle, from + random() ** 1.6 * (to - from), height);
      if (site.isGround(place)) continue;
      if (!FLOATING.includes(kind)) place.y = site.groundAt(place.x, place.z) - 0.15 * size;
      const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI * 2);
      places[Math.floor(random() * variants.length)].push(new Matrix4().compose(place, rotation, new Vector3(size, size, size)));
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
