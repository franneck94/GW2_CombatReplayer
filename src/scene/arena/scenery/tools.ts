import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import type { Parts } from "../fixtures/parts.ts";

export const UP = new Vector3(0, 1, 0);

/** For something at an angle from the middle of the arena, so that its +z axis points there */
export function facingCenter(angle: number): Quaternion {
  return new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - angle);
}

/** Something that never changes */
export function still(...objects: Object3D[]): Parts {
  const object = new Group();
  for (const part of objects) object.add(part);
  return { object, update: () => {} };
}

export function repeat(geometry: BufferGeometry, material: Material, places: Matrix4[], castsShadow = false): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** A wall disappears while the camera is behind it, so that it never covers the arena. The +z axis of each piece leads to the arena. */
export function hideFromBehind<Kind extends Material>(material: Kind): Kind {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <fog_vertex>",
      `#include <fog_vertex>
      mat4 piece = modelMatrix * instanceMatrix;
      if (dot(cameraPosition - piece[3].xyz, piece[2].xyz) < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,
    );
  };
  material.customProgramCacheKey = () => `from behind ${key}`;
  return material;
}

/** The same for things that do not face the arena: removes what the camera looks through on its way to the middle. Single pieces disappear as a whole. */
export function clearView<Kind extends Material>(material: Kind, { x, z }: Vector3): Kind {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.arenaCenter = { value: [x, z] };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGroundPlace;")
      .replace("#include <fog_vertex>", `#include <fog_vertex>
      #ifdef USE_INSTANCING
        vGroundPlace = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
      #else
        vGroundPlace = (modelMatrix * vec4(position, 1.0)).xz;
      #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGroundPlace;\nuniform vec2 arenaCenter;")
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      vec2 fromCenter = vGroundPlace - arenaCenter;
      if (dot(cameraPosition.xz - arenaCenter, normalize(fromCenter)) > length(fromCenter)) discard;`);
  };
  material.customProgramCacheKey = () => `clear view ${key}`;
  return material;
}

/** For pillars and the like: what is so near to the camera that it would cover everything gets thinner until it is gone. In meters */
export function clearNearby<Kind extends Material>(material: Kind, [gone, whole]: [number, number]): Kind {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      float grid = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877, 0.569840)));
      if (smoothstep(${gone.toFixed(1)}, ${whole.toFixed(1)}, length(vViewPosition)) <= grid * 0.98) discard;`);
  };
  material.customProgramCacheKey = () => `clear nearby ${gone} ${whole} ${key}`;
  return material;
}

export function placed(position: Vector3, turn: Quaternion, size = 1, height = size): Matrix4 {
  return new Matrix4().compose(position, turn, new Vector3(size, height, size));
}
