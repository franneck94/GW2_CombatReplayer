/* Buildings of Cantha with curved roofs, and the red railings of their terraces */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Texture } from "three";
import { box, join, rod } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { addDetail } from "../platform.ts";
import { createRandom } from "../random.ts";
import type { EdgePlace, Site } from "../site.ts";
import { repeat, still, UP } from "./tools.ts";

export interface PagodaLook {
  wall: number;
  roof: number;
  /** In the windows, from the most to the least frequent */
  lights: number[];
}

export interface Pagodas extends PagodaLook {
  kind: "pagodas";
  count: number;
  gap: [from: number, to: number];
}

/** The top is where the walls of the highest storey end, or a flat roof where somebody can stand. */
export interface PagodaPlace {
  x: number;
  z: number;
  top: number;
  turn: number;
  /** Half of the size at the top */
  width: number;
  depth: number;
  storeys: number;
  hasFlatRoof?: boolean;
}

const STOREY = 4.6;
const OVERHANG = 2.3;
/** They stand far below in the city. */
const BASE = 45;
/** Between a building and the arena, in meters */
const CLEARANCE = 15;

/** From an inner rectangle down to the eaves, with corners that are bent upward */
function roof(width: number, depth: number, inner: number, overhang: number, rise: number): BufferGeometry {
  const [rows, columns] = [5, 14];
  const positions: number[] = [];
  const point = (side: number, row: number, column: number) => {
    const [out, along] = [row / rows, (column / columns) * 2 - 1];
    const size = (half: number) => half * inner + (half * (1 - inner) + overhang) * out;
    const height = rise * (1 - out) ** 1.6 + 1.15 * out ** 2 * Math.abs(along) ** 5;
    const [x, z] = side % 2 === 0 ? [along * size(width), size(depth)] : [along * size(depth), size(width)];
    return new Vector3(x, height, z).applyAxisAngle(UP, (side * Math.PI) / 2).toArray();
  };
  for (let side = 0; side < 4; side++) {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [a, b, c, d] = [point(side, row, column), point(side, row + 1, column), point(side, row + 1, column + 1), point(side, row, column + 1)];
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  /* the ridges */
  const beams = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => {
    const [from, to] = [new Vector3(x * width * inner, rise, z * depth * inner), new Vector3(x * (width + overhang), 1.3, z * (depth + overhang))];
    return box(0.3, from.distanceTo(to), 0.3).applyQuaternion(new Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize())).translate(...from.lerp(to, 0.5).toArray());
  });
  return join(geometry, ...beams);
}

interface Building {
  walls: BufferGeometry[];
  roofs: BufferGeometry[];
  /** One list for each color of light */
  windows: BufferGeometry[][];
}

