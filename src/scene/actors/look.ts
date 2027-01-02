import type { Palette, Part, PALETTES } from "../figure/armor.ts";
import type { Skin } from "../figure/anatomy.ts";
import type { FigureModel, UpperAnimation } from "../figure/figure.ts";
import type { Body } from "./body.ts";
import type { CreatureColors } from "./creature.ts";

/** Own clothes for somebody with two arms and two legs */
export interface Costume {
  parts: Part[];
  colors: Palette;
  /** Makes some bones and everything on them larger or smaller. */
  proportions?: Record<string, number>;
  /** How much thinner than the mannequin its body and limbs are, in meters at the scale 1 */
  slim?: number;
  /** How far the legs stay together, from 0 to 1. Without it they stand wide apart, which does not fit under a long narrow coat. */
  upright?: number;
  /** How wide and deep everything is compared to the mannequin, which has broad shoulders and strong limbs. The height stays. */
  narrow?: number;
  /** The bones whose part of the mannequin is left out, as the costume has a shape of its own there */
  without?: RegExp;
  /** How far the fingers are stretched, from 0 to 1. Without it the hands are fists. */
  openHands?: number;
  /** What it wears has its own colors in each corner: `cloth` is cloth and leather then, and `armor` is metal. */
  painted?: boolean;
  /** Colors for the parts of the body that belong to some bones, like gloves or tight sleeves. The first one that fits counts. */
  dyes?: [bones: RegExp, color: number][];
  /** A body and clothes of its own instead of the mannequin, which bend smoothly with all bones. See src/scene/figure/anatomy.ts */
  skins?: Skin[];
  /** It hangs this high in the air and has no legs, in meters at the scale 1. Below 0, it sticks in the ground that deep. */
  floats?: number;
  /** Light along the outline of everything, for spirits */
  aura?: { color: number; shine: number };
}

export type Kind = "beast" | "ghost" | "stone" | "orb" | "hands" | "tornado" | "none";

/** Where the hands are, the right one and the left one: each to the side, up and to the front from its shoulder, in lengths of the arm */
export type Hands = [right: [out: number, up: number, front: number], left: [out: number, up: number, front: number]];

/** One moment of a move, with seconds since the cast started, as a cast may end early. Between two of them the body goes from one to the other. */
export type Key = [at: number, pose: { hands?: Hands; lean?: number; shakes?: number }];

/** What the whole body does while it uses a skill, for attacks that are more than a swing. All of it happens between two parts of the cast. */
export interface Move {
  /** From 0 to 1, usually the whole cast */
  during?: [from: number, to: number];
  /** How often it turns around itself */
  turns?: number;
  /** Turns to one side before it hits and then to the other one, in radians */
  swings?: number;
  /** How high it rises in meters at the scale 1, until it comes down at the end */
  rises?: number;
  /** How far it bends to the front at the end, in radians */
  bends?: number;
  /** How deep it sinks into the ground in the middle of the cast, in meters at the scale 1, before it comes up again */
  sinks?: number;
  /** It trembles with its strength. */
  trembles?: boolean;
  /** Holds against a jet between these seconds since the cast started: leans into it and trembles. In seconds, as a cast may end early. */
  braces?: [from: number, to: number];
  /** What it holds during the skill, instead of its own weapons */
  weapon?: string;
  /** Own poses, for what no animation has. Before the first one and after the last one it stands as usual. */
  keys?: Key[];
  upper?: UpperAnimation;
}

export interface Look extends Partial<CreatureColors> {
  kind?: Kind;
  /** An own body that no other actor has */
  build?: (scale: number, model: FigureModel) => Body;
  /** For humanoids, one of those of the professions */
  outfit?: keyof typeof PALETTES;
  costume?: Costume;
  weapons?: [mainHand: string, offHand: string];
  /** For humanoids, by the ids of their skills */
  moves?: Record<number, Move>;
  /** Instead of the one from the hitbox. A human has the scale 1. */
  scale?: number;
  opacity?: number;
}

/** From the ids of the species */
export type LookTable = [ids: number[], look: Look][];

export const colors = (main: number, dark: number, glow: number): CreatureColors => ({ main, dark, glow });
