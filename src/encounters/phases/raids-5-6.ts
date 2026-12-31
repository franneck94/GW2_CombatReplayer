/* Phases of the bosses of Hall of Chains and Mythwright Gambit */
import { phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Actor, Phase } from "../../replay/model.ts";
import { npcsOf } from "../casts.ts";
import { isNear, timesWith, type TimeSpan } from "../tools.ts";
import { castsBy, goneAt, isExtra, mergeSpans } from "./tools.ts";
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

const [MAJOR_SOUL_SPLIT, VULNERABLE_AGAIN] = [47396, 47304];
/** Hastened Demise: at a Cataclysmic Cycle everybody has this until they have their own soul back. Mortal Coil is another thing, for those who collect souls above the arena. */
const SOUL_LOST = 48773;
/** Dhuum is invulnerable until the events before him are done, which takes at least this long. */
const MIN_EVENTS = 115_000;

/** The events before him, the fight down to 10 %, then his shield and the ritual, and next to them each time that the souls are split off */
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

  const splits = mergeSpans(replay.actors.filter((actor) => actor.kind === "player").flatMap((player) => timesWith(player, SOUL_LOST)))
    .map((split, index) => ({ name: `Soul Split ${index + 1}`, start: split.start, end: Math.min(split.end, replay.end) }));
  return [...mains, ...isExtra(splits)];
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

/**
 * Nikare fights alone down to half of her health, then Kenut down to half of its health, and from then on both at once.
 * A later phase lasts until both of them are done with it.
 */
const twinLargos: PhaseRule = ({ replay }) => {
  const [nikare, kenut] = ([[NIKARE, "Nikare"], [KENUT, "Kenut"]] as const).map(([species, name]) => npcsOf(replay, species).flatMap((actor) => phasesOfLargos(actor, name, replay.end)));
  const together = kenut.slice(1).map((phase, index) => {
    const other = nikare.at(index + 1);
    if (!other) return phase;
    return { name: `${other.name} + ${phase.name}`, start: Math.max(phase.start, other.start), end: Math.max(phase.end, other.end) };
  });
  return [...nikare.slice(0, 1), ...kenut.slice(0, 1), ...together];
};

export const raids56: PhaseRules = {
  SoullessHorror: soullessHorror,
  Dhuum: dhuum,
  ConjuredAmalgamate: conjuredAmalgamate,
  Qadim: qadim,
  TwinLargos: twinLargos,
};
