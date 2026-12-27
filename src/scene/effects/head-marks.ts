/* A sign above the head of somebody: the large arrow that the game shows for the target of an attack, a small shard or orb. It can be seen through everything. */
import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, type BufferGeometry, type Camera } from "three";
import type { Actor, HeadMark } from "../../replay/model.ts";
import type { ActorPlace } from "./skill-lights.ts";

/** In meters: the tip of the arrow above the head, and how much it goes up and down */
const HEIGHT = 1.5;
const BOB = 0.18;
/** From this distance on it grows, so that it does not get too small */
const NEAR = 24;
/** In meters: the tip of the shard above the head */
const SHARD_HEIGHT = 0.4;
/** Above the name of the tank */
const TANK_HEIGHT = 1.1;

/** It points down to the origin and is about 1.5 m high. */
function arrowShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [[0.62, 0.72], [0.27, 0.72], [0.27, 1.5], [-0.27, 1.5], [-0.27, 0.72], [-0.62, 0.72]]) shape.lineTo(x, y);
  shape.closePath();
  return shape;
}

/** A diamond over the tank, about 0.8 m high */
function diamondShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [[0.34, 0.4], [0, 0.8], [-0.34, 0.4]]) shape.lineTo(x, y);
  shape.closePath();
  return shape;
}

/** A star over somebody who cannot do anything, about 0.7 m high */
function starShape(): Shape {
  const shape = new Shape();
  for (let corner = 0; corner < 10; corner++) {
    const angle = (corner * Math.PI) / 5;
    const radius = corner % 2 === 0 ? 0.36 : 0.15;
    const [x, y] = [Math.sin(angle) * radius, 0.36 + Math.cos(angle) * radius];
    if (corner === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/** The orb that somebody carries, about 0.6 m high */
function orbShape(): Shape {
  return new Shape().absarc(0, 0.3, 0.3, 0, Math.PI * 2, false) as Shape;
}

/** A small crystal that points down to the origin, about 0.6 m high */
function shardShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [[0.14, 0.23], [0.09, 0.5], [0, 0.6], [-0.11, 0.43], [-0.13, 0.19]]) shape.lineTo(x, y);
  shape.closePath();
  return shape;
}

export class HeadMarks {
  readonly group = new Group();
  private readonly shapes: Record<NonNullable<HeadMark["symbol"]> | "arrow", BufferGeometry>;
  private readonly signs: { actor: number; marks: HeadMark[]; sign: Group; back: Mesh; front: Mesh; color: MeshBasicMaterial }[];

  constructor(actors: Actor[]) {
    const [arrow, shard] = [new ShapeGeometry(arrowShape()), new ShapeGeometry(shardShape())];
    this.shapes = { arrow, shard, tank: new ShapeGeometry(diamondShape()), stun: new ShapeGeometry(starShape()), orb: new ShapeGeometry(orbShape()) };
    const layer = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false };
    const edge = new MeshBasicMaterial({ ...layer, color: "#06240c" });
    this.signs = actors.flatMap(({ id, marks }) => {
      if (!marks?.length) return [];
      const color = new MeshBasicMaterial(layer);
      const back = new Mesh(arrow, edge);
      back.renderOrder = 4;
      const front = new Mesh(arrow, color);
      front.renderOrder = 5;
      const sign = new Group().add(back, front);
      this.group.add(sign);
      return [{ actor: id, marks, sign, back, front, color }];
    });
  }

  update(time: number, placeOf: (actor: number) => ActorPlace | undefined, camera: Camera): void {
    for (const { actor, marks, sign, back, front, color } of this.signs) {
      const mark = marks.find(({ start, end }) => time >= start && time < end);
      const place = mark && placeOf(actor);
      sign.visible = place !== undefined;
      if (!mark || !place) continue;
      color.color.set(mark.color);
      const symbol = mark.symbol ?? "arrow";
      back.geometry = front.geometry = this.shapes[symbol];
      /* the edge around the sign: the small shard needs a relatively wider one */
      const [wide, high] = symbol === "shard" ? [1.4, 1.22] : [1.24, 1.14];
      back.scale.set(wide, high, 1);
      back.position.y = symbol === "shard" ? -0.08 : -0.1;
      const size = Math.max(1, place.position.distanceTo(camera.position) / NEAR);
      /* the arrow points at somebody and moves, the shard only stays with who carries it */
      const above = symbol === "arrow" ? HEIGHT + (BOB * Math.sin(time / 180)) / size : symbol === "tank" ? TANK_HEIGHT : SHARD_HEIGHT;
      sign.position.copy(place.position).y += place.height + above * size;
      sign.scale.setScalar(size);
      sign.quaternion.copy(camera.quaternion);
    }
  }
}
