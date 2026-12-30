import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { isOnFloor, layOnFloor, type BakedFloor } from "./baked-floor.ts";
import { walkOutline, type Blueprint, type Outline } from "./blueprint.ts";
import { paintFloor, type FloorLook } from "./floor-texture.ts";
import { createFrieze, FRIEZE_HEIGHT, type Frieze } from "./frieze.ts";
import type { Floor } from "./heights.ts";
import { brickMaterial } from "./scenery/bricks.ts";
import { underside } from "./underside.ts";

const GRID = 110;
/** For very large ones, so many meters between the points of an uneven floor, and at most so many of them */
const [SPACING, LARGEST_GRID] = [1.8, 190];

export interface PlatformLook {
  floor: FloorLook;
  /** For floors that somebody built. Otherwise the ground is as uneven as the way of the players. */
  isFlat?: boolean;
  /** Of the walls below the edge */
  wall: number;
  /** How far they go down, in inches */
  depth: number;
  /** The walls can consist of high stones, with ledges at these depths around them. All lengths are in meters, and the color is hue, saturation and lightness. */
  staves?: { tint: [number, number, number]; width: number; height: number; ledges: number[] };
  /** Carved scrolls along the top of the walls */
  frieze?: Frieze;
  /** Another part of the walls below them, a bit further inside */
  band?: { color: number; height: number };
  /** Rock that hangs below a floating platform. Its depth is a part of the width. */
  hanging?: { color: number; depth: number };
  /** A low border around the edge */
  rim?: { width: number; height: number; color: number };
}

export function createFloorMaterial(blueprint: Blueprint, look: FloorLook, baked?: BakedFloor): MeshStandardMaterial {
  const textures = paintFloor(blueprint, look);
  if (baked) layOnFloor(textures, baked, blueprint.rect);
  const material = new MeshStandardMaterial({ map: textures.color, bumpMap: textures.bump, bumpScale: 2.2, roughness: 0.88, metalness: 0.02, alphaTest: 0.5 });
  if (textures.glow) {
    material.emissiveMap = textures.glow;
    material.emissive.set(0xffffff);
    material.emissiveIntensity = 1.8;
  }
  /* a real floor has its own stones, so the made up ones are weak on it */
  return addRelief(material, baked && { contrast: 0.2, depth: 0.4 });
}

function buildTop(blueprint: Blueprint, floor: Floor, look: FloorLook, baked?: BakedFloor): Mesh {
  const [minX, minY, maxX, maxY] = blueprint.rect;
  const segments = floor.isFlat ? 1 : Math.round(Math.min(LARGEST_GRID, Math.max(GRID, (Math.max(maxX - minX, maxY - minY) * METERS) / SPACING)));
  const geometry = new PlaneGeometry((maxX - minX) * METERS, (maxY - minY) * METERS, segments, segments).rotateX(-Math.PI / 2);
  geometry.translate(((minX + maxX) / 2) * METERS, 0, (-(minY + maxY) / 2) * METERS);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) array[index + 1] = -floor.at(array[index] / METERS, -array[index + 2] / METERS) * METERS;
  geometry.computeVertexNormals();
  const own = baked && isOnFloor(baked, blueprint.rect, floor.level) ? baked : undefined;
  const mesh = new Mesh(geometry, createFloorMaterial(blueprint, look, own));
  mesh.receiveShadow = true;
  return mesh;
}

/** Of a ledge, in inches */
const LEDGE = { width: 15, height: 26 };

/** Down the wall, which gets narrower to its foot, with a step around it at each ledge */
function staveProfile(depth: number, slope: number, ledges: number[]): [out: number, up: number][] {
  const steps = ledges.flatMap((meters): [number, number][] => {
    const down = meters / METERS;
    const out = (-slope * down) / depth;
    return [[out, -down], [out + LEDGE.width, -down - 3], [out + LEDGE.width, -down - LEDGE.height], [out, -down - LEDGE.height - 8]];
  });
  return [[0, 0], ...steps, [-slope, -depth]];
}

/** A band along the outline, from points given by the distance to the edge and the height above the floor. Its texture coordinates are in meters. */
export function sweep(outline: Outline, floor: Floor, profile: [out: number, up: number][]): BufferGeometry {
  const points = walkOutline(outline);
  const lengths = profile.map((_, index) => profile.slice(1, index + 1).reduce((sum, [out, up], step) => sum + Math.hypot(out - profile[step][0], up - profile[step][1]), 0) * METERS);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const { x, y, outX, outY, distance } of points) {
    const level = floor.at(x, y);
    profile.forEach(([out, up], index) => {
      positions.push((x + outX * out) * METERS, (up - level) * METERS, -(y + outY * out) * METERS);
      uvs.push(distance * METERS, lengths[index]);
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

export function buildPlatform(blueprint: Blueprint, floor: Floor, look: PlatformLook, baked?: BakedFloor): Group {
  const group = new Group();
  group.add(buildTop(blueprint, floor, look.floor, baked));
  const { staves } = look;
  const wallMaterial = staves
    ? brickMaterial({ tint: staves.tint, spread: 0.42, joint: "#12141a", length: [staves.height * 0.6, staves.height * 1.3], row: staves.width, gap: 0.1, size: staves.width * 9, isUpright: true, dirt: { colors: ["#1c1f26", "#59606c"], amount: 0.2 } }, { contrast: 0.8 })
    : addRelief(new MeshStandardMaterial({ color: look.wall, roughness: 0.95 }), { contrast: 0.8 });
  const frieze = look.frieze && createFrieze(look.frieze);
  const rimMaterial = look.rim && addRelief(new MeshStandardMaterial({ color: look.rim.color, roughness: 0.8 }), { contrast: 0.6 });
  for (const outline of blueprint.outlines) {
    /* round platforms get narrower to the bottom, others would fold at their corners */
    const slope = blueprint.circle ? look.depth * 0.12 : 6;
    const wall = new Mesh(sweep(outline, floor, staves ? staveProfile(look.depth, slope, staves.ledges) : [[0, 0], [4, -look.depth * 0.12], [-4, -look.depth * 0.14], [-slope, -look.depth]]), wallMaterial);
    wall.receiveShadow = true;
    group.add(wall);
    if (frieze) group.add(new Mesh(sweep(outline, floor, [[7, -2], [7, -FRIEZE_HEIGHT / METERS]]), frieze));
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
