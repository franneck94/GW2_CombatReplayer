/* Shapes that are kneaded from many strands. They grow out of each other, with no edge or gap where they meet, and it is known how deep each place lies between them. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Vector3 } from "three";

type Point = [x: number, y: number, z: number];

/** A piece of a strand that gets thicker or thinner between its ends */
interface Piece {
  from: Point;
  to: Point;
  start: number;
  end: number;
}

/** A place on the finished shape */
export interface Skin {
  x: number;
  y: number;
  z: number;
  /** How much it faces up, from -1 to 1 */
  up: number;
  /** 0 on a ridge, up to 1 deep in a cleft */
  hollow: number;
}

const limit = (value: number) => Math.min(1, Math.max(0, value));

/** The corners of a small cube, and its edges as pairs of them */
const CORNERS = Array.from({ length: 8 }, (_, corner) => [corner & 1, (corner >> 1) & 1, corner >> 2]);
const EDGES = CORNERS.flatMap((_, corner) => [1, 2, 4].filter((step) => !(corner & step)).map((step) => [corner, corner | step]));

export class Clay {
  private readonly pieces: Piece[] = [];
  private readonly cuts: Piece[] = [];
  private readonly dents: { from: Point; along: Point; radius: number; depth: number }[] = [];

  /** The size of its smallest details, and how softly two strands grow together. Both have the unit of the places. */
  constructor(
    private readonly cell: number,
    private readonly blend: number,
  ) {}

  private piecesOf(points: Point[], radii: number[], steps: number): Piece[] {
    const places = new CatmullRomCurve3(points.map((point) => new Vector3(...point))).getPoints((points.length - 1) * steps).map((place) => place.toArray() as Point);
    const radiusAt = (index: number) => {
      const from = Math.min(radii.length - 2, Math.floor(index / steps));
      return radii[from] + (radii[from + 1] - radii[from]) * (index / steps - from);
    };
    return places.slice(1).map((to, index) => ({ from: places[index], to, start: radiusAt(index), end: radiusAt(index + 1) }));
  }

  /** With a radius for each point */
  strand(points: Point[], radii: number[], steps = 3): this {
    this.pieces.push(...this.piecesOf(points, radii, steps));
    return this;
  }
  ball(place: Point, radius: number): this {
    this.pieces.push({ from: place, to: place, start: radius, end: radius });
    return this;
  }
  /** Takes a strand away from everything else */
  cut(points: Point[], radii: number[], steps = 3): this {
    this.cuts.push(...this.piecesOf(points, radii, steps));
    return this;
  }
  /** Presses a round hole into what is first met from a place in a direction */
  dent(from: Point, along: Point, radius: number, depth: number): this {
    this.dents.push({ from, along, radius, depth });
    return this;
  }

  /** The surface around all of it, painted by a function. Only the part within two corners if they are given, open where it is cut off. */
  build(paint: (skin: Skin, color: Color) => void, within?: [low: Point, high: Point]): BufferGeometry {
    const { cell, blend } = this;
    /* this far away from the surface it is still known how close it is */
    const reach = Math.max(cell * 4, blend * 5);
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const { from, to, start, end } of this.pieces) {
      for (let axis = 0; axis < 3; axis++) {
        low[axis] = Math.min(low[axis], from[axis] - start - reach, to[axis] - end - reach);
        high[axis] = Math.max(high[axis], from[axis] + start + reach, to[axis] + end + reach);
      }
    }
    if (within) {
      for (let axis = 0; axis < 3; axis++) {
        low[axis] = Math.max(low[axis], within[0][axis]);
        high[axis] = Math.min(high[axis], within[1][axis]);
      }
    }
    const [columns, rows, slices] = low.map((from, axis) => Math.ceil((high[axis] - from) / cell) + 1);
    const field = new Float32Array(columns * rows * slices);

    /** Calls a function with the distance to a piece, for each place that is close to it */
    const around = ({ from, to, start, end }: Piece, use: (index: number, distance: number) => void) => {
      const wide = Math.max(start, end) + reach;
      const first = low.map((edge, axis) => Math.max(0, Math.ceil((Math.min(from[axis], to[axis]) - wide - edge) / cell)));
      const last = low.map((edge, axis) => Math.min([columns, rows, slices][axis] - 1, Math.floor((Math.max(from[axis], to[axis]) + wide - edge) / cell)));
      const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const length = dx * dx + dy * dy + dz * dz || 1;
      for (let slice = first[2]; slice <= last[2]; slice++) {
        const z = low[2] + slice * cell - from[2];
        for (let row = first[1]; row <= last[1]; row++) {
          const y = low[1] + row * cell - from[1];
          const line = (slice * rows + row) * columns;
          for (let column = first[0]; column <= last[0]; column++) {
            const x = low[0] + column * cell - from[0];
            const part = limit((x * dx + y * dy + z * dz) / length);
            const [a, b, c] = [x - part * dx, y - part * dy, z - part * dz];
            const distance = Math.sqrt(a * a + b * b + c * c) - start - (end - start) * part;
            if (distance < reach) use(line + column, distance);
          }
        }
      }
    };

