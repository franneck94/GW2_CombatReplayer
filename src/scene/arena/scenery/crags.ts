/* Huge rocks that hang in the air around an arena, and what is left of the buildings that stood on them */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { box, crag, join, ring, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Crags {
  kind: "crags";
  color: number;
  /** Grows on what faces up */
  moss?: number;
  count: number;
  gap: [from: number, to: number];
  /** Of their upper side above the floor */
  height: [from: number, to: number];
  /** How wide they are */
  size: [from: number, to: number];
  /** On some of them stands a broken tower, or a small platform of the asura with lights. */
  ruins?: { kind: "tower" | "station"; color: number; glow: number; share: number };
}

const VARIANTS = 3;

/** Broad above and pointed below, for a width of 1. Its upper side is at the height 0. */
function rock(random: () => number): BufferGeometry {
  const parts = [[0, 1, 0.62, 0], [0.42, 0.72, 0.8, 0.1], [0.92, 0.46, 0.85, 0.12], [1.42, 0.26, 0.8, 0.14]].flatMap(([depth, width, height, shift], index) =>
    Array.from({ length: index === 0 ? 3 : 2 }, (_, piece) => crag(width * (0.75 + random() * 0.4), height, width * (0.7 + random() * 0.4), Math.floor(random() * 1e6), 11, index === 3 ? 3 : 4)
      .rotateY(random() * 6).translate((random() - 0.5) * (shift + 0.35 * width), -depth - height * 0.42 + piece * 0.04, (random() - 0.5) * (shift + 0.35 * width))));
  return join(...parts);
}

/** Round, with storeys, windows and a broken top. It leans a bit. */
function tower(random: () => number): [stone: BufferGeometry, light: BufferGeometry] {
  const blocks = Array.from({ length: 14 }, (_, index) => {
    const height = 0.4 + random() * 2.6;
    return box(1.15, height, 0.6).translate(0, 8 + height / 2, 2.1).rotateY((index / 14) * Math.PI * 2);
  });
  const windows = [0, 1, 2, 3, 4, 5].flatMap((side) => [2.6, 5.9].map((height) => ({ side: (side / 6) * Math.PI * 2, height })));
  return [
    join(
      rod(2.6, 2.4, 8, 14).translate(0, 4, 0), ...blocks, ...[0.3, 4.2, 7.9].map((height) => rod(2.85, 2.85, 0.45, 14).translate(0, height, 0)),
      ...windows.map(({ side, height }) => join(...[-0.55, 0.55].map((x) => box(0.2, 1.7, 0.35).translate(x, height, 2.4)), box(1.4, 0.25, 0.4).translate(0, height + 0.95, 2.4)).rotateY(side)),
      ...Array.from({ length: 9 }, () => box(0.9 + random(), 0.6 + random() * 0.5, 0.8).rotateY(random() * 3).translate((random() - 0.5) * 9, 0.25, (random() - 0.5) * 9)),
    ).rotateZ(0.09),
    join(...windows.map(({ side, height }) => box(0.9, 1.6, 0.1).translate(0, height, 2.42).rotateY(side))).rotateZ(0.09),
  ];
}

/** Two plates above each other, with a gate and lines of light */
function station(): [stone: BufferGeometry, light: BufferGeometry] {
  return [
    join(box(7, 0.6, 7).translate(0, 0.6, 0), box(5, 0.7, 5).translate(0, 0, 0), ...[-2.6, 2.6].map((x) => box(0.8, 5, 1).translate(x, 3.2, 0)), box(7, 0.8, 1.2).translate(0, 5.9, 0), box(3, 0.5, 1.4).translate(0, 6.5, 0), ...[0, 1, 2, 3].map((side) => box(1.1, 1.3, 1.1).translate(3.1, 1.2, 3.1).rotateY((side * Math.PI) / 2))),
    join(...[0, 1, 2, 3].map((side) => box(5.4, 0.16, 0.1).translate(0, 0.62, 3.52).rotateY((side * Math.PI) / 2)), ...[-2.15, 2.15].map((x) => box(0.12, 4.4, 0.3).translate(x, 3.2, 0)), ring(1.1, 0.1).translate(0, 3.4, 0)),
  ];
}

export function buildCrags({ color, moss, count, gap, height, size, ruins }: Crags, site: Site): Parts {
  const random = createRandom(count * 11 + Math.round(size[1]));
  const between = ([from, to]: [number, number]) => from + random() * (to - from);
  const places: Matrix4[][] = Array.from({ length: VARIANTS }, () => []);
  const standing: Matrix4[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.75) / count) * Math.PI * 2;
    const [width, away] = [between(size), between(gap)];
    const place = site.at(angle, away + width / 2, site.floor + between(height));
    if (site.isNearGround(place, width * 0.7)) continue;
    const turn = new Quaternion().setFromAxisAngle(UP, random() * 6);
    places[index % VARIANTS].push(new Matrix4().compose(place, turn, new Vector3(width, width * (0.85 + random() * 0.8), width)));
    if (!ruins || random() > ruins.share) continue;
    const scale = Math.min(1.7, width / 9);
    standing.push(new Matrix4().compose(place.clone().setY(place.y - width * 0.03), turn, new Vector3(scale, scale, scale)));
  }
  const surface = (tint: number, cover?: number) => clearView(addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.95 }), { contrast: 0.95, depth: 1.3, cover: cover === undefined ? undefined : { color: cover, amount: 0.5, size: 5 } }), site.center);
  const stone = surface(color, moss);
  const meshes = places.map((own) => repeat(rock(random), stone, own));
  if (ruins && standing.length > 0) {
    const [building, light] = ruins.kind === "tower" ? tower(random) : station();
    meshes.push(repeat(building, surface(ruins.color), standing), repeat(light, clearView(new MeshStandardMaterial({ color: 0x08080a, emissive: ruins.glow, emissiveIntensity: 1.1 }), site.center), standing));
  }
  return still(...meshes);
}
