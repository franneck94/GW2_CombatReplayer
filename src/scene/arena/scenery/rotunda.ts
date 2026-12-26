/* The round hall of the Keep Construct: giant windows of red glass with yellow flames in them, and two niches. In front of its pillars stand the statues of the arena. */
import { CanvasTexture, DoubleSide, ExtrudeGeometry, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, Shape, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { box, cone, crag, join, ring, rod, soften, turned } from "../../figure/geometry.ts";
import { both } from "../../actors/sculpture.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { LEDGE, robedStatue } from "../fixtures/statues.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Rotunda {
  kind: "rotunda";
  stone: number;
  /** The color of the two niches */
  niche: number;
  gap: number;
  bays: number;
}

/** Of one bay in meters. It is made a bit wider or narrower to fit. */
const [WIDTH, HEIGHT] = [20, 27.5];
/** Half the width of a window, where it starts, and where its arch starts */
const [HALF, SILL, SPRING] = [6, LEDGE, 13.6];
/** Every so many bays there is a niche instead of a window, and the first one is this one. */
const [NICHE, FIRST_NICHE] = [6, 3];
/** The bays where wooden props hold the wall */
const PROPPED = [5, 6, 11];
const GLASS = [512, 780] as const;

/** The wall around an opening, with moldings, strips of lattice at its sides, a row of arches above it, and ledges */
function wall(): BufferGeometry {
  const side = WIDTH / 2 + 0.05;
  const shape = new Shape().moveTo(-side, 0).lineTo(side, 0).lineTo(side, HEIGHT).lineTo(-side, HEIGHT) as Shape;
  shape.holes.push(new Path().moveTo(-HALF, SILL).lineTo(HALF, SILL).lineTo(HALF, SPRING).absarc(0, SPRING, HALF, 0, Math.PI, false) as Path);
  const arches = Array.from({ length: 7 }, (_, index) => {
    const x = ((index + 0.5) / 7 - 0.5) * WIDTH;
    return join(ring(1.05, 0.16, Math.PI).translate(x, 24.3, 0.15), rod(0.2, 0.17, 2.4, 6).translate(x + WIDTH / 14, 23.1, 0.2));
  });
  const lattice = both((end) => join(...Array.from({ length: 12 }, (_, index) => join(...both((lean) => box(0.16, 1.5, 0.12).rotateZ(lean * 0.72).translate(end * (HALF + 1.55), 2.2 + index * 1.02, 0.06))))));
  return join(
    new ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false, curveSegments: 22 }).translate(0, 0, -1.8),
    ...[[0.42, 0.36], [1.25, 0.2]].map(([out, thickness]) => ring(HALF + out, thickness, Math.PI).translate(0, SPRING, 0.08)),
    ...both((end) => box(0.7, SPRING - SILL, 0.6).translate(end * (HALF + 0.42), (SPRING + SILL) / 2, 0.08)), ...both((end) => box(0.24, SPRING - SILL, 0.36).translate(end * (HALF + 2.35), (SPRING + SILL) / 2, 0.08)), ...lattice,
    box(WIDTH, 0.7, 1.1).translate(0, 21.2, 0.3), box(WIDTH, 0.5, 0.9).translate(0, 25.8, 0.25), box(WIDTH, 1, 1.9).translate(0, HEIGHT - 0.4, 0.5), ...arches,
  );
}

/** On the border between two bays, behind a statue */
function pier(): BufferGeometry {
  return join(
    box(3, HEIGHT + 1.6, 1.3).translate(0, HEIGHT / 2 + 0.8, 0.2), ...both((side) => rod(0.36, 0.33, 18.4, 10).translate(side * 1.75, 10.4, 0.55)), ...both((side) => turned([[0.36, 19.4], [0.6, 20.2], [0.6, 20.7]], 10).translate(side * 1.75, 0, 0.55)),
    box(4.9, 1, 1.9).translate(0, 21.2, 0.5), box(3.6, 1.2, 2.2).translate(0, HEIGHT + 0.9, 0.4), cone(1.1, 3.8, 4).rotateY(Math.PI / 4).translate(0, HEIGHT + 3.3, 0.4),
  );
}

