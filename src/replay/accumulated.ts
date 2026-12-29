/*
 * Skills that hit the same target again and again, like Whirling Defense or Hundred Blades, have one number that counts up
 * instead of one for each hit.
 */
import { HitKind, type Cast, type Replay } from "./model.ts";
import { indexAt } from "./tracks.ts";

/** Fewer or faster hits than this are shown on their own. */
const MIN_HITS = 3;
const MIN_DURATION = 300;
/** Projectiles can hit this long after the end of the cast, in milliseconds. */
const LATE = 600;

/** For each hit by its index */
export interface AccumulatedHits {
  /** The damage of the cast on this target up to this hit, or 0 if the hit is shown on its own */
  totals: Float64Array;
  /** When the next hit replaces the number of this one. Infinity for the last one */
  replacedAt: Float64Array;
  /** The first hit of the same number */
  first: Int32Array;
}

interface Run {
  cast: Cast;
  hits: number[];
}

export function accumulateHits({ hits, actors }: Pick<Replay, "hits" | "actors">): AccumulatedHits {
  const { times, sources, targets, skills, amounts, kinds } = hits;
  const result: AccumulatedHits = { totals: new Float64Array(times.length), replacedAt: new Float64Array(times.length).fill(Infinity), first: Int32Array.from(times.keys()) };

  /* the casts of each actor by their skill */
  const castsOf = actors.map((actor) => {
    const bySkill = new Map<number, { casts: Cast[]; starts: number[] }>();
    if (actor.side !== "squad") return bySkill;
    for (const cast of actor.casts) {
      if (cast.isInstant) continue;
      if (!bySkill.has(cast.skill)) bySkill.set(cast.skill, { casts: [], starts: [] });
      const own = bySkill.get(cast.skill)!;
      own.casts.push(cast);
      own.starts.push(cast.start);
    }
    return bySkill;
  });

  const finish = ({ hits: own }: Run) => {
    if (own.length < MIN_HITS || times[own.at(-1)!] - times[own[0]] < MIN_DURATION) return;
    let total = 0;
    own.forEach((hit, position) => {
      total += amounts[hit];
      result.totals[hit] = total;
      result.first[hit] = own[0];
      if (position + 1 < own.length) result.replacedAt[hit] = times[own[position + 1]];
    });
  };

  const runs = new Map<string, Run>();
  for (let index = 0; index < times.length; index++) {
    const kind = kinds[index];
    if (amounts[index] <= 0 || (kind !== HitKind.Strike && kind !== HitKind.Critical && kind !== HitKind.Glancing)) continue;
    const own = castsOf[sources[index]]?.get(skills[index]);
    const cast = own?.casts[indexAt(own.starts, times[index])];
    if (!cast || times[index] > cast.end + LATE) continue;
    const key = `${sources[index]} ${targets[index]} ${skills[index]}`;
    const run = runs.get(key);
    if (run?.cast === cast) {
      run.hits.push(index);
      continue;
    }
    if (run) finish(run);
    runs.set(key, { cast, hits: [index] });
  }
  for (const run of runs.values()) finish(run);
  return result;
}
