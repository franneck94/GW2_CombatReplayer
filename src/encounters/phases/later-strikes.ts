/* Phases of the bosses of End of Dragons, Secrets of the Obscure and Visions of Eternity */
import { phasesFrom } from "../../replay/build/phases.ts";
import type { Phase } from "../../replay/model.ts";
import { timesWith } from "../tools.ts";
import { untargetableGaps } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

/** Dagda has this while the Tormented are there. */
const TORMENTED = 70516;

const cosmicObservatory: PhaseRule = ({ replay }, boss) => {
  const groups = timesWith(boss, TORMENTED);
  const starts = [{ name: "Phase 1", start: Math.max(0, boss.start) }, ...groups.flatMap(({ start, end }, index) => [{ name: `Tormented ${index + 1}`, start }, { name: `Phase ${index + 2}`, start: end }])];
  return phasesFrom(starts, replay.end);
};

const WEAPONS = ["Staff", "Spear", "Sword", "Final Form"];

/** Vloxx changes his weapon at 70, 40 and 10 %. Each time he cannot be targeted for a moment, and casts his Visions of Eternity. */
const nexusOfEternity: PhaseRule = ({ replay }, boss) => {
  const splits = untargetableGaps(boss)
    .filter((gap) => gap.end < replay.end)
    .slice(0, WEAPONS.length - 1)
    .map(({ start }) => ({ start, end: boss.casts.find((cast) => cast.start > start)?.end ?? start }));
  const phases: Phase[] = [];
  let from = Math.max(0, boss.start);
  splits.forEach((split, index) => {
    phases.push({ name: `${WEAPONS[index]} Phase`, start: from, end: split.start }, { name: `Split ${index + 1}`, ...split });
    from = split.end;
  });
  phases.push({ name: `${WEAPONS[splits.length]} Phase`, start: from, end: replay.end });
  return phases;
};

export const laterStrikes: PhaseRules = {
  CosmicObservatory: cosmicObservatory,
  NexusOfEternity: nexusOfEternity,
};
