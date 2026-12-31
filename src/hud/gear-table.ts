/* The tab of the damage meter with the buffs of relics, sigils, runes and writs: how long each player had them, up to the moment of the replay */
import { buffs, iconUrl, PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { activeWrit, gearBuffs, Uptime, WRIT, WRIT_HEALTH, type GearBuff } from "../replay/gear.ts";
import type { Actor, Replay } from "../replay/model.ts";
import { element, icon, setStyle, setText } from "./dom.ts";

interface Row {
  root: HTMLElement;
  name: HTMLElement;
  /** Without one, the player never had the buff */
  cells: { root: HTMLElement; uptime?: Uptime }[];
}

export class GearTable {
  /* it looks like the table of the mechanics */
  readonly root = element(".mechanics.gear");
  /** Only what somebody had in this fight */
  readonly gear: GearBuff[];
  private readonly players: Actor[];
  private readonly rows = new Map<number, Row>();

  constructor(replay: Replay, onSelect: (actor: number) => void) {
    this.players = replay.actors.filter((actor) => actor.kind === "player").sort((a, b) => a.subgroup - b.subgroup);
    this.gear = gearBuffs(this.players);
    setStyle(this.root, "--columns", String(this.gear.length));
    const heads = this.gear.map(({ buff, info }) => {
      const head = element("span.number", icon(iconUrl(info.icon), "spec"));
      head.dataset.buff = String(buff);
      const what = WRIT.test(info.name) ? `How much of the fight its bonus worked, above ${WRIT_HEALTH}% health` : info.stacking ? "Average number of stacks" : "How much of the fight the player had it";
      head.dataset.note = `${what}, without the time that they were dead`;
      return head;
    });
    /* the heads are in the list, so that they stay above their columns next to a scrollbar */
    const list = element(".rows", element(".columns", ...heads));
    let subgroup: number | undefined;
    for (const actor of this.players) {
      if (actor.subgroup !== subgroup) list.append(element(".subgroup", `Subgroup ${(subgroup = actor.subgroup)}`));
      const name = element("span.name");
      const cells = this.gear.map(({ buff }) => {
        const track = actor.buffs.find((entry) => entry.buff === buff);
        const counted = track && (WRIT.test(buffs[buff]!.name) ? activeWrit(actor.health, track) : track);
        return { root: element("span.number.none", "·"), uptime: counted && new Uptime(actor, counted) };
      });
      const root = element("button.row", icon(specIcon(actor.spec, actor.profession), "spec"), name, ...cells.map((cell) => cell.root));
      root.onclick = () => onSelect(actor.id);
      setStyle(root, "--color", PROFESSION_COLORS[actor.profession] ?? "#8a8578");
      this.rows.set(actor.id, { root, name, cells });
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
    for (const { cells } of this.rows.values()) {
      cells.forEach(({ root, uptime }, column) => {
        if (!uptime) return;
        const { part, stacks } = uptime.at(time);
        const isNone = part < 0.0005;
        setText(root, isNone ? "·" : this.gear[column].info.stacking ? stacks.toFixed(1) : `${(part * 100).toFixed(1)}%`);
        root.classList.toggle("none", isNone);
      });
    }
  }
}
