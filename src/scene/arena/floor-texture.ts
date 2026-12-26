/* Paints the ground: paved with stones, with the markings of the blueprint on top, and cut to its outline. */
import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { METERS } from "../space.ts";
import { walkOutline, type Blueprint } from "./blueprint.ts";
import { paintFiligree } from "./filigree.ts";
import { paintFlower, paintFragment, paintPeerless } from "./mosaic.ts";
import { BORDER, holesOf, traceFrame, traceLeaves } from "./grates.ts";
import { Carver, type Patches } from "./floors/carver.ts";
import { floorOf, type FloorName } from "./floors/index.ts";
import { createCloudNoise, createRandom } from "./random.ts";
import { paintScrollwork } from "./scrollwork.ts";

const CANVAS_SIZE = 2048;
/** Pixels per inch, enough for small platforms */
const MAX_SCALE = 0.8;
const NOISE_SIZE = 256;
const DARK_GROUND = 110;
/** Small enough to get soft edges from making it larger */
const STAIN_SIZE = 620;
/** How far the edges of stains go in and out, in inches */
const RAGGED = 260;
/** The largest difference between similar colors, with 255 for each part of them */
const SAME_COLOR = 9;
/** Of a whorl */
const LEAVES = 24;
/** From this size on, a mosaic has a pattern, in inches */
const LARGE_MOSAIC = 1500;

/** Usually it is one of the kinds that can have any shape, or the floor of a certain arena. Grates are plates of metal with holes. A lattice has bright bands around dark fields that stand on their corners. Filigree is black metal with panes of glass, scrollwork a golden frame around a hexagon of glass, and a mosaic the floor of a palace. */
export type Paving = "rings" | "slabs" | "tiles" | "planks" | "hexagons" | "ground" | "grates" | "lattice" | "filigree" | "scrollwork" | "mosaic" | FloorName;

interface Pattern {
  paving: Paving;
  /** Of the stones, as hue, saturation and lightness */
  color: [number, number, number];
  /** The size of a stone in inches */
  stone: number;
  /** Where the corner of a grate is in the game */
  corner?: [x: number, y: number];
  /** Where the middle of the pattern is in the game, if it is not that of the blueprint */
  middle?: [x: number, y: number];
}

interface Stain {
  /** The color in the blueprint, or how far it reaches from the edge of the floor in inches */
  on: string | number;
  color: string;
  /** From 0 to 1, usually 0.85 */
  strength?: number;
}

export interface FloorLook extends Pattern {
  /** Of the gaps between them */
  joint: string;
  /** How strong the blueprint is, from 0 to 1 */
  markings: number;
  /** Cracks that shine in this color */
  glow?: string;
  /** How dirty it is, usually 1 */
  dirt?: number;
  /** What lies or grows on it in patches, like gravel, earth or moss */
  layers?: Patches[];
  /** Grows in patches on the stones */
  moss?: string;
  /** Curved streaks in this color, as if somebody had stirred the ground */
  swirls?: string;
  /** Straight scratches in this color, as if heavy things had been dragged over the floor */
  scratches?: string;
  /** Curved lines in this color from the middle to the edge, as if somebody had raked the sand */
  whorl?: string;
  /** What the colors of the blueprint stand for, like mud or water. Everything else in it gets lost, as its lines are only for a map. */
  stains?: Stain[];
  /** Another floor along the edge, with a line between them. The width is in inches. It can have carved rings in a row. */
  border?: Pattern & { width: number; line: string; medallions?: string };
}

export interface FloorTextures {
  color: Texture;
  bump: Texture;
  glow?: Texture;
}

type Context = OffscreenCanvasRenderingContext2D;
type Path = (context: Context) => void;

let noiseCanvas: OffscreenCanvas | undefined;

/** A gray cloud that can be repeated */
function getNoise(): OffscreenCanvas {
  if (noiseCanvas) return noiseCanvas;
  noiseCanvas = new OffscreenCanvas(NOISE_SIZE, NOISE_SIZE);
  const context = noiseCanvas.getContext("2d")!;
  const image = context.createImageData(NOISE_SIZE, NOISE_SIZE);
  const noise = createCloudNoise(7, 6, 5);
  for (let index = 0; index < NOISE_SIZE * NOISE_SIZE; index++) {
    const value = noise((index % NOISE_SIZE) / NOISE_SIZE, Math.floor(index / NOISE_SIZE) / NOISE_SIZE);
    const gray = 255 * Math.min(1, Math.max(0, (value - 0.5) * 2.2 + 0.5));
    image.data.set([gray, gray, gray, 255], index * 4);
  }
  context.putImageData(image, 0, 0);
  return noiseCanvas;
}

