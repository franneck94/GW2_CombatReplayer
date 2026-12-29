/* The four towers of stone on the platform of Arkk, with pillars in each storey and a chain of lights on top */
import { MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { box, join, rod, shard } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, still } from "./tools.ts";

export interface Beacons {
  kind: "beacons";
  color: number;
  light: number;
  /** In inches of the game */
  places: [x: number, y: number][];
}

const block = (width: number, height: number, bottom: number) => box(width, height, width).translate(0, bottom + height / 2, 0);
const sides = [0, 1, 2, 3].map((side) => (side * Math.PI) / 2);

/** Storeys that get smaller to the top, 21 meters without the lights */
const tower = () => join(
  block(5.4, 0.5, 0), block(4.9, 2, 0.5), block(5.2, 0.4, 2.5),
  ...sides.flatMap((turn) => [-1.7, -0.85, 0, 0.85, 1.7].map((x) => box(0.34, 1.7, 0.2).translate(x, 1.5, 2.5).rotateY(turn))),
  /* open below pointed arches */
  ...sides.map((turn) => join(box(1.1, 3, 1.1).translate(1.55, 4.4, 1.55), box(2.2, 0.7, 0.8).translate(0, 5.6, 1.7), box(0.6, 0.6, 0.7).rotateZ(Math.PI / 4).translate(0, 5.25, 1.7)).rotateY(turn)),
  block(4.7, 0.35, 5.9), block(4.1, 0.6, 6.25), block(4.4, 0.3, 6.85),
  ...sides.map((turn) => join(rod(0.62, 0.42, 1.4, 10).translate(1.25, 7.85, 1.25), rod(0.3, 0.6, 0.9, 10).translate(1.25, 9, 1.25)).rotateY(turn)), rod(0.55, 0.45, 2.3, 10).translate(0, 8.3, 0),
  block(3.9, 0.35, 9.4), block(3.2, 1.1, 9.75), block(3.6, 0.35, 10.85), block(2.7, 1.2, 11.2), block(3.1, 0.35, 12.4), block(2.2, 1, 12.75), block(2.5, 0.3, 13.75), rod(1, 0.5, 0.8, 8).translate(0, 14.4, 0),
);

export function buildBeacons({ color, light, places }: Beacons, site: Site): Parts {
  const stands = places.map(([x, y]) => placed(new Vector3(x * METERS, site.floor, -y * METERS), new Quaternion()));
  const stone = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.85 }), { contrast: 0.8, cover: { color: 0x39422c, amount: 0.3, size: 2 } }), site.center);
  const shine = clearView(new MeshStandardMaterial({ color: 0x1a2424, emissive: light, emissiveIntensity: 1.1 }), site.center);
  const beads = join(...Array.from({ length: 13 }, (_, index) => shard(0.95 - index * 0.045, 0.55, 0.95 - index * 0.045, 6).translate(0, 15.3 + index * 0.62, 0)));
  return still(repeat(tower(), stone, stands, true), repeat(beads, shine, stands));
}
