/* Masses of rock with a flat top at measured places: steep walls of high blocks that stand next to each other, and moss on everything that faces up */
import { Color, DoubleSide, Matrix4, Mesh, MeshStandardMaterial, Quaternion, ShapeUtils, Vector2, Vector3, BufferAttribute, BufferGeometry } from "three";
import { crag, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { vine } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Massif {
  kind: "massif";
  color: number;
  /** On top of them: what grows in the light and in the shade, and the ground between it */
  moss: number;
  shade: number;
  earth: number;
  /** Leaves that hang over the edges near the arena */
  vines?: number;
  /** How far the walls lean back, 1 without it. A cave has smaller numbers. */
  slope?: number;
  /** All sizes are in inches of the game: the edge of the top, clockwise or not, and how high it is above the floor at a place. */
  rocks: { outline: [x: number, y: number][]; height: (x: number, y: number) => number; color?: number }[];
}

/** In meters */
const STEP = 1.7;
const [BLOCK_MIN, BLOCK_MAX] = [3.5, 10];
const LARGEST_FACE = 5;
/** So far around the arena the top is nearly even, as somebody may stand there. */
const CALM = 6;
const VINES_WITHIN = 26;

interface EdgePoint {
  x: number;
  z: number;
  /** Away from the rock */
  out: Vector2;
  block: number;
}

/** Points along the edge, which is a bit ragged. Blocks of rock follow each other. */
function walk(corners: Vector2[], random: () => number): { points: EdgePoint[]; blocks: { out: number; tint: number; ledges: [down: number, width: number][] }[] } {
  const isClockwise = ShapeUtils.isClockWise(corners);
  const points: EdgePoint[] = [];
  const blocks: { out: number; tint: number; ledges: [number, number][] }[] = [];
  let end = 0;
  let walked = 0;
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % corners.length];
    const along = to.clone().sub(from);
    const length = along.length();
    along.normalize();
    const out = new Vector2(along.y, -along.x).multiplyScalar(isClockwise ? -1 : 1);
    const count = Math.max(1, Math.round(length / STEP));
    for (let step = 0; step < count; step++) {
      if (walked >= end) {
        end = walked + BLOCK_MIN + random() * (BLOCK_MAX - BLOCK_MIN);
        blocks.push({ out: random() ** 1.5 * 3.2, tint: 0.74 + random() * 0.5, ledges: Array.from({ length: 5 }, () => [1.5 + random() ** 1.6 * 70, 0.4 + random() * 1.7]) });
      }
      const place = from.clone().addScaledVector(along, (step / count) * length);
      points.push({ x: place.x, z: place.y, out, block: blocks.length - 1 });
      walked += length / count;
    }
  });
  /* smooth directions at the corners, so that the wall does not fold there */
  const smooth = points.map((_, index) => [-3, -2, -1, 0, 1, 2, 3].reduce((sum, near) => sum.add(points[(index + near + points.length) % points.length].out), new Vector2()).normalize());
  return {
    blocks,
    points: points.map((point, index) => {
      const jag = (random() - 0.5) * 0.9 - blocks[point.block].out * 0.3;
      return { ...point, out: smooth[index], x: point.x + smooth[index].x * jag, z: point.z + smooth[index].y * jag };
    }),
  };
}

/** Splits triangles until no edge is too long. As this depends on the edge alone, neighbors still fit together. */
function divide(corners: [Vector2, Vector2, Vector2], add: (corners: [Vector2, Vector2, Vector2]) => void): void {
  const lengths = [0, 1, 2].map((index) => corners[index].distanceTo(corners[(index + 1) % 3]));
  const longest = lengths.indexOf(Math.max(...lengths));
  if (lengths[longest] <= LARGEST_FACE) return add(corners);
  const [a, b, c] = [0, 1, 2].map((index) => corners[(longest + index) % 3]);
  const middle = a.clone().add(b).multiplyScalar(0.5);
  divide([a, middle, c], add);
  divide([middle, b, c], add);
}

