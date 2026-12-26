/* A large arrow above the head of somebody, as the game shows it for the target of an attack. It can be seen through everything. */
import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, type Camera } from "three";
import type { Actor, HeadMark } from "../../replay/model.ts";
import type { ActorPlace } from "./skill-lights.ts";

/** In meters: the tip of the arrow above the head, and how much it goes up and down */
const HEIGHT = 1.5;
const BOB = 0.18;
/** From this distance on it grows, so that it does not get too small */
const NEAR = 24;

/** It points down to the origin and is about 1.5 m high. */
function arrowShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of [[0.62, 0.72], [0.27, 0.72], [0.27, 1.5], [-0.27, 1.5], [-0.27, 0.72], [-0.62, 0.72]]) shape.lineTo(x, y);
  shape.closePath();
  return shape;
}

export class HeadMarks {
  readonly group = new Group();
  private readonly arrows: { actor: number; marks: HeadMark[]; arrow: Group; color: MeshBasicMaterial }[];

  constructor(actors: Actor[]) {
    const geometry = new ShapeGeometry(arrowShape());
    const layer = { depthTest: false, depthWrite: false, transparent: true, toneMapped: false };
    const edge = new MeshBasicMaterial({ ...layer, color: "#06240c" });
    this.arrows = actors.flatMap(({ id, marks }) => {
      if (!marks?.length) return [];
      const color = new MeshBasicMaterial(layer);
      const back = new Mesh(geometry, edge);
      back.scale.set(1.24, 1.14, 1);
      back.position.y = -0.1;
      back.renderOrder = 4;
      const front = new Mesh(geometry, color);
      front.renderOrder = 5;
      const arrow = new Group().add(back, front);
      this.group.add(arrow);
      return [{ actor: id, marks, arrow, color }];
    });
  }

  update(time: number, placeOf: (actor: number) => ActorPlace | undefined, camera: Camera): void {
    for (const { actor, marks, arrow, color } of this.arrows) {
      const mark = marks.find(({ start, end }) => time >= start && time < end);
      const place = mark && placeOf(actor);
      arrow.visible = place !== undefined;
      if (!mark || !place) continue;
      color.color.set(mark.color);
      const size = Math.max(1, place.position.distanceTo(camera.position) / NEAR);
      arrow.position.copy(place.position).y += place.height + HEIGHT * size + BOB * Math.sin(time / 180);
      arrow.scale.setScalar(size);
      arrow.quaternion.copy(camera.quaternion);
    }
  }
}
