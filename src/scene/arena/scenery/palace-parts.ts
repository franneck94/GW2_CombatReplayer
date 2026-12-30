/* What the palaces of the djinn consist of: gates, stairs and towers with golden domes */
import type { BufferGeometry } from "three";
import { box, join, ring, rod, turned } from "../../figure/geometry.ts";

/** The frame of a wide and low gate */
export const gate = () => join(
  ...Array.from({ length: 13 }, (_, index) => {
    const angle = 0.42 + (index / 12) * (Math.PI - 0.84);
    return box(0.62, 0.72, 0.5).rotateZ(angle).translate(Math.cos(angle) * 3.5, Math.sin(angle) * 3.5 + 1.1, 0.25);
  }),
  ...[-1, 1].map((side) => box(0.62, 2.6, 0.5).translate(side * 3.2, 1.3, 0.25)),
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

/** Wide stairs that go up from their foot at +z */
export const flight = (width: number, height: number, length: number, steps: number) => join(
  ...Array.from({ length: steps }, (_, index) => box(width, height / steps, (length * (steps - index)) / steps).translate(0, ((index + 0.5) * height) / steps, (length * (steps - index)) / steps / 2)),
  ...[-1, 1].flatMap((side) => [box(1.5, 1.8, Math.hypot(length, height)).rotateX(Math.atan2(height, length)).translate(side * (width / 2 + 0.7), height / 2 + 0.7, length / 2), box(2.2, 2.6, 2.2).translate(side * (width / 2 + 0.7), 1.3, length)]),
);
