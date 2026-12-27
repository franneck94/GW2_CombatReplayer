/* The third tab of the damage meter: how often each player was hit or chosen by the mechanics of the boss, up to the moment of the replay */
import { PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { mechanicsTable } from "../replay/mechanics.ts";
import type { Actor, Mechanic, Replay } from "../replay/model.ts";
import { element, formatTime, icon, setStyle, setText } from "./dom.ts";

/** In a tooltip, the last times that it happened */
const SHOWN_TIMES = 12;

interface Row {
  root: HTMLElement;
  name: HTMLElement;
  cells: HTMLElement[];
}

function buildRow(root: HTMLElement, mechanics: Mechanic[], ...start: Node[]): Row {
  const name = element("span.name");
  const cells = mechanics.map(() => element("span.number"));
  root.append(...start, name, ...cells);
  return { root, name, cells };
}

const formatAmount = (value: number) => Math.round(value).toLocaleString("en-US");

export class MechanicsTable {
  readonly root = element(".mechanics");
  private readonly mechanics: Mechanic[];
  private readonly players: Actor[];
  private readonly rows = new Map<number, Row>();
  private readonly total: Row;

  constructor(replay: Replay, onSelect: (actor: number) => void) {
    this.mechanics = replay.mechanics ?? [];
    this.players = replay.actors.filter((actor) => actor.kind === "player");
    const list = element(".rows");
    for (const actor of this.players) {
      const row = buildRow(element("button.row"), this.mechanics, icon(specIcon(actor.spec, actor.profession), "spec"));
      row.root.onclick = () => onSelect(actor.id);
      setStyle(row.root, "--color", PROFESSION_COLORS[actor.profession] ?? "#8a8578");
      this.rows.set(actor.id, row);
      list.append(row.root);
    }
    const heads = this.mechanics.map(({ name, title }) => {
      const head = element("span.number", name);
      head.title = title;
      return head;
    });
    this.total = buildRow(element(".row.total"), this.mechanics);
    setText(this.total.name, "Squad");
    this.root.append(element(".columns", ...heads), list, this.total.root);
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const actor of this.players) setText(this.rows.get(actor.id)!.name, nameOf(actor));
  }

  select(actor: number): void {
    for (const [player, row] of this.rows) row.root.classList.toggle("selected", player === actor);
  }

  update(time: number): void {
    const table = mechanicsTable(this.mechanics, this.players.map((actor) => actor.id), time);
    table.rows.forEach(({ player, cells }, index) => {
      const row = this.rows.get(player)!;
      setStyle(row.root, "order", String(index));
      cells.forEach(({ value, times }, column) => {
        const cell = row.cells[column];
        setText(cell, value > 0 ? formatAmount(value) : "·");
        cell.classList.toggle("none", value === 0);
        const title = times.slice(-SHOWN_TIMES).map((entry) => formatTime(entry)).join(", ");
        if (cell.title !== title) cell.title = title;
      });
    });
    table.totals.forEach((value, column) => setText(this.total.cells[column], formatAmount(value)));
  }
}
