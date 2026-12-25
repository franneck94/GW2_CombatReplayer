import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import type { Parts } from "../fixtures/parts.ts";

export const UP = new Vector3(0, 1, 0);

/** For something at an angle from the middle of the arena, so that its +z axis points there */
export function facingCenter(angle: number): Quaternion {
  return new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - angle);
}

/** Something that never changes */
export function still(...objects: Object3D[]): Parts {
  return { object: objects.length === 1 ? objects[0] : new Group().add(...objects), update: () => {} };
}

export function repeat(geometry: BufferGeometry, material: Material, places: Matrix4[], castsShadow = false): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  return mesh;
}

export function placed(position: Vector3, turn: Quaternion, size = 1, height = size): Matrix4 {
  return new Matrix4().compose(position, turn, new Vector3(size, height, size));
}
