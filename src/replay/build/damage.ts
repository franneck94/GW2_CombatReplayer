/*
 * The damage of each player for the damage meter. It is counted by the rules of Elite Insights, so that the numbers are those of its reports:
 * strikes, conditions and life leech of the player and all their minions against everything that is not friendly.
 * Damage against the defiance bar (CC) is added up apart from it.
 * It comes from the log itself, not from the hits of the replay, as those leave out targets that are not shown.
 */
import { CONJURED_SWORD, HitKind, type Actor, type DamageSum } from "../model.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { RawHit } from "./events.ts";

/** Nikare, Kenut and Cardinal Sabir: only what goes into their health counts, not what their barrier takes. */
const WITHOUT_BARRIER = new Set([21105, 21089, 21964]);
/** The swords that players throw at the Conjured Amalgamate. They have their own row instead of counting for the player. */
const SWORD_SKILL = 52370;

export function buildDamage(hits: RawHit[], actors: Actor[], idOf: (agent: Agent | undefined) => number): { damage: DamageSum[]; cc: DamageSum[] } {
  const newSum = () => ({ times: [] as number[], all: [] as number[], boss: [] as number[], skills: [] as number[], traits: [] as number[] });
  const newSums = () => ({ damage: newSum(), cc: newSum() });
  const sums = new Map(actors.filter((actor) => actor.kind === "player").map((actor) => [actor.id, newSums()]));
  /* hits are nearly in order, but the sums need them exactly so */
  for (const hit of hits.toSorted((a, b) => a.time - b.time)) {
    if (hit.time < 0 || hit.amount <= 0 || hit.isFriend || !hit.source) continue;
    const owner = idOf(ownerOf(hit.source));
    let own = sums.get(owner);
    if (!own) continue;
    const isCc = hit.kind === HitKind.Defiance;
    /* the log has CC in tenths */
    let amount = isCc ? hit.amount / 10 : hit.amount;
    if (!isCc && hit.target && WITHOUT_BARRIER.has(hit.target.speciesId)) amount -= hit.barrier;
    if (amount <= 0) continue;
    if (hit.skill === SWORD_SKILL) {
      own = sums.get(CONJURED_SWORD) ?? newSums();
      sums.set(CONJURED_SWORD, own);
    }
    const sum = isCc ? own.cc : own.damage;
    const isBoss = actors[idOf(hit.target)]?.role === "boss";
    sum.times.push(hit.time);
    sum.all.push((sum.all.at(-1) ?? 0) + amount);
    sum.boss.push((sum.boss.at(-1) ?? 0) + (isBoss ? amount : 0));
    sum.skills.push(hit.skill);
    sum.traits.push(hit.traits);
  }
  const listOf = (value: "damage" | "cc") =>
    [...sums].map(([player, { [value]: sum }]) => ({
      player, times: Int32Array.from(sum.times), all: Float64Array.from(sum.all), boss: Float64Array.from(sum.boss), skills: Int32Array.from(sum.skills), traits: Uint8Array.from(sum.traits),
    }));
  return { damage: listOf("damage"), cc: listOf("cc") };
}
