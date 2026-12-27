/* Phases of the bosses of Hall of Chains and Mythwright Gambit */
import { phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Actor, Phase } from "../../replay/model.ts";
import { npcsOf } from "../casts.ts";
import { isNear, timesWith, type TimeSpan } from "../tools.ts";
import { castsBy, goneAt, isExtra } from "./tools.ts";
import type { EncounterContext } from "../types.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const [HYDRA, APOCALYPSE_BRINGER, MATRIARCH, PATRIARCH] = [21285, 21073, 20997, 21183];
const [KENUT, NIKARE] = [21089, 21105];
const DETERMINED = 762;
/** A Largos cannot be hurt while it has this. */
const INVULNERABLE = DETERMINED;
/** Somebody who dies gets it. */
const DEFEATED = 895;

const HOWLING_DEATH = 48662;

/** The Horror takes its breakbar for Howling Death. */
const soullessHorror: PhaseRule = ({ replay }, boss) => {
  const howls = castsBy(boss, HOWLING_DEATH);
  /* it can also have this before the fight */
  const end = timesWith(boss, DEFEATED).find(({ start }) => start > 1000)?.start ?? replay.end;
  return phasesFrom(
    [
      { name: "Pre-Breakbar 1", start: Math.max(0, boss.start) },
      ...howls.flatMap((howl, index) => [
        { name: `Howling Death ${index + 1}`, start: howl.start },
        { name: index === howls.length - 1 ? "Final" : `Pre-Breakbar ${index + 2}`, start: howl.end },
      ]),
    ],
    end,
  );
};

const [MAJOR_SOUL_SPLIT, VULNERABLE_AGAIN, GREATER_DEATH_MARK, CATACLYSMIC_CYCLE] = [47396, 47304, 48210, 48398];
/** Dhuum is invulnerable until the events before him are done, which takes at least this long. */
const MIN_EVENTS = 115_000;

/** The fight down to 10 %, with its soul splits inside, then his shield and the ritual */
const dhuum: PhaseRule = ({ replay }, boss) => {
  const events = timesWith(boss, DETERMINED).find(({ start, end }) => start < 1000 && end > MIN_EVENTS && end < replay.end);
  const start = events?.end ?? Math.max(0, boss.start);
  const shield = castsBy(boss, MAJOR_SOUL_SPLIT)[0]?.start;
  const ritual = shield === undefined ? undefined : castsBy(boss, VULNERABLE_AGAIN).find((cast) => cast.start >= shield)?.start;
  const mains = phasesFrom(
    [
      { name: "Pre Event", start: events && 0 },
      { name: "Dhuum Fight", start },
      { name: "Shielded Dhuum", start: shield },
      { name: "Ritual", start: ritual },
    ],
    replay.end,
  );

  const end = shield ?? replay.end;
  const marks = castsBy(boss, GREATER_DEATH_MARK).filter((cast) => cast.start >= start && cast.start < end);
  const cycles = castsBy(boss, CATACLYSMIC_CYCLE).filter((cast) => cast.start >= start && cast.start < end);
  if (cycles.length === 0 || marks.length < cycles.length) return mains;
  const splits = cycles.map((cycle, index) => ({ start: marks[index].start, end: cycle.end }));
  const inside = splitPhases(start, end, splits, (index) => `Pre-Soulsplit ${index + 1}`, (index) => `Soulsplit ${index + 1}`);
  /* after the last one there is no other one to wait for */
  if (inside.at(-1)?.name === `Pre-Soulsplit ${splits.length + 1}`) inside.at(-1)!.name = ritual === undefined ? "Pre-Wipe" : "Pre-Ritual";
  return [...mains, ...isExtra(inside)];
};

/** The body cannot be hurt while it has this, and then the arms are what counts. */
const SHIELDED_BODY = 52255;
/** Where the attack targets stand by which an arm can be damaged. Each arm also has other ones. */
const ARMS = [[-4240, -13354], [-4322, -12617]];

