/* The tables of the statistics, of the logs that fit the search and the filters */
import { encounters, PROFESSION_COLORS } from "../data/index.ts";
import patches from "../data/patches.json" with { type: "json" };
import { element, icon } from "../hud/dom.ts";
import {
  boonStatisticsSnapshot,
  encountersOf,
  guildsOf,
  ownSpecsOf,
  patchesOf,
  playersOf,
  specializationsOf,
  type BoonRecords,
  type StatisticsLog,
} from "./statistics.ts";
import { GROUP_BOONS } from "../replay/boons.ts";

const GUILD_API = "https://api.guildwars2.com/v2/guild/";
const GUILD_STORE = "guild-names";
const portraits = new Set(Object.keys(import.meta.glob("/public/bosses/*.webp")).map((path) => path.split("/").at(-1)!.replace(".webp", "")));
/* shortcut: longer tables are cut off, add paging if somebody needs the rows below */
const SHOWN_ROWS = 500;
/** Without a search, only the players and guilds of the most logs are listed */
const TOP_ROWS = 100;

export function bossPortraitUrl(bossId: number): string | undefined {
  const key = encounters[bossId]?.key;
  return key && portraits.has(key) ? `bosses/${key}.webp` : undefined;
}

interface Column {
  label: string;
  /** Turns a number into its text */
  format?: (value: number) => string;
}
interface Row {
  cells: (string | number)[];
  /** For the filter, in lower case */
  text: string;
  color?: string;
  /** Left out of the most logs, as it is who recorded them */
  isOwn?: boolean;
}
interface Table {
  columns: Column[];
  rows: Row[];
  /** The column that is sorted by at first */
  sorted: number;
}
type Guild = { name: string; tag: string };

/** The API refuses after a few hundred guilds in a row, so it is asked again after a while. Undefined if the id stays. */
export async function fetchGuild(id: string, wait = 10_000, tries = 6): Promise<Guild | undefined> {
  for (let left = tries; left > 0; left--) {
    try {
      const response = await fetch(GUILD_API + id);
      if (response.ok) {
        const { name, tag } = (await response.json()) as Guild;
        return { name, tag };
      }
      /* there is no such guild anymore */
      if (response.status === 404) return undefined;
    } catch {
      /* a refusal can also arrive as a failed request */
    }
    if (left > 1) await new Promise((resolve) => setTimeout(resolve, wait));
  }
  return undefined;
}

