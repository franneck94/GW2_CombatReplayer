/*
 * What stands in the cave of the Bjora Marches besides its walls: the six torches of the Boneskinner, the six lamp
 * pillars of the kodans and the ice that grows along the wall around Fraenir. All places are those in the game.
 */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { box, cone, join, ring, rod, turned } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import { placed, repeat, still, UP } from "./tools.ts";

/** Of the cave and its ring, in the game */
export const CAVE = { x: 664, y: -75, radius: 1950 };

/** The torches of the Boneskinner, as they are in its log */
const TORCHES: [number, number][] = [[-555, -89], [-5, 911], [123, -1145], [1285, 880], [1302, -1083], [1801, -116]];
/** The lamps and the ice as the distance from the middle and the angle in degrees counterclockwise from the east */
const LAMPS: [number, number][] = [[1706, 103], [1864, 161], [1722, 41], [1697, -79], [1766, -144], [1850, -6]];
const ICE: [number, number][] = [[1900, -106], [1900, -144], [1920, 19], [1910, 25], [1890, 58], [1910, 128], [1880, 164], [1780, -85], [1800, -77]];

export type Dressing = "torches" | "lamps" | "ice";

function around([distance, degrees]: [number, number]): [number, number] {
  const angle = (degrees * Math.PI) / 180;
  return [CAVE.x + Math.cos(angle) * distance, CAVE.y + Math.sin(angle) * distance];
}

/** An iron bowl on three legs. Nobody knows from the log whether it burns, so it has no flame. */
function buildTorches(places: Vector3[]): Group {
  const legs = [0, 1, 2].map((index) => rod(0.08, 0.06, 1.7, 5).rotateZ(0.32).translate(0.42, 0.8, 0).rotateY((index * Math.PI * 2) / 3));
  const stand = join(...legs, turned([[0.15, 1.4], [0.6, 1.55], [0.85, 2], [0.72, 1.96], [0.35, 1.72], [0, 1.68]], 12), ring(0.85, 0.07).rotateX(Math.PI / 2).translate(0, 2, 0));
  const iron = new MeshStandardMaterial({ color: 0x2a2725, roughness: 0.6, metalness: 0.6 });
  const embers = new MeshStandardMaterial({ color: 0x1a1210, emissive: 0x8a2c08, emissiveIntensity: 0.7, roughness: 1 });
  const turns = places.map((place) => placed(place, new Quaternion()));
  return new Group().add(repeat(stand, iron, turns, true), repeat(rod(0.55, 0.62, 0.16, 12).translate(0, 1.88, 0), embers, turns));
}

function buildLamps(places: Vector3[]): Group {
  const pillar = join(box(1.5, 0.5, 1.5).translate(0, 0.25, 0), box(1, 2.4, 1).translate(0, 1.7, 0), box(1.35, 0.35, 1.35).translate(0, 3.05, 0), turned([[0.2, 3.2], [0.62, 3.35], [0.75, 3.7], [0.6, 3.66], [0, 3.45]], 8));
  const stone = new MeshStandardMaterial({ color: 0x716a62, roughness: 0.95 });
  const light = new MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x6fc4ff, emissiveIntensity: 2.2, roughness: 0.4 });
  const turns = places.map((place) => placed(place, new Quaternion()));
  return new Group().add(repeat(pillar, stone, turns, true), repeat(cone(0.42, 0.9, 7).translate(0, 3.95, 0), light, turns));
}

/** Clusters of blades that lean away from each other */
function buildIce(places: Vector3[]): Group {
  const random = createRandom(31);
  const blades: Matrix4[] = [];
  for (const place of places) {
    for (let index = 0; index < 11; index++) {
      const [angle, away] = [random() * Math.PI * 2, Math.sqrt(random()) * 3.4];
      const lean = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const tilt = new Quaternion().setFromAxisAngle(new Vector3().crossVectors(UP, lean).normalize(), 0.12 + random() * 0.5);
      const size = 0.55 + random() * 0.9 - away * 0.08;
      blades.push(new Matrix4().compose(place.clone().addScaledVector(lean, away), tilt, new Vector3(size, size * (0.8 + random()), size)));
    }
  }
  const blade = join(rod(0.75, 0.5, 2.6, 5).translate(0, 1.3, 0), cone(0.5, 1.8, 5).translate(0, 3.5, 0));
  const ice = new MeshStandardMaterial({ color: 0x8fd0e8, emissive: 0x1c5a74, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.9, flatShading: true });
  return new Group().add(repeat(blade, ice, blades, true));
}

/** The level is the height of the floor in the scene. */
export function buildDressing(dressing: Dressing, level: number): Parts {
  const [spots, build] = dressing === "torches" ? [TORCHES, buildTorches] : [(dressing === "lamps" ? LAMPS : ICE).map(around), dressing === "lamps" ? buildLamps : buildIce];
  return still(build(spots.map(([x, y]) => new Vector3(x * METERS, level, -y * METERS))));
}
