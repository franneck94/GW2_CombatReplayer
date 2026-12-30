/* The damage of one player, like the window that arcdps opens for a click on them */
import { PROFESSION_COLORS } from "../data/index.ts";
import { damageAt, perSecond, type DamageTarget } from "../replay/damage.ts";
import { damageGraph, hitStats, skillDamage } from "../replay/damage-details.ts";
import { HitKind, type Actor, type DamageSum, type Replay } from "../replay/model.ts";
import { formatDamage } from "./damage-meter.ts";
import { element, setStyle, setText } from "./dom.ts";

/** In milliseconds of the fight. Adding up all hits for every picture would be a waste. */
const UPDATE_INTERVAL = 250;
/** The graph has a line at each third of its height. */
const LINES = [3, 2, 1];
const SVG = "http://www.w3.org/2000/svg";

const STATS: [name: string, title?: string][] = [
  ["dps out"],
  ["dps in", "Damage per second that the player took"],
  ["dps uptime", "In how many of the seconds the player did damage"],
  ["cancel count", "Skills that were cancelled before they did something"],
  ["cancel time", "How much of the fight went into them"],
  ["crit", "Of the strikes, without conditions"],
  ["glance"],
  ["ninety", "Strikes while the player had more than 90% health"],
  ["fifty", "Strikes on a target with less than 50% health"],
  ["moving", "Strikes while the player was moving"],
  ["flanking"],
  ["interrupts"],
  ["misses"],
  ["blocks"],
  ["absorbs"],
  ["evades"],
];
/** The first ones of a group, with a gap above */
const GROUPS = new Set(["dps uptime", "cancel count", "crit", "interrupts"]);