function duration(milliseconds: number): string {
  const seconds = Math.round(milliseconds / 1000);
  const two = (value: number) => String(value).padStart(2, "0");
  const days = Math.floor(seconds / 86400);
  return `${days ? `${days}d ` : ""}${two(Math.floor(seconds / 3600) % 24)}h ${two(Math.floor(seconds / 60) % 60)}m ${two(seconds % 60)}s`;
}
const percent = (share: number) => share.toLocaleString(undefined, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const textOf = (...parts: Iterable<string>[]) => parts.flatMap((part) => [...part]).join("\n").toLowerCase();

export function playerBoonColumnLabels(role: string): Column[] {
  const shortRole = role === "DPS" ? "DPS" : "Heal";
  return GROUP_BOONS.flatMap(({ name }) => {
    const shortName = name === "Quickness" ? "q" : "a";
    const prefix = `${shortName}${shortRole}`;
    return [{ label: `${prefix} logs` }, { label: `${prefix} uptime`, format: (share: number) => (share < 0 ? "–" : percent(share)) }];
  });
}

export class StatisticsView {
  readonly root = element(".statistics");
  private readonly filter = element("input.search");
  private readonly kinds = element(".mode-filter");
  private readonly body = element(".statistics-table");
  private readonly own = element("input");
  private readonly ownOption = element("label", this.own, "Only mine");
  private tab = "Players";
  private kind = "Encounters";
  private logs: StatisticsLog[] = [];
  /** By table, the column it is sorted by and whether upwards */
  private readonly order = new Map<string, [column: number, isUp: boolean]>();
  private readonly guilds: Record<string, Guild> = JSON.parse(localStorage.getItem(GUILD_STORE) ?? "{}") as Record<string, Guild>;
  private readonly asked = new Set<string>();
  private asking = Promise.resolve();

  constructor(private readonly boons: BoonRecords) {
    this.filter.type = "search";
    this.filter.oninput = () => this.draw();
    for (const kind of ["Encounters", "Specializations", "Patches"]) {
      const button = element("button", kind);
      button.setAttribute("aria-pressed", String(kind === this.kind));
      button.onclick = () => {
        this.kind = kind;
        for (const other of this.kinds.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === button));
        this.draw();
      };
      this.kinds.append(button);
    }
    this.own.type = "checkbox";
    this.own.checked = true;
    this.own.onchange = () => this.draw();
    this.ownOption.title = "Only what the player who recorded the logs played, counted for that player alone";
    this.kinds.append(this.ownOption);
    this.root.hidden = true;
    this.root.append(this.kinds, this.filter, this.body);
  }

  show(tab: string, logs: StatisticsLog[]): void {
    this.tab = tab;
    this.logs = logs;
    this.kinds.hidden = tab !== "Statistics";
    this.filter.placeholder = tab === "Players" ? "Filter by character or account name" : tab === "Guilds" ? "Filter by guild or member name" : "Filter by name";
    this.draw();
  }

  private draw(): void {
    const kind = this.tab === "Statistics" ? this.kind : this.tab;
    this.ownOption.hidden = kind !== "Specializations";
    this.filter.hidden = kind === "Patches";
    if (kind === "Patches") {
      this.body.replaceChildren(this.patchChart());
      return;
    }
    const name = kind === "Specializations" && this.own.checked ? "OwnSpecs" : kind;
    const table = this.tableOf(name);
    const [sorted, isUp] = this.order.get(name) ?? [table.sorted, false];
    const query = this.filter.value.trim().toLowerCase();
    /* by table, the column with the number of logs */
    const logColumn = name === "Players" ? 1 : name === "Guilds" ? 2 : undefined;
    const others = query ? table.rows : table.rows.filter((row) => !row.isOwn);
    const isTop = logColumn !== undefined && !query && others.length > TOP_ROWS;
    /* chosen by the logs, whatever column they are sorted by afterwards */
    const listed = isTop ? others.toSorted((a, b) => (b.cells[logColumn] as number) - (a.cells[logColumn] as number)).slice(0, TOP_ROWS) : others;
    const rows = listed
      .filter((row) => row.text.includes(query))
      .sort((a, b) => {
        const [x, y] = [a.cells[sorted], b.cells[sorted]];
        return (typeof x === "number" ? x - (y as number) : x.localeCompare(y as string)) * (isUp ? 1 : -1);
      });
    const head = table.columns.map((column, index) => {
      const button = element("button", column.label);
      button.onclick = () => {
        this.order.set(name, [index, index === sorted ? !isUp : typeof table.rows[0]?.cells[index] === "string"]);
        this.draw();
      };
      const cell = element("th", button);
      if (index === sorted) cell.setAttribute("aria-sort", isUp ? "ascending" : "descending");
      return cell;
    });
    const bossIds = name === "Encounters" ? new Map(this.logs.map(({ bossName, detail }) => [bossName, detail.bossId] as const)) : undefined;
    const body = rows.slice(0, SHOWN_ROWS).map((row) => {
      const cells = row.cells.map((value, index) => {
        const text = typeof value === "number" ? (table.columns[index].format?.(value) ?? value.toLocaleString()) : value;
        const portrait = index === 0 && typeof value === "string" && bossIds ? bossPortraitUrl(bossIds.get(value) ?? 0) : undefined;
        if (!portrait) return element("td", text);
        const image = icon(portrait, "encounter-portrait");
        image.setAttribute("aria-hidden", "true");
        return element("td", image, text);
      });
      if (row.color) cells[0].style.color = row.color;
      return element("tr", ...cells);
    });
    this.body.replaceChildren(
      ...(name === "Players" ? [this.boonExport()] : []),
      element("table", element("thead", element("tr", ...head)), element("tbody", ...body)),
      ...(name === "Players" ? [element("p.note", "Quickness and Alacrity are shown separately, using all fights ever read, also deleted logs. The list filters do not change them.")] : []),
      ...(isTop ? [element("p.note", `The ${TOP_ROWS} of ${table.rows.length.toLocaleString()} ${name.toLowerCase()} in the most logs, search to find the others`)] : []),
      ...(rows.length > SHOWN_ROWS ? [element("p.note", `The first ${SHOWN_ROWS} of ${rows.length.toLocaleString()} rows`)] : []),
    );
  }

  private boonExport(): HTMLElement {
    const button = element("button", "Export boon statistics JSON");
    button.title = "Save account names and Quickness/Alacrity uptime statistics for Squad Notes";
    button.onclick = () => {
      const contents = JSON.stringify(boonStatisticsSnapshot(this.boons), null, 2);
      const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
      const link = element("a");
      link.href = url;
      link.download = "gw2-combat-replayer-boon-statistics.json";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    return element(".statistics-export", button, element("span.note", "Includes account names. The local app also updates the default arcdps log folder automatically; the file stays on your computer unless you share it."));
  }

  /** A bar for the logs of each balance patch, the kills below the failures */
  private patchChart(): HTMLElement {
    const counts = patchesOf(this.logs, patches);
    if (counts.length === 0) return element("p.note", "No logs");
    const most = Math.max(...counts.map(({ kills, failures }) => kills + failures));
    const columns = counts.map(({ name, kills, failures }) => {
      const part = (kind: string, count: number) => {
        const bar = element(`i.${kind}`);
        bar.style.height = `${(count / most) * 100}%`;
        return bar;
      };
      const logs = kills + failures;
      const column = element(".patch", element("b", logs.toLocaleString()), element(".bars", part("failures", failures), part("kills", kills)), element("small", name));
      column.title = `${name}: ${logs.toLocaleString()} logs, ${kills.toLocaleString()} kills, ${failures.toLocaleString()} failures`;
      return column;
    });
    const legend = element(".patch-legend", element("span.kills", "Kills"), element("span.failures", "Failures"));
    return element("div", legend, element(".patch-chart", ...columns));
  }

  private tableOf(name: string): Table {
    if (name === "Players") {
      return {
        columns: [{ label: "Account name" }, { label: "Log count" }, { label: "Characters" }, ...playerBoonColumnLabels("DPS"), ...playerBoonColumnLabels("heal")],
        sorted: 1,
        rows: playersOf(this.logs, this.boons).map(({ account, logs, characters, boonDps, boonHeal, isOwn }) => ({
          cells: [
            account,
            logs,
            characters.size,
            ...boonDps.flatMap(({ logs: boonLogs, uptime: boonUptime }) => [boonLogs, boonUptime ?? -1]),
            ...boonHeal.flatMap(({ logs: boonLogs, uptime: boonUptime }) => [boonLogs, boonUptime ?? -1]),
          ],
          text: textOf([account], characters),
          isOwn,
        })),
      };
    }
    if (name === "Guilds") {
      const guilds = guildsOf(this.logs).sort((a, b) => b.logs - a.logs);
      this.askNames(guilds.map(({ id }) => id));
      return {
        columns: [{ label: "Tag" }, { label: "Name" }, { label: "Logs" }, { label: "Players" }, { label: "Characters" }],
        sorted: 2,
        rows: guilds.map(({ id, logs, players, characters }) => {
          const { tag, name: title } = id ? (this.guilds[id] ?? { tag: "", name: id }) : { tag: "", name: "No guild" };
          return { cells: [tag, title, logs, players.size, characters.size], text: textOf([tag, title], players, characters) };
        }),
      };
    }
    if (name === "Encounters") {
      const time = (label: string) => ({ label, format: duration });
      return {
        columns: [{ label: "Encounter name" }, { label: "Logs" }, time("Total time"), { label: "Successes" }, time("Time in successes"), time("Average success time"), { label: "Failures" }, time("Time in failures"), time("Average failure time"), { label: "Success rate", format: percent }],
        sorted: 1,
        rows: encountersOf(this.logs).map(({ name: boss, successes, successTime, failures, failureTime }) => {
          const logs = successes + failures;
          return { cells: [boss, logs, successTime + failureTime, successes, successTime, successTime / (successes || 1), failures, failureTime, failureTime / (failures || 1), successes / logs], text: textOf([boss]) };
        }),
      };
    }
    if (name === "OwnSpecs") {
      const specs = ownSpecsOf(this.logs);
      const total = specs.reduce((sum, { logs }) => sum + logs, 0);
      return {
        columns: [{ label: "Specialization" }, { label: "Profession" }, { label: "Times played" }, { label: "Share", format: percent }],
        sorted: 2,
        rows: specs.map(({ spec, profession, logs }) => ({ cells: [spec, profession, logs, logs / total], text: textOf([spec, profession]), color: PROFESSION_COLORS[profession] })),
      };
    }
    const specs = specializationsOf(this.logs);
    const total = specs.reduce((sum, { logs }) => sum + logs, 0);
    return {
      columns: [{ label: "Specialization" }, { label: "Profession" }, { label: "Times played" }, { label: "Share", format: percent }, { label: "Players" }],
      sorted: 2,
      rows: specs.map(({ spec, profession, logs, players }) => ({ cells: [spec, profession, logs, logs / total, players.size], text: textOf([spec, profession]), color: PROFESSION_COLORS[profession] })),
    };
  }

  /** Logs only have the ids of guilds, their names come from the API of the game, one after the other. */
  private askNames(ids: string[]): void {
    for (const id of ids) {
      if (!id || this.guilds[id] || this.asked.has(id)) continue;
      this.asked.add(id);
      this.asking = this.asking.then(async () => {
        const guild = await fetchGuild(id);
        if (!guild) return;
        this.guilds[id] = guild;
        localStorage.setItem(GUILD_STORE, JSON.stringify(this.guilds));
        if (this.tab === "Guilds" && !this.root.hidden) this.draw();
      });
    }
  }
}
