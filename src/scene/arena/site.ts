import { Vector3 } from "three";
import { METERS } from "../space.ts";
import { areaOf, walkOutline, type Blueprint } from "./blueprint.ts";

const DIRECTIONS = 72;

/** On the edge of the ground, in the scene */
export interface EdgePlace {
  x: number;
  z: number;
  /** Turns the +z axis to the ground */
  angle: number;
}

/** What the camera looks at, for all arenas that are so wide that this is often far from their middle */
export const FOCUS = new Vector3();

/** The surroundings of a platform: tells how far its ground goes in each direction. All lengths are in meters. */
export class Site {
  /** The largest distance from the middle to the edge */
  readonly radius: number;
  readonly center: Vector3;
  /** Nothing that stands around it may cover this place. */
  readonly view: Vector3;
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
    /** The height of the ground around the platform at a place in the scene */
    readonly groundAt: (x: number, z: number) => number = () => surface,
    /** That of the platform */
    readonly floorAt: (x: number, z: number) => number = () => floor,
    isWide = false,
  ) {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    this.center = new Vector3(((minX + maxX) / 2) * METERS, floor, (-(minY + maxY) / 2) * METERS);
    this.view = isWide ? FOCUS : this.center;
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

  /** Places on the edges with the same distance between them, for each of the platforms */
  edges(step: number): EdgePlace[][] {
    return this.blueprint.outlines
      .filter((outline) => areaOf(outline) > 0)
      .map((outline) => {
        const points = walkOutline(outline);
        const length = points.at(-1)!.distance * METERS;
        const count = Math.max(3, Math.round(length / step));
        let index = 0;
        return Array.from({ length: count }, (_, place) => {
          const distance = (place / count) * (length / METERS);
          while (points[index + 1].distance < distance) index++;
          const [from, to] = [points[index], points[index + 1]];
          const part = (distance - from.distance) / (to.distance - from.distance || 1);
          return { x: (from.x + (to.x - from.x) * part) * METERS, z: -(from.y + (to.y - from.y) * part) * METERS, angle: Math.atan2(-from.outX, from.outY) };
        });
      });
  }

  isGround({ x, z }: { x: number; z: number }): boolean {
    return this.blueprint.isGround(x / METERS, -z / METERS);
  }

  /** How far it is from a place to the next edge, or 0 on the ground */
  distanceTo(place: { x: number; z: number }): number {
    if (this.isGround(place)) return 0;
    const [x, y] = [place.x / METERS, -place.z / METERS];
    return this.blueprint.outlines.reduce((nearest, outline) => outline.reduce((best, point) => Math.min(best, Math.hypot(point[0] - x, point[1] - y)), nearest), Infinity) * METERS;
  }

  /** Whether there is a platform within this distance */
  isNearGround({ x, z }: { x: number; z: number }, distance: number): boolean {
    return [0, 1, 2, 3, 4, 5, 6, 7].some((step) => this.isGround({ x: x + Math.cos((step * Math.PI) / 4) * distance, z: z + Math.sin((step * Math.PI) / 4) * distance }));
  }
}
