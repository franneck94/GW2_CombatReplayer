/* What is left of a huge house of bricks: walls with ledges and a gate, pillars of iron, and the ribs of a dome that broke down */
import { Matrix4, MeshStandardMaterial, Vector3, type BufferGeometry } from "three";
import { box, join, rod, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, repeat, still } from "./tools.ts";

export interface BrickHall {
  kind: "brick-hall";
  color: number;
  iron: number;
  /** Its middle and half of its length, in inches of the game */
  place: [x: number, y: number];
  half: number;
}

const [STOREY, THICKNESS] = [12, 4];
/** From the left to the right as parts of half of its length, and how high they are in meters */
const WALLS: [from: number, to: number, top: number][] = [[-1, -0.2, 36], [-0.2, 0.05, 13], [0.18, 0.42, 13], [0.42, 1, 23]];
const GATE = { from: 0.05, to: 0.18, height: 8 };
const DOME = { at: -0.62, up: 36, radius: 22 };

export function buildBrickHall({ color, iron, place: [x, y], half }: BrickHall, site: Site): Parts {
  const random = createRandom(43);
  const wide = half * METERS;
  const foot = site.surface - site.floor + 16;
  const stones: BufferGeometry[] = [];
  for (const [from, to, top] of WALLS) {
    const [length, middle] = [(to - from) * wide, ((from + to) / 2) * wide];
    stones.push(box(length, top - foot, THICKNESS).translate(middle, (top + foot) / 2, 0));
    for (let ledge = top; ledge > -4; ledge -= STOREY) stones.push(box(length + 1.2, 1.1, THICKNESS + 1.6).translate(middle, ledge - 0.5, 0), box(length + 0.6, 0.6, THICKNESS + 0.8).translate(middle, ledge - 1.4, 0));
    const pillars = Math.max(2, Math.round(length / 9));
    for (let index = 0; index <= pillars; index++) stones.push(box(1.6, top - foot, THICKNESS + 0.9).translate(middle + (index / pillars - 0.5) * (length - 1.6), (top + foot) / 2 - 0.4, 0));
    /* bricks that are still there above the last ledge */
    for (let index = 0; index < length / 5; index++) stones.push(box(2 + random() * 4, random() ** 2 * 5, THICKNESS * 0.8).translate(middle + (random() - 0.5) * (length - 5), top + 0.6, 0));
  }
  const [gate, span] = [((GATE.from + GATE.to) / 2) * wide, ((GATE.to - GATE.from) / 2) * wide];
  for (let index = 0; index < 13; index++) {
    const angle = ((index + 0.5) / 13) * Math.PI;
    stones.push(box(2.4, (Math.PI * (span + 1)) / 13 + 0.05, THICKNESS + 0.6).translate(span + 0.4, 0, 0).rotateZ(angle).translate(gate, GATE.height - span, 0));
  }
  stones.push(box(span * 2 + 1, 2.6, THICKNESS).translate(gate, GATE.height + 3.2, 0));

  const bars: BufferGeometry[] = [];
  for (const [at, top] of [[-0.18, 47], [0.4, 40], [0.98, 33]]) {
    const [size, bottom] = [1.4, -6];
    for (const [side, ahead] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) bars.push(rod(0.16, 0.16, top - bottom, 5).translate(at * wide + side * size, (top + bottom) / 2, ahead * size + 3));
    for (let up = bottom; up < top - 2; up += 2.8) for (const lean of [-1, 1]) bars.push(rod(0.09, 0.09, Math.hypot(size * 2, 2.8), 4).rotateZ(lean * Math.atan2(size * 2, 2.8)).translate(at * wide, up + 1.4, size + 3));
  }
  const { radius, up, at } = DOME;
  const onDome = (turn: number, rise: number) => [at * wide + Math.cos(turn) * Math.cos(rise) * radius, up + Math.sin(rise) * radius * 0.85, -8 + Math.sin(turn) * Math.cos(rise) * radius] as [number, number, number];
  for (let rib = 0; rib < 14; rib++) {
    /* some of them broke off */
    const end = (Math.PI / 2) * (rib % 4 === 1 ? 0.35 + random() * 0.3 : 1);
    bars.push(tube([0, 0.25, 0.5, 0.75, 1].map((part) => onDome((rib / 14) * Math.PI * 2, part * end)), [0.42, 0.36, 0.32, 0.28, 0.24], 5));
  }
  for (const rise of [0.06, 0.45, 0.85, 1.2]) for (const [from, to] of [[0.2, 2.6], [3.1, 4.4], [4.9, 6.2]]) bars.push(tube([0, 0.25, 0.5, 0.75, 1].map((part) => onDome(from + (to - from) * part, rise)), [0.26, 0.26, 0.26, 0.26, 0.26], 5));

  const here = [new Matrix4().compose(new Vector3(x * METERS, site.floor, -y * METERS), facingCenter(Math.atan2(-y * METERS - site.center.z, x * METERS - site.center.x)), new Vector3(1, 1, 1))];
  const brick = addRelief(new MeshStandardMaterial({ color, roughness: 1 }), { contrast: 1, depth: 0.8, grain: [1, 2.5, 1], cover: { color: 0x59602a, amount: 0.3, size: 9 } });
  return still(repeat(join(...stones), brick, here), repeat(join(...bars), addRelief(new MeshStandardMaterial({ color: iron, roughness: 0.7 }), { contrast: 0.8 }), here));
}
