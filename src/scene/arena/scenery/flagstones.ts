/* Broken plates of pale stone that lie flat on the ground, in small groups */
import { Color, ExtrudeGeometry, Matrix4, MeshStandardMaterial, Quaternion, Shape, Vector3, type BufferGeometry } from "three";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { repeat, still, UP } from "./tools.ts";

export interface Flagstones {
  kind: "flagstones";
  color: number;
  /** In inches of the game, with a factor for the size of the group */
  places: [x: number, y: number, size: number][];
  /** Whether a place lies in a painted shadow */
  isShaded?: (x: number, y: number) => boolean;
}

const VARIANTS = 4;
/** Of a plate in meters */
const THICKNESS = 0.13;

function plate(random: () => number): BufferGeometry {
  const corners = 5 + Math.floor(random() * 3);
  const shape = new Shape();
  for (let index = 0; index < corners; index++) {
    const angle = ((index + (random() - 0.5) * 0.7) / corners) * Math.PI * 2;
    const reach = 0.6 + random() * 0.45;
    shape[index === 0 ? "moveTo" : "lineTo"](Math.cos(angle) * reach * 1.25, Math.sin(angle) * reach * 0.8);
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 1 }).rotateX(-Math.PI / 2);
}

export function buildFlagstones({ color, places, isShaded = () => false }: Flagstones, site: Site): Parts {
  const random = createRandom(97);
  const material = addRelief(new MeshStandardMaterial({ color, roughness: 0.9 }), { contrast: 0.7, depth: 0.7 });
  const plates = places.flatMap(([x, y, size]) => Array.from({ length: 4 + Math.floor(random() * 4) }, (_, index) => {
    const [angle, away] = [index * 2.4 + random(), Math.sqrt(index) * 0.95 * size];
    const [ownX, ownZ] = [x * METERS + Math.cos(angle) * away, -y * METERS + Math.sin(angle) * away];
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(angle), 0, Math.sin(angle)), (random() - 0.5) * 0.09);
    const large = size * (0.55 + random() * 0.6);
    return new Matrix4().compose(new Vector3(ownX, site.floorAt(ownX, ownZ) + 0.01, ownZ), tilt.multiply(new Quaternion().setFromAxisAngle(UP, random() * 6)), new Vector3(large, 1, large));
  }));
  const tints = [new Color(1, 1, 1), new Color(0.3, 0.34, 0.42)];
  return still(...Array.from({ length: VARIANTS }, (_, variant) => {
    const own = plates.filter((_, index) => index % VARIANTS === variant);
    const mesh = repeat(plate(random), material, own, true);
    own.forEach(({ elements }, index) => mesh.setColorAt(index, tints[Number(isShaded(elements[12] / METERS, -elements[14] / METERS))]));
    return mesh;
  }));
}
