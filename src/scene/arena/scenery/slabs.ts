/* High slabs of rock at certain places, with a grain from above to below */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { crag, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Slabs {
  kind: "slabs";
  /** In inches of the game, with the height of their top above the floor, and that of their foot if it is not the ground far below. A stone can have its own foot. */
  rocks: { color: number; moss?: number; /** How much of it there is, from 0 to 1 */ cover?: number; foot?: number; places: [x: number, y: number, width: number, height: number, foot?: number][] }[];
}

const VARIANTS = 3;

export function buildSlabs({ rocks }: Slabs, site: Site): Parts {
  const random = createRandom(57);
  return still(...rocks.flatMap(({ color, moss, cover = 0.5, foot: own, places }, kind) => {
    const material = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1, depth: 1.2, grain: [1, 0.16, 1], cover: moss === undefined ? undefined : { color: moss, amount: cover, size: 5 } }), site.view);
    return Array.from({ length: Math.min(VARIANTS, places.length) }, (_, variant) => {
      const stones = places.filter((_, index) => index % VARIANTS === variant).map(([x, y, width, height, below = own]) => {
        const top = site.floor + height * METERS;
        const foot = below !== undefined ? site.floor + below * METERS : Math.min(site.surface, site.groundAt(x * METERS, -y * METERS)) - 3;
        const turn = new Quaternion().setFromAxisAngle(UP, random() * 6).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (random() - 0.5) * 0.16));
        /* the rocks are a bit smaller than their size */
        return new Matrix4().compose(new Vector3(x * METERS, (top + foot) / 2, -y * METERS), turn, new Vector3(width * METERS, (top - foot) * 1.1, width * METERS * (0.6 + random() * 0.3)));
      });
      return repeat(soften(crag(1, 1, 1, 200 + kind * 10 + variant, 9, 7)), material, stones);
    });
  }));
}
