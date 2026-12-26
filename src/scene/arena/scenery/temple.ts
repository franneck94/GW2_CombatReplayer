/* The temple of Matthias: a ring of high round arches without a roof, with hooded statues at its pillars, a low wall with a spiked fence, and cages that hang in the arches */
import { MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { ball, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { masonry } from "./ruins.ts";
import { hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Temple {
  kind: "temple";
  color: number;
  arches: number;
  gap: number;
  /** The fence and the cages */
  iron: number;
  cloth: number;
}

/** All in meters above the floor */
const SPRING = 9.5;
const PILLAR = 3.6;
const LEDGE = 1.5;
const VARIANTS = 3;

/** The wall above an arch, with its opening */
function arch(width: number): { shape: BufferGeometry; top: number } {
  const radius = (width - PILLAR) / 2;
  const top = SPRING + radius + 2.2;
  const curve = Array.from({ length: 25 }, (_, index): [number, number] => {
    const angle = Math.PI * (1 - index / 24);
    return [Math.cos(angle) * radius, SPRING + Math.sin(angle) * radius];
  });
  const frame = (reach: number, thick: number, front: number) => tube(Array.from({ length: 13 }, (_, index): [number, number, number] => {
    const angle = Math.PI * (index / 12);
    return [Math.cos(angle) * reach, SPRING + Math.sin(angle) * reach, front];
  }), [thick, thick], 6);
  const shape = join(
    plate([[-width / 2, SPRING - 0.4], ...curve, [width / 2, SPRING - 0.4], [width / 2, top], [-width / 2, top]], 1.5, 0.05),
    frame(radius + 0.25, 0.3, 0.8), frame(radius + 0.85, 0.16, 0.8),
    box(width, 0.5, 2.6).translate(0, top - 0.1, 0.2),
    box(width, 0.3, 3.1).translate(0, top + 0.3, 0.25),
    ...Array.from({ length: 18 }, (_, index) => box(0.45, 0.4, 0.4).translate(((index + 0.5) / 18 - 0.5) * width, top - 0.55, 1.1)),
    /* the steps between the floor and the low wall */
    box(width, LEDGE, 1.3).translate(0, LEDGE / 2, 0),
    box(width, 0.24, 1.8).translate(0, LEDGE, 0),
    box(width, 0.6, 4.2).translate(0, 0.2, 1.8),
  );
  return { shape, top };
}

function pillar(): BufferGeometry {
  return join(
    box(PILLAR, 1.3, 3).translate(0, 0.65, 0.2), box(PILLAR - 0.4, 0.4, 2.7).translate(0, 1.5, 0.2),
    box(PILLAR - 1, SPRING, 1.7).translate(0, SPRING / 2, 0),
    ...[-1, 1].flatMap((side) => [rod(0.44, 0.4, SPRING - 1.6, 12).translate(side * 1.25, SPRING / 2 + 0.6, 0.55), rod(0.3, 0.28, SPRING - 1.6, 10).translate(side * 0.75, SPRING / 2 + 0.6, 1)]),
    box(PILLAR + 0.1, 0.55, 2.8).translate(0, SPRING - 0.2, 0.2), box(PILLAR - 0.4, 0.4, 2.4).translate(0, SPRING - 0.65, 0.2),
  );
}

/** Somebody in a robe with a hood, who looks down with folded hands */
function statue(): BufferGeometry {
  const folds = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    return tube([[x * 0.98, 0, z * 0.8], [x * 0.72, 1.8, z * 0.6], [x * 0.56, 3.2, z * 0.46]], [0.16, 0.11, 0.06], 5);
  });
  return join(
    box(2.3, 1.5, 1.8).translate(0, 0.75, 0), box(2.6, 0.3, 2.1).translate(0, 1.5, 0),
    join(
      turned([[1, 0], [0.76, 1.8], [0.6, 3.1], [0.86, 4], [0.6, 4.5], [0, 4.7]], 18).scale(1, 1, 0.8), ...folds,
      ...[-1, 1].map((side) => tube([[side * 0.76, 4.1, 0], [side * 0.86, 3.3, 0.35], [side * 0.1, 3.2, 0.78]], [0.27, 0.32, 0.2], 8)),
      ball(0.46, 2).scale(1, 1.15, 1.05).translate(0, 4.95, 0.16), cone(0.4, 0.8, 9).rotateX(-0.5).translate(0, 5.45, -0.1),
      ring(0.33, 0.12).scale(1, 1.25, 1).rotateX(0.35).translate(0, 4.85, 0.54),
    ).translate(0, 1.6, 0),
  ).translate(0, 0, 2.5);
}

function fence(width: number): BufferGeometry {
  const count = Math.round((width - PILLAR) / 0.45);
  return join(
    ...Array.from({ length: count }, (_, index) => cone(0.075, 1.3, 4).translate(((index + 0.5) / count - 0.5) * (width - PILLAR), LEDGE + 0.7, 0.1)),
    ...[0.35, 0.75].map((up) => box(width - PILLAR, 0.07, 0.07).translate(0, LEDGE + up, 0.1)),
  );
}

/** Hangs down on a chain */
function cage(top: number, length: number): BufferGeometry {
  const bottom = top - length;
  const bars = Array.from({ length: 9 }, (_, index) => rod(0.045, 0.045, 2.3, 4).translate(0.72, bottom - 1.35, 0).rotateY((index / 9) * Math.PI * 2));
  return join(
    ...Array.from({ length: Math.floor(length / 0.36) }, (_, index) => ring(0.14, 0.045).rotateY(index % 2 ? Math.PI / 2 : 0).translate(0, bottom + (index + 0.5) * 0.36, 0)),
    ...bars, ...[-0.2, -1.35, -2.5].map((up) => ring(0.74, 0.07).rotateX(Math.PI / 2).translate(0, bottom + up, 0)),
    cone(0.8, 0.7, 9).translate(0, bottom + 0.1, 0), rod(0.78, 0.78, 0.1, 9).translate(0, bottom - 2.55, 0),
  );
}

/** A long torn cloth */
function hanging(random: () => number, top: number): BufferGeometry {
  const teeth = Array.from({ length: 7 }, (_, index): [number, number] => [-0.75 + index * 0.25, -(index % 2 ? 4.2 : 5.4) - random() * 1.1]);
  return plate([[0.75, 0], [-0.75, 0], ...teeth], 0.03).translate(0, top, 0);
}

export function buildTemple({ color, arches, gap, iron, cloth }: Temple, site: Site): Parts {
  const random = createRandom(53);
  const surface = (tint: number, extra = {}, contrast = 0.8) => hideFromBehind(addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.95, ...extra }), { contrast }));
  const [stone, metal, fabric] = [surface(color), surface(iron, { metalness: 0.5, roughness: 0.6 }, 0.4), surface(cloth, { side: 2 }, 0.6)];
  const radius = site.radius + gap;
  const width = 2 * radius * Math.tan(Math.PI / arches);
  const spots = Array.from({ length: arches }, (_, index) => {
    const direction = (index / arches) * Math.PI * 2;
    return { place: new Vector3(site.center.x + Math.cos(direction) * radius, site.floor - 0.1, site.center.z + Math.sin(direction) * radius), turn: new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - direction) };
  });
  const all: Matrix4[] = spots.map(({ place, turn }) => placed(place, turn));
  /* at the corner between two arches, turned half as far as the next one */
  const corners = spots.map((_, index) => {
    const direction = ((index + 0.5) / arches) * Math.PI * 2;
    const away = radius / Math.cos(Math.PI / arches);
    return placed(new Vector3(site.center.x + Math.cos(direction) * away, site.floor - 0.1, site.center.z + Math.sin(direction) * away), new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - direction));
  });
  const { shape, top } = arch(width);
  const crown = top - 2.2;
  /* what is left of the dome */
  const remains = Array.from({ length: VARIANTS }, (_, variant) => {
    const [peak, middle] = [2 + random() * 3.5, (random() - 0.5) * 1.6];
    return repeat(masonry(random, width, 1.1, (part) => peak * (1 - Math.abs(part - middle) * 0.75) + random() * 0.8).rotateX(0.16).translate(0, top + 0.3, 0.1), stone, all.filter((_, index) => index % VARIANTS === variant));
  });
  const every = (step: number, start: number) => all.filter((_, index) => index % step === start);
  return still(
    repeat(shape, stone, all, true), repeat(pillar(), stone, corners, true), repeat(statue(), stone, corners, true), ...remains,
    repeat(fence(width), metal, all),
    repeat(join(cage(crown, 5.2).translate(-1.6, 0, 0.3)), metal, every(3, 0)), repeat(join(cage(crown - 0.5, 3.4).translate(2.4, 0, 0.3)), metal, every(3, 1)),
    repeat(join(...[-3.4, 3.4].map((x) => hanging(random, crown - 1.1).translate(x, 0, 0.5))), fabric, every(3, 2)),
  );
}
