/* Things that stand around an arena. Each kind has a few shapes that are repeated in different sizes. */
import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, OctahedronGeometry, Quaternion, Vector3, type BufferGeometry } from "three";
import { boulder, box, cone, crag, join, rod, turned } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { conifer, coral, deadTree, fallenTrunk, fronds, grass, mushroom, palm, tree, vine } from "./plants.ts";
import { createRandom } from "./random.ts";
import { clearView } from "./scenery/tools.ts";
import type { Site } from "./site.ts";

export type PropKind =
  | "trees" | "palms" | "conifers" | "deadTrees" | "fallenTrunks" | "ferns" | "grass" | "mushrooms" | "corals" | "vines"
  | "rocks" | "rubble" | "spires" | "basalt" | "crystals" | "pillars" | "vases" | "domes"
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

const rock = (random: Random, detail = 5) => join(crag(2, 1.7, 2, Math.floor(random() * 1e6), 11 + Math.floor(random() * 6), detail));

/** A heap of stones that came down from a wall or the ceiling */
function heap(random: Random): BufferGeometry {
  const stones = Array.from({ length: 90 }, () => {
    const [away, angle, size] = [Math.sqrt(random()), random() * Math.PI * 2, 0.22 + random() ** 2 * 0.62];
    return boulder(size, size * (0.6 + random() * 0.4), size * (0.7 + random() * 0.5), Math.floor(random() * 1e5), 0.3, 1).rotateY(random() * 6).translate(Math.cos(angle) * away * 2.3, (1 - away) ** 1.2 * 1.75 + 0.05, Math.sin(angle) * away * 2);
  });
  return join(cone(2.4, 1.75, 9).scale(1, 1, 0.86).translate(0, 0.8, 0), ...stones);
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

/** Columns with six sides next to each other, of different heights */
function basalt(random: Random): BufferGeometry {
  const spots = [[0, 0], [1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87], [1.5, 0.87], [1.5, -0.87], [2, 0], [0, 1.74], [-1.5, 0.87]];
  return join(...spots.filter((_, index) => index === 0 || random() < 0.8).map(([x, z]) => {
    const height = Math.max(0.7, 5.4 - Math.hypot(x, z) * 1.5 + (random() - 0.5) * 2.4);
    return rod(0.56, 0.54, height, 6).rotateZ((random() - 0.5) * 0.05).translate(x, height / 2 - 0.3, z);
  }));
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
function shapesOf(kind: PropKind, color: number, random: Random): Shape[][] {
  const material = (tint: Color | number, extra = {}) => addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.92, ...extra }), { contrast: 0.7 });
  const wood = (tint: number) => addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.95 }), { contrast: 1, depth: 1.3, grain: [1, 0.2, 1] });
  /* the light on leaves comes from their shape alone */
  const foliage = () => new MeshStandardMaterial({ color: new Color(color).multiplyScalar(1.5), roughness: 0.85, vertexColors: true });
  switch (kind) {
    case "trees": {
      const bark = wood(0x4a3a2a);
      const leaves = foliage();
      return [0, 1, 2].map(() => tree(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: leaves }]);
    }
    case "palms": {
      const [bark, leaves] = [material(0x5a4a36), foliage()];
      return [0, 1, 2].map(() => palm(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: leaves }]);
    }
    case "ferns": {
      const leaves = foliage();
      return [0, 1].map(() => [{ geometry: fronds(random, 10, 1.5), material: leaves }]);
    }
    case "grass": {
      const blades = foliage();
      return [0, 1, 2].map(() => [{ geometry: grass(random), material: blades }]);
    }
    case "vines": {
      const leaves = foliage();
      return [0, 1, 2].map(() => [{ geometry: vine(random), material: leaves }]);
    }
    case "rubble": {
      const ground = material(color);
      return [0, 1, 2].map(() => [{ geometry: heap(random), material: ground }]);
    }
    case "conifers": {
      const [bark, needles] = [wood(0x2e2620), foliage()];
      return [0, 1, 2].map(() => conifer(random)).map(([trunk, crown]) => [{ geometry: trunk, material: bark }, { geometry: crown, material: needles }]);
    }
    case "deadTrees": {
      const bark = wood(color);
      return [0, 1, 2].map(() => [{ geometry: deadTree(random), material: bark }]);
    }
    case "fallenTrunks": {
      const bark = addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1, depth: 1.3, grain: [0.5, 1, 1] });
      return [0, 1, 2].map(() => [{ geometry: fallenTrunk(random), material: bark }]);
    }
    case "mushrooms": {
      const [stem, cap] = [material(0x6d6a7a), new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.5 })];
      return [0, 1].map(() => mushroom(random)).map(([foot, top]) => [{ geometry: foot, material: stem }, { geometry: top, material: cap }]);
    }
    case "corals": {
      const [stem, bulb] = [material(0x3a3a52), new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.35), emissive: color, emissiveIntensity: 0.75, roughness: 0.35 })];
      return [0, 1, 2].map(() => coral(random)).map(([foot, top]) => [{ geometry: foot, material: stem }, { geometry: top, material: bulb }]);
    }
    case "spires": {
      const dark = material(color);
      return [0, 1, 2].map(() => [{ geometry: spire(random), material: dark }]);
    }
    case "basalt": {
      const dark = material(color);
      return [0, 1, 2].map(() => [{ geometry: basalt(random), material: dark }]);
    }
    case "vases":
      return [[{ geometry: vase(), material: material(color, { metalness: 0.35, roughness: 0.55 }) }]];
    case "domes": {
      const [walls, roof] = [material(color), new MeshStandardMaterial({ color: 0xc78a2c, metalness: 0.55, roughness: 0.38 })];
      return [0, 1, 2].map(() => dome(random)).map(([tower, top]) => [{ geometry: tower, material: walls }, { geometry: top, material: roof }]);
    }
    case "islands": {
      const [tiles, below] = [material(color), material(0x2a2230)];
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

export function sizeOf(kind: PropKind, random: Random): number {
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
    case "conifers":
      return 0.8 + random() * 1.1;
    case "fallenTrunks":
      return 0.5 + random() * 0.6;
    case "spires":
      return 1 + random() * 1.8;
    case "basalt":
      return 0.8 + random() ** 1.5 * 1.9;
    case "islands":
      return 0.8 + random() * 1.4;
    default:
      return 0.8 + random() * 0.6;
  }
}

