/* The temple of Matthias: a ring of high round arches with hooded statues at its pillars and a spiked fence, one arch with a carved figure, and a high dome with a round hole. The dome has no outside, so the camera looks through it from above. */
import { Color, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { ball, box, cone, join, plate, ring, rod, surface, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { hideFromAbove, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Temple {
  kind: "temple";
  color: number;
  arches: number;
  gap: number;
  /** The one with the carved figure, counted from the east to the south */
  closed: number;
  /** The fence and the cages */
  iron: number;
}

/** All in meters above the floor */
const SPRING = 9.5;
const PILLAR = 3.6;
const LEDGE = 1.5;
/** Where the dome starts, and where the light comes in */
const SHELL = 29;
const HOLE = { up: 69, radius: 5.6 };
const [DOME_SIDES, DOME_ROWS] = [240, 44];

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

/** The wall between the arches and the dome: a band with a meander, small teeth, and a cornice */
function frieze(width: number, bottom: number): BufferGeometry {
  const parts = [box(width, SHELL - bottom, 1.2).translate(0, (SHELL + bottom) / 2, 0)];
  const [low, high] = [bottom + 1.2, bottom + 4.4];
  for (const up of [low, high]) parts.push(box(width, 0.22, 1.6).translate(0, up, 0.05));
  const count = 10;
  const [step, middle] = [width / count, (low + high) / 2];
  for (let index = 0; index < count; index++) {
    const at = (index + 0.5) * step - width / 2;
    /* a line that turns inwards */
    for (const [x, y, wide, tall] of [[-0.42, 0, 0.09, 2.3], [0, 1.1, 0.84, 0.18], [0.3, 0.2, 0.09, 1.9], [0.06, -0.7, 0.5, 0.18], [-0.16, -0.1, 0.09, 1.2], [0.0, 0.42, 0.3, 0.18]]) parts.push(box(wide * step, tall, 0.2).translate(at + x * step, middle + y, 0.66));
  }
  for (let index = 0; index < 34; index++) parts.push(box(0.3, 0.75, 0.5).translate(((index + 0.5) / 34 - 0.5) * width, high + 0.75, 0.7));
  parts.push(box(width, 0.5, 2.6).translate(0, high + 1.4, 0.3), box(width, 0.4, 3.4).translate(0, SHELL - 0.9, 0.5), box(width, 0.5, 4.2).translate(0, SHELL - 0.4, 0.7));
  return join(...parts);
}

/** Holds the cornice above a pillar, and is rolled in at both ends */
function scroll(bottom: number): BufferGeometry {
  const curl = (up: number, ahead: number, size: number, start: number) => tube(Array.from({ length: 18 }, (_, index): [number, number, number] => {
    const [angle, reach] = [start - index * 0.52, size * (1 - index / 19)];
    return [0, up + Math.sin(angle) * reach, ahead + Math.cos(angle) * reach];
  }), Array.from({ length: 18 }, (_, index) => 0.3 - index * 0.008), 6).scale(3.4, 1, 1);
  return join(
    box(PILLAR - 0.6, SHELL - bottom, 1.6).translate(0, (SHELL + bottom) / 2, 0.2),
    curl(SHELL - 2.3, 2, 1.3, Math.PI / 2), curl(SHELL - 6.6, 1.5, 0.8, -Math.PI / 2),
    tube([[0, SHELL - 1.1, 0.8], [0, SHELL - 3.6, 2.4], [0, SHELL - 5.6, 1.6], [0, SHELL - 7.2, 1.2]], [0.45, 0.4, 0.36, 0.3], 6).scale(2.4, 1, 1),
  );
}

/** Fills an arch, with somebody in a long robe carved into it */
function carving(width: number): BufferGeometry {
  const radius = (width - PILLAR) / 2;
  const robe = turned([[1.7, 0], [1.25, 3.2], [1, 5.4], [1.35, 7], [0.95, 7.9], [0, 8.2]], 14).scale(1, 1, 0.4);
  return join(
    box(width - PILLAR, SPRING, 0.8).translate(0, SPRING / 2, 0), rod(radius, radius, 0.8, 36).rotateX(Math.PI / 2).translate(0, SPRING, 0),
    box(6, 1.6, 0.6).translate(0, 1.4, 0.5), join(robe, ball(0.75, 2).scale(1, 1.2, 0.6).translate(0, 8.9, 0.1), ring(1.25, 0.12).translate(0, 9, 0),
      ...[-1, 1].map((side) => tube([[side * 1.2, 7.1, 0.1], [side * 1.5, 5.2, 0.4], [side * 0.2, 4.9, 0.7]], [0.4, 0.42, 0.26], 6)),
    ).translate(0, 2.2, 0.5),
  );
}

/** Seen from below: thin ribs, and plates between them. Turned like the pillars. */
function dome(radius: number, arches: number, color: Color): BufferGeometry {
  const [light, joint] = [new Color(1, 1, 1), new Color(0.42, 0.43, 0.46)];
  const tint = new Color();
  return surface(DOME_SIDES, DOME_ROWS, (u, v) => {
    const angle = (u === 1 ? 0 : u) * Math.PI * 2;
    /* a bit steeper than half a ball */
    const rise = v * 1.42;
    const reach = HOLE.radius + (radius - HOLE.radius) * Math.cos(rise) ** 0.9;
    const up = SHELL + (HOLE.up - SHELL) * (Math.sin(rise) / Math.sin(1.42));
    const sector = ((angle / (Math.PI * 2)) * arches + 0.5) % 1;
    const rib = Math.max(0, 1 - Math.abs(sector - 0.5) * 26);
    const course = v * 9;
    const plates = ((angle / (Math.PI * 2)) * arches * 3 + (Math.floor(course) % 2) * 0.5) % 1;
    const isJoint = course % 1 < 0.13 || plates < 0.05;
    const band = v > 0.12 && v < 0.2 ? 0.8 : 1;
    tint.copy(color).multiply(isJoint && rib === 0 ? joint : light).multiplyScalar((0.86 + 0.16 * Math.sin(Math.floor(course) * 7.3 + Math.floor(sector * 3) * 4.1)) * band * (rib > 0 ? 1.15 : 1));
    const away = reach - rib * 0.55 - (v > 0.94 ? 0.6 : 0);
    return [[Math.cos(angle) * away, up, Math.sin(angle) * away], tint];
  });
}

export function buildTemple({ color, arches, gap, closed, iron }: Temple, site: Site): Parts {
  const surfaceOf = (tint: number, extra = {}, contrast = 0.5) => hideFromBehind(addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.9, ...extra }), { contrast, depth: 0.55 }));
  const [stone, metal] = [surfaceOf(color), surfaceOf(iron, { metalness: 0.5, roughness: 0.6 }, 0.4)];
  const radius = site.radius + gap;
  const width = 2 * radius * Math.tan(Math.PI / arches);
  const spots = Array.from({ length: arches }, (_, index) => {
    const direction = (index / arches) * Math.PI * 2;
    return { place: new Vector3(site.center.x + Math.cos(direction) * radius, site.floor - 0.1, site.center.z + Math.sin(direction) * radius), turn: new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - direction) };
  });
  const all: Matrix4[] = spots.map(({ place, turn }) => placed(place, turn));
  /* at the corner between two arches, turned half as far as the next one */
  const away = radius / Math.cos(Math.PI / arches);
  const corners = spots.map((_, index) => {
    const direction = ((index + 0.5) / arches) * Math.PI * 2;
    return placed(new Vector3(site.center.x + Math.cos(direction) * away, site.floor - 0.1, site.center.z + Math.sin(direction) * away), new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - direction));
  });
  const { shape, top } = arch(width);
  const crown = top - 2.2;
  const open = all.filter((_, index) => index !== closed);
  const shell = new Mesh(dome(away, arches, new Color(color)), hideFromAbove(addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { contrast: 0.5, depth: 0.55 })));
  shell.position.set(site.center.x, site.floor, site.center.z);
  return still(
    /* the light comes in between the pillars */
    repeat(shape, stone, all), repeat(pillar(), stone, corners, true), repeat(statue(), stone, corners, true),
    repeat(frieze(width, top), stone, all), repeat(scroll(SPRING), stone, corners), repeat(carving(width), stone, [all[closed]]), shell,
    repeat(fence(width), metal, open),
    repeat(cage(crown, 7.5).translate(1.2, 0, -0.6), metal, [all[(closed + 7) % arches]]), repeat(cage(crown - 0.5, 4.6).translate(-2.6, 0, -0.6), metal, [all[(closed + 9) % arches]]),
  );
}
