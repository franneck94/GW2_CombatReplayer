/* Phases of the bosses of Stronghold of the Faithful and Bastion of the Penitent */
import { phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Phase } from "../../replay/model.ts";
import { npcsOf } from "../casts.ts";
import { timesWith } from "../tools.ts";
import { isExtra } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const DETERMINED = 762;
/** Keep Construct has it while it cannot be fought, and Compromised once for each orb that hit it. */
const [XERAS_BOON, COMPROMISED] = [35025, 35096];
/** Shorter rests of a phase do not count. */
const MIN_LEFTOVER = 1000;

/**
 * The phases are the times in which Keep Construct can be fought. Inside of one it gets invulnerable for the orbs, and
 * then takes more damage for each of them.
 */
const keepConstruct: PhaseRule = ({ events, replay, actorOf }, boss) => {
  const mains = splitPhases(Math.max(0, boss.start), replay.end, timesWith(boss, XERAS_BOON), (index) => `Phase ${index + 1}`);
  const orbs = events.buffApplies.filter((apply) => apply.buff === COMPROMISED && actorOf(apply.target) === boss);
  const burns = timesWith(boss, COMPROMISED);
  const invulnerable = timesWith(boss, DETERMINED);
  const inside: Phase[] = [];
  burns.forEach((burn, index) => {
    const count = orbs.filter(({ time }) => time >= burn.start && time < burn.end).length;
    /* logs of today only have one of them for all orbs */
    inside.push({ name: count > 1 ? `Burn ${index + 1} (${count} orbs)` : `Burn ${index + 1}`, start: burn.start, end: Math.min(burn.end, replay.end) });
    const main = mains.find((phase) => phase.start <= burn.start && burn.start <= phase.end);
    const hasMore = burns[index + 1] === undefined || !main || burns[index + 1].start >= main.end;
    if (main && hasMore && main.end - burn.end > MIN_LEFTOVER) inside.push({ name: `Leftover ${index + 1}`, start: burn.end, end: main.end });
  });
  /* what comes before the first time that it gets invulnerable, in a phase or after a burn */
  const boundaries = [...mains.map((phase) => phase.start), ...burns.map((burn) => burn.end)];
  const before = invulnerable.map(({ start }) => ({ start: Math.max(0, ...boundaries.filter((time) => time <= start)), end: start }));
  before
    .filter((span, index) => span.end > span.start && span.start !== before[index - 1]?.start)
    .forEach((span, index) => inside.push({ name: `Pre-Burn ${index + 1}`, ...span }));
  return [...mains, ...isExtra(inside.sort((a, b) => a.start - b.start))];
};

const OTHER_XERA = 16286;
/** Shorter pre events are only the time until the log sees her. */
const MIN_PRE_EVENT = 3000;

/** Xera flies away at half of her health. The one who comes back is another agent of the game. */
const xera: PhaseRule = ({ replay }, boss) => {
  const start = Math.max(0, boss.start);
  const away = timesWith(boss, DETERMINED)[0]?.start;
  const back = npcsOf(replay, OTHER_XERA)[0]?.start;
  return phasesFrom(
    [
      { name: "Pre Event", start: start > MIN_PRE_EVENT ? 0 : undefined },
      { name: "Phase 1", start },
      { name: "Gliding", start: away },
      { name: "Phase 2", start: away === undefined ? undefined : back },
    ],
    replay.end,
  );
};

export const raids34: PhaseRules = {
  KeepConstruct: keepConstruct,
  Xera: xera,
};
