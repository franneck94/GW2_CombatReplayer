/*
 * The damage of each player for the damage meter. It is counted by the rules of Elite Insights, so that the numbers are those of its reports:
 * strikes, conditions and life leech of the player and all their minions against everything that is not friendly.
 * Damage against the defiance bar is something else.
 * It comes from the log itself, not from the hits of the replay, as those leave out targets that are not shown.
 */
import { CONJURED_SWORD, HitKind, type Actor, type DamageSum } from "../model.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { RawHit } from "./events.ts";

/** Nikare, Kenut and Cardinal Sabir: only what goes into their health counts, not what their barrier takes. */
const WITHOUT_BARRIER = new Set([21105, 21089, 21964]);
/** The swords that players throw at the Conjured Amalgamate. They have their own row instead of counting for the player. */
const SWORD_SKILL = 52370;

export function buildDamage(hits: RawHit[], actors: Actor[], idOf: (agent: Agent | undefined) => number): DamageSum[] {
  const newSum = () => ({ times: [] as number[], all: [] as number[], boss: [] as number[] });
  const sums = new Map(actors.filter((actor) => actor.kind === "player").map((actor) => [actor.id, newSum()]));
  /* hits are nearly in order, but the sums need them exactly so */
  for (const hit of hits.toSorted((a, b) => a.time - b.time)) {
    if (hit.time < 0 || hit.amount <= 0 || hit.kind === HitKind.Defiance || hit.isFriend || !hit.source) continue;
    const owner = idOf(ownerOf(hit.source));
    let sum = sums.get(owner);
    if (!sum) continue;
    const amount = hit.target && WITHOUT_BARRIER.has(hit.target.speciesId) ? hit.amount - hit.barrier : hit.amount;
    if (amount <= 0) continue;
    if (hit.skill === SWORD_SKILL) {
      sum = sums.get(CONJURED_SWORD) ?? newSum();
      sums.set(CONJURED_SWORD, sum);
    }
    const isBoss = actors[idOf(hit.target)]?.role === "boss";
    sum.times.push(hit.time);
    sum.all.push((sum.all.at(-1) ?? 0) + amount);
    sum.boss.push((sum.boss.at(-1) ?? 0) + (isBoss ? amount : 0));
  }
  return [...sums].map(([player, { times, all, boss }]) => ({ player, times: Int32Array.from(times), all: Float64Array.from(all), boss: Float64Array.from(boss) }));
}