/** The hollow half of a cylinder with a round top */
function niche(): BufferGeometry {
  const profile = Array.from({ length: 7 }, (_, index): [number, number] => {
    const angle = (index / 6) * (Math.PI / 2);
    return [Math.cos(angle) * HALF, SPRING + Math.sin(angle) * HALF];
  });
  return turned([[HALF, 0], ...profile], 18, Math.PI / 2, Math.PI).scale(1, 1, 0.4);
}

/** Beams and planks that hold the walls, as the hall is about to fall down */
const props = () => join(
  box(15.5, 0.5, 1).rotateZ(-0.05).translate(-0.4, 14.6, 1.5), box(15, 0.35, 0.9).rotateZ(-0.05).translate(-0.4, 13.4, 1.6), ...Array.from({ length: 9 }, (_, index) => box(0.24, 1.2, 0.3).translate(-7 + index * 1.7, 14.3 - index * 0.08, 1.6)),
  box(12, 0.4, 2.6).rotateZ(0.03).translate(0.5, 6.4, 2.2), ...[[-5, -0.32], [-1.4, 0.4], [2.6, -0.4], [6, 0.34]].map(([x, lean]) => box(0.5, 6, 0.5).rotateZ(lean).translate(x, 3.8, 2.4)),
);
/** Long beams that lean against the pillars */
const beams = () => join(...both((side) => box(0.55, 11, 0.55).rotateX(-0.2).rotateZ(side * 0.2).translate(side * 3.4, 6, 2.6)), box(4.6, 0.4, 0.5).translate(0, 7.4, 2.1));

