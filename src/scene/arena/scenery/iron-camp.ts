/* The camp of bandits at measured places: walls of iron plates that burn, sheets of iron and red cloth high above, wings of airships, cages, and poles around the trees */
import { Color, DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, PointLight, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, ring, rod, surface } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { clearView, facingCenter, repeat, UP } from "./tools.ts";

type Place = [x: number, y: number, height: number];

/** All sizes are in inches of the game, and the heights are those above the floor. */
export interface IronCamp {
  kind: "iron-camp";
  iron: number;
  wood: number;
  fire: number;
  walls: { line: [x: number, y: number][]; bottom: number; top: number }[];
  fires: [...Place, size: number][];
  /** Between four corners */
  sails: { corners: Place[]; color: number }[];
  wings: { from: Place; to: Place; width: number }[];
  cages: [...Place, size: number][];
  /** Poles around a trunk with this radius */
  nests: [...Place, radius: number][];
}

/** Of a wall, in meters */
const PLATE = 4.2;
/** Only the largest fires light what is around them. */
const LIGHTS = 3;

/** Plates that overlap, with ribs behind them. The upper edge is torn, and some plates are missing. */
function wallOf(points: Vector3[], height: number, seed: number): BufferGeometry {
  const random = createRandom(seed);
  const torn = createCloudNoise(seed, 7, 3);
  const parts: BufferGeometry[] = [];
  points.slice(1).forEach((to, index) => {
    const from = points[index];
    const along = to.clone().sub(from);
    const length = Math.hypot(along.x, along.z);
    const turn = Math.atan2(-along.z, along.x);
    const columns = Math.round(length / PLATE);
    for (let column = 0; column < columns; column++) {
      const at = from.clone().lerp(to, (column + 0.5) / columns);
      const part = (index + (column + 0.5) / columns) / (points.length - 1);
      const top = height * (0.62 + torn(part, 0.2) * 0.62);
      for (let up = 0; up < top; up += PLATE) {
        if (torn(part * 1.7 + 0.2, up / 60 + 0.5) > 0.74) continue;
        const [wide, high] = [PLATE * (1.02 + random() * 0.14), PLATE * (1.02 + random() * 0.14)];
        const local = (shape: BufferGeometry, x: number, y: number, z: number) => shape.rotateZ((random() - 0.5) * 0.05).translate(x, y, z).rotateY(turn).translate(at.x, at.y + up + PLATE / 2, at.z);
        const ahead = random() * 0.35;
        parts.push(local(box(wide, high, 0.16), 0, 0, ahead));
        /* seams with bolts */
        parts.push(local(box(wide, 0.28, 0.12), 0, high / 2 - 0.2, ahead + 0.12), local(box(0.28, high, 0.12), wide / 2 - 0.2, 0, ahead + 0.12));
        for (const x of [-0.3, 0, 0.3]) parts.push(local(box(0.16, 0.16, 0.12), x * wide, high / 2 - 0.2, ahead + 0.22), local(box(0.16, 0.16, 0.12), wide / 2 - 0.2, x * high, ahead + 0.22));
      }
      if (column % 2 === 0) parts.push(rod(0.3, 0.22, top * 1.12, 6).rotateX((random() - 0.5) * 0.08).translate(at.x, at.y + top * 0.56, at.z).translate(-Math.sin(turn) * 0.5, 0, -Math.cos(turn) * 0.5));
    }
  });
  return join(...parts);
}

/** It hangs through, and its edges are torn. */
function sail(corners: Vector3[], seed: number): BufferGeometry {
  const torn = createCloudNoise(seed, 6, 3);
  const size = corners[0].distanceTo(corners[2]);
  const white = new Color(1, 1, 1);
  return surface(22, 22, (u, v) => {
    const cut = (part: number, row: number) => 0.5 + (part - 0.5) * (0.82 + torn(row, seed * 0.13) * 0.42);
    const [across, along] = [cut(u, v), cut(v, u + 0.37)];
    const point = corners[0].clone().lerp(corners[1], across).lerp(corners[3].clone().lerp(corners[2], across), along);
    point.y -= Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * size * 0.09 + (torn(u + 0.2, v + 0.6) - 0.5) * size * 0.06;
    return [point.toArray(), white];
  });
}

/** Planks in a frame of iron, wide where it starts and pointed at its end, along x */
function wing(length: number, width: number): { planks: BufferGeometry; frame: BufferGeometry } {
  const random = createRandom(Math.round(length));
  const wideAt = (part: number) => width * (0.42 + 0.58 * Math.sin(Math.min(1, part * 1.5 + 0.18) * Math.PI) ** 0.8) * (1 - 0.55 * part ** 3);
  const count = Math.round(length / 1.1);
  const planks = Array.from({ length: count }, (_, index) => {
    const part = (index + 0.5) / count;
    return box(1.02, 0.22, wideAt(part) * (0.94 + random() * 0.08)).translate(part * length, random() * 0.06, (random() - 0.5) * 0.3);
  }).filter(() => random() < 0.94);
  const edges = Array.from({ length: 14 }, (_, index) => [-1, 1].map((side) => {
    const [from, to] = [index / 14, (index + 1) / 14];
    const [start, end] = [wideAt(from) / 2, wideAt(to) / 2];
    return box(length / 14 + 0.3, 0.55, 0.45).rotateY(-side * Math.atan2(end - start, length / 14)).translate(((from + to) / 2) * length, 0.05, (side * (start + end)) / 2);
  })).flat();
  return { planks: join(...planks), frame: join(...edges, box(length * 0.96, 0.5, 0.7).translate(length / 2, -0.4, 0)) };
}

