/* What the rules of several fights need */
import { DefianceState, LifeState, type Actor, type Cast, type Phase } from "../../replay/model.ts";
import { timesWith, type TimeSpan } from "../tools.ts";

/** When somebody could not be targeted, from the first time on that they could. A gap that lasts until the end has no end. */
export function untargetableGaps({ targetable }: Actor): TimeSpan[] {
  const gaps: TimeSpan[] = [];
  let since: number | undefined;
  let wasOpen = false;
  targetable.times.forEach((time, index) => {
    const isOpen = targetable.values[index] === 1;
    if (isOpen && since !== undefined) gaps.push({ start: since, end: time });
    since = isOpen || !wasOpen ? undefined : (since ?? time);
    wasOpen ||= isOpen;
  });
  if (since !== undefined) gaps.push({ start: since, end: Infinity });
  return gaps;
}

export const castsBy = (actor: Actor, ...skills: number[]): Cast[] => actor.casts.filter(({ skill }) => skills.includes(skill));

/** Spans in their order, with those as one that overlap or are less than the gap apart */
export function mergeSpans(spans: TimeSpan[], gap = 0): TimeSpan[] {
  const merged: TimeSpan[] = [];
  for (const { start, end } of [...spans].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && start <= last.end + gap) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  return merged;
}

/** When somebody had one of these buffs */
export const timesWithAny = (actor: Actor, ...buffs: number[]): TimeSpan[] => mergeSpans(buffs.flatMap((buff) => timesWith(actor, buff)));

/** When somebody died, or left */
export function goneAt({ life, end }: Actor): number {
  const dead = life.values.indexOf(LifeState.Dead);
  return dead < 0 ? end : life.times[dead];
}

export const isExtra = (phases: Phase[]): Phase[] => phases.map((phase) => ({ ...phase, isExtra: true }));

/** Marked inside of the phases: when the defiance bar can be broken */
export function defianceBars({ defianceState: { times, values }, start: first }: Actor, last: number): Phase[] {
  return isExtra(
    [...times].flatMap((time, index) => {
      const start = Math.max(time, first);
      const end = Math.min(times[index + 1] ?? last, last);
      return values[index] === DefianceState.Active && end > start ? [{ name: "CC", start, end }] : [];
    }),
  );
}