/** Fine structures of stone for looking at it from near, white with darker spots */
export function createDetailTexture(): Texture {
  const texture = new CanvasTexture(getNoise());
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

class FloorPainter {
  private readonly scale: number;
  private readonly width: number;
  private readonly height: number;
  private color: Context;
  private bump: Context;
  /** Only for floors that shine */
  private light?: Context;
  private readonly random = createRandom(11);

  constructor(
    private readonly blueprint: Blueprint,
    private readonly look: FloorLook,
  ) {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    this.scale = Math.min(MAX_SCALE, CANVAS_SIZE / Math.max(maxX - minX, maxY - minY));
    this.width = Math.round((maxX - minX) * this.scale);
    this.height = Math.round((maxY - minY) * this.scale);
    this.color = this.createCanvas();
    this.bump = this.createCanvas();
  }

  private createCanvas(): Context {
    return new OffscreenCanvas(this.width, this.height).getContext("2d")!;
  }

  private toPixel(x: number, y: number): [number, number] {
    const [minX, , , maxY] = this.blueprint.rect;
    return [(x - minX) * this.scale, (maxY - y) * this.scale];
  }

  paint(): FloorTextures {
    const { glow, layers, markings, moss, scratches, stains, swirls, whorl } = this.look;
    this.paintStones(this.look);
    this.paintBorder();
    this.addDirt();
    if (layers) this.addLayers(layers);
    if (moss) this.addMoss(moss);
    if (swirls) this.addSwirls(swirls);
    if (scratches) this.addScratches(scratches);
    if (this.blueprint.image && stains) this.addStains(this.blueprint.image, stains);
    else if (this.blueprint.image && markings > 0) this.addMarkings(this.blueprint.image, markings);
    if (whorl) this.addWhorl(whorl);
    this.cutOut(this.color);
    const texture = (context: Context) => {
      const result = new CanvasTexture(context.canvas);
      result.anisotropy = 8;
      return result;
    };
    const color = texture(this.color);
    color.colorSpace = SRGBColorSpace;
    const light = glow ? this.paintCracks(glow) : this.light;
    const shine = light && texture(light);
    if (shine) shine.colorSpace = SRGBColorSpace;
    return { color, bump: texture(this.bump), glow: shine };
  }

  private paintBorder(): void {
    const { border } = this.look;
    if (!border) return;
    const below = [this.color, this.bump];
    [this.color, this.bump] = [this.createCanvas(), this.createCanvas()];
    this.paintStones(border);
    const width = border.width * this.scale * 2;
    this.traceOutlines(below[0]);
    below[0].strokeStyle = border.line;
    below[0].lineWidth = width + 26 * this.scale;
    below[0].stroke();
    [this.color, this.bump].forEach((context, index) => {
      context.globalCompositeOperation = "destination-in";
      this.traceOutlines(context);
      context.lineWidth = width;
      context.stroke();
      below[index].drawImage(context.canvas, 0, 0);
    });
    [this.color, this.bump] = below;
    if (border.medallions) this.addMedallions(border.width, border.medallions);
  }

  /** Two rings in each other with four arcs between them, and a bow to the next one */
  private addMedallions(width: number, color: string): void {
    const step = width * 1.32;
    for (const outline of this.blueprint.outlines) {
      const places = walkOutline(outline);
      const count = Math.max(3, Math.round(places.at(-1)!.distance / step));
      let index = 0;
      for (let place = 0; place < count; place++) {
        while (index < places.length - 2 && places[index + 1].distance < (place / count) * places.at(-1)!.distance) index++;
        const [from, to] = [places[index], places[index + 1]];
        const part = ((place / count) * places.at(-1)!.distance - from.distance) / (to.distance - from.distance || 1);
        const [x, y] = this.toPixel(from.x + (to.x - from.x) * part - from.outX * width * 0.5, from.y + (to.y - from.y) * part - from.outY * width * 0.5);
        const turn = Math.atan2(-from.outY, from.outX);
        const size = width * this.scale;
        /* light falls on one side of the carved lines */
        for (const [context, style, shift, strength] of [[this.color, "rgba(0, 0, 0, 0.75)", 0.022, 1.25], [this.color, color, 0, 1], [this.bump, "#f4f4f4", 0, 1.1]] as const) {
          context.save();
          context.translate(x + shift * size, y + shift * size);
          context.rotate(turn);
          context.strokeStyle = style;
          context.lineWidth = Math.max(1, size * 0.045 * strength);
          context.beginPath();
          for (const radius of [0.4, 0.17]) {
            context.moveTo(radius * size, 0);
            context.arc(0, 0, radius * size, 0, Math.PI * 2);
          }
          for (let side = 0; side < 4; side++) {
            const angle = (side * Math.PI) / 2 + Math.PI / 4;
            context.moveTo(Math.cos(angle - 0.7) * size * 0.4, Math.sin(angle - 0.7) * size * 0.4);
            context.quadraticCurveTo(Math.cos(angle) * size * 0.1, Math.sin(angle) * size * 0.1, Math.cos(angle + 0.7) * size * 0.4, Math.sin(angle + 0.7) * size * 0.4);
          }
          for (const side of [-1, 1]) {
            context.moveTo(side * size * 0.2, size * 0.42);
            context.quadraticCurveTo(side * size * 0.52, size * 0.5, side * size * 0.42, size * 0.8);
          }
          context.stroke();
          context.restore();
        }
      }
    }
  }

  private stone(path: Path, [hue, saturation, lightness]: Pattern["color"]): void {
    const shade = this.random();
    this.color.fillStyle = `hsl(${hue + (this.random() - 0.5) * 10} ${saturation * (0.7 + this.random() * 0.6)}% ${lightness * (0.8 + shade * 0.4)}%)`;
    this.color.beginPath();
    path(this.color);
    this.color.fill();
    const gray = 150 + shade * 80;
    this.bump.fillStyle = `rgb(${gray} ${gray} ${gray})`;
    this.bump.beginPath();
    path(this.bump);
    this.bump.fill();
  }

  /** The special floors know their own colors and sizes. */
  private paintSpecial(name: string, middle?: Pattern["middle"]): boolean {
    const floor = floorOf(name);
    if (!floor) return false;
    if (floor.isShining) {
      this.light = this.createCanvas();
      this.light.fillRect(0, 0, this.width, this.height);
    }
    /* the largest one is the first */
    for (const outline of floor.isOnEach ? this.blueprint.outlines : this.blueprint.outlines.slice(0, 1)) {
      const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
      const [minX, minY, maxX, maxY] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const [x, y] = this.toPixel(...(middle ?? [(minX + maxX) / 2, (minY + maxY) / 2]));
      const reach = Math.max(maxX - minX, maxY - minY) / 2;
      const radius = floor.radius ?? reach * METERS;
      const contexts = [this.color, this.bump, ...(this.light ? [this.light] : [])];
      for (const context of contexts) {
        context.save();
        context.beginPath();
        for (const point of floor.isOnEach ? outline : []) context.lineTo(...this.toPixel(...point));
        if (floor.isOnEach) context.clip();
      }
      floor.paint({ color: this.color, bump: this.bump, glow: this.light, random: this.random, x, y, unit: (reach * this.scale) / radius, radius });
      for (const context of contexts) context.restore();
    }
    return true;
  }

  private paintStones({ stone, paving, color, corner, middle }: Pattern): void {
    if (this.paintSpecial(paving, middle)) return;
    for (const [context, style] of [[this.color, this.look.joint], [this.bump, "#383838"]] as const) {
      context.fillStyle = style;
      context.fillRect(0, 0, this.width, this.height);
    }
    const size = stone * this.scale;
    const gap = Math.max(1.2, size * 0.022);
    switch (paving) {
      case "rings":
        this.paintRings(size, gap, color);
        break;
      case "hexagons":
        this.paintHexagons(size, gap, color);
        break;
      case "ground":
        this.paintGround(size, color);
        break;
      case "filigree": {
        const { x, y, radius } = this.blueprint.circle!;
        paintFiligree(this.color, this.bump, ...this.toPixel(x, y), radius * this.scale);
        break;
      }
      case "mosaic":
        this.paintMosaic(size);
        break;
      case "scrollwork":
        paintScrollwork(this.color, this.bump, this.random, this.width / 2, this.height / 2, this.width / 2);
        break;
      case "grates":
        this.paintGrates(size, color, corner);
        break;
      case "lattice":
        this.paintLattice(size, gap * 0.4, color);
        break;
      default:
        this.paintRows(size, gap, paving, color);
    }
  }

  /** The large round and square ones have a pattern around their middle. */
  private paintMosaic(size: number): void {
    const { circle } = this.blueprint;
    if (circle && circle.radius > LARGE_MOSAIC) paintPeerless(this.color, this.bump, this.random, ...this.toPixel(circle.x, circle.y), circle.radius * this.scale);
    else if (!circle && this.width > LARGE_MOSAIC * this.scale) paintFlower(this.color, this.bump, this.random, this.width / 2, this.height / 2, this.width / 2);
    else paintFragment(this.color, this.bump, this.random, this.width, this.height, size);
  }

  private paintRings(size: number, gap: number, color: Pattern["color"]): void {
    const { circle, rect } = this.blueprint;
    const [x, y] = this.toPixel(circle?.x ?? (rect[0] + rect[2]) / 2, circle?.y ?? (rect[1] + rect[3]) / 2);
    const end = circle ? circle.radius * this.scale : Math.hypot(this.width, this.height) / 2;
    this.stone((context) => context.arc(x, y, size * 0.7, 0, Math.PI * 2), color);
    for (let inner = size * 0.7, ring = 0; inner < end; ring++) {
      const outer = inner + size * (0.85 + this.random() * 0.3);
      const count = Math.max(6, Math.round((Math.PI * (inner + outer)) / (size * 1.45)));
      const start = this.random() * Math.PI;
      for (let index = 0; index < count; index++) {
        const from = start + (index / count) * Math.PI * 2;
        const to = start + ((index + 1) / count) * Math.PI * 2;
        this.stone((context) => {
          context.arc(x, y, inner + gap, from + gap / inner, to - gap / inner);
          context.arc(x, y, outer, to - gap / outer, from + gap / outer, true);
        }, color);
      }
      inner = outer;
    }
  }

  private paintRows(size: number, gap: number, paving: Paving, color: Pattern["color"]): void {
    const rowHeight = paving === "planks" ? size * 0.35 : size;
    const lengthOf = () => (paving === "tiles" ? size : paving === "planks" ? size * (3 + this.random() * 3) : size * (0.8 + this.random() * 1.1));
    for (let y = -gap; y < this.height; y += rowHeight) {
      for (let x = paving === "tiles" ? 0 : -this.random() * size * 2; x < this.width; ) {
        const length = lengthOf();
        const left = x;
        this.stone((context) => context.roundRect(left + gap, y + gap, length - gap * 2, rowHeight - gap * 2, gap * 1.5), color);
        x += length;
      }
    }
  }

  private paintGrates(size: number, color: Pattern["color"], corner: Pattern["corner"]): void {
    const [startX, startY] = corner ? this.toPixel(...corner).map((place) => (place % size) - size) : [0, 0];
    const holes = holesOf(size);
    for (let top = startY; top < this.height; top += size) {
      for (let left = startX; left < this.width; left += size) {
        /* a border of bright stone around the iron */
        const inset = BORDER * size;
        this.stone((context) => context.rect(left + 1, top + 1, size - 2, size - 2), [36, 7, 32]);
        this.stone((context) => context.rect(left + inset, top + inset, size - inset * 2, size - inset * 2), color);
        /* the engraved lines have a bright edge at one side */
        const lines = [
          { context: this.color, shift: 0.0028, style: "rgba(176, 160, 124, 0.34)", width: 0.0045 },
          { context: this.color, shift: 0, style: "rgba(6, 6, 4, 0.72)", width: 0.0052 },
          { context: this.bump, shift: 0, style: "#303030", width: 0.006 },
        ];
        for (const { context, shift, style, width } of lines) {
          context.save();
          context.translate(left + shift * size, top + shift * size);
          context.strokeStyle = style;
          for (const [trace, strength] of [[traceFrame, 1.5], [traceLeaves, 1]] as const) {
            trace(context, size);
            context.lineWidth = Math.max(1, width * size * strength);
            context.stroke();
          }
          for (const { x, y, radius } of holes) {
            context.fillStyle = shift > 0 ? style : "#040403";
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fill();
          }
          context.restore();
        }
      }
    }
  }

  private paintLattice(size: number, gap: number, color: Pattern["color"]): void {
    const [hue, saturation, lightness] = color;
    const bright: Pattern["color"] = [hue - 4, saturation * 0.85, lightness * 2.1];
    const band = size * 0.22;
    const [middleX, middleY] = [this.width / 2, this.height / 2];
    const count = Math.ceil(Math.hypot(this.width, this.height) / size / 2) + 1;
    /** From two corners in the turned grid */
    const block = (left: number, top: number, right: number, bottom: number, tint: Pattern["color"]) =>
      this.stone((context) => {
        for (const [x, y] of [[left + gap, top + gap], [right - gap, top + gap], [right - gap, bottom - gap], [left + gap, bottom - gap]]) context.lineTo(middleX + (x - y) * Math.SQRT1_2, middleY + (x + y) * Math.SQRT1_2);
      }, tint);
    for (let row = -count; row <= count; row++) {
      for (let column = -count; column <= count; column++) {
        const [x, y] = [column * size - size / 2, row * size - size / 2];
        const [near, far] = [band / 2, size - band / 2];
        block(x - near, y - near, x + near, y + near, bright);
        /* the bands consist of two stones each, and the fields of a few with different sizes */
        const cut = near + (far - near) * (0.35 + this.random() * 0.3);
        block(x + near, y - near, x + cut, y + near, bright);
        block(x + cut, y - near, x + far, y + near, bright);
        block(x - near, y + near, x + near, y + cut, bright);
        block(x - near, y + cut, x + near, y + far, bright);
        const [splitX, splitY] = [near + (far - near) * (0.3 + this.random() * 0.4), near + (far - near) * (0.3 + this.random() * 0.4)];
        block(x + near, y + near, x + splitX, y + splitY, color);
        block(x + splitX, y + near, x + far, y + splitY, color);
        if (this.random() < 0.5) block(x + near, y + splitY, x + far, y + far, color);
        else {
          block(x + near, y + splitY, x + splitX, y + far, color);
          block(x + splitX, y + splitY, x + far, y + far, color);
        }
      }
    }
  }

  private paintHexagons(size: number, gap: number, color: Pattern["color"]): void {
    const radius = size / 2;
    for (let row = 0; row * radius * 1.5 < this.height + size; row++) {
      for (let column = 0; column * radius * 1.732 < this.width + size; column++) {
        const x = (column + (row % 2) / 2) * radius * 1.732;
        const y = row * radius * 1.5;
        this.stone((context) => {
          for (let corner = 0; corner < 6; corner++) {
            const angle = (corner / 6) * Math.PI * 2 + Math.PI / 6;
            context.lineTo(x + Math.cos(angle) * (radius - gap), y + Math.sin(angle) * (radius - gap));
          }
        }, color);
      }
    }
  }

  private paintGround(size: number, color: Pattern["color"]): void {
    const [hue, saturation, lightness] = color;
    this.color.fillStyle = `hsl(${hue} ${saturation}% ${lightness}%)`;
    this.color.fillRect(0, 0, this.width, this.height);
    this.bump.fillStyle = "#909090";
    this.bump.fillRect(0, 0, this.width, this.height);
    this.color.globalAlpha = 0.14;
    this.bump.globalAlpha = 0.18;
    const count = Math.min(2600, Math.round((this.width * this.height) / (size * size * 0.5)));
    for (let index = 0; index < count; index++) {
      const [x, y, radius] = [this.random() * this.width, this.random() * this.height, size * (0.3 + this.random())];
      const [stretch, angle] = [0.5 + this.random() * 0.5, this.random() * Math.PI];
      this.stone((context) => context.ellipse(x, y, radius, radius * stretch, angle, 0, Math.PI * 2), color);
    }
    this.color.globalAlpha = 1;
    this.bump.globalAlpha = 1;
  }

  /** Spots in different sizes, so that not all stones look new */
  private addDirt(): void {
    const strength = this.look.dirt ?? (this.look.paving === "ground" ? 0.6 : 1);
    for (const [size, opacity] of [[900, 0.42 * strength], [260, 0.32 * strength]]) {
      const pattern = this.color.createPattern(getNoise(), "repeat")!;
      const zoom = size / NOISE_SIZE;
      pattern.setTransform(new DOMMatrix().rotate(size % 90).scale(zoom, zoom));
      this.color.globalCompositeOperation = "overlay";
      this.color.globalAlpha = opacity;
      this.color.fillStyle = pattern;
      this.color.fillRect(0, 0, this.width, this.height);
    }
    this.color.globalCompositeOperation = "source-over";
    this.color.globalAlpha = 1;
  }

  private addLayers(layers: Patches[]): void {
    const unit = this.scale / METERS;
    const carver = new Carver({ color: this.color, bump: this.bump, random: this.random, x: this.width / 2, y: this.height / 2, unit, radius: Math.max(this.width, this.height) / 2 / unit });
    for (const layer of layers) carver.patches(layer);
    carver.finish();
  }

  private addMoss(color: string): void {
    const size = 512;
    const context = new OffscreenCanvas(size, size).getContext("2d")!;
    const pixels = context.createImageData(size, size);
    const noise = createCloudNoise(19, 5, 6);
    const { data } = pixels;
    for (let index = 0; index < size * size; index++) {
      const density = Math.min(1, Math.max(0, (noise((index % size) / size, Math.floor(index / size) / size) - 0.5) * 7));
      data.set([150 + density * 105, 150 + density * 105, 150 + density * 105, density * 215], index * 4);
    }
    context.putImageData(pixels, 0, 0);
    context.globalCompositeOperation = "multiply";
    context.fillStyle = color;
    context.fillRect(0, 0, size, size);
    /* multiplying also fills the empty places */
    const shape = new OffscreenCanvas(size, size);
    shape.getContext("2d")!.putImageData(pixels, 0, 0);
    context.globalCompositeOperation = "destination-in";
    context.drawImage(shape, 0, 0);
    this.color.imageSmoothingEnabled = true;
    this.color.drawImage(context.canvas, 0, 0, this.width, this.height);
  }

  /** Bundles of parallel lines, most of them along two directions */
  private addScratches(color: string): void {
    const reach = Math.max(this.width, this.height);
    this.color.lineCap = "round";
    for (let bundle = 0; bundle < 230; bundle++) {
      const angle = (this.random() < 0.6 ? 0.55 : -0.85) + (this.random() - 0.5) * (this.random() < 0.2 ? 3 : 0.35);
      const [x, y, length] = [this.random() * this.width, this.random() * this.height, reach * (0.03 + this.random() ** 2 * 0.24)];
      const [lines, gap] = [2 + Math.floor(this.random() * 11), (3 + this.random() * 8) * this.scale];
      for (let line = 0; line < lines; line++) {
        const [start, end, side] = [(this.random() - 0.7) * length, (0.3 + this.random() * 0.7) * length, (line - lines / 2) * gap * (0.7 + this.random() * 0.6)];
        const isDark = this.random() < 0.28;
        this.color.strokeStyle = isDark ? "#0c0f10" : color;
        this.color.globalAlpha = (0.05 + this.random() ** 2 * 0.3) * (isDark ? 1.3 : 1);
        this.color.lineWidth = Math.max(0.8, (0.8 + this.random() ** 3 * 9) * this.scale);
        this.color.beginPath();
        this.color.moveTo(x + Math.cos(angle) * start - Math.sin(angle) * side, y + Math.sin(angle) * start + Math.cos(angle) * side);
        this.color.lineTo(x + Math.cos(angle) * end - Math.sin(angle) * side, y + Math.sin(angle) * end + Math.cos(angle) * side);
        this.color.stroke();
      }
    }
    this.color.globalAlpha = 1;
  }

  /** Around the middle of the floor, and around a few other places in smaller circles */
  private addSwirls(color: string): void {
    const size = Math.min(this.width, this.height) / 2;
    const centers = [[0, 0, 1], ...Array.from({ length: 6 }, (_, index) => {
      const [angle, distance] = [((index + this.random() * 0.6) / 6) * Math.PI * 2, 0.45 + this.random() * 0.3];
      return [Math.cos(angle) * distance, Math.sin(angle) * distance, 0.2 + this.random() * 0.16];
    })];
    this.color.strokeStyle = color;
    this.color.lineCap = "round";
    for (const [x, y, reach] of centers) {
      for (let line = 0; line < 260 * Math.sqrt(reach); line++) {
        const [start, length] = [this.random() * Math.PI * 2, 0.5 + this.random() * 2.2];
        const radius = (0.05 + this.random() * 0.95) * reach * size;
        this.color.globalAlpha = 0.08 + this.random() ** 2 * 0.5;
        this.color.lineWidth = Math.max(1, (0.8 + this.random() ** 2 * 11) * this.scale);
        this.color.beginPath();
        /* they get wider, like the arms of a spiral */
        for (let step = 0; step <= 24; step++) {
          const [angle, own] = [start + (step / 24) * length, radius * (1 + (step / 24) * 0.12)];
          this.color.lineTo(this.width / 2 + x * size + Math.cos(angle) * own, this.height / 2 + y * size + Math.sin(angle) * own);
        }
        this.color.stroke();
      }
    }
    this.color.globalAlpha = 1;
  }

  /** Rounded leaves of two lines each, from the middle to the edge and all bent to the same side */
  private addWhorl(color: string): void {
    const reach = (Math.min(this.width, this.height) / 2) * 0.94;
    const step = (Math.PI * 2) / LEAVES;
    const line = (start: number, bend: number, width: number, length: number, strength: number) => {
      const side = (sign: number) => Array.from({ length: 33 }, (_, index): [number, number] => {
        /* more points at the round end */
        const part = 0.03 + 0.97 * (1 - (1 - index / 32) ** 1.8);
        const [angle, radius] = [start + bend * part ** 1.4 + sign * width * Math.sqrt(1 - part ** 7), part * length * reach];
        return [this.width / 2 + Math.cos(angle) * radius, this.height / 2 + Math.sin(angle) * radius];
      });
      const points = [...side(-1), ...side(1).reverse()];
      for (const [context, paint, opacity] of [[this.color, color, 1], [this.bump, "#fff", 0.7]] as const) {
        context.strokeStyle = paint;
        context.lineJoin = "round";
        /* soft at its sides */
        for (const [thickness, own] of [[50, 0.12], [32, 0.22], [18, 0.32], [8, 0.2]]) {
          context.globalAlpha = own * strength * opacity;
          context.lineWidth = thickness * this.scale;
          context.beginPath();
          for (const point of points) context.lineTo(...point);
          context.stroke();
        }
        context.globalAlpha = 1;
      }
    };
    for (let leaf = 0; leaf < LEAVES; leaf++) {
      const [start, bend, length] = [(leaf + this.random() * 0.25) * step, 0.8 + this.random() * 0.12, 0.84 + this.random() * 0.16];
      line(start, bend, step * (0.36 + this.random() * 0.08), length, 0.75 + this.random() * 0.25);
      /* a second one close to it, and smaller ones inside */
      line(start, bend, step * (0.28 + this.random() * 0.05), length * 0.975, 0.4 + this.random() * 0.3);
      line(start, bend, step * (0.13 + this.random() * 0.06), length * (0.62 + this.random() * 0.22), 0.4 + this.random() * 0.35);
    }
  }

  /** The most frequent color of the blueprint is its ground. Everything else is a marking. */
  private addMarkings(image: CanvasImageSource, strength: number): void {
    const [width, height] = [this.width >> 1, this.height >> 1];
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);
    const { data } = pixels;
    const counts = new Map<number, number>();
    for (let index = 0; index < data.length; index += 16) {
      if (data[index + 3] < 250) continue;
      const key = ((data[index] >> 3) << 10) | ((data[index + 1] >> 3) << 5) | (data[index + 2] >> 3);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const [ground = 0] = [...counts].sort((a, b) => b[1] - a[1]).map(([key]) => key);
    const color = [((ground >> 10) & 31) * 8 + 4, ((ground >> 5) & 31) * 8 + 4, (ground & 31) * 8 + 4];
    /* on dark ground everything else would be much too bright */
    const base = Math.max(...color) < DARK_GROUND ? [150, 150, 150] : color;
    for (let index = 0; index < data.length; index += 4) {
      for (let channel = 0; channel < 3; channel++) {
        const ratio = data[index + channel] / base[channel];
        data[index + channel] = 128 * Math.min(1.45, Math.max(0.3, 1 + (ratio - 1) * strength));
      }
    }
    context.putImageData(pixels, 0, 0);
    /* this keeps the stones where the marking is gray, and is darker or lighter elsewhere */
    this.color.globalCompositeOperation = "hard-light";
    this.color.drawImage(context.canvas, 0, 0, this.width, this.height);
    this.color.globalCompositeOperation = "source-over";
  }

  /** Their edges are ragged, as nobody drew them. */
  private addStains(image: CanvasImageSource, stains: Stain[]): void {
    const shrink = Math.max(this.width, this.height) / STAIN_SIZE;
    const [width, height] = [Math.round(this.width / shrink), Math.round(this.height / shrink)];
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, width, height);
    /* along the edge a color that no blueprint has stands for each distance, the widest one at first */
    const edges = stains.map(({ on }, index) => ({ on, marker: `rgb(255 0 ${200 - index * 20})` })).filter(({ on }) => typeof on === "number").sort((a, b) => Number(b.on) - Number(a.on));
    context.scale(1 / shrink, 1 / shrink);
    for (const { on, marker } of edges) {
      this.traceOutlines(context);
      context.strokeStyle = marker;
      context.lineWidth = Number(on) * 2 * this.scale;
      context.stroke();
    }
    context.resetTransform();
    const { data } = context.getImageData(0, 0, width, height);
    const colorAt = (x: number, y: number) => {
      const start = (Math.min(height - 1, Math.max(0, Math.round(y))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))) * 4;
      return [data[start], data[start + 1], data[start + 2]];
    };
    const partsOf = (color: string) => [16, 8, 0].map((shift) => (new Color(color).getHex() >> shift) & 255);
    const known = stains.map(({ on, color, strength = 0.85 }, index) => ({ on: typeof on === "number" ? [255, 0, 200 - index * 20] : partsOf(on), color: partsOf(color), strength }));
    const ragged = [createCloudNoise(23, 9, 5), createCloudNoise(29, 9, 5)];
    const pixels = context.createImageData(width, height);
    const reach = RAGGED / (this.blueprint.rect[2] - this.blueprint.rect[0]) * width;
    for (let index = 0; index < width * height; index++) {
      const [column, row] = [index % width, Math.floor(index / width)];
      const bends = ragged.map((noise) => noise(column / width, row / width) - 0.5);
      const color = colorAt(column + bends[0] * reach * 2, row + bends[1] * reach * 2);
      const stain = known.find(({ on }) => Math.hypot(on[0] - color[0], on[1] - color[1], on[2] - color[2]) < SAME_COLOR);
      if (stain) pixels.data.set([...stain.color, 255 * Math.min(1, stain.strength * (0.8 + (bends[0] + bends[1]) * 1.2))], index * 4);
    }
    context.putImageData(pixels, 0, 0);
    this.color.imageSmoothingQuality = "high";
    this.color.drawImage(context.canvas, 0, 0, this.width, this.height);
  }

  private cutOut(context: Context): void {
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = "#fff";
    this.traceOutlines(context);
    context.fill("evenodd");
    context.globalCompositeOperation = "source-over";
  }

  private traceOutlines(context: Context): void {
    context.beginPath();
    for (const outline of this.blueprint.outlines) {
      outline.forEach(([x, y], index) => context[index === 0 ? "moveTo" : "lineTo"](...this.toPixel(x, y)));
      context.closePath();
    }
  }

  private paintCracks(color: string): Context {
    const context = this.createCanvas();
    context.fillStyle = "#000";
    context.fillRect(0, 0, this.width, this.height);
    context.strokeStyle = color;
    context.lineCap = "round";
    context.shadowColor = color;
    for (let index = 0; index < 46; index++) {
      let [x, y, angle] = [this.random() * this.width, this.random() * this.height, this.random() * Math.PI * 2];
      const length = 12 + this.random() * 26;
      for (let step = 0; step < length; step++) {
        const [nextX, nextY] = [x + Math.cos(angle) * 14, y + Math.sin(angle) * 14];
        context.lineWidth = (1 - step / length) * 5 + 0.6;
        context.shadowBlur = 16;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(nextX, nextY);
        context.stroke();
        [x, y] = [nextX, nextY];
        angle += (this.random() - 0.5) * 1.5;
      }
    }
    this.cutOut(context);
    return context;
  }
}

export function paintFloor(blueprint: Blueprint, look: FloorLook): FloorTextures {
  return new FloorPainter(blueprint, look).paint();
}