/** When the arm that has its attack target at this place can be damaged */
function timesOfArm({ events, replay }: EncounterContext, place: number[]): TimeSpan[] {
  return [...events.attackTargets.keys()].flatMap((target) => {
    const history = events.histories.get(target);
    if (!history || !isNear(history.pathPoints, place, 20)) return [];
    const { times, values } = history.targetable.build();
    return [...values].flatMap((value, index) => (value === 1 ? [{ start: times[index], end: times[index + 1] ?? replay.end }] : []));
  });
}

const conjuredAmalgamate: PhaseRule = (context, boss) => {
  const { replay } = context;
  const [left, right] = ARMS.map((place) => timesOfArm(context, place));
  const phases = splitPhases(Math.max(0, boss.start), replay.end, timesWith(boss, SHIELDED_BODY), () => "Burn", () => "Arm");
  const counts = new Map<string, number>();
  return phases.map((phase) => {
    const [hasLeft, hasRight] = [left, right].map((spans) => spans.some(({ start, end }) => start < phase.end && end > phase.start));
    const arms = hasLeft && hasRight ? "Both Arms" : hasLeft ? "Left Arm" : hasRight ? "Right Arm" : "Arm";
    const kind = phase.name === "Arm" ? arms : phase.name;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    return { ...phase, name: `${kind} Phase ${counts.get(kind)}` };
  });
};

/** Qadim fights after each of those whom he calls: the hydra, the destroyer and the wyverns. */
const qadim: PhaseRule = ({ replay }) => {
  const calls = [[HYDRA], [APOCALYPSE_BRINGER], [MATRIARCH, PATRIARCH]].map((species) => {
    const actors = npcsOf(replay, ...species);
    return actors.length > 0 ? { start: Math.min(...actors.map((actor) => actor.start)), end: Math.max(...actors.map(goneAt)) } : undefined;
  });
  const [hydra, destroyer, wyverns] = calls;
  return phasesFrom(
    [
      { name: "Hydra", start: hydra && 0 },
      { name: "Qadim P1", start: hydra?.end },
      { name: "Apocalypse", start: destroyer?.start },
      { name: "Qadim P2", start: destroyer?.end },
      { name: "Wyvern", start: wyverns?.start },
      { name: "Qadim P3", start: wyverns?.end },
    ],
    replay.end,
  );
};

/** A phase of a Largos lasts from when it starts fighting until it becomes invulnerable or dies. */
function phasesOfLargos(actor: Actor, name: string, end: number): Phase[] {
  const pauses = timesWith(actor, INVULNERABLE);
  const starts = [actor.start, ...pauses.map((pause) => pause.end)];
  const phases: Phase[] = [];
  starts.forEach((start, index) => {
    const stop = Math.min(pauses.find((pause) => pause.start > start)?.start ?? goneAt(actor), end);
    /* before it joins the fight, a Largos is invulnerable too */
    if (stop - start > 1000 && !pauses.some((pause) => pause.start <= starts[index] && pause.end > starts[index])) phases.push({ name: `${name} P${phases.length + 1}`, start, end: stop });
  });
  return phases;
}

/** The two fight next to each other, so their phases overlap. Those of Kenut are in the second row. */
const twinLargos: PhaseRule = ({ replay }) => {
  const nikare = npcsOf(replay, NIKARE).flatMap((actor) => phasesOfLargos(actor, "Nikare", replay.end));
  const kenut = npcsOf(replay, KENUT).flatMap((actor) => phasesOfLargos(actor, "Kenut", replay.end));
  return [...nikare, ...isExtra(kenut)];
};

export const raids56: PhaseRules = {
  SoullessHorror: soullessHorror,
  Dhuum: dhuum,
  ConjuredAmalgamate: conjuredAmalgamate,
  Qadim: qadim,
  TwinLargos: twinLargos,
};
