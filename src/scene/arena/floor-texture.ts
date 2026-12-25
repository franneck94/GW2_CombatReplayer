/* Paints the ground: paved with stones, with the markings of the blueprint on top, and cut to its outline. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import type { Blueprint } from "./blueprint.ts";
import { createCloudNoise, createRandom } from "./random.ts";

const CANVAS_SIZE = 2048;
const NOISE_SIZE = 256;
const DARK_GROUND = 110;

export type Paving = "rings" | "slabs" | "tiles" | "planks" | "hexagons" | "ground";

export interface FloorLook {
  paving: Paving;
  /** Of the stones, as hue, saturation and lightness */
  color: [number, number, number];
  /** Of the gaps between them */
  joint: string;
  /** The size of a stone in inches */
  stone: number;
  /** How strong the blueprint is, from 0 to 1 */
  markings: number;
  /** Cracks that shine in this color */
  glow?: string;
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
  private readonly color: Context;
  private readonly bump: Context;
  private readonly random = createRandom(11);

  constructor(
    private readonly blueprint: Blueprint,
    private readonly look: FloorLook,
  ) {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    this.scale = CANVAS_SIZE / Math.max(maxX - minX, maxY - minY);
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
    const { joint, glow, markings } = this.look;
    for (const [context, style] of [[this.color, joint], [this.bump, "#383838"]] as const) {
      context.fillStyle = style;
      context.fillRect(0, 0, this.width, this.height);
    }
    this.paintStones();
    this.addDirt();
    if (this.blueprint.image && markings > 0) this.addMarkings(this.blueprint.image, markings);
    this.cutOut(this.color);
    const texture = (context: Context) => {
      const result = new CanvasTexture(context.canvas);
      result.anisotropy = 8;
      return result;
    };
    const color = texture(this.color);
    color.colorSpace = SRGBColorSpace;
    let glowTexture: Texture | undefined;
    if (glow) {
      glowTexture = texture(this.paintCracks(glow));
      glowTexture.colorSpace = SRGBColorSpace;
    }
    return { color, bump: texture(this.bump), glow: glowTexture };
  }

  private stone(path: Path): void {
    const [hue, saturation, lightness] = this.look.color;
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

  private paintStones(): void {
    const size = this.look.stone * this.scale;
    const gap = Math.max(1.2, size * 0.022);
    switch (this.look.paving) {
      case "rings":
        this.paintRings(size, gap);
        break;
      case "hexagons":
        this.paintHexagons(size, gap);
        break;
      case "ground":
        this.paintGround(size);
        break;
      default:
        this.paintRows(size, gap);
    }
  }

  private paintRings(size: number, gap: number): void {
    const { circle, rect } = this.blueprint;
    const [x, y] = this.toPixel(circle?.x ?? (rect[0] + rect[2]) / 2, circle?.y ?? (rect[1] + rect[3]) / 2);
    const end = circle ? circle.radius * this.scale : Math.hypot(this.width, this.height) / 2;
    this.stone((context) => context.arc(x, y, size * 0.7, 0, Math.PI * 2));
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
        });
      }
      inner = outer;
    }
  }

  private paintRows(size: number, gap: number): void {
    const { paving } = this.look;
    const rowHeight = paving === "planks" ? size * 0.35 : size;
    const lengthOf = () => (paving === "tiles" ? size : paving === "planks" ? size * (3 + this.random() * 3) : size * (0.8 + this.random() * 1.1));
    for (let y = -gap; y < this.height; y += rowHeight) {
      for (let x = paving === "tiles" ? 0 : -this.random() * size * 2; x < this.width; ) {
        const length = lengthOf();
        const left = x;
        this.stone((context) => context.roundRect(left + gap, y + gap, length - gap * 2, rowHeight - gap * 2, gap * 1.5));
        x += length;
      }
    }
  }

  private paintHexagons(size: number, gap: number): void {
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
        });
      }
    }
  }

  private paintGround(size: number): void {
    const [hue, saturation, lightness] = this.look.color;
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
      this.stone((context) => context.ellipse(x, y, radius, radius * stretch, angle, 0, Math.PI * 2));
    }
    this.color.globalAlpha = 1;
    this.bump.globalAlpha = 1;
  }

  /** Spots in different sizes, so that not all stones look new */
  private addDirt(): void {
    const strength = this.look.paving === "ground" ? 0.6 : 1;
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

  /** The most frequent color of the blueprint is its ground. Everything else is a marking. */
  private addMarkings(image: HTMLImageElement, strength: number): void {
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

  private cutOut(context: Context): void {
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = "#fff";
    context.beginPath();
    for (const outline of this.blueprint.outlines) {
      outline.forEach(([x, y], index) => context[index === 0 ? "moveTo" : "lineTo"](...this.toPixel(x, y)));
      context.closePath();
    }
    context.fill("evenodd");
    context.globalCompositeOperation = "source-over";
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
