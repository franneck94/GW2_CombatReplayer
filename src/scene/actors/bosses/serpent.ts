/* Long bodies like those of snakes and dragons: they follow a line, with scales on the back, broad plates on the belly and fins along the spine */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Quaternion, Vector3 } from "three";
import { createRandom } from "../../arena/random.ts";
import { sheet, surface } from "../../figure/geometry.ts";
import type { Point } from "./bones.ts";

const STEPS = 160;

interface Frame {
  at: Vector3;
  along: Vector3;
  /** Where its back is, and its left side when it goes away from you */
  back: Vector3;
  side: Vector3;
  radius: number;
}

export class Spine {
  private readonly frames: Frame[];
  readonly length: number;

  /** `back` is where the back points at its start. It turns with the line from there on. */
  constructor(points: Point[], radii: number[], back: Point, /** Its height compared to its width */ private readonly high = 1) {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    this.length = curve.getLength();
    const up = new Vector3(...back);
    let before: Vector3 | undefined;
    this.frames = Array.from({ length: STEPS + 1 }, (_, step) => {
      const u = step / STEPS;
      const along = curve.getTangentAt(u).normalize();
      if (before) up.applyQuaternion(new Quaternion().setFromUnitVectors(before, along));
      up.addScaledVector(along, -up.dot(along)).normalize();
      before = along;
      const place = curve.getUtoTmapping(u, 0) * (radii.length - 1);
      const from = Math.min(radii.length - 2, Math.floor(place));
      return { at: curve.getPointAt(u), along, back: up.clone(), side: up.clone().cross(along).normalize(), radius: radii[from] + (radii[from + 1] - radii[from]) * (place - from) };
    });
  }

  frame(part: number): Frame {
    return this.frames[Math.round(Math.min(1, Math.max(0, part)) * STEPS)];
  }

  /** On its skin. The angle 0 is on its back, and half a turn is on its belly. */
  place(part: number, angle: number, lift = 0): Vector3 {
    const step = Math.min(1, Math.max(0, part)) * STEPS;
    const [a, b] = [this.frames[Math.floor(step)], this.frames[Math.ceil(step)]];
    const on = ({ at, back, side, radius }: Frame) => at.clone().addScaledVector(back, Math.cos(angle) * (radius * this.high + lift)).addScaledVector(side, Math.sin(angle) * (radius + lift));
    return on(a).lerp(on(b), step - Math.floor(step));
  }

  skin(sides = 14, rows = 70, lift = 0): BufferGeometry {
    return sheet(sides, rows, (u, v) => this.place(v, u * Math.PI * 2, lift).toArray() as Point);
  }

  /** Rows of scales that lie on each other and point to its end. Each one has one of the colors, the tips are lighter. */
  scales({ rows, count, colors, from = 0, to = 1, reach = 2.3, lift = 0.02, seed = 1, long = 1.7 }: { rows: number; count: number; colors: number[]; from?: number; to?: number; /** How far they go down on both sides, in radians */ reach?: number; lift?: number; seed?: number; long?: number }): BufferGeometry {
    const random = createRandom(seed);
    const [corners, dyes]: [Vector3[], Color[]] = [[], []];
    const palette = colors.map((color) => new Color(color));
    const step = (to - from) / rows;
    for (let row = 0; row < rows; row++) {
      const part = from + step * row;
      const wide = (reach * 2) / count;
      for (let index = 0; index < count; index++) {
        const angle = -reach + wide * (index + (row % 2 ? 1 : 0.5));
        const size = 0.92 + random() * 0.16;
        const rise = lift * this.frame(part).radius * 5;
        const left = this.place(part, angle - wide * 0.56 * size, 0.001);
        const right = this.place(part, angle + wide * 0.56 * size, 0.001);
        const ridge = this.place(part + step * 0.55, angle, rise);
        const tip = this.place(part + step * long * size, angle, rise * 0.85);
        const color = palette[Math.floor(random() * palette.length)].clone().multiplyScalar(0.8 + random() * 0.4);
        const [foot, end] = [color.clone().multiplyScalar(0.45), color.clone().multiplyScalar(1.35)];
        corners.push(left, ridge, tip, ridge, right, tip, left, right, ridge);
        dyes.push(foot, color, end, color, foot, end, foot, foot, color);
      }
    }
    return painted(corners, dyes);
  }

