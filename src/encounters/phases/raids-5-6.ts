/* Phases of the bosses of Hall of Chains and Mythwright Gambit */
import { phasesFrom } from "../../replay/build/phases.ts";
import { LifeState, type Actor, type Phase } from "../../replay/model.ts";
import { npcsOf } from "../casts.ts";
import { timesWith } from "../tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const [HYDRA, APOCALYPSE_BRINGER, MATRIARCH, PATRIARCH] = [21285, 21073, 20997, 21183];
const [KENUT, NIKARE] = [21089, 21105];
/** A Largos cannot be hurt while it has this. */
const INVULNERABLE = 762;

/** When somebody died, or left */
function goneAt({ life, end }: Actor): number {
  const dead = life.values.indexOf(LifeState.Dead);
  return dead < 0 ? end : life.times[dead];
}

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
  return [...nikare, ...kenut.map((phase) => ({ ...phase, isExtra: true }))];
};

export const raids56: PhaseRules = {
  Qadim: qadim,
  TwinLargos: twinLargos,
};