/** The same kind in a few shapes at many places. It disappears where the camera looks through it. */
export function scatter(kind: PropKind, color: number, places: Matrix4[], center: Vector3, random: Random): InstancedMesh[] {
  const variants = shapesOf(kind, color, random);
  const groups: Matrix4[][] = variants.map(() => []);
  for (const place of places) groups[Math.floor(random() * variants.length)].push(place);
  /* some shapes have the same material */
  const clear = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  return variants.flatMap((shapes, variant) => shapes.map(({ geometry, material }) => {
    if (!clear.has(material)) clear.set(material, clearView(material, center));
    const mesh = new InstancedMesh(geometry, clear.get(material), groups[variant].length);
    groups[variant].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }));
}

/** Places them around the ground, but never on it. */
export function buildProps(kinds: Prop[], site: Site): Group {
  const group = new Group();
  const radius = Math.max(site.halfWidth, site.halfDepth);
  kinds.forEach(({ kind, count, color, distance: [from, to] = [4 + radius * 0.12, 4 + radius * (kind === "pillars" ? 0.47 : 1.42)] }, kindIndex) => {
    const random = createRandom(31 + kindIndex * 17);
    const places: Matrix4[] = [];
    for (let index = 0; index < count; index++) {
      const angle = ((index + random() * 0.8) / count) * Math.PI * 2;
      const size = sizeOf(kind, random);
      const height = site.floor - 10 + (random() - 0.4) * 26 + random() * (site.top - site.floor);
      const place = site.at(angle, from + random() ** 1.6 * (to - from), height);
      if (site.isGround(place)) continue;
      if (!FLOATING.includes(kind)) place.y = site.groundAt(place.x, place.z) - 0.15 * size;
      const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI * 2);
      places.push(new Matrix4().compose(place, rotation, new Vector3(size, size, size)));
    }
    group.add(...scatter(kind, color, places, site.center, random));
  });
  return group;
}
