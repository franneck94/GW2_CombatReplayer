/* What hot springs leave behind: white terraces with pools of green water, and golden knobs along the edge of an arena */
import { Group, MeshStandardMaterial, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { boulder, join, rod, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, facingCenter, placed, repeat, still } from "./tools.ts";

export interface Sinters {
  kind: "sinters";
  /** The directions of the terraces, in parts of a turn from the east over the south, and their height in meters */
  terraces: [part: number, height: number][];
  gap: number;
  /** How many knobs there are around the whole arena */
  knobs: number;
}

const SHAPES = 3;

/** Steps where water flowed down for a long time, with thick folds. Its height is 1. */
function terrace(seed: number): { stone: BufferGeometry; water: BufferGeometry } {
  const random = createRandom(seed);
  const [stones, pools]: BufferGeometry[][] = [[], []];
  for (const [x, z, height, radius] of [[0, 0, 1, 0.2], [0.27, 0.1, 0.62, 0.19], [-0.24, 0.12, 0.78, 0.15], [0.08, 0.32, 0.34, 0.22], [-0.34, 0.3, 0.2, 0.17], [0.44, 0.28, 0.24, 0.13]] as const) {
    const column = turned([[radius * 1.75, 0], [radius * 1.36, height * 0.2], [radius * 1.16, height * 0.45], [radius * 1.02, height * 0.72], [radius * 1.1, height * 0.93], [radius * 1.02, height], [radius * 0.86, height * 0.985], [0, height * 0.97]], 48);
    const { position } = column.attributes;
    const phase = random() * 6;
    for (let index = 0; index < position.count; index++) {
      const angle = Math.atan2(position.getZ(index), position.getX(index));
      const fold = 1 + (Math.abs(Math.sin(angle * 5 + phase)) * 0.3 + Math.abs(Math.sin(angle * 11 + phase * 2)) * 0.13 - 0.2) * (1.15 - position.getY(index) / height);
      position.setXYZ(index, position.getX(index) * fold, position.getY(index), position.getZ(index) * fold);
    }
    column.computeVertexNormals();
    stones.push(column.translate(x, 0, z));
    pools.push(rod(radius * 0.84, radius * 0.84, 0.01, 24).translate(x, height * 0.99, z));
  }
  return { stone: join(...stones), water: join(...pools) };
}

/** Drops of stone on top of each other */
function knob(seed: number): BufferGeometry {
  const random = createRandom(seed);
  return join(...Array.from({ length: 9 }, (_, index) => {
    const size = 0.75 - index * 0.055;
    return boulder(size, size * 1.15, size, seed * 11 + index, 0.2, 4, 0.05).translate((random() - 0.5) * (1.3 - index * 0.13), 0.12 + index * 0.17, (random() - 0.5) * (1.3 - index * 0.13));
  }));
}

export function buildSinters({ terraces, gap, knobs }: Sinters, site: Site): Parts {
  const random = createRandom(knobs * 7 + 3);
  const group = new Group();
  const white = clearView(addRelief(new MeshStandardMaterial({ color: 0xc9c0a8, roughness: 0.8 }), { contrast: 0.8, grain: [1, 0.2, 1] }), site.center);
  const water = clearView(new MeshStandardMaterial({ color: 0x2f7a68, roughness: 0.15, metalness: 0.2 }), site.center);
  const gold = clearView(addRelief(new MeshStandardMaterial({ color: 0xb98622, roughness: 0.75 }), { contrast: 0.8 }), site.center);
  const at = (part: number, away: number) => {
    const angle = part * Math.PI * 2;
    const place = site.at(angle, away, 0);
    return { place: place.setY(site.groundAt(place.x, place.z) - 0.4), turn: facingCenter(angle) };
  };
  terraces.forEach(([part, height], index) => {
    const { place, turn } = at(part, gap);
    const shape = terrace(810 + index);
    const matrix = [placed(place, turn, height)];
    group.add(repeat(shape.stone, white, matrix, true), repeat(shape.water, water, matrix));
  });
  const places: Matrix4[][] = Array.from({ length: SHAPES }, () => []);
  for (let index = 0; index < knobs; index++) {
    const { place, turn } = at((index + random() * 0.8) / knobs, 0.8 + random() * 2.6);
    places[index % SHAPES].push(placed(place.add(new Vector3(0, 0.15, 0)), turn, 0.8 + random() ** 3 * 3));
  }
  places.forEach((matrices, index) => group.add(repeat(knob(830 + index), gold, matrices, true)));
  return still(group);
}
