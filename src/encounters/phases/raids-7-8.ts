/* Phases of the bosses of The Key of Ahdashim and Mount Balrior */
import { healthPhases, phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Actor, Phase } from "../../replay/model.ts";
import { positionAt, valueAt } from "../../replay/tracks.ts";
import { npcsOf } from "../casts.ts";
import { timesWith, type TimeSpan } from "../tools.ts";
import { castsBy, goneAt, isExtra, mergeSpans, timesWithAny, untargetableGaps } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const DETERMINED = 895;

/** In the challenge modes Ura gets invulnerable at 1% and heals, and then the fight goes on. */
const ura: PhaseRule = ({ replay }, boss) => {
  const [healing] = timesWith(boss, DETERMINED);
  const phases = healthPhases(boss, [70, 40], healing?.start ?? replay.end, { lowest: healing ? 1 : 0 });
  if (healing && healing.end < replay.end) phases.push({ name: "Healed", start: healing.end, end: replay.end });
  return phases;
};

const WALLOPING_WIND = 56094;

/** Sabir moves on with his Walloping Wind. The way to where he fights again belongs to no phase. */
const sabir: PhaseRule = ({ replay }, boss) => {
  const gaps = untargetableGaps(boss);
  const ways = castsBy(boss, WALLOPING_WIND).map(({ start }) => ({ start, end: gaps.find((gap) => gap.end > start)?.end ?? replay.end }));
  const starts = [Math.max(0, boss.start), ...ways.map((way) => way.end)];
  return starts.flatMap((start, index) => {
    const end = ways[index]?.start ?? replay.end;
    return end > start ? [{ name: `Phase ${index + 1}`, start, end }] : [];
  });
};

const PYLON = 21996;
/** The domes that he casts before each of his two magma drops, and later in between */
const REPERCUSSION = 56223;
/** He jumps to a pylon, eats it, and drops magma there. */
const EATING = [56606, 56616, 56446, 56329];
const BIG_MAGMA_DROP = 56329;
/** From the start of that cast until he is at the pylon */
const ARRIVAL = 3000;

/** By where it stands, seen from the middle between the three that he can eat */
function pylonName(pylons: Actor[], boss: Actor, time: number): string {
  const places = pylons.map(({ path }) => [path.points[0], path.points[1]]);
  const [x, y] = [0, 1].map((axis) => places.reduce((sum, place) => sum + place[axis], 0) / places.length);
  const at = { x: 0, y: 0, z: 0 };
  if (places.length < 3 || !positionAt(boss.path, time, at)) return "Pylon";
  if (at.y - y > Math.abs(at.x - x)) return "North Pylon";
  return at.x < x ? "SouthWest Pylon" : "SouthEast Pylon";
}

const qadimThePeerless: PhaseRule = ({ replay }, boss) => {
  const gaps = untargetableGaps(boss);
  const meals = castsBy(boss, BIG_MAGMA_DROP).map((drop) => {
    const first = castsBy(boss, ...EATING).find(({ start }) => start > drop.start - 8000)!;
    return { start: first.start, end: Math.max(drop.end, gaps.find((gap) => gap.start <= drop.start && gap.end > drop.start && gap.end < Infinity)?.end ?? 0), name: "", time: drop.start };
  });
  /* the log has one more of them far off, which is gone after a moment */
  const pylons = replay.actors.filter((actor) => actor.speciesId === PYLON && actor.end > (meals[0]?.time ?? 0));
  for (const meal of meals) meal.name = pylonName(pylons, boss, meal.time + ARRIVAL);
  const beforeMeals = meals[0]?.start ?? replay.end;
  const magma = castsBy(boss, REPERCUSSION)
    .filter(({ start }) => start < beforeMeals)
    .slice(0, 2)
    .map(({ start }, index) => ({ start, end: gaps.find((gap) => gap.end > start)?.end ?? replay.end, name: `Magma Drop ${index + 1}` }));
  const breaks: (TimeSpan & { name: string })[] = [...magma, ...meals];
  let number = 0;
  const starts = [{ name: `Phase ${++number}`, start: Math.max(0, boss.start) }, ...breaks.flatMap(({ name, start, end }) => [{ name, start }, { name: `Phase ${++number}`, start: end }])];
  return phasesFrom(starts, replay.end);
};

const CERUS_SMASHES = [71124, 70681];

/** Cerus cannot be targeted while his embodiments are there. In the last phase he starts to smash at 10 %. */
const cerus: PhaseRule = ({ replay }, boss) => {
  const splits = untargetableGaps(boss).filter((gap) => gap.end < replay.end);
  if (splits.length === 0) return undefined;
  let start = Math.max(0, boss.start);
  const phases: Phase[] = [];
  splits.forEach((split, index) => {
    phases.push({ name: `Phase ${index + 1}`, start, end: split.start }, { name: `Split ${index + 1}`, start: split.start, end: split.end });
    start = split.end;
  });
  phases.push({ name: `Phase ${splits.length + 1}`, start, end: replay.end });
  const smash = splits.length >= 2 ? castsBy(boss, ...CERUS_SMASHES).find((cast) => cast.start > start) : undefined;
  if (smash) phases.push({ name: "50% - 10%", start, end: smash.start, isExtra: true, isPlain: true }, { name: "Enraged Smash", start: smash.start, end: replay.end, isExtra: true });
  return phases;
};

