import { Vector3 } from "three";
import { METERS } from "../space.ts";
import type { Blueprint } from "./blueprint.ts";

const DIRECTIONS = 72;

/** The surroundings of a platform: tells how far its ground goes in each direction. All lengths are in meters. */
export class Site {
  /** The largest distance from the middle to the edge */
  readonly radius: number;
  readonly center: Vector3;
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly isRound: boolean;
  private readonly reaches: number[];

  /** The surface is the water or ground around the platform. */
  constructor(
    private readonly blueprint: Blueprint,
    readonly surface: number,
    readonly floor: number,
    /** The height of the highest platform */
    readonly top = floor,
  ) {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    this.center = new Vector3(((minX + maxX) / 2) * METERS, floor, (-(minY + maxY) / 2) * METERS);
    this.halfWidth = ((maxX - minX) / 2) * METERS;
    this.halfDepth = ((maxY - minY) / 2) * METERS;
    this.isRound = blueprint.circle !== undefined;
    const farthest = new Array<number>(DIRECTIONS).fill(0);
    for (const [x, y] of blueprint.outlines.flat()) {
      const [east, south] = [x * METERS - this.center.x, -y * METERS - this.center.z];
      const direction = Math.floor((Math.atan2(south, east) / (Math.PI * 2) + 1) * DIRECTIONS) % DIRECTIONS;
      farthest[direction] = Math.max(farthest[direction], Math.hypot(east, south));
    }
    this.radius = Math.max(...farthest);
    const around = (values: number[], index: number) => [-2, -1, 0, 1, 2].map((step) => values[(index + step + DIRECTIONS) % DIRECTIONS]);
    /* first wider, so that being smoother does not cut off corners */
    const wide = farthest.map((_, index) => Math.max(...around(farthest, index)));
    this.reaches = wide.map((_, index) => around(wide, index).reduce((sum, value) => sum + value, 0) / 5);
  }

  /** The distance from the middle to the edge. The angle goes from the east to the south. */
  reach(angle: number): number {
    const position = ((angle / (Math.PI * 2)) % 1 + 1) % 1 * DIRECTIONS;
    const index = Math.floor(position);
    const [from, to] = [this.reaches[index % DIRECTIONS], this.reaches[(index + 1) % DIRECTIONS]];
    return from + (to - from) * (position - index);
  }

  /** A place next to the platform, with its distance from the edge */
  at(angle: number, distance: number, height: number): Vector3 {
    const radius = this.reach(angle) + distance;
    return new Vector3(this.center.x + Math.cos(angle) * radius, height, this.center.z + Math.sin(angle) * radius);
  }

  isGround({ x, z }: Vector3): boolean {
    return this.blueprint.isGround(x / METERS, -z / METERS);
  }
}
