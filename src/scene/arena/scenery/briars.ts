/* Roots, as thick as houses and mostly with thorns, along measured lines */
import { Mesh, MeshStandardMaterial } from "three";
import type { Point } from "../../actors/bosses/bones.ts";
import { join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { thorny } from "./roots.ts";
import { clearView, still } from "./tools.ts";

export interface Briars {
  kind: "briars";
  color: number;
  /** Without thorns */
  isSmooth?: boolean;
  /** In inches of the game. The heights are those above the floor. */
  stems: { radius: number; line: [x: number, y: number, height: number][] }[];
}

const THORNS = 46;

export function buildBriars({ color, isSmooth, stems }: Briars, site: Site): Parts {
  const random = createRandom(67);
  const parts = stems.map(({ radius, line }) => {
    const points = line.map(([x, y, height]): Point => [x * METERS - site.center.x, height * METERS, -y * METERS - site.center.z]);
    /* thick where they come out of the ground */
    const radii = points.map((_, index) => radius * METERS * (1 - 0.62 * (index / (points.length - 1)) ** 1.6));
    return thorny(points, radii, isSmooth ? 0 : THORNS, random, 14);
  });
  const material = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.85 }), { contrast: 1.1, grain: [1, 0.6, 1] }), site.center);
  const mesh = new Mesh(join(...parts), material);
  mesh.position.copy(site.center);
  mesh.castShadow = mesh.receiveShadow = true;
  return still(mesh);
}
