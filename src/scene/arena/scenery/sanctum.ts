/*
 * The cathedral around the Temple of Febe, measured in the map of the game: sixteen sides with high red windows, whose sills rise in steps from the gate in the south to a gigantic rose window in the north.
 * Beams with heads of beasts reach over the disc, and red roots grow over the walls and hang below the disc. In meters
 */
import { AdditiveBlending, CanvasTexture, CircleGeometry, Color, ExtrudeGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Shape, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { ball, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, facingCenter, hideFromBehind, placed, repeat, still } from "./tools.ts";

export interface Sanctum {
  kind: "sanctum";
  stone: number;
  /** Of the masks */
  dark: number;
  /** Of the light in the windows */
  glass: number;
  root: number;
}

const SIDES = 16;
const RADIUS = 89;
const WIDTH = 2 * RADIUS * Math.tan(Math.PI / SIDES);
/** The walls go on so far below and above their sills. */
const [BELOW, ABOVE] = [100, 150];
/** The height of the sills in the east and west, and of each step to the next side */
const [SILL, STEP] = [9.7, 13.9];
/** Half the width of a window, and where it and its arch start above the sill */
const WINDOW = { half: 6.6, sill: 2.5, spring: 80 };
type Opening = typeof WINDOW;
/** The sides are counted from the east to the south. The three in the north are replaced by the wall with the rose. */
const [SOUTH, NORTH] = [4, 12];
const ROSE = { away: 101.6, up: 47.6, radius: 42, half: 50.4 };
/** They end above the edge of the disc, at these angles in degrees from the east to the south. */
const BEAMS = { angles: [30, 60, 120, 150], tip: 56, up: 32 };
/** So far from the middle the camera is when a beam on its side disappears */
const NEAR = 40;

/** The outline of a pointed arch */
function traceArch<Kind extends Path>(path: Kind, { half, sill, spring }: Opening, grown = 0): Kind {
  const reach = half + grown;
  const tip = spring + reach * 1.5;
  path.moveTo(-reach, sill - grown).lineTo(reach, sill - grown).lineTo(reach, spring);
  path.quadraticCurveTo(reach * 0.94, spring + reach * 0.95, 0, tip).quadraticCurveTo(-reach * 0.94, spring + reach * 0.95, -reach, spring).lineTo(-reach, sill - grown);
  return path;
}

/** One side with a hole for the window, from the height of its sill */
function wall(): BufferGeometry {
  const side = WIDTH / 2 + 0.1;
  const shape = new Shape().moveTo(-side, -BELOW).lineTo(side, -BELOW).lineTo(side, ABOVE).lineTo(-side, ABOVE) as Shape;
  shape.holes.push(traceArch(new Path(), WINDOW));
  const frame = (out: number, wide: number, deep: number) => {
    const outer = traceArch(new Shape(), WINDOW, out + wide);
    outer.holes.push(traceArch(new Path(), WINDOW, out));
    return new ExtrudeGeometry(outer, { depth: deep, bevelEnabled: false, curveSegments: 10 });
  };
  /* panels between slender columns below the sill */
  const panels = [-1, 0, 1].flatMap((index) => [ring(3.1, 0.4, Math.PI).translate(index * 8.4, -13, 0.3), box(6.6, 0.5, 1).translate(index * 8.4, -34, 0.3), ...both((end) => rod(0.4, 0.36, 21, 7).translate(index * 8.4 + end * 3.1, -23.5, 0.4))]);
  return join(
    new ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -2.6), frame(0.1, 1, 1.3), frame(2, 0.5, 0.7), ...both((end) => box(1.6, 74, 0.9).translate(end * 11.4, 40, 0.3)),
    box(WIDTH, 1.6, 4).translate(0, 0, 1.2), box(WIDTH, 0.9, 5).translate(0, 1, 1.4), box(WIDTH, 0.8, 2.6).translate(0, -3, 0.6), box(WIDTH, 1.4, 2.4).translate(0, -38, 0.5), ...panels,
  );
}

