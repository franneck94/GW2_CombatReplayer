/* The walls of the labyrinth that is carved into the floor of the Vale Guardian. Its lines shine while a third of the floor is dangerous. */
import { createRandom } from "../random.ts";
import type { Point } from "./carver.ts";

export const SECTOR = (Math.PI * 2) / 3;
/** The first third is that in the south, with y to the south. */
export const SOUTH = Math.PI / 2;
/** As parts of the radius */
const RINGS = [0.25, 0.36, 0.455, 0.57, 0.69, 0.855, 0.975];
/** Between the points of a bent line, in meters */
const STEP = 0.6;

const polar = (radius: number, angle: number): Point => [Math.cos(angle) * radius, Math.sin(angle) * radius];

function bend(radius: number, from: number, to: number): Point[] {
  const steps = Math.max(1, Math.ceil(((to - from) * radius) / STEP));
  return Array.from({ length: steps + 1 }, (_, step) => polar(radius, from + ((to - from) * step) / steps));
}

/** Lines in meters for one third, whose middle is at the angle 0. Between the rings are walls at some angles, and here and there a part of a ring is missing. */
export function labyrinth(radius: number, sector: number): Point[][] {
  const random = createRandom(31 + sector * 7);
  const reach = SECTOR / 2 - 0.02;
  return RINGS.flatMap((part, index) => {
    const own = part * radius;
    const walls: Point[][] = [];
    for (let angle = -reach; angle < reach; ) {
      const end = Math.min(reach, angle + (2.5 + random() * 9) / own);
      if (random() < 0.88 || index > 4) walls.push(bend(own, angle, end));
      angle = end + (index > 4 ? 0 : 0.9 / own);
    }
    const next = (RINGS[index + 1] ?? 1) * radius;
    for (let wall = -reach + 0.1; wall < reach; wall += (2.2 + random() * 4) / own) {
      /* there is the sign */
      if (Math.abs(wall) < 0.17 && part > 0.4 && part < 0.6) continue;
      const middle = own + (next - own) * (0.35 + random() * 0.4);
      const isWhole = random() < 0.55;
      walls.push([polar(own, wall), polar(isWhole ? next : middle, wall)]);
      if (!isWhole) walls.push(bend(middle, wall, wall + 1.8 / middle));
    }
    return walls;
  });
}
