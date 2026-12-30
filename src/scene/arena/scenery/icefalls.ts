/* Water that froze while it fell: curtains on rock, icicles under a ceiling, heaps, broken ice at an edge, and horns of ice */
import { DoubleSide, Matrix4, Mesh, type MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { boulder, join, sheet, soften, tube } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom, createSpaceNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { iceMaterial, icicles } from "./ice.ts";
import { clearView, hideFromAbove, hideFromBehind, repeat, still, UP } from "./tools.ts";

type Upright = [east: number, south: number, width: number, low: number, high: number];

/** Everything is in inches from the middle of the floor. */
export interface Icefalls {
  kind: "icefalls";
  color: number;
  glow: number;
  /** They face the middle. */
  curtains?: Upright[];
  /** Bunches below a ceiling at this height */
  icicles?: [east: number, south: number, width: number, high: number, longest: number][];
  heaps?: Upright[];
  /** The radius of a ring of broken ice */
  rim?: number;
  horns?: { line: [east: number, south: number, up: number][]; radius: number; color?: number }[];
}

const VARIANTS = 3;
const FACING = new Vector3(0, 0, 1);

/** Folds that hang from a round bulge, 1 wide and 1 high, with a ragged end */
function curtain(seed: number) {
  const [folds, ends] = [createSpaceNoise(seed, 5, 2), createSpaceNoise(seed + 1, 5, 2)];
  return sheet(44, 20, (u, v) => {
    const wide = u - 0.5;
    const strand = Math.abs(Math.sin(u * 23 + folds(u * 0.9, 0.2, 0.5) * 9));
    const end = 0.02 + ends(u * 0.95, 0.4, 0.1) * 0.34 + (1 - strand) * 0.1 + Math.abs(wide) ** 3 * 2;
    const top = 1 - wide ** 2 * 0.5 - (ends(u * 0.9, 0.7, 0.8) - 0.5) * 0.24;
    const down = v ** 1.5;
    const bulge = Math.sin(Math.min(1, v * 5) * Math.PI * 0.5) * (0.2 - v * 0.12) * (1 - (wide * 2) ** 4);
    return [wide * (1 - v * 0.08), top + (end - top) * down, bulge + strand * 0.07 * Math.min(1, v * 6) + (folds(u * 0.9, v * 0.5, 0.9) - 0.5) * 0.08];
  });
}

export function buildIcefalls({ color, glow, curtains = [], icicles: bunches = [], heaps = [], rim, horns = [] }: Icefalls, site: Site): Parts {
  const random = createRandom(curtains.length * 7 + horns.length + 31);
  const at = (east: number, south: number, up: number) => new Vector3(site.center.x + east * METERS, site.floor + up * METERS, site.center.z + south * METERS);
  const ice = () => iceMaterial(color, glow);
  const turned = (east: number, south: number) => new Quaternion().setFromUnitVectors(FACING, new Vector3(-east, 0, -south).normalize());
  const meshes: Mesh[] = [];
  /** The same few shapes at all the places */
  const spread = (places: Upright[], shape: (variant: number) => ReturnType<typeof curtain>, deep: number, hide: (material: MeshStandardMaterial) => MeshStandardMaterial) => {
    for (let variant = 0; variant < Math.min(VARIANTS, places.length); variant++) {
      const own = places.filter((_, index) => index % VARIANTS === variant).map(([east, south, width, low, high]) => new Matrix4().compose(at(east, south, low), turned(east, south), new Vector3(width, high - low, width * deep).multiplyScalar(METERS)));
      const material = ice();
      material.side = DoubleSide;
      meshes.push(repeat(shape(variant), hide(material), own));
    }
  };
  spread(curtains, (variant) => curtain(variant * 9 + 3), 1, hideFromBehind);
  spread(heaps, (variant) => boulder(1, 1.3, 1, variant * 5 + 71, 0.34, 4, 0.25).translate(0, 0.4, 0), 0.8, (material) => clearView(material, site.view, 11));

  if (bunches.length > 0) {
    const geometry = join(...bunches.flatMap(([east, south, width, high, longest]) => Array.from({ length: 3 }, () => icicles(width * METERS, 9, longest * METERS, random).rotateY(random() * 3).translate(east * METERS + (random() - 0.5) * 6, high * METERS, south * METERS + (random() - 0.5) * 6))));
    const mesh = new Mesh(geometry, hideFromAbove(ice()));
    mesh.position.copy(at(0, 0, 0));
    meshes.push(mesh);
  }
  if (rim !== undefined) {
    const count = Math.round((rim * METERS * Math.PI * 2) / 0.8);
    const places = Array.from({ length: count }, (_, index) => {
      const [angle, away] = [((index + random() * 0.7) / count) * Math.PI * 2, rim + (random() - 0.35) * 60];
      const size = 0.5 + random() ** 2 * 1.3;
      return new Matrix4().compose(at(Math.cos(angle) * away, Math.sin(angle) * away, 4), new Quaternion().setFromAxisAngle(UP, random() * 6).multiply(new Quaternion().setFromAxisAngle(FACING, (random() - 0.5) * 0.9)), new Vector3(size * 1.3, size * (0.7 + random() * 0.6), size));
    });
    meshes.push(repeat(boulder(1.2, 1.1, 1, 47, 0.4, 1, 0.3), ice(), places, true));
  }
  for (const { line, radius, color: own } of horns) {
    const points = line.map(([east, south, up]): [number, number, number] => [east * METERS, up * METERS, south * METERS]);
    const radii = points.map((_, index) => radius * METERS * (1 - (index / (points.length - 1)) ** 1.4 * 0.96));
    const mesh = new Mesh(soften(tube(points, radii, 9).toNonIndexed(), 0.7), clearView(iceMaterial(own ?? color, glow), site.view));
    mesh.position.copy(at(0, 0, 0));
    meshes.push(mesh);
  }
  return still(...meshes);
}
