/* Phases of the bosses of The Key of Ahdashim and Mount Balrior */
import { healthPhases } from "../../replay/build/phases.ts";
import { timesWith } from "../tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const DETERMINED = 895;

/** In the challenge modes Ura gets invulnerable at 1% and heals, and then the fight goes on. */
const ura: PhaseRule = ({ replay }, boss) => {
  const [healing] = timesWith(boss, DETERMINED);
  const phases = healthPhases(boss, [70, 40], healing?.start ?? replay.end, { lowest: healing ? 1 : 0 });
  if (healing && healing.end < replay.end) phases.push({ name: "Healed", start: healing.end, end: replay.end });
  return phases;
};

export const raids78: PhaseRules = {
  UraTheSteamshrieker: ura,
};