/** Panes of red glass in lead: a dark ground, a red light above it, and in front of that a crown of yellow flames from one side to the other */
function paintGlass(): Texture {
  const [width, height] = GLASS;
  const random = createRandom(77);
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  const pane = (corners: [number, number][], color: string, lead = 4) => {
    context.beginPath();
    for (const [x, y] of corners) context.lineTo(x * width, y * height);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.strokeStyle = "#060304";
    context.lineWidth = lead;
    context.stroke();
  };
  const [columns, rows] = [9, 15];
  const corners = Array.from({ length: (columns + 1) * (rows + 1) }, (_, index): [number, number] => [(index % (columns + 1)) / columns + (random() - 0.5) * 0.1, Math.floor(index / (columns + 1)) / rows + (random() - 0.5) * 0.06]);
  const red = (x: number, y: number) => {
    const light = Math.max(0, 1 - Math.hypot((x - 0.5) / 0.4, (y - 0.68) / 0.17)) + Math.max(0, 1 - Math.hypot((x - 0.5) / 0.5, (y - 0.1) / 0.16)) * 0.35;
    const dark = y > 0.86 ? 0.45 : 1;
    return `hsl(${354 + random() * 9} ${80 * dark + random() * 12}% ${(9 + light * 30 + random() ** 1.6 * 17) * dark}%)`;
  };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = row * (columns + 1) + column;
      const [a, b, c, d] = [corners[at], corners[at + 1], corners[at + columns + 2], corners[at + columns + 1]];
      const color = () => red((column + 0.5) / columns, (row + 0.5) / rows);
      if (random() < 0.5) [[a, b, c], [a, c, d]].forEach((part) => pane(part, color()));
      else [[a, b, d], [b, c, d]].forEach((part) => pane(part, color()));
    }
  }
  /* the crown is high at the sides and in the middle, and its lower edge is a zigzag */
  const hill = (x: number, middle: number, reach: number) => Math.max(0, 1 - Math.abs(x - middle) / reach);
  const bottom = (x: number) => 0.52 + Math.abs(((x * 2) % 1) - 0.5) * 0.09;
  for (const [count, share, hue, light, reach] of [[10, 1, 51, 52, 0.088], [12, 0.55, 45, 48, 0.066], [11, 0.26, 35, 43, 0.07]]) {
    for (let index = 0; index < count; index++) {
      const x = index / (count - 1) + (random() - 0.5) * 0.03;
      const top = bottom(x) - (0.09 + 0.25 * Math.max(hill(x, 0.1, 0.24), hill(x, 0.5, 0.22) * 1.12, hill(x, 0.9, 0.24))) * share * (0.85 + random() * 0.3);
      pane([[x - reach, bottom(x - reach) - 0.03 * share], [x + (random() - 0.5) * 0.03, top], [x + reach, bottom(x + reach) - 0.03 * share], [x, bottom(x) + 0.012]], `hsl(${hue + random() * 5} 96% ${light + random() * 8}%)`, 5);
    }
  }
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function buildRotunda({ stone, niche: nicheColor, gap, bays }: Rotunda, site: Site): Parts {
  const random = createRandom(59);
  const radius = site.radius + gap;
  const ground = Math.min(site.surface, site.floor) - 0.1;
  const wide = (2 * radius * Math.tan(Math.PI / bays)) / WIDTH;
  const at = (angle: number, distance: number, height = 0) => new Vector3(site.center.x + Math.cos(angle) * (radius + distance), ground + height, site.center.z + Math.sin(angle) * (radius + distance));
  const place = (index: number, distance = 0) => {
    const angle = (index / bays) * Math.PI * 2;
    const matrix = placed(at(angle, distance), facingCenter(angle));
    /* only the width has to fit */
    matrix.elements.slice(0, 3).forEach((value, axis) => (matrix.elements[axis] = value * wide));
    return matrix;
  };
  const all = Array.from({ length: bays }, (_, index) => index);
  const [niches, windows] = [all.filter((index) => index % NICHE === FIRST_NICHE), all.filter((index) => index % NICHE !== FIRST_NICHE)];
  const surface = (color: number, extra = {}) => addRelief(new MeshStandardMaterial({ color, roughness: 0.92, ...extra }), { contrast: 0.75 });
  const [body, marble, wood] = [hideFromBehind(surface(stone)), hideFromBehind(surface(nicheColor, { side: DoubleSide })), hideFromBehind(surface(0x4a3322))];
  const glass = hideFromBehind(new MeshStandardMaterial({ color: 0x050304, roughness: 0.3, emissive: 0xffffff, emissiveMap: paintGlass(), emissiveIntensity: 0.95 }));
  const pane = new PlaneGeometry(HALF * 2, SPRING + HALF - SILL).translate(0, (SPRING + HALF + SILL) / 2, -1.1);
  const ledge = new Mesh(turned([[site.radius + 1.6, 0], [site.radius + 1.6, LEDGE - 0.15], [site.radius + 1.9, LEDGE], [radius + 1, LEDGE]], 72), surface(stone));
  ledge.position.set(site.center.x, ground, site.center.z);
  ledge.receiveShadow = true;
  const rocks = windows.flatMap((index) => Array.from({ length: 5 }, () => {
    const size = 0.6 + random() ** 2 * 2;
    const angle = ((index + (random() - 0.5) * 0.75) / bays) * Math.PI * 2;
    return placed(at(angle, -0.8 - random() * 2.4, LEDGE), facingCenter(angle).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 2)), size, size * 0.7);
  }));
  return still(
    ledge, repeat(wall(), body, all.map((index) => place(index)), true), repeat(pier(), body, all.map((index) => place(index + 0.5, 0.2)), true),
    repeat(pane, glass, windows.map((index) => place(index))), repeat(niche(), marble, niches.map((index) => place(index, 0.1))),
    repeat(robedStatue().scale(1.9, 1.9, 0.9).translate(0, LEDGE, 0), marble, niches.map((index) => place(index, 0.6))),
    repeat(props(), wood, PROPPED.map((index) => place(index))), repeat(beams(), wood, [0, 3, 7, 9].map((index) => place(index + 0.5))), repeat(soften(crag(1, 1, 1, 14, 9, 3)), body, rocks, true),
  );
}
