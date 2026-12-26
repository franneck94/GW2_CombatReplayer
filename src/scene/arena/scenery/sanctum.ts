/* The high dark hall of the Temple of Febe: narrow windows with red lattices, columns with golden masks, and one huge window behind the disc */
import { CanvasTexture, ExtrudeGeometry, MeshStandardMaterial, Path, PlaneGeometry, Shape, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { ball, box, cone, join, plate, ring, rod, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, hideFromBehind, placed, repeat, still } from "./tools.ts";

export interface Sanctum {
  kind: "sanctum";
  stone: number;
  gold: number;
  /** Of the light in the windows */
  glass: number;
  gap: number;
  bays: number;
}

/** Of one bay in meters. Its foot is far below the floor. */
const [WIDTH, HEIGHT] = [17, 62];
/** Half the width of a window, where it starts, and where its arch starts, from the foot of the wall */
const NARROW = { half: 2.5, sill: 23, spring: 42 };
const WIDE = { half: 6.6, sill: 21, spring: 41 };
type Opening = typeof NARROW;
/** The middle of the huge window, to the north */
const NORTH = -Math.PI / 2;

/** The outline of a pointed arch */
function traceArch<Kind extends Path>(path: Kind, { half, sill, spring }: Opening, grown = 0): Kind {
  const reach = half + grown;
  const tip = spring + reach * 1.5;
  path.moveTo(-reach, sill - grown).lineTo(reach, sill - grown).lineTo(reach, spring);
  path.quadraticCurveTo(reach * 0.94, spring + reach * 0.95, 0, tip).quadraticCurveTo(-reach * 0.94, spring + reach * 0.95, -reach, spring).lineTo(-reach, sill - grown);
  return path;
}

function wall(opening: Opening): BufferGeometry {
  const side = WIDTH / 2 + 0.05;
  const shape = new Shape().moveTo(-side, 0).lineTo(side, 0).lineTo(side, HEIGHT).lineTo(-side, HEIGHT) as Shape;
  shape.holes.push(traceArch(new Path(), opening));
  const frame = (out: number, wide: number, deep: number) => {
    const outer = traceArch(new Shape(), opening, out + wide);
    outer.holes.push(traceArch(new Path(), opening, out));
    return new ExtrudeGeometry(outer, { depth: deep, bevelEnabled: false, curveSegments: 10 });
  };
  /* blind arches below the windows */
  const niches = [-1, 0, 1].map((index) => join(ring(1.7, 0.2, Math.PI).translate(index * 4.6, 15, 0.1), ...both((end) => rod(0.22, 0.2, 13, 7).translate(index * 4.6 + end * 1.7, 8.5, 0.15))));
  return join(new ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -1.6), frame(0.1, 0.5, 0.55), frame(1.1, 0.25, 0.3), box(WIDTH, 0.8, 1.2).translate(0, 18.6, 0.3), box(WIDTH, 0.6, 0.9).translate(0, 54, 0.2), ...niches);
}

/** A bundle of columns on the border between two bays, with rings around it */
const pier = () => join(
  box(2.6, HEIGHT, 1.6).translate(0, HEIGHT / 2, 0), ...[[-1, 0.5, 0.62], [0, 1.05, 0.85], [1, 0.5, 0.62]].map(([x, z, radius]) => rod(radius, radius * 0.92, HEIGHT, 12).translate(x * 1.15, HEIGHT / 2, z)),
  ...[9, 20, 33, 47].map((y) => turned([[1.2, -0.9], [1.75, -0.5], [1.85, 0], [1.6, 0.35], [1.75, 0.7], [1.2, 1.1]], 14).scale(1.15, 1, 0.9).translate(0, y, 0.6)),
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
  context.strokeStyle = "#0a0305";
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

export function buildSanctum({ stone, gold, glass, gap, bays }: Sanctum, site: Site): Parts {
  const radius = site.radius + gap;
  const foot = site.floor - 24;
  const wide = (2 * radius * Math.tan(Math.PI / bays)) / WIDTH;
  const place = (index: number, distance = 0, height = 0, isStretched = true) => {
    const angle = NORTH + (index / bays) * Math.PI * 2;
    const at = new Vector3(site.center.x + Math.cos(angle) * (radius + distance), foot + height, site.center.z + Math.sin(angle) * (radius + distance));
    const matrix = placed(at, facingCenter(angle));
    if (isStretched) matrix.elements.slice(0, 3).forEach((value, axis) => (matrix.elements[axis] = value * wide));
    return matrix;
  };
  const all = Array.from({ length: bays }, (_, index) => index);
  const others = all.slice(1);
  const body = hideFromBehind(addRelief(new MeshStandardMaterial({ color: stone, roughness: 0.94 }), { contrast: 0.85 }));
  const golden = hideFromBehind(addRelief(new MeshStandardMaterial({ color: gold, roughness: 0.5, metalness: 0.55 }), { contrast: 0.7 }));
  const red = hideFromBehind(new MeshStandardMaterial({ color: 0x100204, emissive: glass, emissiveIntensity: 1.4 }));
  const color = `#${glass.toString(16).padStart(6, "0")}`;
  const pane = ({ half, sill, spring }: Opening) => new PlaneGeometry(half * 2, spring + half * 1.5 - sill).translate(0, (spring + half * 1.5 + sill) / 2, -0.8);
  const light = (columns: number, rows: number, { half, sill, spring }: Opening, strength: number) =>
    hideFromBehind(new MeshStandardMaterial({ color: 0x050203, roughness: 0.4, emissive: 0xffffff, emissiveMap: paintLattice(color, { columns, rows, ratio: (half * 2) / (spring + half * 1.5 - sill) }), emissiveIntensity: strength }));
  const masks = all.flatMap((index) => [27, 41].map((height) => place(index + 0.5, -1.9, height, false)));
  return still(
    repeat(wall(NARROW), body, others.map((index) => place(index))), repeat(wall(WIDE), body, [place(0)]), repeat(pier(), body, all.map((index) => place(index + 0.5, 0, 0, false))),
    repeat(pane(NARROW), light(4, 16, NARROW, 0.75), others.map((index) => place(index))), repeat(pane(WIDE), light(9, 18, WIDE, 1.3), [place(0)]),
    repeat(mask().scale(1.25, 1.25, 1.25), golden, masks), repeat(eyes().scale(1.25, 1.25, 1.25), red, masks),
  );
}
