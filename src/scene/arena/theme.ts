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
  /** What is around and below the platform, and how much lower in inches. A whirl is water that flows around it. A ground can rise further away, in meters, and something else can cover parts of it. */
  below: { kind: "water" | "whirl" | "ground" | "clouds" | "void" | "lava"; color: number; depth: number; rise?: number; patches?: { color: number; amount: number; size?: number } };
  props: Prop[];
  scenery?: Scenery[];
  particles: { color: number; size: number; rise: number } | undefined;
}

export const stone = (hue: number, saturation: number, lightness: number, extra: Partial<PlatformLook["floor"]> = {}): PlatformLook["floor"] => ({
  paving: "slabs", color: [hue, saturation, lightness], joint: "#1b1a18", stone: 110, markings: 0.8, ...extra,
});
