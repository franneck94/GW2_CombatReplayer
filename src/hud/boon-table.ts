/* The fourth tab of the damage meter: how much Quickness and Alacrity each player gave each subgroup, up to the moment of the replay */
import { PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { generationAt, GROUP_BOONS } from "../replay/boons.ts";
import type { Actor, BoonSum, Replay } from "../replay/model.ts";
import { element, icon, setStyle, setText } from "./dom.ts";

interface Row {
  name: HTMLElement;
  root: HTMLElement;
  sums: (BoonSum | undefined)[];
  cells: HTMLElement[];
}

export class BoonTable {
  /* it looks like the table of the mechanics */
  readonly root = element(".mechanics.boons");
  private readonly players: Actor[];
  private readonly rows = new Map<number, Row>();

  constructor(replay: Replay, onSelect: (actor: number) => void) {
    /* by subgroup, as it is about what each of them got */
    this.players = replay.actors.filter((actor) => actor.kind === "player").sort((a, b) => a.subgroup - b.subgroup);
    const groups = [...new Set(this.players.map((actor) => actor.subgroup))];
    const columns = groups.flatMap((group) => GROUP_BOONS.map((boon) => ({ ...boon, group })));
    setStyle(this.root, "--columns", String(columns.length));
    const heads = columns.map(({ name, group }) => {
      const head = element("span.number", `${name === "Quickness" ? "Quick" : "Alac"}\n${group}`);
      head.title = `${name} given to subgroup ${group}: how much of the fight each of its players (without the giver) had it from this player. The highest is highlighted.`;
      return head;
    });
    /* the heads are in the list, so that they stay above their columns next to a scrollbar */
    const list = element(".rows", element(".columns", ...heads));
    let subgroup: number | undefined;
    for (const actor of this.players) {
      if (actor.subgroup !== subgroup) list.append(element(".subgroup", `Subgroup ${(subgroup = actor.subgroup)}`));
      const name = element("span.name");
      const sums = columns.map(({ buff, group }) => replay.boons?.find((sum) => sum.player === actor.id && sum.buff === buff && sum.group === group));
      const cells = columns.map(() => element("span.number"));
      const root = element("button.row", icon(specIcon(actor.spec, actor.profession), "spec"), name, ...cells);
      root.onclick = () => onSelect(actor.id);
      setStyle(root, "--color", PROFESSION_COLORS[actor.profession] ?? "#8a8578");
      this.rows.set(actor.id, { name, root, sums, cells });
      list.append(root);
    }
    this.root.append(list);
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const actor of this.players) setText(this.rows.get(actor.id)!.name, nameOf(actor));
  }

  select(actor: number): void {
    for (const [player, row] of this.rows) row.root.classList.toggle("selected", player === actor);
  }

  update(time: number): void {
    const rows = [...this.rows.values()];
    const values = rows.map(({ sums }) => sums.map((sum) => (sum ? generationAt(sum, time) * 100 : 0)));
    const best = values[0]?.map((_, column) => Math.max(...values.map((row) => row[column])));
    rows.forEach(({ cells }, row) => {
      cells.forEach((cell, column) => {
        const value = values[row][column];
        setText(cell, value >= 0.05 ? value.toFixed(1) : "·");
        cell.classList.toggle("none", value < 0.05);
        cell.classList.toggle("best", value >= 0.05 && value === best![column]);
      });
    });
  }
}
