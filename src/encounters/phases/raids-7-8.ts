/* Phases of the bosses of The Key of Ahdashim and Mount Balrior */
import { healthPhases, phasesFrom } from "../../replay/build/phases.ts";
import type { Actor, Phase } from "../../replay/model.ts";
import { positionAt } from "../../replay/tracks.ts";
import { timesWith, type TimeSpan } from "../tools.ts";
import { castsBy, untargetableGaps } from "./tools.ts";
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
  if (smash) phases.push({ name: "50% - 10%", start, end: smash.start, isExtra: true }, { name: "Enraged Smash", start: smash.start, end: replay.end, isExtra: true });
  return phases;
};

export const raids78: PhaseRules = {
  Sabir: sabir,
  QadimThePeerless: qadimThePeerless,
  TempleOfFebe: cerus,
  UraTheSteamshrieker: ura,
};
