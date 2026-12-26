/* The damage of the squad up to the moment of the replay, like the window of the arcdps add-on */
import { PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { damageTable, type DamageTarget } from "../replay/damage.ts";
import { CONJURED_SWORD, type Actor, type Replay } from "../replay/model.ts";
import { element, icon, setStyle, setText } from "./dom.ts";

export type MeterMode = DamageTarget | "off";

const MODES: [mode: DamageTarget, label: string, title: string][] = [
  ["boss", "Boss", "Damage on the bosses only"],
  ["all", "All", "Damage on every enemy"],
];

interface Row {
  root: HTMLElement;
  name: HTMLElement;
  damage: HTMLElement;
  dps: HTMLElement;
  share: HTMLElement;
}

/** Like 16.24M or 812.4k */
function formatDamage(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}k`;
  return String(value);
}

const formatDps = (value: number) => Math.round(value).toLocaleString("en-US");

function buildRow(root: HTMLElement, ...start: Node[]): Row {
  const name = element("span.name");
  const [damage, dps, share] = [element("span.number"), element("span.number"), element("span.number")];
  root.append(element(".fill"), ...start, name, damage, dps, share);
  return { root, name, damage, dps, share };
}

export class DamageMeter {
  readonly root = element(".damage-meter");
  private readonly rows = new Map<number, Row>();
  private readonly total: Row;
  private readonly buttons = new Map<DamageTarget, HTMLButtonElement>();
  /** Without any damage on a boss, as in fights without one, everything is shown. */
  private readonly hasBoss: boolean;
  private mode: MeterMode = "boss";

  constructor(
    private readonly replay: Replay,
    onMode: (mode: MeterMode) => void,
    onSelect: (actor: number) => void,
  ) {
    this.hasBoss = replay.damage.some((sum) => (sum.boss.at(-1) ?? 0) > 0);
    const buttons = MODES.map(([mode, label, title]) => {
      const button = element("button.mode", label);
      button.title = title;
      button.onclick = () => onMode(mode);
      this.buttons.set(mode, button);
      return button;
    });
    if (!this.hasBoss) {
      this.buttons.get("boss")!.disabled = true;
      this.buttons.get("boss")!.title = "Nobody damaged a boss in this fight";
    }
    const close = element("button.mode", "×");
    close.title = "Close the damage meter, the settings open it again";
    close.onclick = () => onMode("off");

    const list = element(".rows");
    for (const sum of replay.damage) {
      const actor: Actor | undefined = replay.actors[sum.player];
      /* the swords have no icon, but their name starts where the others do */
      const row = buildRow(element("button.row"), actor ? icon(specIcon(actor.spec, actor.profession), "spec") : element("span.spec"));
      if (actor) {
        row.root.dataset.profession = actor.profession;
        row.root.onclick = () => onSelect(actor.id);
      }
      setStyle(row.root, "--color", PROFESSION_COLORS[actor?.profession ?? ""] ?? "#8a8578");
      this.rows.set(sum.player, row);
      list.append(row.root);
    }
    this.total = buildRow(element(".row.total"));
    setText(this.total.name, "Squad");
    const heads = ["Damage", "DPS", "%"].map((label) => element("span.number", label));
    this.root.append(element(".head", element("span.title", "Damage"), ...buttons, close), element(".columns", ...heads), list, this.total.root);
  }

  /** What is counted, also for those who show it elsewhere */
  get target(): DamageTarget {
    return this.mode === "boss" && this.hasBoss ? "boss" : "all";
  }

  setMode(mode: MeterMode): void {
    this.mode = mode;
    this.root.hidden = mode === "off";
    for (const [key, button] of this.buttons) button.classList.toggle("selected", key === this.target);
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const [player, row] of this.rows) setText(row.name, player === CONJURED_SWORD ? "Conjured swords" : nameOf(this.replay.actors[player]));
  }

  select(actor: number): void {
    for (const [player, row] of this.rows) row.root.classList.toggle("selected", player === actor);
  }

  update(time: number): void {
    if (this.mode === "off") return;
    const table = damageTable(this.replay.damage, time, this.target);
    const most = table.rows[0]?.damage ?? 0;
    table.rows.forEach(({ player, damage, dps, share }, index) => {
      const row = this.rows.get(player)!;
      setStyle(row.root, "order", String(index));
      /* the bars compare with the first one */
      setStyle(row.root, "--part", `${(most > 0 ? (damage / most) * 100 : 0).toFixed(1)}%`);
      this.write(row, damage, dps, share);
    });
    this.write(this.total, table.damage, table.dps, table.damage > 0 ? 1 : 0);
  }

  private write(row: Row, damage: number, dps: number, share: number): void {
    setText(row.damage, formatDamage(damage));
    setText(row.dps, formatDps(dps));
    setText(row.share, `${(share * 100).toFixed(1)}`);
  }
}
