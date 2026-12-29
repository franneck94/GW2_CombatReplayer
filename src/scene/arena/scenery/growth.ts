/* What grows in the rooms of the Nightmare: thick twisted trunks, pale branches, dark grass, pods that glow, and a huge flower */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { around } from "../../actors/sculpture.ts";
import { ball, cone, join, surface, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

/** Where it stands in the game in inches, and its size as a factor */
type Stand = [x: number, y: number, size: number];

export interface Growth {
  kind: "growth";
  /** Of the bark */
  color: number;
  trunks: Stand[];
  branches?: Stand[];
  /** With pods next to it */
  grass?: Stand[];
  pods?: Stand[];
  /** It hangs above this place. */
  flower?: { place: [x: number, y: number]; height: number };
}

const [VARIANTS, HEIGHT] = [3, 19];
type Point = [x: number, y: number, z: number];

/** Strands that wind around each other. The arena is at +z, and the top leans over it a bit. */
function trunk(random: () => number): BufferGeometry {
  const [lean, side] = [0.8 + random() * 2.6, (random() - 0.5) * 5];
  const middle = (part: number): [number, number] => [side * Math.sin(part * 2.6) * part, lean * part ** 1.6 + Math.sin(part * 5 + side) * 0.5];
  const strands = around(4, (start) => {
    const points = Array.from({ length: 11 }, (_, step): Point => {
      const part = step / 10;
      const [x, z] = middle(part);
      const [turn, out] = [start + part * 4.2, 0.78 * (1 - part * 0.45)];
      return [x + Math.cos(turn) * out, part * HEIGHT, z + Math.sin(turn) * out];
    });
    return tube(points, [1.25, 0.95, 0.85, 0.72, 0.5], 9);
  });
  const roots = around(7, (angle) => {
    const [length, bend] = [2.6 + random() * 3.4, (random() - 0.5) * 2];
    return tube([[0.5, 2.6 + random() * 1.4, 0], [1.6, 1.2, 0.1], [1.8 + length * 0.4, 0.42, bend * 0.4], [1.8 + length, -0.4, bend]], [0.72, 0.6, 0.4, 0.12], 7).rotateY(angle + random() * 0.5);
  });
  const arms = [0.42, 0.62, 0.78].map((part) => {
    const [x, z] = middle(part);
    const [turn, length] = [random() * Math.PI * 2, 3 + random() * 3.5];
    const at = (away: number, up: number): Point => [x + Math.cos(turn) * away, part * HEIGHT + up, z + Math.sin(turn) * away];
    return tube([at(0.4, 0), at(1.5, 0.9), at(length * 0.7, 0.4), at(length, 1.8)], [0.42, 0.32, 0.2, 0.04], 6);
  });
  return join(...strands, ...roots, ...arms);
}

/** A bare branch that forks again and again */
function branch(random: () => number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const grow = (from: Vector3, heading: Vector3, length: number, thick: number, depth: number) => {
    const points = [from];
    for (let step = 0; step < 3; step++) {
      heading = heading.clone().add(new Vector3(random() - 0.5, (random() - 0.4) * 0.7, random() - 0.5).multiplyScalar(0.85)).normalize();
      points.push(points.at(-1)!.clone().addScaledVector(heading, length / 3));
    }
    parts.push(tube(points.map((point) => point.toArray() as Point), [thick, thick * 0.8, thick * 0.55], depth > 1 ? 7 : 5));
    if (depth === 0) return;
    for (let fork = 0; fork < 2; fork++) grow(points.at(-1 - fork)!, heading.clone().add(new Vector3(random() - 0.5, random() * 0.7 - 0.15, random() - 0.5).multiplyScalar(1.7)).normalize(), length * 0.74, thick * 0.6, depth - 1);
  };
  grow(new Vector3(0, -0.6, 0), new Vector3(0, 1, 0.35).normalize(), 5, 0.42, 4);
  return join(...parts);
}

/** Long flat blades from one place */
function tuft(random: () => number): BufferGeometry {
  return join(...around(26, (angle) => {
    const [away, height, bend] = [random() * 1.9, 3.5 + random() * 5, random() * 0.24];
    return cone(0.24, height, 3).scale(1, 1, 0.2).translate(0, height / 2 - 0.4, 0).rotateY(random() * 3).rotateX(bend).rotateY(angle).translate(Math.cos(angle) * away, 0, Math.sin(angle) * away * 0.7);
  }));
}

/** One petal along +z that hangs down at its end, violet at the start and turquoise at the tip */
function petal(): BufferGeometry {
  const [violet, blue, tip] = [new Color(0x5c4a78), new Color(0x2c6f86), new Color(0x2fae98)];
  return surface(10, 16, (u, v) => {
    const width = Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.75 * 2.1;
    const side = (u - 0.5) * 2;
    const color = violet.clone().lerp(blue, Math.min(1, v * 1.7)).lerp(tip, Math.max(0, v - 0.55) * 1.9).multiplyScalar(1 - 0.35 * (1 - Math.abs(side)) ** 3);
    return [[side * width, 0.9 * Math.sin(v * 1.7) - v ** 2 * 5.4 - Math.abs(side) * 0.55 * (1 - v), 0.8 + v * 6.4], color];
  });
}

export function buildGrowth({ color, trunks, branches = [], grass = [], pods = [], flower }: Growth, site: Site): Parts {
  const random = createRandom(trunks.length * 17 + branches.length);
  /* turned so that +z leads to the arena */
  const stand = ([x, y, size]: Stand, turn = 0, up = 0) => {
    const place = new Vector3(x * METERS, site.floor + up, -y * METERS);
    return new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, Math.atan2(site.center.x - place.x, site.center.z - place.z) + turn), new Vector3(size, size, size));
  };
  const surfaceOf = (tint: number, extra = {}, relief = {}) => clearView(addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.88, ...extra }), { contrast: 1.1, depth: 1.5, grain: [1, 0.3, 1], ...relief }), site.center);
  const some = (build: (random: () => number) => BufferGeometry, material: MeshStandardMaterial, stands: Stand[]) =>
    Array.from({ length: Math.min(VARIANTS, stands.length) }, (_, variant) => repeat(build(random), material, stands.filter((_, index) => index % VARIANTS === variant).map((own) => stand(own, (random() - 0.5) * 0.8)), true));
  const meshes = [...some(trunk, surfaceOf(color), trunks), ...some(branch, surfaceOf(0xb3a894, {}, { contrast: 0.6 }), branches), ...some(tuft, surfaceOf(0x20271f, { side: DoubleSide }, { contrast: 0.5 }), grass)];
  if (pods.length > 0) meshes.push(repeat(ball(1, 4), surfaceOf(0x2d6378, { emissive: 0x1c6c8c, emissiveIntensity: 0.55, roughness: 0.45 }, { contrast: 1.2 }), pods.map((own) => stand(own, 0, own[2] * 0.55)), true));
  if (flower) {
    const places = [stand([...flower.place, 1], 0, flower.height)];
    const ring = (count: number, size: number, drop: number, shift: number) => around(count, (angle) => petal().scale(size, size, size).rotateX(drop).rotateY(angle + shift));
    const skin = clearView(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.6, emissive: 0x12383c, emissiveIntensity: 0.5 }), site.center);
    const threads = join(...around(46, (angle, index) => cone(0.09, 2.6, 4).translate(0, 1.3, 0).rotateX(0.35 + (index % 5) * 0.23).rotateY(angle)));
    meshes.push(repeat(join(...ring(6, 1.15, 0.12, 0), ...ring(5, 0.8, -0.35, 0.5)), skin, places, true), repeat(join(threads, ball(1.1, 3).scale(1, 0.7, 1)), clearView(new MeshStandardMaterial({ color: 0x1c8fa0, emissive: 0x24c8e0, emissiveIntensity: 0.9 }), site.center), places));
    /* the vines that carry it */
    const stems = join(...around(5, (angle) => tube([[0, -0.4, 0], [Math.cos(angle) * 2.4, 1.6, -2 + Math.sin(angle) * 1.2], [Math.cos(angle) * 5.2, -4, -5.4 + Math.sin(angle)], [Math.cos(angle) * 6.4, -flower.height - 0.5, -6.2 + Math.sin(angle) * 1.4]], [0.5, 0.75, 0.8, 1.15], 8)));
    meshes.push(repeat(stems, surfaceOf(color), places, true));
  }
  return still(...meshes);
}
