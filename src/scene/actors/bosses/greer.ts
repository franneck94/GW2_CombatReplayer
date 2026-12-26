/* Greer and its siblings: spiders of dead wood with glowing pods in their bark, and blight on the ground below them */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, cone, crag, ring, shard, tube } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { around, both, crawling, floating, nodding, Sculpture, striking, waving, type Limb } from "../sculpture.ts";
import { curved, mirrored, pointTo, type Point } from "./bones.ts";

interface Blighted {
  bark: number;
  /** The fibers on it, which catch more light */
  fibers: number;
  fungus: number;
  /** Rolled up like a young fern instead of a face with a mane */
  hasCurl?: boolean;
}

const TORSO: [points: Point[], radii: number[]] = [[[0, 0.92, -0.2], [0, 1.3, -0.12], [0, 1.85, 0], [0, 2.42, 0.16]], [0.36, 0.44, 0.52, 0.46]];

/** A log of many strands. Its end is splintered. */
function log(points: Point[], radii: number[], seed: number, strands = 11, splinters = 9): { core: BufferGeometry[]; fibers: BufferGeometry[] } {
  const random = createRandom(seed);
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const end = curve.getPointAt(1);
  const out = curve.getTangentAt(1);
  const fibers = around(strands, (angle, index) => {
    const twist = 0.3 + random() * 0.6;
    return tube(points.map(([x, y, z], step): Point => {
      const turn = angle + step * twist;
      const away = radii[Math.min(step, radii.length - 1)] * (0.78 + random() * 0.14);
      return [x + Math.cos(turn) * away, y + Math.sin(turn + index) * away * 0.45, z + Math.sin(turn) * away];
    }), radii.map((radius) => radius * (0.13 + random() * 0.13)), 5);
  });
  const broken = around(splinters, (angle) => {
    const length = radii.at(-1)! * (1.6 + random() * 2);
    const side = new Vector3(Math.cos(angle), 0, Math.sin(angle)).cross(out).normalize().multiplyScalar(radii.at(-1)! * 0.72);
    return pointTo(shard(radii.at(-1)! * 0.42, length * 2, radii.at(-1)! * 0.22, 4), out.toArray() as Point).translate(end.x + side.x, end.y + side.y, end.z + side.z);
  });
  return { core: [tube(points, radii.map((radius) => radius * 0.86), 9)], fibers: [...fibers, ...broken] };
}

/** Several logs with the two materials that belong to them */
function bundle(...logs: ReturnType<typeof log>[]): [core: BufferGeometry[], fibers: BufferGeometry[]] {
  return [logs.flatMap(({ core }) => core), logs.flatMap(({ fibers }) => fibers)];
}

/** Pods in the holes of the bark, as places with the direction where they look */
function pods(places: [at: Point, facing: Point, size: number][]): { lights: BufferGeometry[]; holes: BufferGeometry[] } {
  const turn = (geometry: BufferGeometry, facing: Point) => pointTo(geometry.rotateX(Math.PI / 2), facing);
  return {
    lights: places.map(([at, facing, size], index) => turn(crag(size * 1.5, size * (1.9 + (index % 3) * 0.45), size, 580 + index, 7, 4), facing).translate(...at)),
    holes: places.map(([at, facing, size], index) => turn(ring(size * 0.95, size * 0.3).scale(0.85 + (index % 3) * 0.12, 1.2 + (index % 2) * 0.2, 1), facing).translate(...at)),
  };
}

/** On the surface of a log, in a spiral around it */
function podsOn(points: Point[], radii: number[], count: number, size: number): ReturnType<typeof pods> {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  return pods(Array.from({ length: count }, (_, index) => {
    const part = 0.12 + ((index + 0.5) / count) * 0.8;
    const at = curve.getPointAt(part);
    const along = part * (radii.length - 1);
    const from = Math.floor(along);
    const radius = radii[from] + ((radii[from + 1] ?? radii[from]) - radii[from]) * (along - from);
    const facing = new Vector3(Math.sin(index * 2.4), 0.1, Math.cos(index * 2.4)).cross(curve.getTangentAt(part)).normalize();
    at.addScaledVector(facing, radius * 0.98);
    return [at.toArray() as Point, facing.toArray() as Point, size * (0.8 + ((index * 7) % 5) * 0.12)];
  }));
}

