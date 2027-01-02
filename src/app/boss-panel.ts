/* The bar of all bosses, and what is known about the chosen one */
import { comparableOf, openCompareDialog } from "./compare-dialog.ts";
import statsData from "../data/boss-stats.json" with { type: "json" };
import patches from "../data/patches.json" with { type: "json" };
import { encounters, PROFESSION_COLORS, specIcon } from "../data/index.ts";
import { element, formatTime, icon } from "../hud/dom.ts";
import { CATEGORIES, categoryOf } from "./log-filters.ts";
import { boxOf, dayOf, durationsOf, ownSpecsOf, type StatisticsLog } from "./statistics.ts";

/** Those whose class in Elite Insights is not called like the boss */
const NAMES: Record<string, string> = {
  AetherbladeHideout: "Mai Trin",
  CosmicObservatory: "Dagda",
  NexusOfEternity: "Vloxx",
  TempleOfFebe: "Cerus",
  WhisperOfJormag: "Whisper of Jormag",
  XunlaiJadeJunkyard: "Ankka",
};
const ABBREVIATIONS: Record<string, string> = {
  Boneskinner: "BS",
  WhisperOfJormag: "WJ",
};
const SHOWN_SPECS = 6;
const WINGMAN_PAGE = "https://gw2wingman.nevermindcreations.de/boss/";
/** The first one takes all logs together */
const MODE_CHOICES = ["All", "NM", "CM", "LCM"];
/** The second one only takes the logs since the latest balance patch */
const PERIOD_CHOICES = ["All time", "This patch"];
/** The bar shows one of these at a time, the raids at first */
const PAGES = ["Raids", "Strikes", "Fractals"];
/** The categories of the raids end with their wing, all others except the fractals are strikes. */
const pageOf = (category: string) => (/\(W\d\)$/.test(category) ? 0 : category === "Fractals" ? 2 : 1);
const FRACTAL_LEVELS: Record<string, number> = {
  Nightmare: 94,
  Kinfall: 95,
  ShatteredObservatory: 97,
  SunquaPeak: 98,
  SilentSurf: 99,
  SolitaryThrone: 94,
  TheLonelyTower: 100,
};

export function fractalTitle(folder: string): string {
  const fractal = folder.slice("Fractals/".length);
  return String(FRACTAL_LEVELS[fractal] ?? fractal.replace(/([a-z])([A-Z])/g, "$1 $2"));
}

export function bossTooltip(name: string, category: string): string {
  const wing = category.match(/\(W(\d+)\)$/)?.[1];
  return wing ? `${name} · W${wing}` : name;
}

const stats = statsData as Record<string, { health?: Record<string, number>; armor?: string; defiance?: string; hitbox?: number; attackDelay?: number | string; sort?: number; wingman?: string } | undefined>;
const portraits = new Set(Object.keys(import.meta.glob("/public/bosses/*.webp")).map((path) => path.split("/").at(-1)!.replace(".webp", "")));

interface Boss {
  key: string;
  name: string;
  category: string;
  section?: string;
  ids: string[];
}

