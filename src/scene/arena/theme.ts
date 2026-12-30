import type { GroundRows } from "./ground-rows.ts";
import type { PlatformLook } from "./platform.ts";
import type { Prop } from "./props.ts";
import type { Scenery } from "./scenery.ts";

/** What an arena looks like */
export interface Theme {
  platform: PlatformLook;
  /** From the top to the ground */
  sky: [top: number, horizon: number, bottom: number];
  /** Otherwise they are a bit brighter than the horizon. */
  clouds?: number;
  /** How much of the sky they cover, from 0 to 1. Half of it without it */
  cloudiness?: number;
  /** Land at the horizon, up to three layers from near to far. A height of 1 would be as high as it is far away. It has peaks, or is flat on top. */
  far?: { color: number; height: number; isFlat?: boolean }[];
  hasStars?: boolean;
  /** Thin lines of light all over the sky, like cracks in it */
  filaments?: number;
  /** The distances are in meters. */
  fog: { color: number; near: number; far: number };
  sun: { color: number; intensity: number; direction: [number, number, number] };
  ambient: { sky: number; ground: number; intensity: number };
  /** Pale light that falls on everything from all sides. Less of it makes a night dark, 0.28 without it. */
  glimmer?: number;
  /** What is around and below the platform, and how much lower in inches. A whirl is water that flows around it. A ground can rise further away, in meters, or things stand on measured ground above it, and something else can cover parts of it. In a closed hall it only reaches so many meters. The glint is how strongly the sun shines on water, 0.5 without it. */
  below: { kind: "water" | "whirl" | "ground" | "clouds" | "void" | "lava" | "nothing"; color: number; depth: number; reach?: number; glint?: number; rise?: number; ground?: GroundRows; patches?: { color: number; amount: number; size?: number } };
  props: Prop[];
  scenery?: Scenery[];
  particles: { color: number; size: number; rise: number } | undefined;
}

export const stone = (hue: number, saturation: number, lightness: number, extra: Partial<PlatformLook["floor"]> = {}): PlatformLook["floor"] => ({
  paving: "slabs", color: [hue, saturation, lightness], joint: "#1b1a18", stone: 110, markings: 0.8, ...extra,
});

/** The middle of a floor, from the corners of its edge */
export const middleOf = (edge: [number, number][]): [number, number] => [0, 1].map((axis) => (Math.min(...edge.map((place) => place[axis])) + Math.max(...edge.map((place) => place[axis]))) / 2) as [number, number];

/** Where something runs along a line on a floor: 1 on the line and 0 so many inches beside it. The places and the middle of the floor are inches to the east and south of the same place. */
export const along = ([floorX, floorY]: [number, number], line: [east: number, south: number][], reach: number) => (x: number, y: number): number => {
  const [east, south] = [x / 0.0254 + floorX, y / 0.0254 + floorY];
  const away = Math.min(...line.slice(1).map(([toX, toY], index) => {
    const [fromX, fromY] = line[index];
    const [wide, deep] = [toX - fromX, toY - fromY];
    const part = Math.min(1, Math.max(0, ((east - fromX) * wide + (south - fromY) * deep) / (wide ** 2 + deep ** 2)));
    return Math.hypot(east - fromX - wide * part, south - fromY - deep * part);
  }));
  return Math.min(1, Math.max(0, (1 - away / reach) * 2.2));
};

/** Where something lies on a floor: 1 in the middle of these places and 0 outside. The places are [east, south, reach] in inches from a middle that is somewhere else than that of the floor. */
export const spots = ([middleX, middleY]: [number, number], [floorX, floorY]: [number, number], places: [east: number, south: number, reach: number][]) => (x: number, y: number): number => {
  const [east, south] = [x / 0.0254 + floorX - middleX, y / 0.0254 - floorY + middleY];
  return Math.max(0, ...places.map(([placeX, placeY, reach]) => Math.min(1, Math.max(0, (1 - Math.hypot(east - placeX, south - placeY) / reach) * 2.2))));
};
