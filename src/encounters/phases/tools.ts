/* What the rules of several fights need */
import type { Actor, Cast } from "../../replay/model.ts";
import type { TimeSpan } from "../tools.ts";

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