function listBosses(): Boss[] {
  const bosses = new Map<string, Boss>();
  for (const [id, info] of Object.entries(encounters)) {
    if (!info) continue;
    const category = categoryOf(info.folder, info.key);
    if (!portraits.has(info.key) && !(category === "Icebrood Saga" && stats[id])) continue;
    const boss = bosses.get(info.key);
    if (boss) boss.ids.push(id);
    else bosses.set(info.key, { key: info.key, name: NAMES[info.key] ?? info.key.replace(/([a-z])([A-Z][a-z])/g, "$1 $2"), category, section: category === "Fractals" ? fractalTitle(info.folder) : undefined, ids: [id] });
  }
  /* within a wing in the order in which they are fought */
  const place = (boss: Boss) => Math.min(...boss.ids.map((id) => stats[id]?.sort ?? Infinity));
  return [...bosses.values()].sort((a, b) => {
    const category = CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category);
    if (category) return category;
    if (a.category === "Fractals" && b.category === "Fractals" && a.section !== b.section) {
      const levelOf = (boss: Boss) => Number.isFinite(Number(boss.section)) ? Number(boss.section) : Infinity;
      return levelOf(a) - levelOf(b) || (a.section ?? "").localeCompare(b.section ?? "");
    }
    return place(a) - place(b);
  });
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
  private readonly showPage: (page: number) => void;
  /** Stays open while the panel is built again */
  private showsOwn = false;
  /** Of the numbers of the chosen boss */
  private mode = MODE_CHOICES[0];
  /** Stays when another boss is chosen */
  private period = PERIOD_CHOICES[0];
  private logs: StatisticsLog[] = [];
  private hidesFailed = false;
  private reading = "";
  /** The log from the command line, which is set against the others */
  private given: Pick<StatisticsLog, "path" | "detail"> | undefined;
  private readonly modes = element(".boss-modes");
  private readonly periods = element(".boss-modes");
  /** What the filters of the list take away from the numbers, empty without any */
  private filtered = "";
  private readonly back = element("button.boss-back", "← All bosses");

  constructor(private readonly onSelect: () => void, private readonly onOpen: (path: string) => void, private readonly onCompare: (left: string, right: string) => void) {
    this.back.title = "Remove the choice of the boss and show all logs again";
    this.back.onclick = () => this.select(undefined);
    this.modes.setAttribute("aria-label", "Mode of the numbers");
    this.modes.append(
      ...MODE_CHOICES.map((mode) => {
        const button = element("button", mode);
        button.onclick = () => {
          this.mode = mode;
          this.draw();
        };
        return button;
      }),
    );
    this.periods.setAttribute("aria-label", "Time of the numbers");
    const [since, patch] = patches.at(-1)!;
    this.periods.append(
      ...PERIOD_CHOICES.map((period, index) => {
        const button = element("button", period);
        if (index === 1) button.title = `${patch}, since ${since}`;
        button.onclick = () => {
          this.period = period;
          this.draw();
        };
        return button;
      }),
    );
    this.picker.setAttribute("aria-label", "Bosses");
    this.root.hidden = true;
    const groups = new Map<string, { category: string; section?: string; group: HTMLElement }>();
    for (const boss of this.bosses) {
      const key = boss.category === "Fractals" ? `Fractals:${boss.section}` : boss.category;
      let entry = groups.get(key);
      if (!entry) groups.set(key, (entry = { category: boss.category, section: boss.section, group: element(".boss-group") }));
      const picture = portraits.has(boss.key) ? portrait(boss.key, "portrait") : element(".portrait.placeholder", ABBREVIATIONS[boss.key] ?? boss.name.slice(0, 2).toUpperCase());
      const button = element("button", picture);
      button.dataset.bossKey = boss.key;
      button.dataset.tooltip = bossTooltip(boss.name, boss.category);
      button.setAttribute("aria-label", button.dataset.tooltip);
      button.setAttribute("aria-pressed", "false");
      button.onclick = () => this.select(this.selected === boss ? undefined : boss);
      entry.group.append(button);
    }

    const pages = PAGES.map((_, page) =>
      element(
        ".boss-page",
        ...[...groups.values()]
          .filter(({ category }) => pageOf(category) === page)
          .map(({ category, section, group }) => (category === "Fractals" && section ? element(".boss-subsection", element("h3", section), group) : group)),
      ),
    );
    const tabs = PAGES.map((name) => element("button", name));
    const showPage = (page: number) => {
      pages.forEach((shown, index) => (shown.hidden = index !== page));
      tabs.forEach((tab, index) => tab.setAttribute("aria-pressed", String(index === page)));
    };
    tabs.forEach((tab, page) => (tab.onclick = () => showPage(page)));
    showPage(0);
    this.showPage = showPage;
    this.picker.append(element(".boss-tabs", ...tabs), ...pages);
  }

  /** As at the start, without a chosen boss */
  reset(): void {
    this.showPage(0);
    this.select(undefined);
  }

  /** Chooses the boss with this id, or none if the bar does not have it */
  choose(bossId: number): void {
    const boss = this.bosses.find(({ ids }) => ids.includes(String(bossId)));
    if (boss) this.showPage(pageOf(boss.category));
    this.select(boss);
  }

  private select(boss: Boss | undefined): void {
    this.selected = boss;
    this.mode = MODE_CHOICES[0];
    this.picker.querySelectorAll(".boss-group button").forEach((button) => button.setAttribute("aria-pressed", String((button as HTMLButtonElement).dataset.bossKey === boss?.key)));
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
  show(logs: StatisticsLog[], reading: string, hidesFailed: boolean, given?: Pick<StatisticsLog, "path" | "detail">, filtered = ""): void {
    this.given = given;
    this.filtered = filtered;
    this.hidesFailed = hidesFailed;
    this.logs = logs;
    this.reading = reading;
    this.draw();
  }

  private draw(): void {
    const { reading } = this;
    const boss = this.selected;
    this.root.hidden = !boss;
    if (!boss) return;

    const isAll = this.mode === MODE_CHOICES[0];
    const inPatch = this.logs.filter(({ date }) => date && dayOf(date) >= patches.at(-1)![0]);
    const inPeriod = this.period === PERIOD_CHOICES[0] ? this.logs : inPatch;
    for (const button of this.periods.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.textContent === this.period));
      button.disabled = button.textContent !== PERIOD_CHOICES[0] && button.textContent !== this.period && inPatch.length === 0;
    }
    for (const button of this.modes.querySelectorAll("button")) {
      const mode = button.textContent;
      button.setAttribute("aria-pressed", String(mode === this.mode));
      /* there is nothing to show for a mode without logs */
      button.disabled = mode !== MODE_CHOICES[0] && mode !== this.mode && !inPeriod.some(({ detail }) => detail.mode === mode);
    }
    const logs = isAll ? inPeriod : inPeriod.filter(({ detail }) => detail.mode === this.mode);

    /* of an encounter with several ids, the one with the most numbers is the boss */
    const found = boss.ids.flatMap((id) => stats[id] ?? []).sort((a, b) => Object.keys(b).length - Object.keys(a).length)[0];
    const fact = (label: string, value: string) => element(".boss-fact", element("small", label), element("b", value));
    const facts = [
      ...Object.entries(found?.health ?? {}).filter(([mode]) => isAll || mode === this.mode).map(([mode, health]) => fact(`Health ${mode}`, health.toLocaleString())),
      ...[
        ["Armor", found?.armor],
        ["Defiance bar", found?.defiance],
        ["Hitbox", found?.hitbox?.toString()],
        ["Attack delay", found?.attackDelay && (typeof found.attackDelay === "number" ? `${found.attackDelay} s` : found.attackDelay)],
      ].flatMap(([label, value]) => (value ? [fact(label as string, String(value))] : [])),
    ];
    const head = element(".boss-head", portrait(boss.key, "figure"), element("div", element("h2", boss.name), element("p", boss.category), element(".boss-facts", ...facts), element("small.boss-source", "Armor, defiance bar, hitbox and attack delay as on gw2wingman")));
    if (found?.wingman) {
      const link = element("a.boss-wingman", "Open on gw2wingman ↗");
      link.href = WINGMAN_PAGE + found.wingman;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      head.append(link);
    }
    const compared = this.hidesFailed ? this.logs.filter(({ detail }) => detail.isKill) : this.logs;
    const compare = element("button.boss-compare", "Compare two logs");
    compare.disabled = comparableOf(compared).size === 0;
    compare.title = compare.disabled ? "Needs two logs of the same mode" : "Both on their map, side by side";
    compare.onclick = () => openCompareDialog(boss.name, compared, this.onCompare);
    head.append(compare);
    const notice = reading ? [element("p.boss-reading", reading)] : [];
    const choices = element(".boss-choices", ...(this.filtered ? [element("span.filter-note", `Filtered: ${this.filtered}`)] : []), this.periods, this.modes);
    if (logs.length === 0) {
      this.root.replaceChildren(this.back, choices, head, ...notice);
      return;
    }

    const { kills, failures, best, median, average } = durationsOf(logs);
    const spread = boxOf(logs.filter(({ detail }) => detail.isKill).map(({ detail }) => detail.length));
    const times: [string, number | undefined, string?][] = [["Best kill", best, "var(--gold)"], ["Median kill", median], ["Average kill", average], ["Slowest kill", spread?.max]];
    /* times of another mode do not compare */
    const given = isAll || this.given?.detail.mode === this.mode ? this.given?.detail : undefined;
    const givenLabel = given?.isKill ? "This kill" : "This try";
    if (given) times.unshift([givenLabel, given.length, "var(--text)"]);
    const longest = Math.max(...times.map(([, time]) => time ?? 0));
    const byLength = logs.filter(({ detail }) => detail.isKill).sort((a, b) => a.detail.length - b.detail.length);
    /* the median can lie between two kills, then the nearer or faster one is opened */
    const offMedian = ({ detail }: StatisticsLog) => Math.abs(detail.length - median!);
    const opened: Record<string, string | undefined> = {
      [givenLabel]: this.given?.path,
      "Best kill": byLength[0]?.path,
      "Median kill": byLength.toSorted((a, b) => offMedian(a) - offMedian(b))[0]?.path,
      "Slowest kill": byLength.at(-1)?.path,
    };
    const duration = card("Duration", "Of the logs in the list", ...times.flatMap(([label, time, color]) => {
      if (time === undefined) return [];
      const row = bar([label], formatTime(time), time / longest, color);
      const path = opened[label];
      if (!path) return [row];
      const button = element("button.boss-open", ...row.childNodes);
      button.className += " boss-bar-row";
      button.title = "Watch this replay";
      button.onclick = () => this.onOpen(path);
      return [button];
    }));

    if (spread) {
      const scale = Math.max(spread.max, given?.isKill ? given.length : 0);
      const plot = boxPlot(spread, scale, formatTime);
      if (given?.isKill) {
        const marker = element("i.given");
        marker.style.left = `${(given.length / scale) * 100}%`;
        plot.append(marker);
      }
      duration.append(element(".boss-spread", element("small", "Spread of the kills"), plot, element(".boss-axis", element("span", "0:00"), element("span", formatTime(scale)))));
    }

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
    this.root.replaceChildren(this.back, choices, head, ...notice, element(".boss-cards", duration, success, professions), ...this.buildOwn(logs));
  }
}
