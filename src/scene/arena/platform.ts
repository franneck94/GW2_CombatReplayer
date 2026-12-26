import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { walkOutline, type Blueprint, type Outline } from "./blueprint.ts";
import { paintFloor, type FloorLook } from "./floor-texture.ts";
import type { Floor } from "./heights.ts";
import { underside } from "./underside.ts";

const GRID = 110;

export interface PlatformLook {
  floor: FloorLook;
  /** For floors that somebody built. Otherwise the ground is as uneven as the way of the players. */
  isFlat?: boolean;
  /** Of the walls below the edge */
  wall: number;
  /** How far they go down, in inches */
  depth: number;
  /** Another part of the walls below them, a bit further inside */
  band?: { color: number; height: number };
  /** Rock that hangs below a floating platform. Its depth is a part of the width. */
  hanging?: { color: number; depth: number };
  /** A low border around the edge */
  rim?: { width: number; height: number; color: number };
}

export function createFloorMaterial(blueprint: Blueprint, look: FloorLook): MeshStandardMaterial {
  const textures = paintFloor(blueprint, look);
  const material = new MeshStandardMaterial({ map: textures.color, bumpMap: textures.bump, bumpScale: 2.2, roughness: 0.88, metalness: 0.02, alphaTest: 0.5 });
  if (textures.glow) {
    material.emissiveMap = textures.glow;
    material.emissive.set(0xffffff);
    material.emissiveIntensity = 1.8;
  }
  return addRelief(material);
}

function buildTop(blueprint: Blueprint, floor: Floor, look: FloorLook): Mesh {
  const [minX, minY, maxX, maxY] = blueprint.rect;
  const segments = floor.isFlat ? 1 : GRID;
  const geometry = new PlaneGeometry((maxX - minX) * METERS, (maxY - minY) * METERS, segments, segments).rotateX(-Math.PI / 2);
  geometry.translate(((minX + maxX) / 2) * METERS, 0, (-(minY + maxY) / 2) * METERS);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) array[index + 1] = -floor.at(array[index] / METERS, -array[index + 2] / METERS) * METERS;
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, createFloorMaterial(blueprint, look));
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

export function buildPlatform(blueprint: Blueprint, floor: Floor, look: PlatformLook): Group {
  const group = new Group();
  group.add(buildTop(blueprint, floor, look.floor));
  const wallMaterial = addRelief(new MeshStandardMaterial({ color: look.wall, roughness: 0.95 }), { contrast: 0.8 });
  const rimMaterial = look.rim && addRelief(new MeshStandardMaterial({ color: look.rim.color, roughness: 0.8 }), { contrast: 0.6 });
  for (const outline of blueprint.outlines) {
    /* round platforms get narrower to the bottom, others would fold at their corners */
    const slope = blueprint.circle ? look.depth * 0.12 : 6;
    const wall = new Mesh(sweep(outline, floor, [[0, 0], [4, -look.depth * 0.12], [-4, -look.depth * 0.14], [-slope, -look.depth]]), wallMaterial);
    wall.receiveShadow = true;
    group.add(wall);
    if (look.hanging) {
      const [minX, minY, maxX, maxY] = blueprint.rect;
      const rock = new Mesh(underside(outline, floor, look.depth, Math.min(maxX - minX, maxY - minY) * look.hanging.depth), addRelief(new MeshStandardMaterial({ color: look.hanging.color, roughness: 0.95, side: DoubleSide }), { contrast: 1 }));
      group.add(rock);
    }
    if (look.band) {
      const end = look.depth + look.band.height;
      group.add(new Mesh(sweep(outline, floor, [[-slope - 14, -look.depth + 2], [-slope - 18, -end], [-slope - 260, -end - 6]]), addRelief(new MeshStandardMaterial({ color: look.band.color, roughness: 0.6, metalness: 0.25 }))));
    }
    if (!look.rim || !rimMaterial) continue;
    const { width, height } = look.rim;
    const rim = new Mesh(sweep(outline, floor, [[-width, -4], [-width, height], [width * 0.2, height], [width * 0.2, -20]]), rimMaterial);
    rim.castShadow = true;
    rim.receiveShadow = true;
    group.add(rim);
  }
  return group;
}