/** The +z axis is where the face looks. */
function mane(): BufferGeometry[] {
  const random = createRandom(77);
  return [[46, 0.24, 0.74, 0.05], [40, 0.18, 0.56, 0.35], [28, 0.12, 0.38, 0.62]].flatMap(([count, start, length, forward]) =>
    around(count, (angle) => {
      const [own, bend] = [length * (0.75 + random() * 0.5), (random() - 0.5) * 0.5];
      const reach = (part: number): Point => [Math.cos(angle + bend * part) * (start + own * part), Math.sin(angle + bend * part) * (start + own * part), forward * (1 - part) * 0.5 - own * part * part * 0.35];
      return tube([reach(0), reach(0.4), reach(0.75), reach(1)], [0.034, 0.03, 0.018, 0.003], 4);
    }));
}

function curl(): BufferGeometry[] {
  const spiral = Array.from({ length: 15 }, (_, index): Point => {
    const [angle, radius] = [-0.9 + index * 0.62, 0.52 * 0.87 ** index];
    return [0, 0.3 + Math.sin(angle) * radius, 0.1 - Math.cos(angle) * radius];
  });
  return [tube(spiral, spiral.map((_, index) => 0.2 * 0.88 ** index), 9), ...spiral.slice(0, 9).flatMap(([x, y, z], index) => both((side) => pointTo(cone(0.03, 0.16, 4), [side, y - 0.3, z - 0.1]).translate(x + side * 0.17 * 0.88 ** index, y, z)))];
}

