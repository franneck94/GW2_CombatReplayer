/* The strike of Secrets of the Obscure in the Cosmic Observatory: Dagda */
import type { Actor, Replay } from "../replay/model.ts";
import { castsOf, npcsOf, playersOf } from "./casts.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const DAGDA = 25705;
/** The middle of the arena. She stands a bit to the north of it. */
const MIDDLE: [number, number, number] = [305, 921, -5962];
/** While the Tormented come at 75, 50 and 25 %, everything near the middle belongs to her. At 90 % she only casts the blast. */
const BLAST = { skill: 71082, phase: 70516, radius: 800, hit: 1900, wait: 4000, color: "#ff2418" };
/** The player who is the target of the Shooting Stars */
const STARS = { effect: "CosmicObservatoryShootingStarsGreenArrow", buff: 70026, width: 100, color: "#38f05c" };

function showBlast(replay: Replay, dagda: Actor): void {
  const phases = timesWith(dagda, BLAST.phase);
  for (const { cast } of castsOf([dagda], BLAST.skill)) {
    const phase = phases.find(({ start }) => start > cast.start && start - cast.start <= BLAST.wait);
    if (!phase) continue;
    const look = { size: [BLAST.radius], point: MIDDLE, color: BLAST.color };
    replay.shapes.push(area({ ...look, start: cast.start, end: cast.start + BLAST.hit, opacity: 0.45, isGrowing: true }));
    replay.shapes.push(area({ ...look, start: cast.start + BLAST.hit, end: phase.end, opacity: 0.45 }));
  }
}

/** A green arrow above the target, and one from Dagda to it until the stars fly */
function showStars({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const guid = guidOf(STARS.effect);
  const targets = playersOf(replay).flatMap((player) => timesWith(player, STARS.buff).map((span) => ({ player, ...span })));
  for (const { player, start, end } of targets) (player.marks ??= []).push({ start, end, color: STARS.color });
  for (const effect of events.effects) {
    const dagda = actorOf(effect.source);
    if (effect.guid !== guid || !dagda) continue;
    const target = targets.find(({ start }) => Math.abs(start - effect.time) < 500);
    if (target) replay.links.push({ kind: "arrow", from: dagda.id, to: target.player.id, start: effect.time, end: effect.end, color: STARS.color, width: STARS.width });
  }
  replay.links.sort((a, b) => a.start - b.start);
}

export const cosmicObservatory: EncounterModule = {
  effects: [STARS.effect],

  adjust(context) {
    for (const dagda of npcsOf(context.replay, DAGDA)) showBlast(context.replay, dagda);
    showStars(context);
  },
};
