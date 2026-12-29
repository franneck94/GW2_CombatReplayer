/* Old stone with carved knots: fields with woven bands and with round shields, a braid and a meander between them, as a picture that repeats */
import { CanvasTexture, MeshStandardMaterial, MirroredRepeatWrapping, SRGBColorSpace } from "three";
import { addRelief, type Relief } from "../../relief.ts";
import { Carver, circle, lines, polar, type Path, type Point } from "../floors/carver.ts";
import { createRandom } from "../random.ts";

const PIXELS = 1024;
/** Of the picture in meters */
const SIZE = 6;
/** Of one knot in meters */
export const FIELD = 2;
const BAND = 1;
const CORNERS = 4;

/** The parts of two lines that cross each other several times, one time above and one time below */
function weave(carver: Carver, [first, second]: [(part: number) => Point, (part: number) => Point], crossings: number, width: number, color: string): void {
  const path = (at: (part: number) => Point, from: number, to: number): Path => {
    const steps = Math.ceil((to - from) * 160) + 1;
    return lines(Array.from({ length: steps + 1 }, (_, step) => at(from + ((to - from) * step) / steps)));
  };
  const strip = (own: Path) => {
    carver.line(own, width * 1.7, "#1d1a17", 60);
    carver.strip(own, width, color, 0.025, 215);
  };
  strip(path(first, 0, 1));
  strip(path(second, 0, 1));
  for (let index = 0; index < crossings; index += 2) strip(path(first, (index + 0.5 - 0.3) / crossings, (index + 0.5 + 0.3) / crossings));
}

/** Two closed bands with four corners each, turned against each other, so that they fill a square */
function carveKnot(carver: Carver, size: number, color: string): void {
  const loop = (side: number) => (part: number): Point => {
    /* starts between two crossings */
    const angle = part * Math.PI * 2;
    const reach = (size * (0.27 + side * 0.12 * Math.cos(CORNERS * angle))) / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  };
  weave(carver, [loop(1), loop(-1)], CORNERS * 2, size * 0.075, color);
}

/** A round shield with a cross between two rings */
function carveShield(carver: Carver, size: number, dark: string, light: string): void {
  carver.raise(circle(size * 0.44), dark, 0.04, 190);
  for (const radius of [0.4, 0.17]) carver.strip(circle(size * radius), size * 0.045, light, 0.02, 220);
  carver.around(8, (index) => carver.strip(lines([[size * 0.19, 0], [size * 0.38, 0]]), size * (index % 2 === 0 ? 0.075 : 0.03), light, 0.02, 215), Math.PI / 8);
  carver.around(8, () => carver.groove(circle(size * 0.03, ...polar(size * 0.3, 0)), 0.02));
  carver.raise(circle(size * 0.08), light, 0.03, 225);
}

export function carvedMaterial(dark: string, light: string, relief: Relief): MeshStandardMaterial {
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(PIXELS, PIXELS).getContext("2d")!);
  const random = createRandom(31);
  const carver = new Carver({ color, bump, random, x: 0, y: 0, unit: PIXELS / SIZE, radius: SIZE });
  carver.cover("#1f1c19", 60);
  const field = (x: number, y: number, hasShield: boolean) => carver.at(x + FIELD / 2, y + FIELD / 2, 0, () => {
    const half = FIELD / 2 - 0.05;
    carver.raise(lines([[-half, -half], [half, -half], [half, half], [-half, half]], true), dark, 0.04, 150);
    if (hasShield) carveShield(carver, FIELD, dark, light);
    else carveKnot(carver, FIELD, light);
  });
  const slab = (y: number, height: number) => carver.raise(lines([[-1, y + 0.04], [SIZE + 1, y + 0.04], [SIZE + 1, y + height - 0.04], [-1, y + height - 0.04]], true), dark, 0.04, 150);
  for (let column = 0; column < SIZE / FIELD; column++) {
    field(column * FIELD, 0, false);
    field(column * FIELD, FIELD + BAND, true);
  }
  slab(FIELD, BAND);
  const braid = (side: number) => (part: number): Point => [part * SIZE, FIELD + BAND / 2 + side * Math.cos(part * Math.PI * 6) * BAND * 0.27];
  weave(carver, [braid(1), braid(-1)], 6, 0.13, light);
  const start = FIELD * 2 + BAND;
  slab(start, BAND);
  const step = SIZE / 8;
  for (let index = 0; index < 8; index++) {
    const at = (across: number, up: number): Point => [(index + across) * step, start + BAND * (0.82 - up * 0.64)];
    carver.strip(lines([at(0, 0), at(0, 1), at(0.78, 1), at(0.78, 0.3), at(0.38, 0.3), at(0.38, 0.62)]), 0.085, light, 0.025, 215);
  }
  /* rust and dust of many years */
  carver.patches({ colors: ["#2a1b10", "#6b4a2e"], amount: 0.45, size: 1.8, soft: 0.8, strength: 0.42, grain: 0.14 });
  carver.patches({ colors: ["#3f4a52", "#66737b"], amount: 0.4, size: 1.5, soft: 0.9, strength: 0.42, grain: 0.1 });
  carver.patches({ colors: ["#14110e", "#221d18"], amount: 0.3, size: 0.9, soft: 0.9, strength: 0.5, grain: 0.08 });
  carver.finish();
  const [map, bumpMap] = [color, bump].map((context) => {
    const texture = new CanvasTexture(context.canvas);
    texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
    texture.repeat.setScalar(1 / SIZE);
    texture.anisotropy = 8;
    return texture;
  });
  map.colorSpace = SRGBColorSpace;
  return addRelief(new MeshStandardMaterial({ map, bumpMap, bumpScale: 3, roughness: 0.92 }), relief);
}
