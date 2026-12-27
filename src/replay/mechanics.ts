/* What the table of the mechanics shows at a moment of the replay */
import type { Mechanic } from "./model.ts";

export interface MechanicCell {
  /** How often, or the sum of the amounts */
  value: number;
  /** When, in the order of time */
  times: number[];
}

export interface MechanicRow {
  player: number;
  /** One for each mechanic */
  cells: MechanicCell[];
}

export interface MechanicTable {
  /** Those whom the first mechanic got most often come first, then the next one, and so on. Otherwise they keep their order. */
  rows: MechanicRow[];
  totals: number[];
}

export function mechanicsTable(mechanics: Mechanic[], players: number[], time: number): MechanicTable {
  const rows = players.map((player): MechanicRow => ({ player, cells: mechanics.map(() => ({ value: 0, times: [] })) }));
  const rowOf = new Map(rows.map((row) => [row.player, row]));
  const totals = mechanics.map(({ events }, column) => {
    let total = 0;
    for (const event of events) {
      if (event.time > time) break;
      const cell = rowOf.get(event.player)?.cells[column];
      if (!cell) continue;
      cell.value += event.amount;
      cell.times.push(event.time);
      total += event.amount;
    }
    return total;
  });
  const compare = (a: MechanicRow, b: MechanicRow) => a.cells.reduce((order, cell, column) => order || b.cells[column].value - cell.value, 0);
  return { rows: rows.sort(compare), totals };
}
