/* Reports only have places on the picture of the arena. This finds out where that is in the game. */
import { encounters } from "../data/index.ts";
import heightData from "../data/floor-heights.json" with { type: "json" };
import type { Report } from "./format.ts";

/** Written by scripts/update-floor-heights.ts. Uneven floors have a grid of heights, in rows from the south. */
interface FloorHeights {
  level: number;
  rect?: number[];
  cells?: number[];
}

const floorHeights = heightData as Record<string, FloorHeights | undefined>;
/** The picture can have changed since the report was made. */
const SCALE_TOLERANCE = 0.03;

function heightAt({ level, rect, cells }: FloorHeights, x: number, y: number): number {
  if (!rect || !cells) return level;
  const size = Math.sqrt(cells.length);
  const [minX, minY, maxX, maxY] = rect;
  const place = (value: number, from: number, to: number) => Math.max(0, Math.min(size - 1, ((value - from) / (to - from)) * size - 0.5));
  const [column, row] = [place(x, minX, maxX), place(y, minY, maxY)];
  const [left, bottom] = [Math.min(size - 2, Math.floor(column)), Math.min(size - 2, Math.floor(row))];
  const [u, v] = [column - left, row - bottom];
  const cell = (atColumn: number, atRow: number) => cells[atRow * size + atColumn];
  return (cell(left, bottom) * (1 - u) + cell(left + 1, bottom) * u) * (1 - v) + (cell(left, bottom + 1) * (1 - u) + cell(left + 1, bottom + 1) * u) * v;
}

/** Turns a place on the picture into one in the game, on the floor of the arena. */
export function placeOnMap({ triggerID, combatReplayMetaData }: Report): (x: number, y: number) => [number, number, number] {
  const { inchToPixel, sizes: [width, height] } = combatReplayMetaData!;
  const info = encounters[triggerID];
  const heights = floorHeights[info?.key ?? ""] ?? { level: 0 };
  const rect = info?.arena?.rect;
  const isKnown = rect && Math.abs(((rect[2] - rect[0]) * inchToPixel) / width - 1) < SCALE_TOLERANCE;
  /* without a known picture the arena is round, so it does not matter where it is */
  const [left, bottom, right, top] = isKnown ? rect : [0, 0, width / inchToPixel, height / inchToPixel];
  return (pixelX, pixelY) => {
    const x = left + (pixelX / width) * (right - left);
    const y = top - (pixelY / height) * (top - bottom);
    return [x, y, isKnown ? heightAt(heights, x, y) : 0];
  };
}
