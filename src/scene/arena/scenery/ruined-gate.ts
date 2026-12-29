/* What is left of a high wall of old stones, with a round gate in it and a dead tree behind it */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { box, crag, join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush, deadTree } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, repeat, still } from "./tools.ts";

export interface RuinedGate {
  kind: "ruined-gate";
  color: number;
  /** Grows on the stones */
  moss: number;
  /** All sizes are in inches of the game. The sill of the gate is as high as the floor. */
  place: [x: number, y: number];
  opening: [width: number, height: number];
}

const [COURSE, STONE, DEPTH] = [3.1, 5.2, 11];

export function buildRuinedGate({ color, moss, place: [x, y], opening }: RuinedGate, site: Site): Parts {
  const random = createRandom(83);
  const crest = createCloudNoise(83, 5, 3);
  const [half, high] = [(opening[0] * METERS) / 2, opening[1] * METERS];
  /* half as wide as the wall, and how high it is above its sill */
  const [wide, top] = [half * 2.3, high * 2.1];
  const place = new Vector3(x * METERS, site.floor, -y * METERS);
  const foot = site.surface - 1 - site.floor;
  /** Whether something is in the gate, whose upper part is half a circle */
  const isOpen = (at: number, up: number) => Math.abs(at) < half && up > 0 && (up < high - half || Math.hypot(at, up - high + half) < half);
  const stones = [];
  for (let up = foot; up < top; up += COURSE) {
    const shift = random() * STONE;
    for (let at = -wide - shift; at < wide; at += STONE) {
      const middle = at + STONE / 2;
      /* the top is broken, and lower to both sides */
      const limit = top * (0.55 + crest(middle / wide / 4 + 0.5, 0.3) * 0.75) * (1 - 0.35 * Math.abs(middle / wide) ** 3);
      if (up > limit || isOpen(middle, up + COURSE / 2)) continue;
      const size = [STONE - 0.12, COURSE - 0.12, DEPTH * (0.88 + random() * 0.2)] as const;
      stones.push(box(...size).rotateY((random() - 0.5) * 0.05).translate(middle, up + COURSE / 2, 0));
    }
  }
  const arch = Array.from({ length: 15 }, (_, index) => {
    const angle = ((index + 0.5) / 15) * Math.PI;
    return box(3.6, (Math.PI * (half + 1.6)) / 15 - 0.15, DEPTH + 1.6).translate(half + 1.6, 0, 0).rotateZ(angle).translate(0, high - half, 0);
  });
  const posts = [-1, 1].flatMap((side) => [0, 1, 2, 3].map((index) => box(3.8, (high - half) / 4 - 0.12, DEPTH + 1.6).translate(side * (half + 1.6), ((index + 0.5) * (high - half)) / 4, 0)));
  const sill = [crag(half * 2.4, 9, DEPTH * 2.2, 5).translate(0, -4.6, 0), crag(half * 1.8, 7, DEPTH * 2, 9).translate(half * 0.5, -3.7, -DEPTH)];
  const turn = facingCenter(Math.atan2(place.z - site.center.z, place.x - site.center.x));
  const here = new Matrix4().compose(place, turn, new Vector3(1, 1, 1));
  const rock = addRelief(new MeshStandardMaterial({ color, roughness: 1 }), { contrast: 1, depth: 1.3, cover: { color: moss, amount: 0.45, size: 6 } });
  const on = (at: number, up: number, ahead: number, size: number) => new Matrix4().compose(new Vector3(at, up, ahead).applyMatrix4(here), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * 6), new Vector3(size, size, size));
  const ivy = Array.from({ length: 16 }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    return on(side * (half + 1 + random() * half * 1.1), high * (0.2 + random() * 1.35), DEPTH * 0.55, 1.5 + random() * 1.7);
  });
  const leaves = new MeshStandardMaterial({ color: new Color(moss).multiplyScalar(1.8), roughness: 0.85, vertexColors: true, side: DoubleSide });
  const bark = addRelief(new MeshStandardMaterial({ color: 0x4d3a2a, roughness: 0.95 }), { contrast: 1 });
  return still(repeat(join(...stones, ...arch, ...posts, ...sill), rock, [here]), repeat(bush(random, 24, 0.5), leaves, ivy), repeat(deadTree(random), bark, [on(2, 0, -DEPTH * 1.2, 2.3)]));
}
