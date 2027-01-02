/* Phases of the bosses of Spirit Vale and Salvation Pass */
import { phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Phase } from "../../replay/model.ts";
import { npcsOf } from "../casts.ts";
import { shroomSpawns } from "../salvation-pass.ts";
import { timesWith } from "../tools.ts";
import { defianceBars, goneAt } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

/** Gorseval has it while its souls are there. */
const PROTECTIVE_SHADOW = 31877;
const INVULNERABILITY = 757;

const gorseval: PhaseRule = ({ replay }, boss) => [
  ...splitPhases(Math.max(0, boss.start), replay.end, timesWith(boss, PROTECTIVE_SHADOW), (index) => `Phase ${index + 1}`, (index) => `Split ${index + 1}`),
  ...defianceBars(boss, replay.end),
];

/** One phase for each mushroom that turns somebody into a slubling */
const slothasor: PhaseRule = ({ events, replay }, boss) =>
  phasesFrom([Math.max(0, boss.start), ...shroomSpawns(events)].map((start, index) => ({ name: `Shroom ${index + 1}`, start })), replay.end);

const LIEUTENANTS: Record<number, string> = { 15372: "Kernan", 15404: "Knuckles", 15430: "Karde" };
/** A lieutenant appears as Sabetha leaves. */
const ARRIVAL = 5000;

/** Sabetha is away while one of her lieutenants fights, so these splits have their names. */
const sabetha: PhaseRule = ({ replay }, boss) => {
  const away = timesWith(boss, INVULNERABILITY);
  const lieutenants = npcsOf(replay, ...Object.keys(LIEUTENANTS).map(Number));
  const nameOf = (index: number) => {
    const lieutenant = lieutenants.find(({ start }) => Math.abs(start - away[index].start) < ARRIVAL);
    return lieutenant ? LIEUTENANTS[lieutenant.speciesId] : `Split ${index + 1}`;
  };
  return splitPhases(Math.max(0, boss.start), replay.end, away, (index) => `Phase ${index + 1}`, nameOf);
};

const BANDITS = [[16088, "Berg"], [16137, "Zane"], [16125, "Narella"]] as const;

/** One phase for each bandit, from when it gets into the fight until it dies */
const banditTrio: PhaseRule = ({ events, replay, actorOf }) =>
  BANDITS.flatMap(([species, name]): Phase[] => {
    const [bandit] = npcsOf(replay, species);
    if (!bandit) return [];
    const agent = events.agents.agents.find((candidate) => actorOf(candidate) === bandit);
    const start = agent && events.histories.get(agent)?.combatEntries.at(-1);
    const end = Math.min(goneAt(bandit), replay.end);
    return start !== undefined && start < end ? [{ name, start, end }] : [];
  });

/** The buffs that come with each new weather, and the one of his change into an abomination */
const [HEAT_WAVE, DOWNPOUR, UNSTABLE] = [34458, 34568, 34548];
/** After the change he is still invulnerable for a moment. */
const CHANGING = 10_000;

const matthias: PhaseRule = ({ events, replay }, boss) => {
  const [heat, downpour, change] = [HEAT_WAVE, DOWNPOUR, UNSTABLE].map((buff) => events.buffApplies.find((apply) => apply.buff === buff)?.time);
  const changed = change === undefined ? undefined : timesWith(boss, INVULNERABILITY).find(({ end }) => end >= change && end <= change + CHANGING)?.end;
  const weathers = phasesFrom(
    [
      { name: "Ice Phase", start: Math.max(0, boss.start) },
      { name: "Fire Phase", start: heat },
      { name: "Storm Phase", start: downpour },
    ],
    change ?? replay.end,
  );
  return changed === undefined ? weathers : [...weathers, ...phasesFrom([{ name: "Abomination Phase", start: changed }], replay.end)];
};

export const raids12: PhaseRules = {
  Gorseval: gorseval,
  Slothasor: slothasor,
  Sabetha: sabetha,
  BanditTrio: banditTrio,
  Matthias: matthias,
};
