/* What is left of old buildings: low walls, arches with columns, or high walls with round windows */
import { DoubleSide, Group, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RingGeometry, Vector3, type BufferGeometry, type Texture } from "three";
import { boulder, box, join, ring, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { facingCenter, placed, repeat, UP } from "./tools.ts";

export interface Ruins {
  kind: "ruins";
  style: "walls" | "arches" | "windows";
  color: number;
  count: number;
  gap: [from: number, to: number];
  /** Some of them burn. */
  fire?: number;
  /** The light behind the windows */
  glow?: number;
}

type Random = () => number;

/** Blocks on top of each other. The height is given for a place from -1 to 1. */
export function masonry(random: Random, length: number, thickness: number, heightAt: (part: number) => number, isOpen: (x: number, y: number) => boolean = () => false): BufferGeometry {
  const row = 0.95;
  const blocks: BufferGeometry[] = [];
  for (let y = 0; y < 14; y += row) {
    for (let x = -length / 2 + random() * 0.6; x < length / 2; ) {
      const width = 1.1 + random() * 1.1;
      const middle = x + width / 2;
      if (y < heightAt((middle / length) * 2) && !isOpen(middle, y + row / 2)) blocks.push(box(width - 0.05, row - 0.04, thickness * (0.85 + random() * 0.3)).rotateY((random() - 0.5) * 0.07).translate(middle, y + row / 2, (random() - 0.5) * 0.14));
      x += width;
    }
  }
  return join(...blocks);
}

/** Stones that fell down from a wall */
const debris = (random: Random, length: number) => join(...Array.from({ length: 7 }, (_, index) => boulder(0.7 + random(), 0.6 + random() * 0.6, 0.7 + random(), index + length).translate((random() - 0.5) * length * 1.1, 0.2, (random() - 0.2) * 3.4)));

function lowWall(random: Random): BufferGeometry {
  const [high, shift] = [2.2 + random() * 2.4, random() * 6];
  const length = 11 + random() * 5;
  return join(masonry(random, length, 1.5, (part) => high * (1.05 - Math.abs(part) ** 2) * (0.75 + 0.35 * Math.sin(part * 5 + shift))), debris(random, length));
}

function column(height: number): BufferGeometry {
  return join(box(1.7, 0.6, 1.7).translate(0, 0.3, 0), rod(0.66, 0.56, height, 12).translate(0, height / 2 + 0.5, 0), rod(0.6, 0.86, 0.6, 12).translate(0, height + 0.6, 0), box(1.8, 0.45, 1.8).translate(0, height + 1.1, 0));
}

/** Two of the three arches still stand. */
function arcade(random: Random): BufferGeometry {
  const [span, height] = [5.6, 5.4];
  const columns = [-1.5, -0.5, 0.5, 1.5].map((index) => (index === 1.5 ? join(rod(0.66, 0.6, 2.4, 12).translate(0, 1.4, 0), box(1.7, 0.6, 1.7).translate(0, 0.3, 0)) : column(height)).translate(index * span, 0, 0));
  const arches = [-1, 0].map((index) => join(...Array.from({ length: 11 }, (_, step) => {
    const angle = ((step + 0.5) / 11) * Math.PI;
    return box(0.95, (Math.PI * span * 0.42) / 11 + 0.1, 1.3).rotateZ(angle).translate(index * span + Math.cos(angle) * span * 0.42, height + 1.3 + Math.sin(angle) * span * 0.42, 0);
  })));
  const top = masonry(random, span * 2.2, 1.3, (part) => 1.6 + Math.sin(part * 4) * 0.9 - part * 0.8).translate(-span * 0.5, height + span * 0.42 + 1.7, 0);
  return join(...columns, ...arches, top, debris(random, span * 2.6));
}

const ROSE = { height: 7.4, radius: 2.7 };

/** A wall with a round window and two narrow ones below it */
function windowWall(random: Random): BufferGeometry {
  const { height, radius } = ROSE;
  const shift = random() * 6;
  const isOpen = (x: number, y: number) => Math.hypot(x, y - height) < radius + 0.35 || (Math.abs(Math.abs(x) - 1.6) < 0.9 && y < 3.4 && y > 0.8);
  const wall = masonry(random, 12.5, 1.4, (part) => 12.5 - Math.abs(part + 0.15) ** 2 * 6 + Math.sin(part * 6 + shift) * 1.2, isOpen);
  const spokes = Array.from({ length: 8 }, (_, index) => join(rod(0.12, 0.12, radius - 0.8, 5).translate(0, (radius + 0.8) / 2, 0), ring(0.5, 0.1).translate(0, radius - 0.75, 0).rotateZ(Math.PI / 8)).rotateZ((index / 8) * Math.PI * 2));
  return join(wall, debris(random, 12.5), join(ring(radius, 0.3), ring(0.8, 0.16), ...spokes).translate(0, height, 0), ...[-1.6, 1.6].map((x) => join(ring(0.95, 0.2, Math.PI).translate(x, 2.8, 0.2), rod(0.2, 0.2, 2.8, 6).translate(x - 0.95, 1.4, 0.2), rod(0.2, 0.2, 2.8, 6).translate(x + 0.95, 1.4, 0.2))));
}

const SHAPES = { walls: lowWall, arches: arcade, windows: windowWall };

export function buildRuins({ style, color, count, gap, fire, glow }: Ruins, site: Site, detail: Texture): Parts {
  const random = createRandom(count * 7 + style.length);
  const stone = addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.9 });
  const variants = [0, 1, 2].map(() => SHAPES[style](random));
  const places: Matrix4[][] = variants.map(() => []);
  const [flames, lights]: Matrix4[][] = [[], []];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.55) / count) * Math.PI * 2;
    const place = site.at(angle, gap[0] + random() * (gap[1] - gap[0]), site.floor - 0.1);
    /* those with a negative gap stand on the edge of the platform */
    if (gap[0] >= 0 && site.isGround(place)) continue;
    if (gap[0] >= 0) place.y = site.groundAt(place.x, place.z) - 0.2;
    const turn = facingCenter(angle).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 0.7));
    const matrix = placed(place, turn, 0.85 + random() * 0.45);
    places[index % variants.length].push(matrix);
    lights.push(matrix);
    if (random() > 0.45) continue;
    const size = 2 + random() * 2.4;
    const beside = place.clone().add(new Vector3((random() - 0.5) * 7, 0, 1.2).applyQuaternion(turn));
    for (const side of [0, Math.PI / 2]) flames.push(new Matrix4().compose(beside, new Quaternion().setFromAxisAngle(UP, side), new Vector3(size, size * 1.6, 1)));
  }
  const object = new Group().add(...variants.map((shape, index) => repeat(shape, stone, places[index], true)));
  if (glow !== undefined) {
    const shine = new RingGeometry(0, ROSE.radius, 32).translate(0, ROSE.height, -0.3);
    object.add(repeat(shine, new MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }), lights));
  }
  if (fire === undefined) return { object, update: () => {} };
  const stream = buildStream("fire", fire, flames, detail);
  object.add(stream.mesh);
  return { object, update: (time) => stream.update(time / 1000) };
}
