/* The bar of all bosses, and what is known about the chosen one */
import statsData from "../data/boss-stats.json" with { type: "json" };
import { encounters, PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { element, formatTime, icon } from "../hud/dom.ts";
import { CATEGORIES, categoryOf } from "./log-filters.ts";
import { boxOf, durationsOf, ownSpecsOf, type StatisticsLog } from "./statistics.ts";

/** Those whose class in Elite Insights is not called like the boss */
const NAMES: Record<string, string> = {
  AetherbladeHideout: "Mai Trin",
  CosmicObservatory: "Dagda",
  NexusOfEternity: "Vloxx",
  TempleOfFebe: "Cerus",
  XunlaiJadeJunkyard: "Ankka",
};
const SHOWN_SPECS = 6;
/** The bar shows one of these at a time, the raids at first */
const PAGES = ["Raids", "Strikes", "Fractals"];
/** The categories of the raids end with their wing, all others except the fractals are strikes. */
const pageOf = (category: string) => (/\(W\d\)$/.test(category) ? 0 : category === "Fractals" ? 2 : 1);

const stats = statsData as Record<string, { health?: Record<string, number>; armor?: string; defiance?: string; hitbox?: number; attackDelay?: number | string; sort?: number } | undefined>;
const portraits = new Set(Object.keys(import.meta.glob("/public/bosses/*.webp")).map((path) => path.split("/").at(-1)!.replace(".webp", "")));

interface Boss {
  key: string;
  name: string;
  category: string;
  ids: string[];
}

function listBosses(): Boss[] {
  const bosses = new Map<string, Boss>();
  for (const [id, info] of Object.entries(encounters)) {
    if (!info || !portraits.has(info.key)) continue;
    const boss = bosses.get(info.key);
    if (boss) boss.ids.push(id);
    else bosses.set(info.key, { key: info.key, name: NAMES[info.key] ?? info.key.replace(/([a-z])([A-Z][a-z])/g, "$1 $2"), category: categoryOf(info.folder), ids: [id] });
  }
  /* within a wing in the order in which they are fought */
  const place = (boss: Boss) => Math.min(...boss.ids.map((id) => stats[id]?.sort ?? Infinity));
  return [...bosses.values()].sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || place(a) - place(b));
}

const portrait = (key: string, className: string) => icon(`bosses/${key}.webp`, className);

function card(title: string, note: string, ...content: HTMLElement[]): HTMLElement {
  return element(".boss-card", element("h3", title), element("small", note), ...content);
}

function bar(label: (Node | string)[], value: string, share: number, color?: string): HTMLElement {
  const fill = element("i");
  fill.style.width = `${share * 100}%`;
  if (color) fill.style.background = color;
  return element(".boss-bar-row", element("span.boss-bar-name", ...label), element("span.track", fill), element("span.value", value));
}

type Box = NonNullable<ReturnType<typeof boxOf>>;

/** On a scale from 0 to `scale`. The numbers are in its tooltip. */
function boxPlot(box: Box, scale: number, format: (value: number) => string, color?: string): HTMLElement {
  const root = element("span.box-plot", element("i.whisker"), element("i.box"), element("i.middle"));
  const place = (index: number, from: number, to = from) => {
    const part = root.children[index] as HTMLElement;
    part.style.left = `${(from / scale) * 100}%`;
    if (to > from) part.style.width = `${((to - from) / scale) * 100}%`;
  };
  place(0, box.min, box.max);
  place(1, box.q1, box.q3);
  place(2, box.median);
  if (color) root.style.setProperty("--color", color);
  root.title = `Lowest ${format(box.min)} · lower quarter ${format(box.q1)} · median ${format(box.median)} · upper quarter ${format(box.q3)} · highest ${format(box.max)}`;
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", root.title);
  return root;
}

export class BossPanel {
  readonly picker = element("nav.boss-picker");
  readonly root = element(".boss-panel");
  private readonly bosses = listBosses();
  private selected: Boss | undefined;
  /** Stays open while the panel is built again */
  private showsOwn = false;
  private readonly back = element("button.boss-back", "← All bosses");

  constructor(private readonly onSelect: () => void) {
    this.back.title = "Remove the choice of the boss and show all logs again";
    this.back.onclick = () => this.select(undefined);
    this.picker.setAttribute("aria-label", "Bosses");
    this.root.hidden = true;
    const groups = new Map<string, HTMLElement>();
    for (const boss of this.bosses) {
      let group = groups.get(boss.category);
      if (!group) groups.set(boss.category, (group = element(".boss-group")));
      const button = element("button", portrait(boss.key, "portrait"));
      button.title = `${boss.name} · ${boss.category}`;
      button.setAttribute("aria-label", boss.name);
      button.setAttribute("aria-pressed", "false");
      button.onclick = () => this.select(this.selected === boss ? undefined : boss);
      group.append(button);
    }

    const pages = PAGES.map((_, page) => element(".boss-page", ...[...groups].filter(([category]) => pageOf(category) === page).map(([, group]) => group)));
    const tabs = PAGES.map((name) => element("button", name));
    const showPage = (page: number) => {
      pages.forEach((shown, index) => (shown.hidden = index !== page));
      tabs.forEach((tab, index) => tab.setAttribute("aria-pressed", String(index === page)));
    };
    tabs.forEach((tab, page) => (tab.onclick = () => showPage(page)));
    showPage(0);
    this.picker.append(element(".boss-tabs", ...tabs), ...pages);
  }

