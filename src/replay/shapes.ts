import type { GroundShape } from "./model.ts";

/** Of a circle or pie at a time in milliseconds, as some of them become larger */
export function radiusAt({ size: [last], startRadius: first = last, start, end }: GroundShape, time: number): number {
  return first + (last - first) * Math.min(1, Math.max(0, (time - start) / Math.max(1, end - start)));
}

/** The inner and the outer radius of a doughnut at a time. A shockwave becomes larger. */
export function doughnutAt({ size: [inner, outer], startRadius: first = outer, start, end }: GroundShape, time: number): [inner: number, outer: number] {
  const radius = first + (outer - first) * Math.min(1, Math.max(0, (time - start) / Math.max(1, end - start)));
  return [Math.max(0, radius - outer + inner), radius];
}

/** Its direction at a time in radians, for shapes that do not turn with an actor */
export function turnAt({ rotation, spin = 0, start }: GroundShape, time: number): number {
  return rotation === "facing" ? 0 : rotation + (spin * (time - start)) / 1000;
}