const cage = (): BufferGeometry => join(
  ...[-0.42, 0, 0.42].map((up) => ring(0.42, 0.03).rotateX(Math.PI / 2).translate(0, up, 0)),
  ...Array.from({ length: 10 }, (_, bar) => rod(0.022, 0.022, 0.86, 4).translate(Math.cos((bar / 10) * Math.PI * 2) * 0.42, 0, Math.sin((bar / 10) * Math.PI * 2) * 0.42)),
  rod(0.42, 0.42, 0.05, 10).translate(0, -0.43, 0), rod(0.44, 0.06, 0.2, 10).translate(0, 0.52, 0),
);

/** Poles that lean against each other all around a trunk */
function nest(radius: number, random: () => number): BufferGeometry {
  return join(...Array.from({ length: 54 }, (_, index) => {
    const angle = (index / 54) * Math.PI * 2 + random() * 0.2;
    return rod(0.2, 0.13, 8 + random() * 9, 5).rotateZ(Math.PI / 2 + (random() - 0.5) * 0.9).rotateX((random() - 0.5) * 0.7).rotateY((random() - 0.5) * 0.7).translate(0, (random() - 0.5) * 3.4, radius * (1 + random() * 0.4)).rotateY(angle);
  }));
}

export function buildIronCamp({ iron, wood, fire, walls, fires, sails, wings, cages, nests }: IronCamp, site: Site, detail: Texture): Parts {
  const group = new Group();
  const random = createRandom(91);
  const at = ([x, y, height]: Place) => new Vector3(x * METERS, site.floor + height * METERS, -y * METERS);
  /** Around the middle of the arena, so that the numbers stay small */
  const near = (place: Place) => at(place).sub(site.center);
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial) => {
    const mesh = new Mesh(geometry, clearView(material, site.center));
    mesh.position.copy(site.center);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  const metal = (color: number) => addRelief(new MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.4, side: DoubleSide }), { contrast: 1.2, layers: { color: 0x3a241a, size: 9 } });
  const boards = () => addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.95 }), { contrast: 1.1 });
  /* with the seams to the platform */
  add(join(...walls.map(({ line, bottom, top }, index) => {
    const points = line.map(([x, y]) => near([x, y, bottom]));
    const [first, last] = [points[0], points[points.length - 1]];
    const isTurned = first.x * last.z - first.z * last.x > 0;
    return wallOf(isTurned ? points : points.reverse(), (top - bottom) * METERS, 13 + index * 5);
  })), metal(iron));
  for (const [index, { corners, color }] of sails.entries()) add(sail(corners.map(near), index + 3), addRelief(new MeshStandardMaterial({ color, roughness: 0.95, side: DoubleSide }), { contrast: 1 }));

  const [planks, frames] = [[], []] as [BufferGeometry[], BufferGeometry[]];
  for (const { from, to, width } of wings) {
    const [start, end] = [near(from), near(to)];
    const along = end.clone().sub(start);
    const parts = wing(along.length(), width * METERS);
    const matrix = new Matrix4().compose(start, new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.normalize()), new Vector3(1, 1, 1));
    planks.push(parts.planks.applyMatrix4(matrix));
    frames.push(parts.frame.applyMatrix4(matrix));
  }
  add(join(...planks, ...nests.map(([x, y, height, radius]) => nest(radius * METERS, random).translate(...near([x, y, height]).toArray()))), boards());
  add(join(...frames), metal(0x4a5660));

  const [bars, chain] = [cage(), rod(0.05, 0.05, 30, 4).translate(0, 15.5, 0)];
  const black = addRelief(new MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.6, metalness: 0.5 }), { contrast: 0.7 });
  const places = cages.map(([x, y, height, size]) => ({ place: at([x, y, height]), size: size * METERS }));
  group.add(repeat(bars, clearView(black.clone(), site.center), places.map(({ place, size }) => new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size * 1.15, size)))));
  group.add(repeat(chain, clearView(black, site.center), places.map(({ place, size }) => new Matrix4().makeTranslation(place.x, place.y + size * 0.6, place.z))));

  const flames = fires.flatMap(([x, y, height, size]) => {
    const [place, own] = [at([x, y, height]), size * METERS];
    const angle = Math.atan2(place.z - site.center.z, place.x - site.center.x);
    return [-0.35, 0.5].map((turn, index) => new Matrix4().compose(place, facingCenter(angle + turn), new Vector3(own * (0.95 - index * 0.25), own * (1.05 - index * 0.3), 1)));
  });
  const stream = buildStream("blaze", fire, flames, detail);
  group.add(stream.mesh);
  const lights = [...fires].sort((a, b) => Math.hypot(...near([a[0], a[1], 0]).toArray()) / a[3] - Math.hypot(...near([b[0], b[1], 0]).toArray()) / b[3]).slice(0, LIGHTS).map(([x, y, height, size]) => {
    const light = new PointLight(0xff9050, 0, 60, 1.5);
    /* in front of the wall */
    light.position.copy(at([x, y, height + size * 0.4])).lerp(site.center.clone().setY(site.floor + 5), 0.14);
    group.add(light);
    return { light, strength: size * 0.24, shift: x };
  });
  return {
    object: group,
    update: (time) => {
      stream.update(time / 1000);
      for (const { light, strength, shift } of lights) light.intensity = strength * (0.85 + 0.1 * Math.sin(time / 130 + shift) + 0.08 * Math.sin(time / 47 + shift * 2));
    },
  };
}
