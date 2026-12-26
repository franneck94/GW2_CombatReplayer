/* What the damage meter and the squad panel show at a moment of the replay */
import type { DamageSum } from "./model.ts";
import { indexAt } from "./tracks.ts";

export type DamageTarget = "boss" | "all";

export interface DamageRow {
  player: number;
  damage: number;
  /** Per second since the start of the fight */
  dps: number;
  /** Of the damage of the whole squad, from 0 to 1 */
  share: number;
}

export interface DamageTable {
  /** Those with the most damage first */
  rows: DamageRow[];
  damage: number;
  dps: number;
}

export function damageAt(sum: DamageSum, time: number, target: DamageTarget): number {
  const index = indexAt(sum.times, time);
  return index < 0 ? 0 : sum[target][index];
}

/** Like arcdps, it is damage divided by the time since the squad entered combat, at least one second. */
export function perSecond(damage: number, time: number): number {
  return damage / Math.max(1, time / 1000);
}

export function damageTable(sums: DamageSum[], time: number, target: DamageTarget): DamageTable {
  const amounts = sums.map((sum) => damageAt(sum, time, target));
  const total = amounts.reduce((all, amount) => all + amount, 0);
  const rows = sums.map((sum, index) => ({ player: sum.player, damage: amounts[index], dps: perSecond(amounts[index], time), share: total > 0 ? amounts[index] / total : 0 }));
  return { rows: rows.sort((a, b) => b.damage - a.damage), damage: total, dps: perSecond(total, time) };
}
