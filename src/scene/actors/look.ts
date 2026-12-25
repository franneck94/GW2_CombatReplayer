import type { Palette, Part, PALETTES } from "../figure/armor.ts";
import type { FigureModel } from "../figure/figure.ts";
import type { Body } from "./body.ts";
import type { CreatureColors } from "./creature.ts";

/** Own clothes for somebody with two arms and two legs */
export interface Costume {
  parts: Part[];
  colors: Palette;
  /** Makes some bones and everything on them larger or smaller. */
  proportions?: Record<string, number>;
  /** It hangs this high in the air and has no legs, in meters at the scale 1. */
  floats?: number;
}

export type Kind = "golem" | "beast" | "ghost" | "stone" | "orb" | "hands" | "tornado" | "none";

export interface Look extends Partial<CreatureColors> {
  kind?: Kind;
  /** An own body that no other actor has */
  build?: (scale: number, model: FigureModel) => Body;
  /** For humanoids, one of those of the professions */
  outfit?: keyof typeof PALETTES;
  costume?: Costume;
  weapons?: [mainHand: string, offHand: string];
  /** Instead of the one from the hitbox. A human has the scale 1. */
  scale?: number;
  opacity?: number;
}

/** From the ids of the species */
export type LookTable = [ids: number[], look: Look][];

export const colors = (main: number, dark: number, glow: number): CreatureColors => ({ main, dark, glow });
