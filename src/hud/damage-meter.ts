/* The damage or the CC of the squad up to the moment of the replay, like the window of the arcdps add-on, the mechanics of the boss, who gave the boons and the uptimes of gear and writs */
import { PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { damageTable, type DamageTarget } from "../replay/damage.ts";
import { BoonTable } from "./boon-table.ts";
import { CONJURED_SWORD, type Actor, type DamageSum, type Replay } from "../replay/model.ts";
import { element, icon, setStyle, setText } from "./dom.ts";
import { GearTable } from "./gear-table.ts";
import { MechanicsTable } from "./mechanics-table.ts";

export type MeterMode = DamageTarget | "off";
export type MeterValue = "damage" | "cc" | "boons" | "gear" | "mechanics";

const VALUES: [value: MeterValue, label: string, title: string][] = [
  ["damage", "Damage", "Damage and damage per second"],
  ["cc", "CC", "Damage on defiance bars"],
  ["boons", "Boons", "Who gave their subgroup Quickness and Alacrity"],
  ["gear", "Uptimes", "How long the players had the buffs of their relics, sigils, runes and writs"],
  ["mechanics", "Mechanics", "Whom the mechanics of the boss hit or chose"],
];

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
export function formatDamage(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}k`;
  return String(value);
}

const formatWhole = (value: number) => Math.round(value).toLocaleString("en-US");

function buildRow(root: HTMLElement, ...start: Node[]): Row {
  const name = element("span.name");
  const [damage, dps, share] = [element("span.number"), element("span.number.dps"), element("span.number")];
  root.append(element(".fill"), ...start, name, damage, dps, share);
  return { root, name, damage, dps, share };
}

export class DamageMeter {
  readonly root = element(".damage-meter");
  /** Where it can be grabbed to drag it */
  readonly head: HTMLElement;
  private readonly mechanics: MechanicsTable;
  private readonly boons: BoonTable;
  private readonly gear: GearTable;
  /** What only the tables of damage and CC have */
  private readonly damageParts: HTMLElement[];
  private readonly rows = new Map<number, Row>();
  private readonly total: Row;
  private readonly buttons = new Map<DamageTarget, HTMLButtonElement>();
  private readonly valueButtons = new Map<MeterValue, HTMLButtonElement>();
  private readonly heading = element("span.number");
  /** Without any damage on a boss, as in fights without one, everything is shown. The same goes for CC. */
  private readonly hasBoss: Record<"damage" | "cc", boolean>;
  private mode: MeterMode = "boss";
  private value: MeterValue = "damage";

  constructor(
    private readonly replay: Replay,
    onMode: (mode: MeterMode) => void,
    onValue: (value: MeterValue) => void,
    onSelect: (actor: number) => void,
    /** A click on the damage of a player */
    onDetails: (actor: number) => void,
  ) {
    const hitsBoss = (sums: DamageSum[]) => sums.some((sum) => (sum.boss.at(-1) ?? 0) > 0);
    this.hasBoss = { damage: hitsBoss(replay.damage), cc: hitsBoss(replay.cc) };
    const values = VALUES.map(([value, label, title]) => {
      const button = element("button.mode", label);
      button.title = title;
      button.onclick = () => onValue(value);
      this.valueButtons.set(value, button);
      return button;
    });
    const buttons = MODES.map(([mode, label, title]) => {
      const button = element("button.mode", label);
      button.title = title;
      button.onclick = () => onMode(mode);
      this.buttons.set(mode, button);
      return button;
    });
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
        row.root.onclick = () => {
          onSelect(actor.id);
          if (this.value === "damage") onDetails(actor.id);
        };
      }
      setStyle(row.root, "--color", PROFESSION_COLORS[actor?.profession ?? ""] ?? "#8a8578");
      this.rows.set(sum.player, row);
      list.append(row.root);
    }
    this.total = buildRow(element(".row.total"));
    setText(this.total.name, "Squad");
    const heads = [this.heading, element("span.number.dps", "DPS"), element("span.number", "%")];
    this.head = element(".head", ...values, element("span.space"), ...buttons, close);
    this.head.title = "Drag to move this window, double click to put it back";
    this.damageParts = [element(".columns", ...heads), list, this.total.root];
    this.mechanics = new MechanicsTable(replay, onSelect);
    const tab = this.valueButtons.get("mechanics")!;
    tab.disabled = !replay.mechanics?.length;
    if (tab.disabled) tab.title = "No mechanics are counted in this fight";
    this.boons = new BoonTable(replay, onSelect);
    const boonTab = this.valueButtons.get("boons")!;
    boonTab.disabled = !replay.boons;
    if (boonTab.disabled) boonTab.title = "A report does not tell when the boons were given";
    this.gear = new GearTable(replay, onSelect);
    const gearTab = this.valueButtons.get("gear")!;
    gearTab.disabled = this.gear.gear.length === 0;
    if (gearTab.disabled) gearTab.title = "Nobody had a buff of a relic, a sigil, a rune or a writ in this fight";
    this.root.append(this.head, ...this.damageParts, this.boons.root, this.gear.root, this.mechanics.root);
  }

  /** What damage is counted, also for those who show it elsewhere */
  get target(): DamageTarget {
    return this.targetOf("damage");
  }

  private targetOf(value: MeterValue): DamageTarget {
    return this.mode === "boss" && this.hasBoss[value === "cc" ? "cc" : "damage"] ? "boss" : "all";
  }

  show(mode: MeterMode, value: MeterValue): void {
    this.mode = mode;
    /* the choice stays for the next fight, which can have mechanics again */
    this.value = this.valueButtons.get(value)?.disabled ? "damage" : value;
    value = this.value;
    const isSum = value === "damage" || value === "cc";
    for (const part of this.damageParts) part.hidden = !isSum;
    this.mechanics.root.hidden = value !== "mechanics";
    this.boons.root.hidden = value !== "boons";
    this.gear.root.hidden = value !== "gear";
    for (const button of this.buttons.values()) button.hidden = !isSum;
    this.root.hidden = mode === "off";
    this.root.classList.toggle("cc", value === "cc");
    setText(this.heading, value === "cc" ? "CC" : "Damage");
    for (const [key, button] of this.valueButtons) button.classList.toggle("selected", key === value);
    for (const [key, button] of this.buttons) button.classList.toggle("selected", key === this.targetOf(value));
    const boss = this.buttons.get("boss")!;
    boss.disabled = !this.hasBoss[value === "cc" ? "cc" : "damage"];
    boss.title = boss.disabled ? (value === "cc" ? "Nobody did CC on a boss in this fight" : "Nobody damaged a boss in this fight") : MODES[0][2];
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const [player, row] of this.rows) setText(row.name, player === CONJURED_SWORD ? "Conjured swords" : nameOf(this.replay.actors[player]));
    this.mechanics.setNames(nameOf);
    this.boons.setNames(nameOf);
    this.gear.setNames(nameOf);
  }

  select(actor: number): void {
    for (const [player, row] of this.rows) row.root.classList.toggle("selected", player === actor);
    this.mechanics.select(actor);
    this.boons.select(actor);
    this.gear.select(actor);
  }

  update(time: number): void {
    if (this.mode === "off") return;
    if (this.value !== "damage" && this.value !== "cc") {
      ({ boons: this.boons, gear: this.gear, mechanics: this.mechanics })[this.value].update(time);
      return;
    }
    const table = damageTable(this.value === "cc" ? this.replay.cc : this.replay.damage, time, this.targetOf(this.value));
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
    setText(row.damage, this.value === "cc" ? formatWhole(damage) : formatDamage(damage));
    setText(row.dps, formatWhole(dps));
    setText(row.share, `${(share * 100).toFixed(1)}`);
  }
}
