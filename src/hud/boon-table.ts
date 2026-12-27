/* The fourth tab of the damage meter: how much Quickness and Alacrity each player gave their subgroup, up to the moment of the replay */
import { PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { generationAt, GROUP_BOONS } from "../replay/boons.ts";
import type { Actor, BoonSum, Replay } from "../replay/model.ts";
import { element, icon, setStyle, setText } from "./dom.ts";

interface Row {
  name: HTMLElement;
  root: HTMLElement;
  sums: BoonSum[];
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
    const list = element(".rows");
    let subgroup: number | undefined;
    for (const actor of this.players) {
      if (actor.subgroup !== subgroup) list.append(element(".subgroup", `Subgroup ${(subgroup = actor.subgroup)}`));
      const name = element("span.name");
      const sums = GROUP_BOONS.map(({ buff }) => replay.boons?.find((sum) => sum.player === actor.id && sum.buff === buff)).filter((sum) => sum !== undefined);
      const cells = GROUP_BOONS.map(() => element("span.number"));
      const root = element("button.row", icon(specIcon(actor.spec, actor.profession), "spec"), name, ...cells);
      root.onclick = () => onSelect(actor.id);
      setStyle(root, "--color", PROFESSION_COLORS[actor.profession] ?? "#8a8578");
      this.rows.set(actor.id, { name, root, sums, cells });
      list.append(root);
    }
    const heads = GROUP_BOONS.map(({ name }) => {
      const head = element("span.number", name === "Quickness" ? "Quick" : "Alac");
      head.title = `${name} given to the others of the subgroup: how much of the fight each of them had it from this player`;
      return head;
    });
    this.root.append(element(".columns", ...heads), list);
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const actor of this.players) setText(this.rows.get(actor.id)!.name, nameOf(actor));
  }

  select(actor: number): void {
    for (const [player, row] of this.rows) row.root.classList.toggle("selected", player === actor);
  }

  update(time: number): void {
    for (const { sums, cells } of this.rows.values()) {
      cells.forEach((cell, column) => {
        const value = sums[column] ? generationAt(sums[column], time) * 100 : 0;
        setText(cell, value >= 0.05 ? value.toFixed(1) : "·");
        cell.classList.toggle("none", value < 0.05);
      });
    }
  }
}
