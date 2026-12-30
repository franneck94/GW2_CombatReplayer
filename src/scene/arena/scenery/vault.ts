/* A round hall below a dome of bricks with thick ribs. A part of the dome is missing, and there is a hole in the floor of the hall, through which one sees the arena from above. */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Path, Quaternion, Shape, Vector3 } from "three";
import { box, crag, join, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush, vine } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { clearView, hideFromAbove, repeat, still, UP } from "./tools.ts";

export interface Vault {
  kind: "vault";
  /** Hue, saturation and lightness of the stones */
  brick: [number, number, number];
  slab: [number, number, number];
  rib: number;
  ivy: number;
  /** All sizes are in inches of the game, and heights are above the floor of the arena. */
  middle: [x: number, y: number];
  radius: number;
  floor: number;
  /** Where the wall starts to bend, and the top of the dome with its round hole */
  spring: number;
  top: number;
  hole: number;
  ribs: number;
  /** Where the dome fell down: angles from the east to the south, and heights */
  gap: { from: number; to: number; low: number; high: number };
  /** Of the hole in the floor */
  edge: [x: number, y: number][];
  /** What lies on the floor */
  rubble: { color: number; places: [x: number, y: number, size: number][] }[];
}

const [COLUMNS, ROWS] = [144, 30];
/** Layers of the broken floor, each so many meters thick */
const [LAYERS, LAYER] = [4, 0.85];
/** Up to this part of its radius nothing of the dome covers the arena for a camera above it. */
const NARROW = 0.86;

