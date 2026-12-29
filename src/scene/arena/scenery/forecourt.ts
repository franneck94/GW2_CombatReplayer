/* What stands around the court of the Lonely Tower, see wizards-tower.ts: the tower, a palace with arches, tall pillars, and the wall of light that encloses the fight */
import { CylinderGeometry, DoubleSide, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type BufferGeometry } from "three";
import { around } from "../../actors/sculpture.ts";
import { ball, box, cone, join, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { ARCADES, BARRIER, COURT, FOOT, ORBS, REACHED } from "../wizards-tower.ts";
import { clearView, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";
import { growth, pillar, rail, TOWER_LOOKS, type TowerColors, type TowerPoint } from "./tower-parts.ts";

export interface Forecourt extends TowerColors {
  kind: "forecourt";
  glass: number;
  barrier: number;
  cypress: number;
  /** In inches of the game, with a factor for their size */
  cypresses: [x: number, y: number, size: number][];
}

const BAY = 6.6;

/** One arch of the palace looks along +z. A gallery is above it, and a wall with a golden door behind it. */
function arcade(): Record<"marble" | "gold" | "shade", BufferGeometry> {
  const bow = (width: number, up: number, z: number, thick: number): BufferGeometry[] => [ring(width, thick, Math.PI).translate(0, up, z), ...[-1, 1].map((side) => box(thick * 2, up - 1, thick * 2).translate(side * width, (up + 1) / 2, z))];
  return {
    marble: join(
      box(BAY + 0.05, 1, 5.4).translate(0, 8.9, -2.3), box(BAY + 0.05, 1, 1).translate(0, 16.1, 0),
      ...[-1, 1].map((side) => box(1.5, 6.4, 0.9).translate((side * (BAY - 1.4)) / 2, 12.6, 0)), box(BAY, 1.6, 0.9).translate(0, 15, 0),
      turned([[0.62, 0], [0.62, 0.5], [0.4, 0.9], [0.34, 6.6], [0.6, 7.5], [0.75, 8.4]], 10).translate(-BAY / 2, 0, 0),
    ),
    gold: join(
      box(BAY + 0.05, 0.22, 0.4).translate(0, 9.5, 0.45), box(BAY + 0.05, 0.3, 0.5).translate(0, 16.7, 0.4), turned([[0.9, 0], [0.9, 0.35], [0.66, 0.5]], 14).translate(-BAY / 2, 0, 0), turned([[0.4, 6.4], [0.62, 6.7], [0.5, 7.1], [0.8, 8.4]], 10).translate(-BAY / 2, 0, 0),
      ring(1.75, 0.14, Math.PI).translate(0, 13, 0.45), ...bow(1.25, 4, -4.5, 0.13), ...[-0.6, 0, 0.6].map((x) => rod(0.05, 0.05, 3.6, 5).translate(x, 2.8, -4.5)),
    ),
    shade: join(box(BAY + 0.05, 9, 0.6).translate(0, 4.4, -5), box(BAY + 0.05, 7, 0.5).translate(0, 12.8, -3.6)),
  };
}

/** The foot of the tower, whose golden roots reach far out */
function foot(): Record<"marble" | "gold" | "glass", BufferGeometry> {
  const roots = around(9, (angle) => angle);
  const root = (width: number, thick: number): TowerPoint[] => [[13.5 + width, 0, 0], [9.4 + width, 1.8, 0], [7 + width, 6.5, 0], [6.1 + thick, 16, 0], [5.8 + thick, 34, 0], [5.6 + thick, 74, 0]];
  return {
    marble: join(turned([[14.5, -2], [14.5, 0.3], [12.6, 0.5], [9, 1.5], [6.8, 5], [5.8, 14], [5.4, 40], [5.2, 74], [6.6, 76], [0, 77]], 36), ...roots.map((angle) => tube(root(0.2, 0), [1.7, 1.6, 1.3, 1, 0.9, 0.8], 7).rotateY(angle))),
    gold: join(turned([[14.8, -0.2], [14.8, 0.35], [14.3, 0.45]], 48), ...roots.flatMap((angle) => [
      tube(root(1, 0.9), [0.5, 0.45, 0.4, 0.35, 0.3, 0.25], 5).rotateY(angle),
      rail([[12.4, 1, 1.3], [8.4, 4.6, 2.6], [6.2, 10, 1.4], [6, 14, 0]], 0.28).rotateY(angle), rail([[12.4, 1, -1.3], [8.4, 4.6, -2.6], [6.2, 10, -1.4], [6, 14, 0]], 0.28).rotateY(angle),
    ])),
    glass: join(...roots.map((angle) => box(0.5, 52, 1.5).translate(5.75, 42, 0).rotateY(angle + Math.PI / 9))),
  };
}

export function buildForecourt(look: Forecourt, site: Site): Parts {
  const at = ([x, y]: [number, number], up = 0) => new Vector3(x * METERS, site.floor + up, -y * METERS);
  const upright = (places: Vector3[], size = 1, height = size) => places.map((place) => placed(place, new Quaternion(), size, height));
  const looks: Record<string, (colors: TowerColors) => MeshStandardMaterial> = {
    ...TOWER_LOOKS,
    shade: () => addRelief(new MeshStandardMaterial({ color: 0x6f6963, roughness: 0.8 }), { contrast: 0.4, depth: 0.4 }),
    glass: () => new MeshStandardMaterial({ color: 0x0f3a3c, emissive: look.glass, emissiveIntensity: 0.55, roughness: 0.2 }),
  };
  const clear = (name: string) => clearView(looks[name](look), site.center);
  const [marble, gold, gem, flesh] = [clear("marble"), clear("gold"), clear("gem"), clear("flesh")];
  const parts = [];

  const bays = ARCADES.flatMap(([from, to]) => {
    const [start, end] = [at(from), at(to)];
    const count = Math.round(start.distanceTo(end) / BAY);
    const angle = Math.atan2(end.z - start.z, start.x - end.x);
    return Array.from({ length: count }, (_, index) => placed(start.clone().lerp(end, (index + 0.5) / count), new Quaternion().setFromAxisAngle(UP, angle)));
  });
  for (const [name, shape] of Object.entries(arcade())) parts.push(repeat(shape, hideFromBehind(looks[name](look)), bays));

  const tower = foot();
  for (const [name, material] of [["marble", marble], ["gold", gold], ["glass", clear("glass")]] as const) parts.push(repeat(tower[name], material, upright([at(FOOT)]), true));

  /* they are only half as high as in the game, so that they do not hide the fight */
  const stands = COURT.plates.map((place) => at(place));
  const post = pillar();
  for (const [name, material] of [["marble", marble], ["gold", gold], ["gem", gem]] as const) parts.push(repeat(post[name], material, upright(stands, 1.15, 1.05), true));
  parts.push(repeat(ball(0.95, 4), gem, upright(stands.map((place) => place.clone().setY(site.floor + 13.9))), true));
  REACHED.forEach((index) => parts.push(repeat(growth(50 + index), flesh, upright([stands[index]], 1.15), true)));

  const orbs = ORBS.map((place) => at(place));
  parts.push(
    repeat(join(turned([[1.15, 0], [1.1, 0.25], [0.7, 0.6], [0.45, 1.3], [0.62, 1.7], [0.3, 1.8]], 12)), marble, upright(orbs), true),
    repeat(join(...around(5, (angle) => tube([[1.2, 0.05, 0], [0.75, 0.75, 0], [0.55, 1.5, 0], [0.8, 2, 0]], [0.14, 0.12, 0.1, 0.02], 5).rotateY(angle))), gold, upright(orbs), true),
    repeat(ball(0.55, 3).translate(0, 2.2, 0), gem, upright(orbs), true),
  );

  const trees = look.cypresses.map(([x, y, size]) => placed(at([x, y]), new Quaternion().setFromAxisAngle(UP, x), size, size));
  parts.push(repeat(join(cone(1.1, 9, 11).translate(0, 5.2, 0), turned([[0.2, 0.5], [1, 1.4], [1.15, 3], [0.8, 6], [0, 10]], 11), rod(0.2, 0.2, 1.2, 6).translate(0, 0.4, 0)), clearView(addRelief(new MeshStandardMaterial({ color: look.cypress, roughness: 0.95 }), { contrast: 1.4, depth: 1.6, grain: [2.4, 0.8, 2.4] }), site.center), trees, true));

  const radius = BARRIER.radius * METERS;
  const light = new MeshStandardMaterial({ color: look.barrier, emissive: look.barrier, emissiveIntensity: 0.5, transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false, roughness: 0.6 });
  const wall = new Mesh(new CylinderGeometry(radius, radius, 1.7, 96, 1, true).translate(0, 0.85, 0), addRelief(light, { contrast: 1.6, depth: 0.2 }));
  const edge = new Mesh(join(...[0.04, 1.7].map((up) => new TorusGeometry(radius, 0.05, 6, 96).rotateX(Math.PI / 2).translate(0, up, 0))), new MeshStandardMaterial({ color: look.barrier, emissive: look.barrier, emissiveIntensity: 1.1 }));
  for (const part of [wall, edge]) {
    part.position.copy(at([BARRIER.x, BARRIER.y]));
    parts.push(part);
  }
  return still(...parts);
}
