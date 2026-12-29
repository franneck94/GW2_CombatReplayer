/* Trees and bushes at certain places around an arena */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bamboo, bush, conifer, tree } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Plantings {
  kind: "plantings";
  plants: {
    kind: "tree" | "bamboo" | "conifer" | "bush";
    /** Of the leaves */
    color: number;
    bark?: number;
    /** In inches of the game, with a factor for their size and their height above the floor in meters */
    places: [x: number, y: number, size: number, up?: number][];
  }[];
}

const VARIANTS = 3;
const BUILDERS: Record<Plantings["plants"][number]["kind"], (random: () => number) => [stem: BufferGeometry | undefined, leaves: BufferGeometry]> = { tree, bamboo, conifer, bush: (random) => [undefined, bush(random)] };

export function buildPlantings({ plants }: Plantings, site: Site): Parts {
  const random = createRandom(plants.reduce((sum, { places }) => sum + places.length, 7));
  const meshes = plants.flatMap(({ kind, color, bark = 0x4a3a2c, places }) => {
    const wood = clearView(addRelief(new MeshStandardMaterial({ color: bark, roughness: 0.95 }), { contrast: 0.9, grain: [1, 0.3, 1] }), site.center);
    const green = clearView(new MeshStandardMaterial({ color: new Color(color).multiplyScalar(1.5), roughness: 0.85, vertexColors: true, side: DoubleSide }), site.center);
    return Array.from({ length: Math.min(VARIANTS, places.length) }, (_, variant) => {
      const [stem, leaves] = BUILDERS[kind](random);
      const own = places.filter((_, index) => index % VARIANTS === variant).map(([x, y, size, up = 0]) => new Matrix4().compose(new Vector3(x * METERS, site.floor + up, -y * METERS), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size, size)));
      return [...(stem ? [repeat(stem, wood, own, true)] : []), repeat(leaves, green, own, true)];
    }).flat();
  });
  return still(...meshes);
}