export function buildVault({ brick, slab, rib, ivy, middle, radius, floor, spring, top, hole, ribs, gap, edge, rubble }: Vault, site: Site): Parts {
  const random = createRandom(233);
  const ragged = createCloudNoise(91, 9, 3);
  const center = new Vector3(middle[0] * METERS, site.floor, -middle[1] * METERS);
  const [wide, foot, bend, high, open] = [radius, floor, spring, top, hole].map((length) => length * METERS);
  /** From the floor of the hall to the hole in the dome */
  const profile = Array.from({ length: ROWS + 1 }, (_, row): [out: number, up: number] => {
    const part = row / ROWS;
    if (part < 0.25) return [wide, foot + (bend - foot) * (part / 0.25)];
    const turn = ((part - 0.25) / 0.75) * Math.acos(open / wide);
    return [wide * Math.cos(turn), bend + (high - bend) * (Math.sin(turn) / Math.sin(Math.acos(open / wide)))];
  });
  const lengths = profile.map((_, row) => profile.slice(1, row + 1).reduce((sum, [out, up], index) => sum + Math.hypot(out - profile[index][0], up - profile[index][1]), 0));
  const roof = profile.findIndex(([out]) => out < wide * NARROW);
  const at = (angle: number, out: number, up: number) => new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out);
  const isOpen = (angle: number, up: number) => {
    const aside = Math.abs((((angle - (gap.from + gap.to) / 2) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) / ((gap.to - gap.from) / 2);
    const above = Math.abs(up / METERS - (gap.low + gap.high) / 2) / ((gap.high - gap.low) / 2);
    return Math.hypot(aside, above) < 0.72 + ragged(angle * 1.1 + 0.5, up / 31) * 0.55;
  };

  const shell = (from: number, to: number) => {
    const [positions, pictures]: number[][] = [[], []];
    for (let row = from; row < to; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const [start, end] = [column, column + 1].map((index) => (index / COLUMNS) * Math.PI * 2);
        if (isOpen((start + end) / 2, (profile[row][1] + profile[row + 1][1]) / 2)) continue;
        for (const [angle, line] of [[start, row], [end, row], [end, row + 1], [start, row], [end, row + 1], [start, row + 1]] as const) {
          positions.push(...at(angle, ...profile[line]).toArray());
          pictures.push(angle * wide, lengths[line]);
        }
      }
    }
    const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)).setAttribute("uv", new BufferAttribute(new Float32Array(pictures), 2));
    geometry.computeVertexNormals();
    return geometry;
  };
  const beams = (from: number, to: number) => join(...Array.from({ length: ribs }, (_, index) => ((index + 0.5) / ribs) * Math.PI * 2).flatMap((angle) => profile.slice(from, to).flatMap(([out, up], index) => {
    const [nextOut, nextUp] = profile[from + index + 1];
    if (isOpen(angle, (up + nextUp) / 2)) return [];
    const [lower, upper] = [at(angle, out, up), at(angle, nextOut, nextUp)];
    const along = upper.clone().sub(lower);
    const aside = new Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const size = 1.9 - ((from + index) / ROWS) * 0.6;
    return [box(size, along.length() + 0.5, size * 0.9).applyMatrix4(new Matrix4().makeBasis(aside, along.clone().normalize(), aside.clone().cross(along).normalize()).setPosition(lower.lerp(upper, 0.5)))];
  })));

  /** The edge in even steps, with how far each layer broke off behind it */
  const corners = edge.map(([x, y]) => new Vector3(x * METERS - center.x, 0, -y * METERS - center.z));
  const rim = corners.flatMap((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    const count = Math.max(1, Math.round(corner.distanceTo(next) / 1.5));
    return Array.from({ length: count }, (_, step) => corner.clone().lerp(next, step / count));
  });
  const broken = (place: Vector3, layer: number) => 1 + ((ragged(Math.atan2(place.z, place.x) * 1.7 + 3, 0.2 + layer * 0.31) - 0.36) * 7.5 + layer * 0.35 + (random() - 0.5) * 0.7) / place.length();
  const layers = Array.from({ length: LAYERS }, (_, layer) => {
    const shape = new Shape().absarc(0, 0, wide + 1.4, 0, Math.PI * 2, false);
    const places = rim.map((place) => place.clone().multiplyScalar(Math.max(1, broken(place, layer))));
    shape.holes.push(new Path(places.map(({ x, z }) => new Vector3(x, -z, 0)) as never));
    return wrapped(new ExtrudeGeometry(shape, { depth: LAYER, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2).translate(0, foot - (layer + 1) * LAYER, 0));
  });

  const stones = brickMaterial({ tint: brick, spread: 0.5, joint: "#1c1915", length: [1.5, 3.2], row: 1, gap: 0.05, size: 16, dirt: { colors: ["#23241f", "#4a4a3e"], amount: 0.36 } }, { contrast: 0.7, depth: 0.7 });
  stones.side = DoubleSide;
  const ribStone = () => clearView(addRelief(new MeshStandardMaterial({ color: rib, roughness: 0.95 }), { contrast: 0.9, grain: [1, 0.35, 1] }), site.view);
  const plates = clearView(brickMaterial({ tint: slab, spread: 0.45, joint: "#1b1814", length: [1.4, 3.2], row: 1.05, gap: 0.06, size: 15, dirt: { colors: ["#24231c", "#4d4a38"], amount: 0.4 } }, { contrast: 1, depth: 0.9 }), site.view);
  const roofStones = brickMaterial({ tint: brick, spread: 0.5, joint: "#1c1915", length: [1.5, 3.2], row: 1, gap: 0.05, size: 16, dirt: { colors: ["#23241f", "#4a4a3e"], amount: 0.36 } }, { contrast: 0.7, depth: 0.7 });
  roofStones.side = DoubleSide;
  const around = (geometry: BufferGeometry, material: MeshStandardMaterial, castsShadow = false) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(center);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    return mesh;
  };

  const leaves = clearView(new MeshStandardMaterial({ color: new Color(ivy).multiplyScalar(1.5), roughness: 0.85, vertexColors: true, side: DoubleSide }), site.view);
  const hanging = (place: Vector3, angle: number, size: number) => new Matrix4().compose(place.add(center), new Quaternion().setFromAxisAngle(UP, -Math.PI / 2 - angle), new Vector3(size, size, size));
  const vines = rim.filter(() => random() < 0.2).map((place) => hanging(place.clone().multiplyScalar(broken(place, 0)).setY(foot + 0.1), Math.atan2(place.z, place.x), 1.3 + random() * 1.5));
  const crown: Matrix4[] = [];
  /* green grows around the holes of the dome */
  for (let row = 0; row < ROWS; row++) for (let column = 0; column < COLUMNS; column++) {
    const [angle, before] = [((column + 0.5) / COLUMNS) * Math.PI * 2, ((column - 0.5) / COLUMNS) * Math.PI * 2];
    const up = (profile[row][1] + profile[row + 1][1]) / 2;
    const isEdge = !isOpen(angle, up) && (isOpen(before, up) || isOpen(angle + (Math.PI * 2) / COLUMNS, up) || (row + 1 < ROWS && isOpen(angle, (profile[row + 1][1] + profile[row + 2 > ROWS ? ROWS : row + 2][1]) / 2)));
    if ((isEdge && random() < 0.55) || (row === ROWS - 1 && random() < 0.3)) crown.push(hanging(at(angle, profile[row][0] - 1.2, up), angle, 2.6 + random() * 2.4));
  }
  const piles = rubble.map(({ color, places }, kind) => repeat(soften(crag(1, 1, 1, 310 + kind, 9, 4)), clearView(addRelief(new MeshStandardMaterial({ color, roughness: 1 }), { contrast: 1.2, depth: 1.4, grain: [1, 0.5, 1] }), site.view), places.map(([x, y, size]) => {
    const across = size * METERS;
    return new Matrix4().compose(new Vector3(x * METERS, site.floor + foot + across * 0.1, -y * METERS), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(across, across * (0.45 + random() * 0.35), across * 0.8));
  }), true));

  return still(
    around(shell(0, roof), clearView(stones, site.view)),
    around(shell(roof, ROWS), hideFromAbove(clearView(roofStones, site.view))),
    around(beams(0, roof), ribStone()),
    around(beams(roof, ROWS), hideFromAbove(ribStone())),
    around(join(...layers), plates, true),
    ...piles,
    repeat(vine(random), leaves, vines),
    repeat(vine(random), leaves, crown),
    repeat(bush(random, 26, 0.6), leaves, crown.filter((_, index) => index % 2 === 0)),
  );
}
