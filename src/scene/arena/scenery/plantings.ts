/* Trees, bushes, ferns and what hangs on cliffs, at certain places around an arena */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { ball } from "../../figure/geometry.ts";
import { bamboo, bush, canopy, conifer, fronds, grass, lily, palm, tree, vine } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Plantings {
  kind: "plantings";
  plants: {
    kind: "tree" | "palm" | "bamboo" | "conifer" | "bush" | "fern" | "grass" | "canopy" | "vine" | "lily" | "orb";
    /** Of the leaves */
    color: number;
    bark?: number;
    /** From 0 to 1, how much of its color shines */
    shine?: number;
    /** In inches of the game, with a factor for their size and their height above the middle of the floor in meters. Without it they stand on the floor. */
    places: [x: number, y: number, size: number, up?: number][];
  }[];
}

const VARIANTS = 3;
/** They look at the arena. */
const ON_WALLS = ["vine", "lily"];
const BUILDERS: Record<Plantings["plants"][number]["kind"], (random: () => number) => [stem: BufferGeometry | undefined, leaves: BufferGeometry]> = { tree, palm, bamboo, conifer, bush: (random) => [undefined, bush(random)], fern: (random) => [undefined, fronds(random, 13, 1.5)], grass: (random) => [undefined, grass(random)], canopy, vine: (random) => [undefined, vine(random)], lily: (random) => [undefined, lily(random)], orb: () => [undefined, ball(0.5, 2)] };

export function buildPlantings({ plants }: Plantings, site: Site): Parts {
  const random = createRandom(plants.reduce((sum, { places }) => sum + places.length, 7));
  const meshes = plants.flatMap(({ kind, color, bark = 0x4a3a2c, shine = 0, places }) => {
    const wood = clearView(addRelief(new MeshStandardMaterial({ color: bark, roughness: 0.95 }), { contrast: 0.9, grain: [1, 0.3, 1] }), site.view);
    const green = clearView(new MeshStandardMaterial({ color: new Color(color).multiplyScalar(1.5), roughness: 0.85, vertexColors: kind !== "orb", side: DoubleSide, emissive: color, emissiveIntensity: shine }), site.view);
    return Array.from({ length: Math.min(VARIANTS, places.length) }, (_, variant) => {
      const [stem, leaves] = BUILDERS[kind](random);
      const own = places.filter((_, index) => index % VARIANTS === variant).map(([x, y, size, up]) => new Matrix4().compose(new Vector3(x * METERS, up === undefined ? site.floorAt(x * METERS, -y * METERS) : site.floor + up, -y * METERS), new Quaternion().setFromAxisAngle(UP, ON_WALLS.includes(kind) ? Math.atan2(site.center.x - x * METERS, site.center.z + y * METERS) : random() * 6), new Vector3(size, size, size)));
      return [...(stem ? [repeat(stem, wood, own, true)] : []), repeat(leaves, green, own, true)];
    }).flat();
  });
  return still(...meshes);
}