    /* the sum of these is a soft minimum of all distances */
    for (const piece of this.pieces) around(piece, (index, distance) => void (field[index] += Math.exp(-distance / blend)));
    for (let index = 0; index < field.length; index++) field[index] = field[index] > 0 ? Math.min(reach, -blend * Math.log(field[index])) : reach;
    /** Between the places of the grid */
    const depthAt = (x: number, y: number, z: number): number => {
      const [column, row, slice] = [(x - low[0]) / cell, (y - low[1]) / cell, (z - low[2]) / cell];
      const [i, j, k] = [Math.floor(column), Math.floor(row), Math.floor(slice)];
      if (i < 0 || j < 0 || k < 0 || i >= columns - 1 || j >= rows - 1 || k >= slices - 1) return reach;
      const [u, v, w] = [column - i, row - j, slice - k];
      const at = (k * rows + j) * columns + i;
      const across = (index: number) => field[index] + (field[index + 1] - field[index]) * u;
      const near = across(at) + (across(at + columns) - across(at)) * v;
      const far = across(at + columns * rows) + (across(at + columns * rows + columns) - across(at + columns * rows)) * v;
      return near + (far - near) * w;
    };
    /* where the cut is deeper than the shape, only its wall is left */
    const take = (piece: Piece) => around(piece, (index, distance) => {
      const edge = Math.max(0, cell - Math.abs(field[index] + distance));
      field[index] = Math.max(field[index], -distance) + (edge * edge) / cell / 4;
    });
    for (const { from, along, radius, depth } of this.dents) {
      const size = Math.hypot(...along);
      const step = along.map((value) => (value / size) * cell * 0.5);
      const place = [...from] as Point;
      for (let count = 0; count < 600 && depthAt(...place) > 0; count++) for (let axis = 0; axis < 3; axis++) place[axis] += step[axis];
      const middle = place.map((value, axis) => value + (along[axis] / size) * (depth - radius)) as Point;
      take({ from: middle, to: middle, start: radius, end: radius });
    }
    this.cuts.forEach(take);

    /* One corner of the surface for each small cube that it goes through. Four of them around an edge of the grid are a face. */
    const cornerOf = new Int32Array(field.length).fill(-1);
    const places: number[] = [];
    const faces: number[] = [];
    const steps = [1, columns, columns * rows];
    const offsets = CORNERS.map(([x, y, z]) => x + y * columns + z * columns * rows);
    const values = new Float32Array(8);
    for (let slice = 1; slice < slices - 1; slice++) {
      for (let row = 1; row < rows - 1; row++) {
        for (let column = 1; column < columns - 1; column++) {
          const index = (slice * rows + row) * columns + column;
          let inside = 0;
          for (let corner = 0; corner < 8; corner++) if ((values[corner] = field[index + offsets[corner]]) < 0) inside++;
          if (inside === 0 || inside === 8) continue;
          let [x, y, z, count] = [0, 0, 0, 0];
          for (const [a, b] of EDGES) {
            if (values[a] < 0 === values[b] < 0) continue;
            const part = values[a] / (values[a] - values[b]);
            x += CORNERS[a][0] + (CORNERS[b][0] - CORNERS[a][0]) * part;
            y += CORNERS[a][1] + (CORNERS[b][1] - CORNERS[a][1]) * part;
            z += CORNERS[a][2] + (CORNERS[b][2] - CORNERS[a][2]) * part;
            count++;
          }
          cornerOf[index] = places.length / 3;
          places.push(low[0] + (column + x / count) * cell, low[1] + (row + y / count) * cell, low[2] + (slice + z / count) * cell);
          for (let axis = 0; axis < 3; axis++) {
            const isInside = values[0] < 0;
            if (isInside === values[1 << axis] < 0) continue;
            const [one, other] = [steps[(axis + 1) % 3], steps[(axis + 2) % 3]];
            const [a, b, c, d] = [cornerOf[index], cornerOf[index - one], cornerOf[index - one - other], cornerOf[index - other]];
            if (b < 0 || c < 0 || d < 0) continue;
            if (isInside) faces.push(a, b, c, a, c, d);
            else faces.push(a, c, b, a, d, c);
          }
        }
      }
    }

    /* Each corner moves towards the middle of its neighbours, as thin walls are jagged otherwise. */
    for (let round = 0; round < 2; round++) {
      const [sums, counts] = [new Float32Array(places.length), new Uint8Array(places.length / 3)];
      for (let at = 0; at < faces.length; at += 3) {
        for (let corner = 0; corner < 3; corner++) {
          const [own, other] = [faces[at + corner], faces[at + ((corner + 1) % 3)]];
          for (let axis = 0; axis < 3; axis++) sums[own * 3 + axis] += places[other * 3 + axis];
          counts[own]++;
        }
      }
      for (let at = 0; at < places.length; at++) {
        const count = counts[Math.floor(at / 3)];
        if (count > 0) places[at] += (sums[at] / count - places[at]) * 0.5;
      }
    }

    const colors = new Float32Array(places.length);
    const normals = new Float32Array(places.length);
    const color = new Color();
    const normal = new Vector3();
    const [close, far] = [cell * 1.6, cell * 3.6];
    for (let at = 0; at < places.length; at += 3) {
      const [x, y, z] = [places[at], places[at + 1], places[at + 2]];
      normal.set(depthAt(x + cell, y, z) - depthAt(x - cell, y, z), depthAt(x, y + cell, z) - depthAt(x, y - cell, z), depthAt(x, y, z + cell) - depthAt(x, y, z - cell)).normalize().toArray(normals, at);
      /* between two ridges it stays close to the surface, whichever way it goes */
      const open = (away: number) => limit(depthAt(x + normal.x * away, y + normal.y * away, z + normal.z * away) / away);
      paint({ x, y, z, up: normal.y, hollow: 1 - open(close) * 0.45 - open(far) * 0.55 }, color);
      color.toArray(colors, at);
    }
    return new BufferGeometry()
      .setAttribute("position", new BufferAttribute(new Float32Array(places), 3))
      .setAttribute("normal", new BufferAttribute(normals, 3))
      .setAttribute("color", new BufferAttribute(colors, 3))
      .setIndex(faces);
  }
}