  private select(boss: Boss | undefined): void {
    this.selected = boss;
    this.picker.querySelectorAll(".boss-group button").forEach((button) => button.setAttribute("aria-pressed", String(button.getAttribute("aria-label") === boss?.name)));
    this.onSelect();
  }

  get isActive(): boolean {
    return this.selected !== undefined;
  }

  fits(bossId: number): boolean {
    return !this.selected || this.selected.ids.includes(String(bossId));
  }

  /** How much damage the player did with each specialization, closed at first */
  private buildOwn(logs: StatisticsLog[]): HTMLElement[] {
    const specs = ownSpecsOf(logs)
      .filter((spec) => spec.dps.length > 0)
      .map((spec) => ({ ...spec, box: boxOf(spec.dps)! }))
      .sort((a, b) => b.box.median - a.box.median);
    if (specs.length === 0) return [];
    const scale = Math.max(1, ...specs.map((spec) => spec.box.max));
    const format = (value: number) => Math.round(value).toLocaleString();
    const rows = specs.map(({ spec, profession, dps, box }) =>
      element(".boss-own-row", element("span.boss-bar-name", icon(specIcon(spec, profession)), spec), boxPlot(box, scale, format, PROFESSION_COLORS[profession]), element("span.value", format(box.median)), element("small", dps.length === 1 ? "1 kill" : `${dps.length} kills`)),
    );
    const own = element("details.boss-card", element("summary", "Your classes"), element("small", "Your damage per second against the boss in kills, with the median. Point at a row for more."), ...rows);
    own.open = this.showsOwn;
    own.ontoggle = () => (this.showsOwn = own.open);
    return [own];
  }

  /** `logs` are those of the chosen boss that were read so far, `reading` says if there are more */
  show(logs: StatisticsLog[], reading: string): void {
    const boss = this.selected;
    this.root.hidden = !boss;
    if (!boss) return;

    /* of an encounter with several ids, the one with the most numbers is the boss */
    const found = boss.ids.flatMap((id) => stats[id] ?? []).sort((a, b) => Object.keys(b).length - Object.keys(a).length)[0];
    const fact = (label: string, value: string) => element(".boss-fact", element("small", label), element("b", value));
    const facts = [
      ...Object.entries(found?.health ?? {}).map(([mode, health]) => fact(`Health ${mode}`, health.toLocaleString())),
      ...[
        ["Armor", found?.armor],
        ["Defiance bar", found?.defiance],
        ["Hitbox", found?.hitbox?.toString()],
        ["Attack delay", found?.attackDelay && (typeof found.attackDelay === "number" ? `${found.attackDelay} s` : found.attackDelay)],
      ].flatMap(([label, value]) => (value ? [fact(label as string, String(value))] : [])),
    ];
    const head = element(".boss-head", portrait(boss.key, "figure"), element("div", element("h2", boss.name), element("p", boss.category), element(".boss-facts", ...facts), element("small.boss-source", "Armor, defiance bar, hitbox and attack delay as on gw2wingman")));
    const notice = reading ? [element("p.boss-reading", reading)] : [];
    if (logs.length === 0) {
      this.root.replaceChildren(this.back, head, ...notice);
      return;
    }

    const { kills, failures, best, median, average } = durationsOf(logs);
    const times: [string, number | undefined, string?][] = [["Best kill", best, "var(--gold)"], ["Median kill", median], ["Average kill", average]];
    const longest = Math.max(...times.map(([, time]) => time ?? 0));
    const duration = card("Duration", "Of the logs in the list", ...times.flatMap(([label, time, color]) => (time === undefined ? [] : [bar([label], formatTime(time), time / longest, color)])));

    const spread = boxOf(logs.filter(({ detail }) => detail.isKill).map(({ detail }) => detail.length));
    if (spread) duration.append(element(".boss-spread", element("small", "Spread of the kills"), boxPlot(spread, spread.max, formatTime), element(".boss-axis", element("span", "0:00"), element("span", formatTime(spread.max)))));

    const rate = kills / logs.length;
    const ring = element(".boss-ring", element("b", `${Math.round(rate * 100)}%`), element("small", "success rate"));
    ring.style.setProperty("--rate", `${rate * 100}%`);
    const success = card("Success rate", `${kills} kills · ${failures} fails`, ring);

    const specs = ownSpecsOf(logs).sort((a, b) => b.logs - a.logs);
    const total = specs.reduce((sum, spec) => sum + spec.logs, 0);
    const professions = card(
      "Your professions",
      "What you played in these logs",
      ...specs.slice(0, SHOWN_SPECS).map(({ spec, profession, logs: count }) => bar([icon(specIcon(spec, profession)), spec], `${((count / total) * 100).toFixed(1)}%`, count / specs[0].logs, PROFESSION_COLORS[profession])),
    );
    this.root.replaceChildren(this.back, head, ...notice, element(".boss-cards", duration, success, professions), ...this.buildOwn(logs));
  }
}
