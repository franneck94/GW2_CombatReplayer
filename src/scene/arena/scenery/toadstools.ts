/* What grows in the cave of Slothasor: red toadstools in small groups, and a few giant mushrooms with a cap that hangs down */
import { MeshStandardMaterial, Quaternion, type BufferGeometry, type Matrix4 } from "three";
import { ball, bowl, join, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, still, UP } from "./tools.ts";

export interface Toadstools {
  kind: "toadstools";
  color: number;
  /** Groups of small ones */
  count: number;
  gap: [from: number, to: number];
  giants: { count: number; gap: [from: number, to: number] };
}

const VARIANTS = 3;
const GIANT: Gradient = [[0, 0x5c4a1c], [0.45, 0x8d7428], [1, 0xb09a4c]];

/** Up to 1.5 meters high */
function group(seed: number): [stems: BufferGeometry, caps: BufferGeometry, dots: BufferGeometry] {
  const random = createRandom(seed);
  const parts = Array.from({ length: 4 }, (_, index) => {
    const [size, angle, away] = [index === 0 ? 1 : 0.35 + random() * 0.4, random() * Math.PI * 2, index === 0 ? 0 : 0.5 + random() * 0.6];
    const place = (geometry: BufferGeometry) => geometry.rotateZ((random() - 0.5) * 0.12).scale(size, size, size).translate(Math.cos(angle) * away, 0, Math.sin(angle) * away);
    const dots = Array.from({ length: 12 }, (_, dot) => {
      const [turn, up] = [dot * 2.4, 0.3 + ((dot * 0.41) % 1) * 0.62];
      const reach = Math.sqrt(1 - up ** 2) * 0.62;
      return ball(0.045, 1).translate(Math.cos(turn) * reach, 1.18 + up * 0.36, Math.sin(turn) * reach);
    });
    return [
      place(join(turned([[0.14, 0], [0.08, 0.3], [0.065, 0.95], [0.09, 1.25]], 8), turned([[0.09, 0.9], [0.17, 0.82]], 8), turned([[0.08, 1.2], [0.58, 1.17]], 14))),
      place(join(bowl(0.62, Math.PI * 0.5).scale(1, 0.58, 1).translate(0, 1.17, 0))),
      place(join(...dots)),
    ];
  });
  return [0, 1, 2].map((kind) => join(...parts.map((shapes) => shapes[kind]))) as [BufferGeometry, BufferGeometry, BufferGeometry];
}

/** About 7 meters high */
function giant(seed: number): [stem: BufferGeometry, cap: BufferGeometry] {
  const random = createRandom(seed);
  const [bend, height] = [(random() - 0.5) * 1.6, 5.4 + random() * 1.8];
  const stem = tube([[0, -0.5, 0], [bend * 0.2, height * 0.3, 0.2], [bend * 0.7, height * 0.7, 0.1], [bend, height, 0]], [0.75, 0.42, 0.34, 0.45], 10);
  const strips = Array.from({ length: 11 }, (_, index) => {
    const angle = (index / 11) * Math.PI * 2;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    return tube([[bend + x * 0.7, height - 0.2, z * 0.7], [bend + x * 0.85, height - 0.9 - random() * 0.7, z * 0.85], [bend + x * 0.8, height - 1.6 - random() * 1.2, z * 0.8]], [0.1, 0.07, 0.01], 4);
  });
  const cap = turned([[2.05, -0.95], [2.5, -0.75], [2.35, 0.1], [1.7, 0.95], [0.8, 1.4], [0, 1.52]], 22);
  const below = turned([[0.3, 0.35], [1.4, 0.1], [2.05, -0.95]], 22);
  const { position } = cap.attributes;
  for (let index = 0; index < position.count; index++) {
    /* a wavy edge */
    const angle = Math.atan2(position.getZ(index), position.getX(index));
    const away = Math.hypot(position.getX(index), position.getZ(index)) / 2.5;
    position.setY(index, position.getY(index) + Math.sin(angle * 3 + seed) * 0.3 * away ** 2);
  }
  return [join(stem, ...strips), join(...[cap, below].map((part) => tinted(part, (_, y) => [(y + 1) / 2.5, GIANT]).translate(bend, height, 0)))];
}

export function buildToadstools({ color, count, gap, giants }: Toadstools, site: Site): Parts {
  const random = createRandom(97);
  const surface = (tint: number, roughness: number, extra = {}) => clearView(addRelief(new MeshStandardMaterial({ color: tint, roughness, side: 2, ...extra }), { contrast: 0.6 }), site.center);
  const [stem, cap, dot, tall, crown] = [surface(0xcfc3a4, 0.8), surface(color, 0.42), surface(0xe8dcc0, 0.7), surface(0xa59a78, 0.9), surface(0xffffff, 0.75, { vertexColors: true })];
  const around = (total: number, [from, to]: [number, number], sizes: () => number): Matrix4[] => Array.from({ length: total }, (_, index) => {
    const place = site.at(((index + random() * 0.8) / total) * Math.PI * 2, from + random() * (to - from), 0);
    const size = sizes();
    place.y = site.groundAt(place.x, place.z) - 0.08 * size;
    return { place, size };
  }).filter(({ place }) => !site.isGround(place)).map(({ place, size }) => placed(place, new Quaternion().setFromAxisAngle(UP, random() * 6), size));
  const small = around(count, gap, () => 0.7 + random() ** 2 * 1.3);
  const large = around(giants.count, giants.gap, () => 0.7 + random() * 0.7);
  const meshes = Array.from({ length: VARIANTS }, (_, variant) => {
    const own = (places: Matrix4[]) => places.filter((_, index) => index % VARIANTS === variant);
    const [stems, caps, dots] = group(variant * 5 + 3);
    const [trunk, top] = giant(variant * 7 + 2);
    return [repeat(stems, stem, own(small)), repeat(caps, cap, own(small)), repeat(dots, dot, own(small)), repeat(trunk, tall, own(large), true), repeat(top, crown, own(large), true)];
  });
  return still(...meshes.flat());
}