export const greer = ({ bark, fibers: light, fungus, hasCurl }: Blighted) => (scale: number): Sculpture => {
  const grain = { grain: [1, 0.22, 1] as [number, number, number], depth: 1.4 };
  const [core, fibers, shelf] = [rough(bark, {}, grain), rough(light, { roughness: 0.85 }, grain), rough(fungus, { roughness: 0.7 })];
  const [amber, purple] = [glowing(0xff8a12, 0.95), smooth(0x6a22a0, { emissive: 0x7a2ac0, emissiveIntensity: 0.55, roughness: 0.6 })];
  const yellow = smooth(0xd8d020, { emissive: 0xd0c818, emissiveIntensity: 0.5, roughness: 0.6 });

  /* the thighs go up to the knee, where they end like broken trunks */
  const legs = both((side) => ([[0.34, 0], [-0.34, Math.PI]] as const).map(([z, phase], index): Limb => {
    const lead = Math.sign(z);
    const [knee, foot]: Point[] = [[0.92, 0.36, 0.3 * lead], [1.36, -1.16, 0.62 * lead]];
    const [wood, strands] = bundle(
      log(mirrored([[0, 0, 0], [0.45, 0.24, 0.12 * lead], knee], side), [0.17, 0.2, 0.2], 500 + index * 10 + side),
      log(mirrored([[0.8, 0.44, 0.24 * lead], [1.12, -0.2, 0.44 * lead], foot], side), [0.2, 0.21, 0.13], 520 + index * 10 + side),
    );
    const { lights, holes } = podsOn(mirrored([[0, 0, 0], knee, foot], side), [0.2, 0.22, 0.13], 5, 0.055);
    return { at: [side * 0.24, 1.16, z * 0.8 - 0.1], motion: crawling(phase + (side > 0 ? Math.PI : 0), side), shapes: [[core, ...wood, ...holes], [fibers, ...strands], [amber, ...lights]] };
  })).flat();

  const arms = both((side): Limb => {
    const bones: Point[] = side > 0 ? [[0, 0, 0], [0.5, -0.1, 0.2], [0.98, 0.06, 0.42], [1.26, 0.4, 0.58]] : [[0, 0, 0], [0.56, -0.16, 0.16], [1.12, -0.04, 0.42], [1.5, 0.34, 0.62]];
    const [wood, strands] = bundle(log(mirrored(bones, side), side > 0 ? [0.17, 0.2, 0.21, 0.16] : [0.15, 0.16, 0.15, 0.12], 540 + side));
    const [x, y, z] = bones.at(-1)!;
    /* an open hand on the left side, and three long hooks on the right one */
    const fingers: [Point, number][] = side > 0
      ? [[[0.5, 0.5, 0.1], 0.1], [[0.24, 0.72, 0.2], 0.1], [[-0.1, 0.66, 0.26], 0.09], [[0.62, 0.16, 0.3], 0.08], [[-0.3, 0.34, 0.34], 0.07]]
      : [[[-0.2, 0.86, 0.22], 0.1], [[0.24, 0.66, 0.42], 0.09], [[0.42, 0.24, 0.5], 0.08]];
    const branches = fingers.flatMap(([[dx, dy, dz], thickness]) => {
      const line: Point[] = [[0, 0, 0], [dx * 0.55, dy * 0.3, dz * 0.5], [dx * 1.05, dy * 0.72, dz * 0.8], [dx * (side > 0 ? 1.15 : 0.55), dy * 1.2, dz * 1.3]];
      const place = (geometry: BufferGeometry) => geometry.translate(side * x, y, z);
      return [place(curved(mirrored(line, side), thickness)), place(curved(mirrored([line[1], [dx * 0.95, dy * 0.38, dz * 0.4], [dx * 1.3, dy * 0.46, dz * 0.5], [dx * 1.5, dy * 0.7, dz * 0.4]], side), thickness * 0.5))];
    });
    const { lights, holes } = podsOn(mirrored(bones, side), [0.17, 0.19, 0.19, 0.15], 5, 0.05);
    return { at: [side * 0.42, 2.16, 0.1], motion: striking(side, 0.9), shapes: [[core, ...wood, ...holes], [fibers, ...strands, ...branches], [amber, ...lights]] };
  });

  const [wood, strands] = bundle(log(TORSO[0], TORSO[1], 560, 24, 0));
  const { lights, holes } = podsOn(TORSO[0], TORSO[1], 34, 0.066);
  const shelves = ([[0.44, 1.5, 0.16, 0.5], [-0.42, 1.98, 0.24, -0.6], [0.5, 2.3, -0.02, 1.2], [-0.5, 1.3, -0.1, -1.3], [0.1, 1.62, -0.6, 3], [-0.24, 2.2, -0.5, -2.7]] as const).flatMap(([x, y, z, turn], index) =>
    [0, 1, 2].map((step) => bowl(0.17 - step * 0.03, Math.PI / 2.4).scale(1, 0.34, 0.8).translate(0, step * 0.075 + (index % 2) * 0.02, 0.06).rotateY(turn).translate(x, y, z)));

  return new Sculpture({
    height: 3.1,
    limbs: [
      ...legs,
      /* the blight, like small flames of two colors */
      ...[purple, yellow].map((surface, kind): Limb => ({
        motion: waving("y", 0.12, 1.4, kind * 2),
        shapes: [[surface, ...around(kind ? 11 : 17, (angle, index) => pointTo(cone(0.05 + (index % 3) * 0.02, 0.24 + ((index * 5) % 4) * 0.08, 4), [Math.sin(index * 3) * 0.4, 1, Math.cos(index * 5) * 0.4]).translate(0.42 + ((index * 7) % 5) * 0.13, 0.1, 0).rotateY(angle + kind * 0.3))]],
      })),
      {
        motion: floating(0, 0.025),
        shapes: [[core, ...wood, ...holes], [fibers, ...strands], [amber, ...lights], [shelf, ...shelves]],
        limbs: [
          ...arms,
          {
            at: [0, 2.5, 0.4], motion: nodding(0.3),
            shapes: [
              [core, ball(0.3, 3).scale(1, 1, 0.8).translate(0, 0.02, -0.1)],
              [fibers, ...(hasCurl ? curl() : mane()), ...both((side) => tube(mirrored([[0.12, 0.3, -0.16], [0.34, 0.72, -0.2], [0.26, 1, -0.1], [0.44, 1.26, -0.16]], side), [0.06, 0.045, 0.028, 0.004], 5))],
              [amber, ...(hasCurl ? both((side) => ball(0.05, 2).translate(side * 0.18, 0.12, 0.3)) : [ball(0.12, 3).scale(1, 1.15, 0.5).translate(0, 0.02, 0.17), ...both((side) => ball(0.035, 2).translate(side * 0.16, 0.12, 0.16))])],
            ],
          },
        ],
      },
    ],
  }, scale);
};
