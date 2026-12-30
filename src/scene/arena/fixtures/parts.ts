import { InstancedMesh, Matrix4, type BufferGeometry, type Material, type Object3D, type Texture } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { facingAt, positionAt, stateAt, type Point } from "../../../replay/tracks.ts";
import { toScene } from "../../space.ts";
import type { Theme } from "../theme.ts";

/** Ground that moves in the fight. All times are in milliseconds, and heights are those of the game, so they get smaller higher up. */
export interface MovingGround {
  /** At the start. Some effects are logged at this height, no matter where the ground is. */
  level: number;
  /** Whether it is below this place of the game */
  contains(x: number, y: number, time: number): boolean;
  heightAt(time: number): number;
}

/** A part of the arena that changes with the time, which is in milliseconds */
export interface Parts {
  object: Object3D;
  update(time: number): void;
  grounds?: MovingGround[];
  ledges?: Ledge[];
}

/** A small floor high above the main one, which does not move */
export interface Ledge {
  level: number;
  /** If it is not flat */
  levelAt?(x: number, y: number): number;
  contains(x: number, y: number): boolean;
}

export interface FixtureStyle {
  theme: Theme;
  detail: Texture;
}

export type FixtureBuilder = (fixtures: Fixture[], style: FixtureStyle) => Parts;

const point: Point = { x: 0, y: 0, z: 0 };

/** Moves an object to where a fixture is. Its x axis points to where the fixture looks. */
export function follow(object: Object3D, { path, facing }: Fixture, time: number): void {
  if (positionAt(path, time, point)) toScene(point, object.position);
  object.rotation.y = facingAt(facing, time, 0);
}

export function heightOf({ path }: Fixture, time: number): number {
  positionAt(path, time, point);
  return point.z;
}

/** What it does and for how many seconds. Before its first animation nothing happens. */
export function stateOf({ states }: Fixture, time: number): { name: string; since: number } {
  return stateAt(states, time) ?? { name: "", since: 0 };
}

export function instances(geometry: BufferGeometry, material: Material, places: Matrix4[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  /* they move, so the bounds of the first moment do not fit */
  mesh.frustumCulled = false;
  return mesh;
}

/** From 0 to 1, slow at both ends */
export function ease(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return t * t * (3 - 2 * t);
}
