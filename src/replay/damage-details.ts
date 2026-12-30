/* What the window with the damage of one player shows: their skills, their DPS over the fight, and the numbers that arcdps has next to it */
import { damageAt, perSecond, type DamageTarget } from "./damage.ts";
import { HitKind, HitTrait, type DamageSum, type Replay } from "./model.ts";
import { indexAt } from "./tracks.ts";

const SECOND = 1000;
/** So many parts are enough for the width of the graph. */
const GRAPH_PARTS = 100;

export interface SkillDamage {
  skill: number;
  damage: number;
  /** The part of it that was on the bosses */
  boss: number;
  /** Per second of casting it, at least one second like in arcdps */
  perCastSecond: number;
  /** Of the damage of the player, from 0 to 1 */
  share: number;
}

const isOwn = (player: number) => ({ id, master }: { id: number; master: number }) => id === player || master === player;

/** Up to this time, those with the most damage first */
export function skillDamage({ actors }: Pick<Replay, "actors">, sum: DamageSum, time: number, target: DamageTarget): SkillDamage[] {
  const amounts = new Map<number, { all: number; boss: number }>();
  const last = indexAt(sum.times, time);
  for (let index = 0; index <= last; index++) {
    const amount = amounts.get(sum.skills[index]) ?? { all: 0, boss: 0 };
    amount.all += sum.all[index] - (sum.all[index - 1] ?? 0);
    amount.boss += sum.boss[index] - (sum.boss[index - 1] ?? 0);
    amounts.set(sum.skills[index], amount);
  }
  const castTimes = new Map<number, number>();
  for (const { casts } of actors.filter(isOwn(sum.player))) {
    for (const { skill, start, end } of casts) if (start < time) castTimes.set(skill, (castTimes.get(skill) ?? 0) + Math.min(end, time) - Math.max(0, start));
  }
  const total = damageAt(sum, time, target);
  return [...amounts]
    .map(([skill, amount]) => ({ skill, damage: amount[target], boss: amount.boss, perCastSecond: perSecond(amount[target], castTimes.get(skill) ?? 0), share: amount[target] / total }))
    .filter(({ damage }) => damage > 0)
    .sort((a, b) => b.damage - a.damage);
}

/** The damage per second in equal parts of the whole fight, none of them shorter than a second */
export function damageGraph(sum: DamageSum, end: number, target: DamageTarget): number[] {
  const count = Math.max(1, Math.min(GRAPH_PARTS, Math.floor(end / SECOND)));
  let before = 0;
  return Array.from({ length: count }, (_, part) => {
    const until = damageAt(sum, ((part + 1) * end) / count, target);
    const damage = until - before;
    before = until;
    return perSecond(damage, end / count);
  });
}

export interface HitStats {
  damageIn: number;
  /** The seconds in which the player did damage, as a part of all, from 0 to 1 */
  uptime: number;
  cancelled: number;
  /** In cancelled casts, from 0 to 1 */
  cancelTime: number;
  /** Of the strikes, from 0 to 1 */
  traits: Record<keyof Omit<typeof HitTrait, "Strike">, number>;
  /** What came of the attacks that did no damage, by HitKind */
  failed: Map<number, number>;
}

/** Up to this time, against everything. Only for logs, as a report has no single hits. */
export function hitStats({ actors, hits }: Pick<Replay, "actors" | "hits">, sum: DamageSum, time: number): HitStats {
  const last = indexAt(sum.times, time);
  const seconds = new Set<number>();
  const counts = { Strike: 0, Critical: 0, Glancing: 0, Ninety: 0, Fifty: 0, Moving: 0, Flanking: 0 };
  const names = Object.keys(counts) as (keyof typeof counts)[];
  for (let index = 0; index <= last; index++) {
    seconds.add(Math.floor(sum.times[index] / SECOND));
    for (const name of names) if (sum.traits[index] & HitTrait[name]) counts[name]++;
  }

  let damageIn = 0;
  const failed = new Map<number, number>();
  const own = isOwn(sum.player);
  for (let index = indexAt(hits.times, -1) + 1; index < hits.times.length && hits.times[index] <= time; index++) {
    const [source, target, kind] = [actors[hits.sources[index]], actors[hits.targets[index]], hits.kinds[index]];
    if (target.id === sum.player && source?.side !== "squad" && kind <= HitKind.Condition) damageIn += hits.amounts[index];
    if (source && own(source) && target.side === "enemy" && kind >= HitKind.Block && kind <= HitKind.Interrupt) failed.set(kind, (failed.get(kind) ?? 0) + 1);
  }

  const cancelled = actors[sum.player].casts.filter((cast) => cast.isCancelled && cast.start >= 0 && cast.end <= time);
  const { Strike: strikes, ...others } = counts;
  return {
    damageIn,
    uptime: seconds.size / Math.max(1, Math.ceil(time / SECOND)),
    cancelled: cancelled.length,
    cancelTime: cancelled.reduce((all, { start, end }) => all + end - start, 0) / Math.max(SECOND, time),
    traits: Object.fromEntries(Object.entries(others).map(([name, count]) => [name, count / Math.max(1, strikes)])) as HitStats["traits"],
    failed,
  };
}
