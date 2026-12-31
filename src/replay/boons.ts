/* Who gave Quickness and Alacrity to each subgroup, up to a moment of the replay */
import type { BoonSum } from "./model.ts";
import { indexAt } from "./tracks.ts";

export const GROUP_BOONS: { buff: number; name: string }[] = [
  { buff: 1187, name: "Quickness" },
  { buff: 30328, name: "Alacrity" },
];

/** How long one of the others of the subgroup `sum.group` had the boon from this player, on average, as a part of the time, from 0 to 1. */
export function generationAt(sum: BoonSum, time: number): number {
  const index = indexAt(sum.times, time);
  if (index < 0 || time <= 0 || sum.others === 0) return 0;
  const given = sum.totals[index] + sum.rates[index] * (time - sum.times[index]);
  return given / sum.others / time;
}