  /** Broad plates across the belly, each a bit over the next one */
  belly({ count, color, dark, from = 0, to = 1, reach = 0.85, lift = 0.02 }: { count: number; color: number; dark: number; from?: number; to?: number; reach?: number; lift?: number }): BufferGeometry[] {
    const [light, deep] = [new Color(color), new Color(dark)];
    const step = (to - from) / count;
    return Array.from({ length: count }, (_, index) => surface(8, 3, (u, v) => {
      const out = Math.sin(u * Math.PI) ** 0.5;
      const point = this.place(from + step * (index + v * 1.12), Math.PI + (u - 0.5) * 2 * reach, lift * this.frame(from + step * index).radius * 4 * v * out + 0.002);
      return [point.toArray() as Point, deep.clone().lerp(light, v ** 0.7)];
    }));
  }

  /** Fins along its back: skin between thorns that lean to its end. The height is a formula for the place. */
  crest({ count, height, colors: [foot, tip], from = 0, to = 1, lean = 0.7, angle = 0 }: { count: number; height: (part: number) => number; colors: [number, number]; from?: number; to?: number; lean?: number; angle?: number }): BufferGeometry[] {
    const [low, high] = [new Color(foot), new Color(tip)];
    const step = (to - from) / count;
    return Array.from({ length: count }, (_, index) => {
      const start = from + step * index;
      return surface(6, 5, (u, v) => {
        const part = start + step * u * 1.25;
        const frame = this.frame(part);
        const base = this.place(part, angle, -0.01);
        /* highest at its front edge, hollow behind it */
        const rise = height(start) * (1 - u) ** 1.5 * v;
        const point = base.addScaledVector(frame.back, rise * Math.cos(angle)).addScaledVector(frame.side, rise * Math.sin(angle)).addScaledVector(frame.along, rise * lean * (0.5 + v * 0.7)).addScaledVector(frame.side, Math.sin(index * 2.1 + v * 2) * rise * 0.12);
        return [point.toArray() as Point, low.clone().lerp(high, v * (1 - u * 0.5))];
      });
    });
  }
}

function painted(corners: Vector3[], colors: Color[]): BufferGeometry {
  const geometry = new BufferGeometry()
    .setAttribute("position", new BufferAttribute(new Float32Array(corners.flatMap((corner) => corner.toArray())), 3))
    .setAttribute("color", new BufferAttribute(new Float32Array(colors.flatMap((color) => color.toArray())), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A leaf, a fin or a flame along a line: pointed at its end, with a fold along its middle and a jagged edge if it has teeth */
export function frond(points: Point[], width: number, facing: Point, [foot, tip]: [number, number], { teeth = 0, depth = 0.4, fold = 0.18, rows = 24, blunt = 0.62 } = {}): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const face = new Vector3(...facing);
  const [low, high] = [new Color(foot), new Color(tip)];
  return surface(4, rows, (u, v) => {
    const along = curve.getTangentAt(v);
    const side = along.clone().cross(face).normalize();
    const front = side.clone().cross(along).normalize();
    const across = (u - 0.5) * 2;
    const saw = teeth ? 1 - depth * ((v * teeth + (across > 0 ? 0.5 : 0)) % 1) : 1;
    const half = Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** blunt) * width * 0.5 * (Math.abs(across) > 0.9 ? saw : 1);
    const point = curve.getPointAt(v).addScaledVector(side, across * half).addScaledVector(front, -Math.abs(across) * width * fold);
    return [point.toArray() as Point, low.clone().lerp(high, Math.min(1, v * 0.8 + Math.abs(across) * 0.3))];
  });
}