/** A bundle of columns on the border between two sides, with rings around it */
const pier = () => join(
  box(5.4, BELOW + ABOVE, 3.4).translate(0, (ABOVE - BELOW) / 2, 0), ...[[-1, 1, 1.25], [0, 2.1, 1.7], [1, 1, 1.25]].map(([x, z, radius]) => rod(radius, radius * 0.94, BELOW + ABOVE, 12).translate(x * 2.4, (ABOVE - BELOW) / 2, z)),
  ...[-60, -36, -10, 14, 44, 76].map((y) => turned([[2.4, -1.8], [3.5, -1], [3.7, 0], [3.2, 0.7], [3.5, 1.4], [2.4, 2.2]], 14).scale(1.2, 1, 0.9).translate(0, y, 1.2)),
);

/** The upper half of a face like a heart, with deep holes for the eyes and horns at its sides */
const mask = () => join(
  ...both((side) => ball(1.05, 3).scale(1, 0.92, 0.62).translate(side * 0.72, 0.42, 0)), cone(1.35, 2.6, 12).rotateX(Math.PI).scale(1, 1, 0.55).translate(0, -1.1, 0.05), ball(0.5, 2).scale(0.55, 1.5, 0.9).translate(0, -0.15, 0.55),
  ...both((side) => ring(0.52, 0.15).scale(1, 1.15, 0.9).rotateZ(side * 0.3).translate(side * 0.72, 0.3, 0.62)), ...both((side) => ring(0.75, 0.2, 2.4).rotateZ(side > 0 ? -0.5 : 1.24).translate(side * 1.5, 0.9, 0)),
  plate([[-0.55, 0], [0.55, 0], [0.25, 0.9], [0, 1.7], [-0.25, 0.9]], 0.4).translate(0, 1.05, 0.05), ...[-0.5, 0, 0.5].map((x) => cone(0.13, 0.7, 5).rotateX(Math.PI).translate(x, -2.2 + Math.abs(x) * 0.6, 0.35)),
);
const eyes = () => join(...both((side) => ball(0.42, 2).scale(1, 1.1, 0.5).translate(side * 0.72, 0.3, 0.45)));

