/* What goes from one actor to another, like a chain or a wall of lightning. In the log it is only a buff. */
import type { Link } from "../model.ts";
import type { Agent } from "./agents.ts";
import type { Events } from "./events.ts";

/** How a buff looks that one actor has because of another one */
export interface LinkRule extends Pick<Link, "kind" | "color" | "width"> {
  buffs: number[];
}

export function buildLinks({ buffApplies, buffLosses, end: logEnd }: Events, rules: LinkRule[], idOf: (agent: Agent | undefined) => number): Link[] {
  return rules
    .flatMap(({ buffs, ...look }) => {
      const losses = buffLosses.filter((loss) => buffs.includes(loss.buff));
      return buffApplies.flatMap(({ buff, time, duration, source, target }): Link[] => {
        if (!buffs.includes(buff)) return [];
        const [from, to] = [idOf(source), idOf(target)];
        const loss = losses.find((entry) => entry.buff === buff && entry.target === target && entry.time > time);
        const end = Math.min(time + duration, loss?.time ?? Infinity, logEnd);
        return from >= 0 && to >= 0 && from !== to && end > time ? [{ ...look, from, to, start: time, end }] : [];
      });
    })
    .sort((a, b) => a.start - b.start);
}