export function buildMassif({ color, moss, shade: dark, earth, vines, slope = 1, rocks }: Massif, site: Site): Parts {
  const [bumps, soil] = [createCloudNoise(71, 9, 3), createCloudNoise(72, 13, 4)];
  const [green, brown] = [new Color(dark), new Color(earth)];
  const parts = rocks.flatMap(({ outline, height, color: own = color }, rock) => {
    const random = createRandom(300 + rock);
    const { points, blocks } = walk(outline.map(([x, y]) => new Vector2(x * METERS, -y * METERS)), random);
    const foot = Math.min(site.surface, ...points.map(({ x, z }) => site.groundAt(x, z))) - 2;
    const topAt = (x: number, z: number) => {
      const away = Math.hypot(x - site.center.x, z - site.center.z) - site.radius;
      const uneven = 0.12 + Math.min(1, Math.max(0, away - CALM) / 20) * 1.6;
      return site.floor + height(x / METERS, -z / METERS) * METERS + (bumps(x / 90 + 0.5, z / 90 + 0.5) - 0.5) * uneven;
    };
    const positions: number[] = [];
    const colors: number[] = [];
    const [rockColor, tint] = [new Color(own), new Color()];
    const add = (place: Vector3, shade?: number) => {
      positions.push(place.x - site.center.x, place.y - site.center.y, place.z - site.center.z);
      if (shade === undefined) tint.copy(green).lerp(brown, Math.min(1, Math.max(0, (soil(place.x / 70 + 0.5, place.z / 70 + 0.5) - 0.47) * 7)));
      else tint.copy(rockColor).multiplyScalar(shade);
      colors.push(...tint.toArray());
    };

    const flat = points.map(({ x, z }) => new Vector2(x, z));
    for (const face of ShapeUtils.triangulateShape(flat, [])) {
      divide(face.map((index) => flat[index]) as [Vector2, Vector2, Vector2], (corners) => {
        const [a, b, c] = corners;
        /* the triangles look up */
        const isDown = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
        for (const { x, y } of isDown ? [a, c, b] : corners) add(new Vector3(x, topAt(x, y), y));
      });
    }

    const deepest = Math.max(...points.map(({ x, z }) => topAt(x, z))) - foot;
    const downs = [0, 0.35, 1, 2, 3.4];
    while (downs[downs.length - 1] < deepest) downs.push(downs[downs.length - 1] + Math.min(6.5, 1.6 + downs.length * 0.22));
    const wall = points.map(({ x, z, out, block: index }) => {
      const block = blocks[index];
      const top = topAt(x, z);
      return downs.map((down, row) => {
        const own = Math.min(down, top - foot);
        const ledges = block.ledges.reduce((sum, [at, width]) => sum + (own > at ? width : 0), 0);
        const rough = row === 0 ? 0 : (random() - 0.5) * 0.9;
        const away = Math.min(1, own / 1.2) * block.out + (ledges + own * 0.07) * slope + rough;
        return new Vector3(x + out.x * away, top - own, z + out.y * away);
      });
    });
    const isClockwise = ShapeUtils.isClockWise(flat);
    wall.forEach((column, index) => {
      const next = wall[(index + 1) % wall.length];
      const shade = blocks[points[index].block].tint;
      for (let row = 0; row < downs.length - 1; row++) {
        if (column[row].y <= foot && next[row].y <= foot) break;
        const [a, b, c, d] = [column[row], next[row], next[row + 1], column[row + 1]];
        for (const corner of isClockwise ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) add(corner, shade);
      }
    });
    const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)).setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    const isHigh = points.some(({ x, z }) => topAt(x, z) > site.floor + 1.5);
    const stone = addRelief(new MeshStandardMaterial({ roughness: 1, vertexColors: true, side: DoubleSide }), { contrast: 1.15, depth: 1.5, grain: [1, 0.5, 1], cover: { color: moss, amount: 0.12, size: 9 } });
    const mesh = new Mesh(soften(geometry, 0.5), isHigh ? clearView(stone, site.view) : stone);
    mesh.position.copy(site.center);
    mesh.receiveShadow = true;

    if (isHigh) return [mesh];
    /* single rocks, most of them where the ground ends */
    const gray = addRelief(new MeshStandardMaterial({ color: own, roughness: 1 }), { contrast: 1.1, depth: 1.4, cover: { color: moss, amount: 0.3, size: 3 } });
    const boulders = points.filter(() => random() < 0.3).map(({ x, z, out }) => {
      const [inside, size] = [random() ** 2 * 7 - 1, 1 + random() ** 3 * 4.5];
      const [atX, atZ] = [x - out.x * inside, z - out.y * inside];
      return new Matrix4().compose(new Vector3(atX, topAt(atX, atZ) + size * 0.02, atZ), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size * (0.4 + random() * 0.35), size * 0.8));
    }).filter((place) => Math.hypot(place.elements[12] - site.center.x, place.elements[14] - site.center.z) > site.radius + 3);
    const stones = [0, 1, 2].map((variant) => repeat(soften(crag(1, 1, 1, 90 + variant, 11, 3)), gray, boulders.filter((_, index) => index % 3 === variant), true));
    if (vines === undefined) return [mesh, ...stones];
    const leaves = new MeshStandardMaterial({ color: new Color(vines).multiplyScalar(1.4), roughness: 0.85, vertexColors: true });
    const hanging = points.filter(({ x, z }) => Math.hypot(x - site.center.x, z - site.center.z) < site.radius + VINES_WITHIN && random() < 0.42).map(({ x, z, out, block }) => {
      const size = 1.2 + random() * 1.5;
      return new Matrix4().compose(new Vector3(x + out.x * blocks[block].out * 0.6, topAt(x, z) + 0.1, z + out.y * blocks[block].out * 0.6), new Quaternion().setFromAxisAngle(UP, Math.atan2(out.x, out.y)), new Vector3(size, size, size));
    });
    return [mesh, ...stones, repeat(vine(random), leaves, hanging)];
  });
  return still(...parts);
}