/** Black iron in front of light: a net of pointed panes, with a flower in the upper half */
function paintLattice(color: string, { columns, rows, ratio }: { columns: number; rows: number; ratio: number }): Texture {
  const [width, height] = [256, Math.round(256 / ratio)];
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  const random = createRandom(columns * 31);
  context.fillStyle = "#0a0305";
  context.fillRect(0, 0, width, height);
  const [stepX, stepY] = [width / columns, height / rows];
  for (let row = 0; row < rows * 2; row++) {
    for (let column = -1; column <= columns; column++) {
      const [x, y] = [(column + (row % 2) / 2 + 0.5) * stepX, (row * stepY) / 2];
      const light = 0.35 + 0.65 * Math.max(0, 1 - Math.hypot((x / width - 0.5) * 1.3, (y / height - 0.36) * 1.5));
      context.globalAlpha = light * (0.45 + random() * 0.55);
      context.fillStyle = color;
      context.beginPath();
      const [halfX, halfY] = [stepX * 0.4, stepY * 0.42];
      context.moveTo(x, y - halfY);
      context.quadraticCurveTo(x + halfX * 0.5, y - halfY * 0.3, x + halfX, y);
      context.quadraticCurveTo(x + halfX * 0.5, y + halfY * 0.3, x, y + halfY);
      context.quadraticCurveTo(x - halfX * 0.5, y + halfY * 0.3, x - halfX, y);
      context.quadraticCurveTo(x - halfX * 0.5, y - halfY * 0.3, x, y - halfY);
      context.fill();
    }
  }
  context.globalAlpha = 1;
  context.fillStyle = context.strokeStyle = "#0a0305";
  context.lineWidth = width / 40;
  const middle = height * 0.34;
  for (const radius of [0.44, 0.26]) {
    context.beginPath();
    context.arc(width / 2, middle, width * radius, 0, Math.PI * 2);
    context.stroke();
  }
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    context.beginPath();
    context.moveTo(width / 2 + Math.cos(angle) * width * 0.08, middle + Math.sin(angle) * width * 0.08);
    context.lineTo(width / 2 + Math.cos(angle) * width * 0.44, middle + Math.sin(angle) * width * 0.44);
    context.stroke();
  }
  for (const x of [0, 0.5, 1]) context.fillRect(x * width - width / 60, 0, width / 30, height);
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Iron in front of light: rings of petals around a flower, and the light is strongest in the middle */
function paintRose(color: string): Texture {
  const size = 1024;
  const context = new OffscreenCanvas(size, size).getContext("2d")!;
  context.translate(size / 2, size / 2);
  context.scale(size / 2, size / 2);
  const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, tone] of [[0, "#ffe9e4"], [0.22, "#ffb9ae"], [0.5, color], [1, "#4a0a10"]] as const) light.addColorStop(at, tone);
  context.fillStyle = "#0a0406";
  context.fillRect(-1, -1, 2, 2);
  context.fillStyle = light;
  const petal = (from: number, to: number, half: number) => {
    context.beginPath();
    context.moveTo(from, 0);
    context.quadraticCurveTo((from + to) / 2, -half * 1.5, to - half * 0.7, -half);
    context.quadraticCurveTo(to + half * 0.5, 0, to - half * 0.7, half);
    context.quadraticCurveTo((from + to) / 2, half * 1.5, from, 0);
    context.fill();
  };
  const round = (at: number, radius: number) => {
    context.beginPath();
    context.arc(at, 0, radius, 0, Math.PI * 2);
    context.fill();
  };
  const rings: [count: number, shift: number, paint: () => void][] = [
    [1, 0, () => round(0, 0.04)], [12, 0, () => petal(0.06, 0.2, 0.026)], [12, 0.5, () => petal(0.17, 0.33, 0.034)], [12, 0, () => petal(0.24, 0.42, 0.046)], [12, 0.5, () => round(0.39, 0.034)], [24, 0.5, () => petal(0.45, 0.58, 0.036)], [24, 0, () => petal(0.53, 0.67, 0.042)],
    [24, 0.5, () => round(0.64, 0.034)], [48, 0.5, () => petal(0.7, 0.8, 0.026)], [24, 0.5, () => petal(0.8, 0.92, 0.05)], [24, 0, () => round(0.855, 0.04)], [72, 0, () => round(0.962, 0.024)],
  ];
  for (const [count, shift, paint] of rings) {
    for (let index = 0; index < count; index++) {
      context.save();
      context.rotate(((index + shift) / count) * Math.PI * 2);
      paint();
      context.restore();
    }
  }
  /* thin lead between small panes */
  context.strokeStyle = "rgba(10, 4, 6, 0.75)";
  context.lineWidth = 0.004;
  for (let index = -30; index <= 30; index++) {
    context.beginPath();
    context.moveTo(index / 15 - 1, -1);
    context.lineTo(index / 15 + 1, 1);
    context.moveTo(index / 15 + 1, -1);
    context.lineTo(index / 15 - 1, 1);
    context.stroke();
  }
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The light that comes in through the rose */
function paintGlow(): Texture {
  const context = new OffscreenCanvas(128, 128).getContext("2d")!;
  const light = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, strength] of [[0, 1], [0.18, 0.62], [0.45, 0.2], [1, 0]]) light.addColorStop(at, `rgba(255, 255, 255, ${strength})`);
  context.fillStyle = light;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(context.canvas);
}

