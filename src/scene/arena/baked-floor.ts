/*
 * A picture of the floor of an arena from straight above, which the user can bake from their own game.
 * It is laid over the painted floor, see docs/GW2_TEXTURES_PLAN.md. Without it nothing changes.
 */
import type { Rect } from "./blueprint.ts";
import type { FloorTextures } from "./floor-texture.ts";

/** In inches. A platform that is further above or below the floor of the picture is not on it. */
const SAME_HEIGHT = 750;
/** Of the picture on the screen, on its longer side */
const MAX_SIZE = 4096;

export interface BakedMeta {
  /** What the picture shows, in the coordinates of the game. North is its top row. */
  rect: Rect;
  /** The height of the floor in the game, which gets smaller higher up */
  z: number;
}

export interface BakedFloor extends BakedMeta {
  image: ImageBitmap;
}

/** Of meta.json. Other entries in it do not matter here. */
export function readMeta(data: unknown): BakedMeta | undefined {
  const { rect, z } = (data ?? {}) as { rect?: unknown; z?: unknown };
  if (!Array.isArray(rect) || rect.length !== 4 || !rect.every((value) => Number.isFinite(value)) || !Number.isFinite(z)) return undefined;
  const [minX, minY, maxX, maxY] = rect as Rect;
  return minX < maxX && minY < maxY ? { rect: [minX, minY, maxX, maxY], z: z as number } : undefined;
}

/** Without a picture, or if something of it is broken, the answer is undefined. */
export async function loadBakedFloor(
  key: string | undefined,
  load: (address: string) => Promise<Response> = (address) => fetch(address),
  decode: (picture: Blob) => Promise<ImageBitmap> = (picture) => createImageBitmap(picture),
): Promise<BakedFloor | undefined> {
  if (!key) return undefined;
  const read = async (file: string) => {
    const response = await load(`api/arenas/${key}/${file}`);
    return response.status === 200 ? response : undefined;
  };
  try {
    const meta = readMeta(await (await read("meta.json"))?.json());
    const picture = meta && (await read("floor.png"));
    return picture && { ...meta, image: await decode(await picture.blob()) };
  } catch {
    return undefined;
  }
}

/** Whether the picture shows a part of this platform */
export function isOnFloor({ rect, z }: BakedMeta, [minX, minY, maxX, maxY]: Rect, level: number): boolean {
  return Math.abs(level - z) < SAME_HEIGHT && rect[0] < maxX && rect[2] > minX && rect[1] < maxY && rect[3] > minY;
}

/**
 * Where a picture of one part of the game is on a canvas that shows another one, both with north at the top.
 * The answer is left, top, width and height in pixels of the canvas.
 */
export function placeOnCanvas(picture: Rect, shown: Rect, width: number, height: number): [x: number, y: number, width: number, height: number] {
  const [scaleX, scaleY] = [width / (shown[2] - shown[0]), height / (shown[3] - shown[1])];
  return [(picture[0] - shown[0]) * scaleX, (shown[3] - picture[3]) * scaleY, (picture[2] - picture[0]) * scaleX, (picture[3] - picture[1]) * scaleY];
}

type Context = OffscreenCanvasRenderingContext2D;

/** Gives the parts of the canvas that the picture covers one color. */
function cover(canvas: OffscreenCanvas, { image, rect }: BakedFloor, shown: Rect, color: string): void {
  const mask = new OffscreenCanvas(canvas.width, canvas.height).getContext("2d")!;
  mask.drawImage(image, ...placeOnCanvas(rect, shown, canvas.width, canvas.height));
  mask.globalCompositeOperation = "source-in";
  mask.fillStyle = color;
  mask.fillRect(0, 0, canvas.width, canvas.height);
  (canvas.getContext("2d") as Context).drawImage(mask.canvas, 0, 0);
}

/**
 * Changes the painted textures of a platform. The picture only replaces what was painted, so the outline and holes stay,
 * and so does the painted floor where the picture is transparent. There it has no stones or cracks of the painted one.
 */
export function layOnFloor(textures: FloorTextures, baked: BakedFloor, shown: Rect): void {
  const painted = textures.color.image as OffscreenCanvas;
  const [across, up] = [shown[2] - shown[0], shown[3] - shown[1]];
  /* as sharp as the picture, but never less than the painted floor */
  const density = baked.image.width / (baked.rect[2] - baked.rect[0]);
  const scale = Math.max(painted.width / across, Math.min(density, MAX_SIZE / Math.max(across, up)));
  const color = new OffscreenCanvas(Math.round(across * scale), Math.round(up * scale)).getContext("2d")!;
  color.imageSmoothingQuality = "high";
  color.drawImage(painted, 0, 0, color.canvas.width, color.canvas.height);
  color.globalCompositeOperation = "source-atop";
  color.drawImage(baked.image, ...placeOnCanvas(baked.rect, shown, color.canvas.width, color.canvas.height));
  textures.color.image = color.canvas;
  cover(textures.bump.image as OffscreenCanvas, baked, shown, "#808080");
  if (textures.glow) cover(textures.glow.image as OffscreenCanvas, baked, shown, "#000000");
}
