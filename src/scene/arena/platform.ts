import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Texture } from "three";
import { METERS } from "../space.ts";
import { walkOutline, type Blueprint, type Outline } from "./blueprint.ts";
import { paintFloor, type FloorLook } from "./floor-texture.ts";
import type { Floor } from "./heights.ts";

const GRID = 110;
const DETAIL_SIZE = 2.4;

export interface PlatformLook {
  floor: FloorLook;
  /** For floors that somebody built. Otherwise the ground is as uneven as the way of the players. */
  isFlat?: boolean;
  /** Of the walls below the edge */
  wall: number;
  /** How far they go down, in inches */
  depth: number;
  /** A low border around the edge */
  rim?: { width: number; height: number; color: number };
}

/** Adds fine structures that are too small for the texture of the whole floor. They move with the surface only if it is a body. */
export function addDetail(material: MeshStandardMaterial, detail: Texture, strength = 0.55, isBody = false): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: detail };
    /* not a part of the code, as materials with the same code share it */
    shader.uniforms.detailStrength = { value: strength * 2 };
    shader.uniforms.detailOnBody = { value: Number(isBody) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vDetailPosition;\nuniform float detailOnBody;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvDetailPosition = mix((modelMatrix * vec4(transformed, 1.0)).xyz, transformed * length(modelMatrix[0].xyz), detailOnBody);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vDetailPosition;\nuniform sampler2D detailMap;\nuniform float detailStrength;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 detailNormal = abs(normalize(cross(dFdx(vDetailPosition), dFdy(vDetailPosition))));
        vec2 detailUv = detailNormal.y > 0.6 ? vDetailPosition.xz : (detailNormal.x > detailNormal.z ? vDetailPosition.zy : vDetailPosition.xy);
        /* different sizes that do not fit into each other hide that it repeats */
        float detail = texture2D(detailMap, detailUv / ${DETAIL_SIZE.toFixed(1)}).r * 0.4 + texture2D(detailMap, detailUv / 0.7).r * 0.25
          + texture2D(detailMap, detailUv.yx / 13.7).r * 0.35;
        float detailFade = 1.0 - 0.75 * smoothstep(12.0, 65.0, length(vViewPosition));
        diffuseColor.rgb *= 1.0 + (detail - 0.5) * detailFade * detailStrength;`,
      );
  };
  return material;
}

export function createFloorMaterial(blueprint: Blueprint, look: FloorLook, detail: Texture): MeshStandardMaterial {
  const textures = paintFloor(blueprint, look);
  const material = new MeshStandardMaterial({ map: textures.color, bumpMap: textures.bump, bumpScale: 2.2, roughness: 0.88, metalness: 0.02, alphaTest: 0.5 });
  if (textures.glow) {
    material.emissiveMap = textures.glow;
    material.emissive.set(0xffffff);
    material.emissiveIntensity = 1.8;
  }
  return addDetail(material, detail);
}

function buildTop(blueprint: Blueprint, floor: Floor, look: FloorLook, detail: Texture): Mesh {
  const [minX, minY, maxX, maxY] = blueprint.rect;
  const segments = floor.isFlat ? 1 : GRID;
  const geometry = new PlaneGeometry((maxX - minX) * METERS, (maxY - minY) * METERS, segments, segments).rotateX(-Math.PI / 2);
  geometry.translate(((minX + maxX) / 2) * METERS, 0, (-(minY + maxY) / 2) * METERS);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) array[index + 1] = -floor.at(array[index] / METERS, -array[index + 2] / METERS) * METERS;
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, createFloorMaterial(blueprint, look, detail));
  mesh.receiveShadow = true;
  return mesh;
}

/** A band along the outline, from points given by the distance to the edge and the height above the floor */
export function sweep(outline: Outline, floor: Floor, profile: [out: number, up: number][]): BufferGeometry {
  const points = walkOutline(outline);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const { x, y, outX, outY, distance } of points) {
    const level = floor.at(x, y);
    profile.forEach(([out, up], index) => {
      positions.push((x + outX * out) * METERS, (up - level) * METERS, -(y + outY * out) * METERS);
      uvs.push(distance / 200, index);
    });
  }
  const size = profile.length;
  for (let point = 0; point < points.length - 1; point++) {
    for (let side = 0; side < size - 1; side++) {
      const start = point * size + side;
      indices.push(start, start + 1, start + size, start + 1, start + size + 1, start + size);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function buildPlatform(blueprint: Blueprint, floor: Floor, look: PlatformLook, detail: Texture): Group {
  const group = new Group();
  group.add(buildTop(blueprint, floor, look.floor, detail));
  const wallMaterial = addDetail(new MeshStandardMaterial({ color: look.wall, roughness: 0.95 }), detail, 0.8);
  const rimMaterial = look.rim && addDetail(new MeshStandardMaterial({ color: look.rim.color, roughness: 0.8 }), detail, 0.6);
  for (const outline of blueprint.outlines) {
    /* round platforms get narrower to the bottom, others would fold at their corners */
    const slope = blueprint.circle ? look.depth * 0.12 : 6;
    const wall = new Mesh(sweep(outline, floor, [[0, 0], [4, -look.depth * 0.12], [-4, -look.depth * 0.14], [-slope, -look.depth]]), wallMaterial);
    wall.receiveShadow = true;
    group.add(wall);
    if (!look.rim || !rimMaterial) continue;
    const { width, height } = look.rim;
    const rim = new Mesh(sweep(outline, floor, [[-width, -4], [-width, height], [width * 0.2, height], [width * 0.2, -20]]), rimMaterial);
    rim.castShadow = true;
    rim.receiveShadow = true;
    group.add(rim);
  }
  return group;
}