/** The wall in the north with a round hole for the rose, and the walls that lead to it. Its origin is on the floor below the rose. */
function northWall(): BufferGeometry {
  const { half, up, radius, away } = ROSE;
  const shape = new Shape().moveTo(-half, -70).lineTo(half, -70).lineTo(half, 130).lineTo(-half, 130) as Shape;
  shape.holes.push(new Path().absarc(0, up, radius, 0, Math.PI * 2, true));
  const deep = away - RADIUS * Math.cos((Math.PI * 3) / SIDES) + 1;
  return join(
    new ExtrudeGeometry(shape, { depth: 3, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -3), ...[[0.6, 1.3], [2.6, 0.7]].map(([out, thick]) => ring(radius + out, thick).translate(0, up, 0.4)),
    ...both((side) => [box(3, 200, deep).translate(side * (half + 1), 30, deep / 2), ...[0.25, 0.6].map((part) => rod(1.7, 1.6, 200, 12).translate(side * (half - 0.6), 30, deep * part))]).flat(),
    box(half * 2, 1.6, 4).translate(0, up - radius - 3.4, 1.4), box(half * 2, 0.9, 3).translate(0, up - radius - 5.6, 1),
  );
}

/** A beam like half an arch, with a carved side. Its tip is at the origin, and it comes from -z. */
function beam(length: number): BufferGeometry {
  const profile: [number, number][] = [[0, 0], [length, 5], [length, -20], [length * 0.62, -10.5], [length * 0.3, -5.6], [0, -3.6]];
  const curls = [0.16, 0.32, 0.48, 0.64, 0.8].map((part, index) => ring(0.95 + index * 0.32, 0.22).rotateY(Math.PI / 2).translate(1.75, part * 5 - 2.6 - part * part * 7, -part * length));
  return join(
    plate(profile, 3, 0.25).rotateY(Math.PI / 2), ...curls, ...curls.map((curl) => curl.clone().translate(-3.5, 0, 0)),
    ...both((side) => tube([[side * 1.5, 0.3, 0.4], [side * 1.5, 2.8, -length / 2], [side * 1.5, 5.3, -length]], [0.45, 0.45], 6)),
  );
}

/** The head of a beast with a beak and brows like wings */
const head = () => join(
  ball(3.1, 3).scale(1, 0.95, 1.05), ...both((side) => [tube([[side * 0.3, 1.2, 2.9], [side * 2, 2.3, 2.3], [side * 4.4, 4.1, 0.2]], [0.7, 0.85, 0.12], 7), ring(1.05, 0.34).rotateY(side * 0.55).translate(side * 1.45, 0.4, 2.55), tube([[side * 1.2, -1.4, 2.6], [side * 1.3, -3.6, 2.8], [side * 0.7, -5.4, 2]], [0.75, 0.6, 0.1], 6)]).flat(),
  tube([[0, 1, 2.9], [0, -0.6, 4.5], [0, -2.6, 4.4], [0, -4.4, 3.2]], [0.9, 1.05, 0.8, 0.12], 8),
);
const gaze = () => join(...both((side) => ball(0.95, 2).scale(1, 1, 0.5).rotateY(side * 0.55).translate(side * 1.45, 0.4, 2.6)));

type Point = [x: number, y: number, z: number];

/** Grows on along a direction, gets thinner and splits up. */
function grow(random: () => number, from: Point, heading: Vector3, length: number, width: number, found: BufferGeometry[], isFree: (place: Vector3) => Vector3): void {
  const points: Point[] = [from];
  const [place, direction] = [new Vector3(...from), heading.clone()];
  const steps = 7;
  for (let step = 0; step < steps; step++) {
    direction.add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.1)).normalize();
    place.copy(isFree(place.addScaledVector(direction, length / steps)));
    points.push(place.toArray() as Point);
    if (step > 0 && step < steps - 1 && width > 0.45 && random() < 0.5) grow(random, points.at(-1)!, direction.clone().add(new Vector3(random() - 0.5, random() * -0.4, random() - 0.5).multiplyScalar(1.6)), length * 0.5, width * 0.5, found, isFree);
  }
  found.push(tube(points, [width, width * 0.85, width * 0.7, width * 0.45, 0.05], width > 0.8 ? 9 : 6));
}