/** Like 5m02s */
function formatLength(milliseconds: number): string {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(seconds / 60)}m${String(seconds % 60).padStart(2, "0")}s`;
}

const formatPercent = (part: number) => `${(part * 100).toFixed(2)}%`;

interface SkillRow {
  root: HTMLElement;
  all: HTMLElement;
  boss: HTMLElement;
  name: HTMLElement;
  amount: HTMLElement;
}

export class DamageWindow {
  readonly root = element(".damage-window");
  /** Where it can be grabbed to drag it */
  readonly head: HTMLElement;
  private readonly title = element("span");
  private readonly stats = new Map<string, HTMLElement>();
  private readonly lines = LINES.map(() => element(".line"));
  private readonly curves = { all: document.createElementNS(SVG, "polyline"), boss: document.createElementNS(SVG, "polyline") };
  private readonly now = element(".now");
  private readonly list = element(".skill-list");
  private readonly rows: SkillRow[] = [];
  private sum: DamageSum | undefined;
  /** What the graph was drawn for, and when the rest was written */
  private drawn: DamageTarget | undefined;
  private written = Number.NaN;

  constructor(
    private readonly replay: Replay,
    private readonly nameOf: (actor: Actor) => string,
  ) {
    const close = element("button", "×");
    close.title = "Close";
    close.setAttribute("aria-label", "Close");
    close.onclick = () => (this.root.hidden = true);
    this.head = element(".head", this.title, close);
    this.head.title = "Drag to move this window, double click to put it back";

    const stats = element(".stats");
    /* a report has no single hits */
    for (const [name, title = ""] of replay.boons ? STATS : STATS.slice(0, 1)) {
      const value = element("span");
      const stat = element(`.stat${GROUPS.has(name) ? ".gap" : ""}`, element("span", name), value);
      stat.title = title;
      this.stats.set(name, value);
      stats.append(stat);
    }

    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 1 1");
    svg.setAttribute("preserveAspectRatio", "none");
    this.curves.boss.classList.add("boss");
    svg.append(this.curves.boss, this.curves.all);
    this.lines.forEach((line, index) => setStyle(line, "top", `${(index / LINES.length) * 100}%`));
    const graph = element(".graph", ...this.lines, this.now);
    graph.append(svg);
    graph.title = "Damage per second over the fight. The darker line is the damage on the bosses.";
    if (!replay.boons) this.list.append(element(".message", "A report does not tell when each skill did damage."));
    this.root.append(this.head, element(".body", stats, element(".main", graph, this.list)));
    this.root.hidden = true;
  }

  /** Shows this player, or closes the window if it already does. */
  toggle(player: number): void {
    this.root.hidden = !this.root.hidden && this.sum?.player === player;
    this.sum = this.replay.damage.find((sum) => sum.player === player);
    this.drawn = undefined;
    setStyle(this.root, "--color", PROFESSION_COLORS[this.replay.actors[player].profession] ?? "#8a8578");
  }

  update(time: number, target: DamageTarget): void {
    if (this.root.hidden || !this.sum) return;
    setText(this.title, `${this.nameOf(this.replay.actors[this.sum.player])} (time: ${formatLength(time)})`);
    setStyle(this.now, "left", `${((time / this.replay.end) * 100).toFixed(2)}%`);
    if (this.drawn === target && Math.abs(time - this.written) < UPDATE_INTERVAL) return;
    if (this.drawn !== target) this.draw(this.sum, target);
    this.drawn = target;
    this.written = time;
    this.writeStat("dps out", formatDamage(Math.round(perSecond(damageAt(this.sum, time, target), time))));
    if (!this.replay.boons) return;
    this.writeStats(this.sum, time);
    this.writeSkills(this.sum, time, target);
  }

  private draw(sum: DamageSum, target: DamageTarget): void {
    const values = damageGraph(sum, this.replay.end, target);
    const top = Math.max(1, ...values);
    const pointsOf = (list: number[]) => list.map((value, index) => `${((index + 0.5) / list.length).toFixed(4)},${(1 - value / top).toFixed(4)}`).join(" ");
    this.curves.all.setAttribute("points", pointsOf(values));
    this.curves.boss.setAttribute("points", target === "boss" ? "" : pointsOf(damageGraph(sum, this.replay.end, "boss")));
    this.lines.forEach((line, index) => setText(line, String(Math.round((top * LINES[index]) / LINES.length))));
  }

  private writeStat(name: string, text: string, isNone = false): void {
    const node = this.stats.get(name)!;
    setText(node, text);
    node.parentElement!.classList.toggle("none", isNone);
  }

  private writeStats(sum: DamageSum, time: number): void {
    const { damageIn, uptime, cancelled, cancelTime, traits, failed } = hitStats(this.replay, sum, time);
    const taken = Math.round(perSecond(damageIn, time));
    this.writeStat("dps in", formatDamage(taken), taken === 0);
    this.writeStat("cancel count", String(cancelled), cancelled === 0);
    const parts = { "dps uptime": uptime, "cancel time": cancelTime, crit: traits.Critical, glance: traits.Glancing, ninety: traits.Ninety, fifty: traits.Fifty, moving: traits.Moving, flanking: traits.Flanking };
    for (const [name, part] of Object.entries(parts)) this.writeStat(name, formatPercent(part), part === 0);
    const kinds = { interrupts: HitKind.Interrupt, misses: HitKind.Miss, blocks: HitKind.Block, absorbs: HitKind.Absorb, evades: HitKind.Evade };
    for (const [name, kind] of Object.entries(kinds)) this.writeStat(name, String(failed.get(kind) ?? 0), !failed.has(kind));
  }

  private writeSkills(sum: DamageSum, time: number, target: DamageTarget): void {
    const skills = skillDamage(this.replay, sum, time, target);
    while (this.rows.length < skills.length) this.addRow();
    this.rows.forEach((row, index) => {
      const entry = skills[index];
      row.root.hidden = !entry;
      if (!entry) return;
      const { skill, damage, boss, perCastSecond, share } = entry;
      row.root.dataset.skill = String(skill);
      const widthOf = (amount: number) => `${((amount / skills[0].damage) * 100).toFixed(1)}%`;
      setStyle(row.all, "width", widthOf(damage));
      setStyle(row.boss, "width", widthOf(boss));
      setText(row.name, this.replay.skillNames[skill] || `Skill ${skill}`);
      setText(row.amount, `${formatDamage(Math.round(damage))} (${formatDamage(Math.round(perCastSecond))}/as, ${(share * 100).toFixed(1)}%)`);
    });
  }

  private addRow(): void {
    const [all, boss, name, amount] = [element(".fill"), element(".fill"), element("span.name"), element("span")];
    amount.title = "Damage, damage per second of casting the skill, and its share of the damage of the player";
    const root = element(".skill-row", all, boss, element("span.rank", `${this.rows.length + 1}:`), name, amount);
    this.rows.push({ root, all, boss, name, amount });
    this.list.append(root);
  }
}
