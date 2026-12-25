import type { GroundShape } from "./model.ts";

/** Of a circle or pie at a time in milliseconds, as some of them become larger */
export function radiusAt({ size: [last], startRadius: first = last, start, end }: GroundShape, time: number): number {
  return first + (last - first) * Math.min(1, Math.max(0, (time - start) / Math.max(1, end - start)));
}
