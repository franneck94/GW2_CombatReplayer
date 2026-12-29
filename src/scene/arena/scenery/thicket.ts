/* Dense bushes with flowers and high ferns, on mounds that rise from the ground to the height of the floor */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { ball, crag, join, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush, fronds } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

type Place = [x: number, y: number, size: number];

export interface Thicket {
  kind: "thicket";
  /** Of the leaves */
  color: number;
  flowers: number;
  ferns: number;
  /** Of the mounds */
  ground: number;
  /** In inches of the game, with a factor for their size */
  bushes: Place[];
  high: Place[];
}

/** For each place, one next to the other */
const [BUSHES, VARIANTS] = [3, 2];

/** A hill that is steep above and gets much wider to the ground, for a height and width of 1 */
function mound(): BufferGeometry {
  const hill = crag(1, 1, 1, 77, 15, 6);
  const { position } = hill.attributes;
  for (let index = 0; index < position.count; index++) {
    const wide = 1 + Math.max(0, 0.5 - position.getY(index)) ** 1.5 * 1.25;
    position.setXYZ(index, position.getX(index) * wide, position.getY(index), position.getZ(index) * wide);
  }
  return soften(hill);
}

/** They sit on the outside of a bush, which is about 3 meters wide. */
const blossoms = (random: () => number): BufferGeometry => join(...Array.from({ length: 11 }, () => {
  const [angle, up] = [random() * Math.PI * 2, random()];
  const out = 1.75 * Math.sqrt(1 - up * up * 0.8);
  return ball(0.13 + random() * 0.09, 1).scale(1, 0.75, 1).translate(Math.cos(angle) * out, 0.25 + up * 1.05, Math.sin(angle) * out);
}));

export function buildThicket({ color, flowers, ferns, ground, bushes, high }: Thicket, site: Site): Parts {
  const random = createRandom(37);
  const leaves = (tint: number) => clearView(new MeshStandardMaterial({ color: new Color(tint).multiplyScalar(1.5), roughness: 0.85, vertexColors: true, side: DoubleSide }), site.center);
  const earth = clearView(addRelief(new MeshStandardMaterial({ color: ground, roughness: 1 }), { contrast: 1.1, cover: { color, amount: 0.6, size: 4 } }), site.center);
  const foot = site.surface - 2;
  const turned = () => new Quaternion().setFromAxisAngle(UP, random() * 6);
  /** The top of the mound is below the floor, and further away it is higher. */
  const topAt = ([x, y]: Place) => site.floor - 5 + Math.max(0, Math.hypot(x * METERS - site.center.x, -y * METERS - site.center.z) - site.radius - 26) * 0.35;
  const mounds = [...bushes.map((place) => ({ place, wide: 5 })), ...high.map((place) => ({ place, wide: 3 }))].map(({ place, wide }) => {
    const top = topAt(place);
    const width = Math.max(11, place[2] * wide);
    return new Matrix4().compose(new Vector3(place[0] * METERS, (top + foot) / 2, -place[1] * METERS), turned(), new Vector3(width, (top - foot) * 1.15, width));
  });
  const shrubs = bushes.flatMap((place) => Array.from({ length: BUSHES }, (_, index) => {
    const [size, angle] = [place[2] * (1 - index * 0.13), random() * Math.PI * 2];
    const away = index * place[2] * 0.85;
    return new Matrix4().compose(new Vector3(place[0] * METERS + Math.cos(angle) * away, topAt(place) - 0.4 - index * 1.1, -place[1] * METERS + Math.sin(angle) * away), turned(), new Vector3(size, size * 1.15, size));
  }));
  const tufts = high.map((place) => new Matrix4().compose(new Vector3(place[0] * METERS, topAt(place) + 0.5, -place[1] * METERS), turned(), new Vector3(place[2], place[2] * 1.2, place[2])));
  const [green, red, bright] = [leaves(color), clearView(new MeshStandardMaterial({ color: flowers, emissive: flowers, emissiveIntensity: 0.18, roughness: 0.6 }), site.center), leaves(ferns)];
  return still(
    repeat(mound(), earth, mounds),
    ...Array.from({ length: VARIANTS }, (_, variant) => shrubs.filter((_, index) => index % VARIANTS === variant)).flatMap((own) => [repeat(bush(random, 18, 0.6), green, own), repeat(blossoms(random), red, own)]),
    repeat(fronds(random, 13, 1.5), bright, tufts),
  );
}