function addPagoda(building: Building, { x, z, top, turn, width, depth, storeys, hasFlatRoof }: PagodaPlace, random: () => number): void {
  /* the floor of a terrace lies on its roof */
  const place = new Matrix4().makeRotationY(turn).setPosition(x, hasFlatRoof ? top - 0.3 : top, z);
  const add = (list: BufferGeometry[], geometry: BufferGeometry) => list.push(geometry.applyMatrix4(place));
  for (let storey = 0; storey < storeys; storey++) {
    const level = -(storey + 1) * STOREY;
    /* wider at the bottom */
    const [halfWidth, halfDepth] = [width + storey * 0.7, depth + storey * 0.7];
    add(building.walls, box(halfWidth * 2, STOREY, halfDepth * 2).translate(0, level + STOREY / 2, 0));
    for (const [sideX, sideZ] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(building.walls, rod(0.26, 0.26, STOREY, 6).translate(sideX * halfWidth, level + STOREY / 2, sideZ * halfDepth));
    if (storey > 0) add(building.roofs, roof(halfWidth, halfDepth, 0.8, OVERHANG, 1.9).translate(0, level + STOREY - 0.5, 0));
    const color = Math.floor(random() ** 2 * building.windows.length);
    for (let side = 0; side < 4; side++) {
      const [half, front] = side % 2 === 0 ? [halfWidth, halfDepth] : [halfDepth, halfWidth];
      const count = Math.max(2, Math.floor(half / 1.1));
      for (let index = 0; index < count; index++) {
        if (random() < 0.42) continue;
        add(building.windows[color], new PlaneGeometry(1.1, 1.9).translate(((index + 0.5) / count - 0.5) * half * 1.8, level + STOREY * 0.48, front + 0.06).rotateY((side * Math.PI) / 2));
      }
    }
  }
  add(building.roofs, roof(width, depth, hasFlatRoof ? 0.98 : 0.1, hasFlatRoof ? OVERHANG * 1.3 : OVERHANG, hasFlatRoof ? 2.4 : width * 0.62).translate(0, hasFlatRoof ? -2.4 : -0.4, 0));
  add(building.walls, box((width + storeys * 0.7) * 2 + 1, BASE, (depth + storeys * 0.7) * 2 + 1).translate(0, -storeys * STOREY - BASE / 2, 0));
}

export function placePagodas(places: PagodaPlace[], { wall, roof: tiles, lights }: PagodaLook, detail: Texture): Group {
  const random = createRandom(59);
  const building: Building = { walls: [], roofs: [], windows: lights.map(() => []) };
  for (const place of places) addPagoda(building, place, random);
  const here = [new Matrix4()];
  return new Group().add(
    repeat(join(...building.walls), addDetail(new MeshStandardMaterial({ color: wall, roughness: 0.9 }), detail, 0.8), here),
    repeat(join(...building.roofs), addDetail(new MeshStandardMaterial({ color: tiles, roughness: 0.7, side: DoubleSide }), detail, 0.9), here),
    ...building.windows.flatMap((panes, index) => (panes.length > 0 ? [repeat(join(...panes), new MeshBasicMaterial({ color: new Color(lights[index]).multiplyScalar(1.1) }), here)] : [])),
  );
}

export function buildPagodas({ count, gap, ...look }: Pagodas, site: Site, detail: Texture): Parts {
  const random = createRandom(13);
  const places = Array.from({ length: count }, (_, index): PagodaPlace[] => {
    const angle = ((index + random() * 0.7) / count) * Math.PI * 2;
    const far = random();
    const { x, z } = site.at(angle, gap[0] + far * (gap[1] - gap[0]), 0);
    const width = 3 + random() * 3.5;
    if (site.isNearGround({ x, z }, CLEARANCE)) return [];
    return [{ x, z, top: site.floor - 12 + random() * 16 + far * 14, turn: Math.floor(random() * 4) * 0.4 - angle, width, depth: width * (0.8 + random() * 0.9), storeys: 2 + Math.floor(random() * 3) }];
  });
  return still(placePagodas(places.flat(), look, detail));
}

const RAIL_WIDTH = 2.2;

/** A piece of a railing on its base of stone, looking along +z */
function railing(): { wood: BufferGeometry; stone: BufferGeometry } {
  const bars = [0.52, 0.86, 1.2].map((height) => box(RAIL_WIDTH, 0.08, 0.08).translate(0, height, 0));
  const posts = [-0.33, 0, 0.33].map((x) => box(0.07, 0.72, 0.07).translate(x * RAIL_WIDTH, 0.86, 0));
  return {
    wood: join(...bars, ...posts, box(0.24, 1.35, 0.24).translate(-RAIL_WIDTH / 2, 0.72, 0), box(0.34, 0.16, 0.34).translate(-RAIL_WIDTH / 2, 1.44, 0)),
    stone: box(RAIL_WIDTH + 0.02, 0.44, 0.36).translate(0, 0.2, 0),
  };
}

/** Along the edge of a platform, at a height in the scene */
export function buildRailing(edges: (EdgePlace & { y: number })[], colors: { wood: number; stone: number }, detail: Texture): Group {
  const shapes = railing();
  const places = edges.map(({ x, y, z, angle }) => new Matrix4().makeRotationY(angle).setPosition(x, y, z));
  return new Group().add(
    repeat(shapes.wood, new MeshStandardMaterial({ color: colors.wood, roughness: 0.7 }), places, true),
    repeat(shapes.stone, addDetail(new MeshStandardMaterial({ color: colors.stone, roughness: 0.8 }), detail, 0.8), places, true),
  );
}