export function buildSanctum({ stone, dark, glass, root }: Sanctum, site: Site): Parts {
  const { center, floor } = site;
  const random = createRandom(61);
  const at = (angle: number, away: number, up: number, turn = 0) => placed(new Vector3(center.x + Math.cos(angle) * away, floor + up, center.z + Math.sin(angle) * away), facingCenter(angle + turn));
  const angleOf = (index: number) => (index / SIDES) * Math.PI * 2;
  /* they rise to both sides from the south */
  const sillOf = (index: number) => SILL + STEP * (Math.abs(((index - SOUTH + SIDES * 1.5) % SIDES) - SIDES / 2) - SIDES / 4);
  const sides = Array.from({ length: SIDES }, (_, index) => index).filter((index) => Math.abs(index - NORTH) > 1);
  const walls = sides.map((index) => at(angleOf(index), RADIUS, sillOf(index)));
  const borders = [...sides, NORTH + 2].map((index) => at(angleOf(index % SIDES) - Math.PI / SIDES, RADIUS / Math.cos(Math.PI / SIDES) - 1, 0));
  /* one at each end of a sill */
  const faces = sides.flatMap((index) => [-1, 1].map((side) => at(angleOf(index), RADIUS, sillOf(index)).multiply(new Matrix4().makeTranslation(side * (WIDTH / 2 - 5.4), -3.5, 4.4))));
  const rough = (color: number, contrast = 0.5) => addRelief(new MeshStandardMaterial({ color, roughness: 0.94 }), { contrast });
  const body = hideFromBehind(rough(stone));
  const eye = (strength: number) => new MeshStandardMaterial({ color: 0x140204, emissive: glass, emissiveIntensity: strength });
  const color = `#${glass.toString(16).padStart(6, "0")}`;
  const { half, sill, spring } = WINDOW;
  const tall = spring + half * 1.5 - sill;
  const pane = new PlaneGeometry(half * 2, tall).translate(0, tall / 2 + sill, -1.4);
  const light = hideFromBehind(new MeshStandardMaterial({ color: 0x050203, roughness: 0.4, emissive: 0xffffff, emissiveMap: paintLattice(color, { columns: 4, rows: 24, ratio: (half * 2) / tall }), emissiveIntensity: 0.7 }));
  const mullions = join(...[-1 / 3, 1 / 3].map((part) => box(0.7, tall, 0.8).translate(part * half * 2, tall / 2 + sill, -0.9)), ...[0.3, 0.62].map((part) => box(half * 2, 0.8, 0.8).translate(0, sill + tall * part, -0.9)));

  const north = [at(-Math.PI / 2, ROSE.away, 0)];
  const rose = new Mesh(new CircleGeometry(ROSE.radius, 64), new MeshBasicMaterial({ map: paintRose(color), fog: false }));
  rose.position.set(center.x, floor + ROSE.up, center.z - ROSE.away - 0.8);
  const glow = new Mesh(new CircleGeometry(ROSE.radius * 1.9, 40), new MeshBasicMaterial({ map: paintGlow(), color: new Color(0xb58f90), transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
  glow.position.set(center.x, floor + ROSE.up + 4, center.z - ROSE.away + 14);

  const beams = BEAMS.angles.map((degrees) => at((degrees * Math.PI) / 180, NEAR, BEAMS.up));
  const tip = NEAR - BEAMS.tip;

  const [climbing, hanging]: BufferGeometry[][] = [[], []];
  /* along the walls, never through them */
  const beforeWall = (place: Vector3) => {
    const away = Math.hypot(place.x, place.z);
    return away > 0 ? place.setX((place.x / away) * 83).setZ((place.z / away) * 83) : place;
  };
  for (let index = 0; index < 12; index++) {
    const angle = ((index + random() * 0.6) / 12) * Math.PI * 2;
    /* not in front of the rose */
    if (Math.abs(angle - (Math.PI * 3) / 2) < 0.95) continue;
    grow(random, [Math.cos(angle) * 83, 48 + random() * 38, Math.sin(angle) * 83], new Vector3(random() - 0.5, -1.6, random() - 0.5), 56 + random() * 30, 1.3 + random() * 0.9, climbing, beforeWall);
  }
  for (let index = 0; index < 13; index++) {
    const [angle, away] = [((index + random() * 0.6) / 13) * Math.PI * 2, 14 + random() * 26];
    grow(random, [Math.cos(angle) * away, -10, Math.sin(angle) * away], new Vector3(Math.cos(angle) * 0.4, -1, Math.sin(angle) * 0.4), 32 + random() * 16, 1.5 + random(), hanging, (place) => place.setY(Math.min(place.y, -12)));
  }
  const flesh = () => addRelief(new MeshStandardMaterial({ color: root, roughness: 0.7 }), { contrast: 1.2, depth: 1.4 });
  const roots = [new Mesh(join(...climbing), clearView(flesh(), center)), new Mesh(join(...hanging), flesh())];
  for (const mesh of roots) mesh.position.copy(center);

  return still(
    repeat(wall(), body, walls), repeat(pier(), body, borders), repeat(mullions, hideFromBehind(rough(dark)), walls), repeat(pane, light, walls),
    repeat(mask().scale(3, 3, 3), hideFromBehind(rough(dark)), faces), repeat(eyes().scale(3, 3, 3), hideFromBehind(eye(0.16)), faces),
    repeat(northWall(), body, north), rose, glow,
    repeat(join(beam(RADIUS - BEAMS.tip).translate(0, 0, tip), head().translate(0, -3, tip + 1)), hideFromBehind(rough(dark)), beams), repeat(gaze().translate(0, -3, tip + 1), hideFromBehind(eye(0.5)), beams),
    ...roots,
  );
}
