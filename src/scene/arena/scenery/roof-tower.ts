/* The tower below the floor of the Harvest Temple: stone with houses that grow out of it on all sides, one roof above the other, down into the dark */
import { Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type BufferGeometry, type Material } from "three";
import { box, join, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { curvedRoof } from "./pagodas.ts";
import { still } from "./tools.ts";

export interface RoofTower {
  kind: "roof-tower";
  stone: number;
  wood: number;
  roof: number;
  ridge: number;
  light: number;
  /** From the floor to the highest roofs, and to its end, in meters */
  top: number;
  bottom: number;
}

const STOREY = 8.5;

export function buildRoofTower({ stone, wood, roof, ridge, light, top, bottom }: RoofTower, site: Site): Parts {
  const random = createRandom(83);
  const piles: Record<"stone" | "wood" | "roof" | "ridge" | "light", BufferGeometry[]> = { stone: [], wood: [], roof: [], ridge: [], light: [] };
  const body = site.radius * 0.84;
  piles.stone.push(rod(body * 1.06, body, bottom - 2, 8).rotateY(Math.PI / 8).translate(0, -2 - (bottom - 2) / 2, 0));
  for (let storey = 0; top + storey * STOREY < bottom; storey++) {
    const count = 6 + (storey % 3);
    for (let index = 0; index < count; index++) {
      const angle = ((index + (storey % 2) * 0.5 + (random() - 0.5) * 0.35) / count) * Math.PI * 2;
      const [width, depth, height] = [6 + random() * 5, 4 + random() * 2.5, 5 + random() * 2.5];
      const [away, up] = [body * 0.92 + random() * 3, -top - storey * STOREY - random() * 5];
      const place = (geometry: BufferGeometry) => geometry.translate(0, up, away).rotateY(angle);
      piles.roof.push(place(curvedRoof(width, depth, 0.3, 2.4, 2.8)));
      piles.ridge.push(place(box(width * 0.7, 0.5, 0.6).translate(0, 2.9, 0)), ...[-1, 1].map((side) => place(box(0.45, 0.45, depth * 1.5).rotateX(0.4).translate(side * (width * 0.66 + 1), 1.5, depth * 0.66 + 1.2))));
      piles.wood.push(place(box(width * 1.8, height, depth * 1.8).translate(0, -height / 2, 0)));
      if (random() < 0.4) piles.light.push(place(new PlaneGeometry(width * 0.9, 1.5).translate(0, -height * 0.5, depth * 0.9 + 0.08)));
    }
  }
  const rough = (color: number, contrast = 0.8) => addRelief(new MeshStandardMaterial({ color, roughness: 0.9 }), { contrast });
  const looks: Record<keyof typeof piles, Material> = { stone: rough(stone), wood: rough(wood), roof: new MeshStandardMaterial({ color: roof, roughness: 0.75, side: 2 }), ridge: rough(ridge, 0.5), light: new MeshBasicMaterial({ color: new Color(light).multiplyScalar(0.7) }) };
  return still(...(Object.keys(piles) as (keyof typeof piles)[]).map((piece) => {
    const mesh = new Mesh(join(...piles[piece]), looks[piece]);
    mesh.position.copy(site.center);
    return mesh;
  }));
}