/** Greer goes into a bubble with this, sometimes twice in a row. */
const INVULNERABLE_BARRIER = 75042;
const DOUBLE_CAST = 3000;
/** Greer cannot be hurt at certain amounts of health, and below 20 % of the challenge mode again and again. */
const [IMMUNITY, OTHER_IMMUNITY, FINAL_IMMUNITY] = [65716, 75368, 75754];
/** A part of the fight is named by the health at its start, between these. */
const GREER_HEALTH = [100, 80, 65, 50, 35, 20, 0];

const greer: PhaseRule = ({ replay }, boss) => {
  const bubbles = mergeSpans(castsBy(boss, INVULNERABLE_BARRIER), DOUBLE_CAST);
  const mains = splitPhases(Math.max(0, boss.start), replay.end, bubbles, (index) => `Phase ${index + 1}`, (index) => `Split ${index + 1}`);
  const immunity = timesWithAny(boss, IMMUNITY, OTHER_IMMUNITY);
  const final = timesWith(boss, FINAL_IMMUNITY);
  const finalStart = final[0]?.start ?? replay.end;

  const parts = mains
    .filter((phase) => phase.name.startsWith("Phase"))
    .flatMap((phase) => splitPhases(phase.start, Math.min(phase.end, finalStart), immunity, () => ""))
    .map((part) => {
      /* a new phase starts a bit below the threshold, at which the shield took no damage */
      const health = valueAt(boss.health, part.start, 100);
      const lower = GREER_HEALTH.findIndex((limit, index) => index > 0 && health > limit + 1);
      const index = lower < 0 ? GREER_HEALTH.length - 1 : lower;
      return { ...part, name: `${GREER_HEALTH[index - 1]}% - ${GREER_HEALTH[index]}%` };
    });
  if (final.length > 0) {
    const last = parts.at(-1);
    if (last?.name === "20% - 0%") last.name = "20% - 10%";
    parts.push(...splitPhases(finalStart, replay.end, final, (index) => `Below 10% ${index}`, (index) => `Proto Greer ${index + 1}`));
  }
  return [...mains, ...isExtra(parts)];
};

/** The shield of Decima, in the normal and in the challenge mode */
const [NOVA_SHIELD, NOVA_SHIELD_CM] = [74791, 75690];
/** After a split of the challenge mode her armor is fractured, and the split goes on until that is over. */
const FRACTURED_ARMOR = 75616;
/** While she jumps to the middle for the last part */
const SEISMIC_REPOSITION = 75632;
const BOULDER = 26856;

const decima: PhaseRule = ({ replay }, boss) => {
  const fractures = timesWith(boss, FRACTURED_ARMOR);
  const shields = timesWithAny(boss, NOVA_SHIELD, NOVA_SHIELD_CM).map(({ start, end }) => ({ start, end: fractures.find((fracture) => Math.abs(fracture.start - end) < 1000)?.end ?? end }));
  const mains = splitPhases(Math.max(0, boss.start), replay.end, shields, (index) => `Phase ${index + 1}`, (index) => `Split ${index + 1}`);
  const parts = mains.filter((phase) => phase.name.startsWith("Phase"));

  const inside: Phase[] = [];
  const boulders = npcsOf(replay, BOULDER).sort((a, b) => a.start - b.start);
  for (const number of [1, 2]) {
    const pair = boulders.slice(number * 2 - 2, number * 2);
    if (pair.length === 0) continue;
    const span = { start: Math.min(...pair.map((boulder) => boulder.start)), end: Math.max(...pair.map(goneAt)) };
    const main = parts.find((phase) => phase.start < span.end && phase.end > span.start);
    if (!main) continue;
    inside.push(...splitPhases(main.start, main.end, [span], (index) => `${index === 0 ? "Pre" : "Post"}-Boulders ${number}`, () => `Boulders ${number}`));
  }
  /* she also jumps before the boulders */
  const jump = timesWith(boss, SEISMIC_REPOSITION).find(({ start }) => !boulders.some((boulder) => boulder.start <= start + 1000 && boulder.end >= start - 5000));
  const last = parts.at(-1);
  if (jump && last && jump.start > last.start) inside.push(...splitPhases(last.start, last.end, [jump], (index) => (index === 0 ? "40% - 10%" : "10% - 0%")));
  return [...mains, ...isExtra(inside)];
};

export const raids78: PhaseRules = {
  GreerTheBlightbringer: greer,
  DecimaTheStormsinger: decima,
  Sabir: sabir,
  QadimThePeerless: qadimThePeerless,
  TempleOfFebe: cerus,
  UraTheSteamshrieker: ura,
};
