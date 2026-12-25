import { Vector3 } from "three";
import type { Point } from "../replay/tracks.ts";

/** The game uses inches, the scene meters. */
export const METERS = 0.0254;

/** In the game z gets smaller higher up, in the scene y gets larger. */
export function toScene(point: Point | [number, number, number], result = new Vector3()): Vector3 {
  const [x, y, z] = Array.isArray(point) ? point : [point.x, point.y, point.z];
  return result.set(x * METERS, -z * METERS, -y * METERS);
}

/** For figures that look along +z, from the direction in the game that is counterclockwise from the east */
export function toHeading(facing: number): number {
  return facing + Math.PI / 2;
}
