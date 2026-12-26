/* What the palaces of the djinn consist of: walls with pillars and railings, gates, stairs, towers with golden domes, arches and banners */
import { Color, DoubleSide, MeshStandardMaterial, PlaneGeometry, type BufferGeometry } from "three";
import { box, cone, join, ring, rod, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { hideFromBehind } from "./tools.ts";

export const BAY = 9;
export const WALL = 7;
const GOLD = 0xc98a26;
const STEPS = 10;

const row = (count: number, width: number, build: (x: number) => BufferGeometry) => Array.from({ length: count }, (_, index) => build(-width / 2 + ((index + 0.5) / count) * width));
const railing = (width: number) => join(...row(Math.round(width / 0.9), width, (x) => turned([[0.09, 0], [0.16, 0.3], [0.08, 0.6], [0.12, 0.85]], 6).translate(x, 0, 0)), box(width, 0.2, 0.42).translate(0, 0.95, 0), box(width, 0.14, 0.5));

/** One part of the wall, which looks along +z */
export const wall = () => join(box(BAY, WALL, 1.6).translate(0, WALL / 2, -0.8), box(BAY, 0.9, 0.5).translate(0, 0.45, 0.2));
/** Its pillars, edges and railing are of a lighter stone. */
export const trims = () => join(
  box(BAY, 0.3, 0.3).translate(0, WALL - 1.5, 0.1), box(BAY, 0.2, 0.2).translate(0, 1.1, 0.1), box(BAY, 0.45, 1.1).translate(0, WALL - 0.2, 0.1),
  box(1.3, WALL - 0.4, 0.6).translate(-BAY / 2, WALL / 2 - 0.2, 0.25), box(1.6, 0.5, 0.9).translate(-BAY / 2, WALL - 0.75, 0.3), railing(BAY).translate(0, WALL, 0.2),
);
/** The frame of a wide and low gate */
export const gate = () => join(
  ...Array.from({ length: 13 }, (_, index) => {
    const angle = 0.42 + (index / 12) * (Math.PI - 0.84);
    return box(0.62, 0.72, 0.5).rotateZ(angle).translate(Math.cos(angle) * 3.5, Math.sin(angle) * 3.5 + 1.1, 0.25);
  }),
  ...[-1, 1].map((side) => box(0.62, 2.6, 0.5).translate(side * 3.2, 1.3, 0.25)),
);
export const stairs = () => join(
  ...Array.from({ length: STEPS }, (_, index) => box(7, WALL / STEPS, 0.85 * (STEPS - index)).translate(0, ((index + 0.5) * WALL) / STEPS, (0.85 * (STEPS - index)) / 2)),
  ...[-1, 1].flatMap((side) => [box(0.7, WALL * 0.62, 9.4).rotateX(Math.atan2(WALL, 8.5)).translate(side * 3.85, WALL * 0.36, 4.2), box(1.3, 1.9, 1.3).translate(side * 3.85, 0.95, 9.2), turned([[0.02, 1.9], [0.5, 2.1], [0.8, 2.7], [0.62, 3], [0.7, 3.1]], 12).translate(side * 3.85, 0, 9.2)]),
);

const DOME: [radius: number, height: number][] = [[1, 0], [1.09, 0.22], [1.07, 0.5], [0.9, 0.86], [0.6, 1.16], [0.28, 1.36], [0.09, 1.5], [0.05, 1.62], [0.1, 1.68], [0.08, 1.78], [0.02, 1.84], [0.004, 2.1]];

/** A tower with columns in front of blue tiles, and a dome with ribs. The radius is that of the dome. */
export function tower(radius: number, height: number, arcade: number, columns: number): { stone: BufferGeometry; tiles: BufferGeometry; gold: BufferGeometry } {
  const turn = (index: number) => (index / columns) * Math.PI * 2;
  const step = (Math.PI * 2 * radius) / columns;
  return {
    stone: join(
      turned([[radius * 1.02, 0], [radius * 0.98, height * 0.9], [radius * 1.2, height * 0.95], [radius * 1.24, height], [radius * 0.8, height + 0.1]], 24),
      ...Array.from({ length: columns }, (_, index) => join(rod(step * 0.09, step * 0.08, arcade * 0.72, 7).translate(0, arcade * 0.36, 0), box(step * 0.3, step * 0.14, step * 0.3).translate(0, arcade * 0.74, 0)).translate(0, height, radius * 1.06).rotateY(turn(index))),
      ...Array.from({ length: columns }, (_, index) => ring(step * 0.4, step * 0.08, Math.PI).translate(0, height + arcade * 0.74, radius * 1.04).rotateY(turn(index + 0.5))),
      turned([[radius * 0.9, height + arcade * 0.98], [radius * 1.16, height + arcade * 0.98], [radius * 1.22, height + arcade * 1.08], [radius * 0.9, height + arcade * 1.12]], 24),
    ),
    tiles: join(turned([[radius * 0.9, height], [radius * 0.9, height + arcade]], 24), turned([[radius * 1.03, height - arcade * 0.3], [radius * 1.03, height - arcade * 0.08]], 24)),
    gold: join(
      turned(DOME.map(([x, y]): [number, number] => [x * radius * 0.98, height + arcade * 1.1 + y * radius * 0.86]), 24),
      ...Array.from({ length: 12 }, (_, index) => turned(DOME.slice(0, 7).map(([x, y]): [number, number] => [x * radius * 1.015, height + arcade * 1.1 + y * radius * 0.86]), 1, 0, 0.09).rotateY((index / 12) * Math.PI * 2)),
    ),
  };
}

/** A high arch between two pillars, open below */
export const arch = () => join(
  ...[-1, 1].flatMap((side) => [box(2.4, 13, 2.4).translate(side * 5.2, 6.5, 0), box(3, 0.7, 3).translate(side * 5.2, 12.6, 0), box(3.1, 1.2, 3.1).translate(side * 5.2, 0.6, 0), box(1.1, 9, 0.3).translate(side * 5.2, 6.2, 1.3)]),
  ...Array.from({ length: 13 }, (_, index) => {
    const angle = ((index + 0.5) / 13) * Math.PI;
    return box(0.9, 1.15, 2).rotateZ(angle).translate(Math.cos(angle) * 4.4, Math.sin(angle) * 4.4 + 12.8, 0);
  }),
  box(13.6, 1, 2.8).translate(0, 18.2, 0), box(14.4, 0.5, 3.4).translate(0, 18.9, 0), ...[-1, 1].map((side) => box(2.4, 5, 2).translate(side * 5.6, 15.4, 0)), cone(0.5, 2, 6).translate(5.6, 20, 0), cone(0.5, 2, 6).translate(-5.6, 20, 0),
);

/** Cloth with folds that hangs down */
export function banner(): BufferGeometry {
  const geometry = new PlaneGeometry(3.4, 11, 14, 8).translate(0, -5.5, 0);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const [x, y] = [position.getX(index), position.getY(index)];
    position.setZ(index, Math.sin(x * 4.2) * 0.16 * (0.4 - y * 0.08));
    /* cut to a point below */
    if (y < -10.9) position.setY(index, y + Math.abs(x) * 1.1);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Wide stairs that go up from their foot at +z */
export const flight = (width: number, height: number, length: number, steps: number) => join(
  ...Array.from({ length: steps }, (_, index) => box(width, height / steps, (length * (steps - index)) / steps).translate(0, ((index + 0.5) * height) / steps, (length * (steps - index)) / steps / 2)),
  ...[-1, 1].flatMap((side) => [box(1.5, 1.8, Math.hypot(length, height)).rotateX(Math.atan2(height, length)).translate(side * (width / 2 + 0.7), height / 2 + 0.7, length / 2), box(2.2, 2.6, 2.2).translate(side * (width / 2 + 0.7), 1.3, length)]),
);

/** They are hidden from behind, so the +z axis of each piece has to lead to the arena. The trims are lighter than the stone of the walls. */
export function palaceMaterials(stone: number, tiles: number, cloth: number) {
  const surface = (color: number, extra = {}, contrast = 0.7) => hideFromBehind(addRelief(new MeshStandardMaterial({ color, roughness: 0.92, ...extra }), { contrast }));
  return {
    stone: surface(stone),
    trims: surface(new Color(stone).lerp(new Color(0xe8d8bc), 0.42).getHex()),
    tiles: surface(tiles, { roughness: 0.55, metalness: 0.15 }, 0.5),
    gold: surface(GOLD, { roughness: 0.36, metalness: 0.6 }, 0.35),
    dark: hideFromBehind(new MeshStandardMaterial({ color: 0x100c10, roughness: 1 })),
    cloth: hideFromBehind(addRelief(new MeshStandardMaterial({ color: cloth, roughness: 0.95, side: DoubleSide }), { contrast: 0.6, grain: [1, 0.3, 1] })),
  };
}
