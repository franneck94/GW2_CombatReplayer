import { icebrood } from "./icebrood.ts";
import { laterStrikes } from "./later-strikes.ts";
import { raids12 } from "./raids-1-2.ts";
import { raids34 } from "./raids-3-4.ts";
import { raids56 } from "./raids-5-6.ts";
import { raids78 } from "./raids-7-8.ts";
import type { PhaseRules } from "./types.ts";

export const phaseRules: PhaseRules = { ...raids12, ...raids34, ...raids56, ...raids78, ...icebrood, ...laterStrikes };
