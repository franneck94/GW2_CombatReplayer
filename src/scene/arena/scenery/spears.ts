/* Hundreds of spears that stand around the edge of an arena, and what is left of an iron fence behind them */
import { Euler, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { box, cone, join, plate, ring, rod } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { EdgePlace, Site } from "../site.ts";
import { repeat, still } from "./tools.ts";

export interface Spears {
  kind: "spears";
  color: number;
  rows: number;
  /** How far the rows reach away from the edge, in meters */
  depth: number;
}

const SPEAR_STEP = 0.95;
const PIKE_STEP = 6.5;
const FENCE_WIDTH = 4.2;

function mirrored(half: [number, number][]): [number, number][] {
  return [...half, ...half.toReversed().map(([x, y]): [number, number] => [-x, y])];
}

/** As high as somebody can reach, with barbs below its point */
export function spear(): BufferGeometry {
  const head = plate(mirrored([[0.012, 0.86], [0.13, 0.4], [0.055, 0.3], [0.19, 0.04], [0.06, 0.1], [0.045, -0.1]]), 0.03);
  return join(rod(0.036, 0.03, 2.5, 5).translate(0, 1.15, 0), head.translate(0, 2.45, 0), ring(0.05, 0.025).rotateX(Math.PI / 2).translate(0, 2.3, 0));
}

/** Like those of Samarog, with a head of several blades */
function pike(): BufferGeometry {
  const blades = [0, 1, 2, 3].map((side) => plate([[0.05, -0.5], [0.3, -0.12], [0.24, 0.3], [0.05, 1.05], [0.12, 0.25], [0.14, -0.1]], 0.035).rotateY((side * Math.PI) / 2));
  return join(rod(0.07, 0.055, 4.8, 6).translate(0, 2.2, 0), ...blades.map((blade) => blade.translate(0, 4.8, 0)), cone(0.07, 1.3, 5).translate(0, 5.3, 0), ring(0.1, 0.04).rotateX(Math.PI / 2).translate(0, 4.2, 0));
}

function fence(): BufferGeometry {
  const bars = Array.from({ length: 15 }, (_, index) => {
    const x = (index / 14 - 0.5) * (FENCE_WIDTH - 0.3);
    const height = 2.7 + Math.sin((index / 14) * Math.PI) * 0.5;
    return join(rod(0.03, 0.03, height, 4).translate(x, height / 2, 0), cone(0.06, 0.32, 4).translate(x, height + 0.12, 0));
  });
  const posts = [-1, 1].map((side) => join(box(0.2, 3.5, 0.2).translate((side * FENCE_WIDTH) / 2, 1.75, 0), cone(0.16, 0.7, 4).translate((side * FENCE_WIDTH) / 2, 3.8, 0)));
  return join(...bars, ...posts, ...[0.35, 1.7, 2.5].map((height) => box(FENCE_WIDTH, 0.09, 0.07).translate(0, height, 0)));
}

export function buildSpears({ color, rows, depth }: Spears, site: Site): Parts {
  const random = createRandom(83);
  /** Somewhere behind a place on the edge, leaning a bit */
  const behind = ({ x, z, angle }: EdgePlace, distance: number, turn: number, lean: number, size: number) => {
    const place = new Vector3(x - Math.sin(angle) * distance, 0, z - Math.cos(angle) * distance);
    place.y = site.groundAt(place.x, place.z) - 0.1;
    const rotation = new Quaternion().setFromEuler(new Euler((random() - 0.4) * lean, turn, (random() - 0.5) * lean, "YXZ"));
    return { place, matrix: new Matrix4().compose(place, rotation, new Vector3(size, size, size)) };
  };
  const outside = (entries: { place: Vector3; matrix: Matrix4 }[]) => entries.filter(({ place }) => !site.isGround(place)).map(({ matrix }) => matrix);

  const spears = site.edges(SPEAR_STEP).flat().flatMap((place) =>
    Array.from({ length: rows }, (_, row) => behind(place, 0.3 + ((row + random()) / rows) * depth, place.angle + (random() - 0.5) * 1.6, 0.5, 0.8 + random() * 0.5)));
  const pikes = site.edges(PIKE_STEP).flat().map((place) => behind(place, depth * (0.5 + random() * 0.8), random() * 6, 0.45, 0.85 + random() * 0.4));
  /* some parts of it are broken off */
  const fences = site.edges(FENCE_WIDTH + 0.2).flat().filter(() => random() < 0.62).map((place) => behind(place, depth + 1.4 + random() * 0.5, place.angle, 0.12, 1));
  const iron = new MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.65 });
  return still(repeat(spear(), iron, outside(spears), true), repeat(pike(), iron, outside(pikes), true), repeat(fence(), iron, outside(fences), true));
}
