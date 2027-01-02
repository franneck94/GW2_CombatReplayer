import { buffs, encounters, iconUrl, PROFESSION_COLORS, speciesIcons, specIcon } from "../data/index.ts";
import { hasFlameRules } from "../flames/domain.ts";
import { element, formatTime, icon, setText } from "../hud/dom.ts";
import { BossPanel } from "./boss-panel.ts";
import type { LogPlayer } from "./details-worker.ts";
import { LogDetails, type DetailProgress } from "./details.ts";
import { FolderChooser } from "./folder-chooser.ts";
import { bossOf } from "./log-boss.ts";
import { categoryOf, LogFilters } from "./log-filters.ts";
import { findByLink, loadLogFolder, NoServer, parseReportLink, saveBoonStatistics, timeOfLink, type LocalLog, type LogFolder, type ReportLink } from "./logs.ts";
import { buildSettings, loadSettings } from "./settings.ts";
import { StatisticsView } from "./statistics-view.ts";
import { BOON_ROLE, boonStatisticsSnapshot, standingsOf, type Standing } from "./statistics.ts";
import patches from "../data/patches.json" with { type: "json" };
import { Uploads } from "./uploads.ts";

/** The latest days are open until they have this many logs, older ones are closed */
const OPEN_LOGS = 150;
/** While logs are read for the filter, the list is built again this often. In milliseconds */
const FILTER_REFRESH = 1000;
const BOON_EXPORT_DELAY = 1000;
const BOON_EXPORT_RETRY_DELAY = 10_000;
const MODES = [
  { mode: "NM", title: "Fights in normal mode" },
  { mode: "CM", title: "Fights in challenge mode" },
  { mode: "LCM", title: "Fights in legendary challenge mode" },
];
const TABS = ["Logs", "Players", "Guilds", "Statistics"];
const PASTE_LINK = "Paste a link from Wingman or dps.report";
const LOG_NAME = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/;
const readingText = (left: number) => (left > 0 ? `Still reading ${left.toLocaleString()} ${left === 1 ? "log" : "logs"}. Numbers and results are not complete yet…` : "");

export function rescanText({ total, completed, startedAt }: DetailProgress, now = Date.now()): string {
  const left = Math.max(0, total - completed);
  if (left === 0) return total === 0 ? "Rescan complete. There were no logs to read." : `Rescan complete. All ${total.toLocaleString()} logs checked.`;
  const eta =
    completed < 2
      ? " Estimating time remaining…"
      : ` About ${remainingTime(Math.ceil((left * Math.max(1, now - startedAt)) / completed))} remaining.`;
  return `Rescanning logs: ${completed.toLocaleString()} of ${total.toLocaleString()} complete; ${left.toLocaleString()} left.${eta}`;
}

function remainingTime(milliseconds: number): string {
  const seconds = Math.max(1, Math.ceil(milliseconds / 1000));
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const minutesLeft = minutes % 60;
  return `${hours} hr${hours === 1 ? "" : "s"}${minutesLeft === 0 ? "" : ` ${minutesLeft} min`}`;
}

interface ListedLog extends LocalLog {
  bossName: string;
  bossId: number;
  date: Date;
  category: string;
  /** For the search */
  text: string;
}

function dateIn(text: string): Date | undefined {
  const time = LOG_NAME.exec(text);
  return time ? new Date(+time[1], +time[2] - 1, +time[3], +time[4], +time[5], +time[6]) : undefined;
}

export function describeLog(log: LocalLog): ListedLog {
  const { name: bossName, id } = bossOf(log);
  const date = dateIn(log.path) ?? new Date(log.modified);
  const wing = /W(\d)$/.exec(encounters[id]?.folder ?? "")?.[1];
  return { ...log, bossName, bossId: id, date, category: categoryOf(encounters[id]?.folder, encounters[id]?.key), text: `${bossName} ${wing ? `w${wing} wing ${wing}` : ""} ${log.path}`.toLowerCase() };
}

const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

function noteFor(log: ListedLog | undefined, report: ReportLink | undefined): string {
  if (!report) return log ? "" : "This log is not on this computer.";
  const limits = "Reports do not contain attacks on the ground, effects and single hits.";
  return log ? `This fight is also on this computer, and shows more from there. ${limits}` : limits;
}

/** The players of a log, with a column for each subgroup */
function buildSquad(players: LogPlayer[]): HTMLElement[] {
  if (players.length === 0) return [element("span.message", "There are no players in this log.")];
  /* they are already sorted by subgroup */
  const groups = new Map<number, LogPlayer[]>();
  for (const player of players) {
    if (!groups.get(player.subgroup)?.push(player)) groups.set(player.subgroup, [player]);
  }
  return [...groups].map(([subgroup, members]) => {
    const rows = members.map((player) => {
      const spec = element("small", player.spec);
      spec.style.color = PROFESSION_COLORS[player.profession] ?? "";
      const account = player.account.replace(/^:/, "");
      const name = element("span", player.name || account, player.name && account ? element("small.account", ` (${account})`) : undefined);
      const role = player.boonShare >= BOON_ROLE ? element("small.role", player.isHealer ? "Boon heal" : "Boon DPS") : undefined;
      const row = element(".squad-player", icon(specIcon(player.spec, player.profession)), element("div", name, spec, role));
      /* for names that are cut off */
      row.title = account;
      return row;
    });
    return element(".squad-group", ...(groups.size > 1 ? [element("h3", `Subgroup ${subgroup}`)] : []), ...rows);
  });
}

/** The records of a kill among your own logs, of all of them or else of the current patch. The grades of `Standing` are not shown for now. */
function buildStanding(standing: Standing, own: { spec: string; profession: string } | undefined): HTMLElement[] {
  const record = (isBest: boolean | undefined, isPatchBest: boolean | undefined, marks: (Node | string)[], kind: string, title: string) => {
    if (!isBest && !isPatchBest) return undefined;
    const notes = [kind, isBest ? "" : "Patch"].filter(Boolean).join(", ");
    const badge = element(isBest ? "span.record" : "span.record.patch-record", ...marks, `Personal best${notes && ` (${notes})`}`);
    badge.title = `${title} among your own kills of this boss in this mode${isBest ? "" : " since the current patch"}`;
    return badge;
  };
  const { support } = standing;
  /* a record of all specializations says more than that of the one that was played */
  const dps =
    (support === undefined ? record(standing.isMostDpsOfAll, standing.isPatchMostDpsOfAll && !standing.isMostDps, own ? [icon(specIcon(own.spec, own.profession))] : [], "All specs", "Your highest damage per second with any specialization") : undefined) ??
    (own &&
      record(
        standing.isMostDps,
        standing.isPatchMostDps,
        [icon(specIcon(own.spec, own.profession)), ...(support === undefined ? [] : [icon(iconUrl(buffs[support]?.icon))])],
        support === undefined ? "" : "Support",
        `Your highest damage per second as ${own.spec}${support === undefined ? "" : ` giving ${buffs[support]?.name}`}`,
      ));
  const badges = [record(standing.isFastest, standing.isPatchFastest, ["\u23f1 "], "", "Your fastest kill"), dps].filter((badge) => badge !== undefined);
  return badges.length ? [element("span.records", ...badges)] : [];
}

export interface OpenActions {
  openCompare(left: string, right: string): void;
  openFile(file: File): void;
  openLocal(path: string): void;
  openReport(link: ReportLink): void;
  openFlames(path: string): void;
}

/** The first page: the logs of this computer, and a place to drop others */
export class OpenScreen {
  readonly root: HTMLElement;
  private readonly list = element(".log-list");
  private readonly boss = new BossPanel(() => {
    this.given = undefined;
    /* the search is not on the page while a boss is chosen */
    this.search.value = "";
    this.showLogs();
  }, (path) => this.actions.openLocal(path), (left, right) => this.actions.openCompare(left, right));
  private readonly settings = element(".open-settings");
  /** Like the reload, only there with a folder */
  private readonly rescan = element("button.rescan", "Rescan logs");
  private readonly note = element("p.note");
  private readonly status = element("p.status");
  private readonly search = element("input.search");
  /** Only there if the page can list the logs of this computer */
  private readonly reload = element("button.reload", "↻ Reload");
  private readonly folder = new FolderChooser((folder) => {
    this.search.value = "";
    this.showFolder(folder);
  });
  private logs: ListedLog[] = [];
  /** By path, of all logs that were read so far */
  private standings = new Map<string, Standing>();
  /** The days that were opened or closed by hand */
  private readonly openDays = new Map<string, boolean>();
  private readonly details = new LogDetails(
    (message) => {
      this.setStatus(message, true);
      setText(this.note, "");
    },
    () => this.scheduleBoonStatisticsExport(),
  );
  private readonly uploads = new Uploads();
  /** The paths of the logs whose players are shown, so that they stay open when the list is built again */
  private readonly expanded = new Set<string>();
  /** With all of them ticked, fights without a mode are listed too */
  private readonly modes = new Set(MODES.map(({ mode }) => mode));
  private hideFailed = true;
  private hideGolems = true;
  private tab = TABS[0];
  private readonly tabs = element(".mode-filter.tabs");
  private readonly statistics = new StatisticsView(this.details.boons);
  private readonly filters = element(".log-filters");
  private readonly more = new LogFilters(() => this.showLogs());
  private refresh: number | undefined;
  private autoBoonExportEnabled = false;
  private boonExportTimer: number | undefined;
  private boonExportInProgress = false;
  private boonExportPending = false;
  /** The log from the command line, until the list of the folder has arrived */
  private wanted: string | undefined;
  /** While its boss stays chosen, the list shows only this log */
  private given: ListedLog | undefined;
  /** Counts how often the list was built, so that what was asked for an earlier one is ignored */
  private builds = 0;

  constructor(private readonly actions: OpenActions) {
    const file = element("input");
    file.type = "file";
    file.accept = ".zevtc,.evtc,.zip,.json";
    file.hidden = true;
    file.onchange = () => file.files?.[0] && actions.openFile(file.files[0]);
    const button = element("button.primary", "Open a file");
    button.onclick = () => file.click();

    this.reload.title = "Read the folder again, for the logs of new fights";
    this.reload.hidden = true;
    this.reload.onclick = () => void this.reloadLogs();

    this.rescan.title = "Delete what was read from the logs and read them all again";
    this.rescan.hidden = true;
    this.rescan.onclick = () => {
      if (!confirm("Delete everything that was read from the logs and read them all again?\n\nThis can take a long time. Until it is done, numbers and results are incomplete. The log files themselves are not touched, and the boon uptimes of the players are kept.")) return;
      void this.rescanLogs();
    };

    this.filters.hidden = true;
    const modes = element(
      ".mode-filter",
      ...MODES.map(({ mode, title }) => {
        const input = element("input");
        input.type = "checkbox";
        input.checked = true;
        input.onchange = () => {
          if (input.checked) this.modes.add(mode);
          else this.modes.delete(mode);
          this.showLogs();
        };
        const label = element("label", input, mode);
        label.title = title;
        return label;
      }),
    );
    const kills = element("button", "Hide failed");
    const golems = element("button", "Hide golems");
    modes.title = "With none ticked, only the logs of golems are listed";
    kills.title = "Only fights that ended in a kill";
    kills.setAttribute("aria-pressed", String(this.hideFailed));
    golems.title = "Hide training golem logs";
    golems.setAttribute("aria-pressed", String(this.hideGolems));
    kills.onclick = () => {
      this.hideFailed = !this.hideFailed;
      kills.setAttribute("aria-pressed", String(this.hideFailed));
      this.showLogs();
    };
    golems.onclick = () => {
      this.hideGolems = !this.hideGolems;
      golems.setAttribute("aria-pressed", String(this.hideGolems));
      this.showLogs();
    };
    this.filters.append(element(".kill-filter", this.more.button), element(".kill-filter", kills), element(".kill-filter", golems), modes);

    this.tabs.hidden = true;
    this.tabs.append(
      ...TABS.map((tab) => {
        const choice = element("button", tab);
        choice.setAttribute("aria-pressed", String(tab === this.tab));
        choice.onclick = () => {
          this.tab = tab;
          for (const other of this.tabs.children) other.setAttribute("aria-pressed", String(other === choice));
          /* each page starts without a chosen boss, which also draws it */
          this.boss.reset();
        };
        return choice;
      }),
    );

    this.search.type = "search";
    this.search.placeholder = PASTE_LINK;
    this.search.oninput = () => this.showLogs();
    this.search.onkeydown = ({ key }) => {
      if (key === "Enter" && parseReportLink(this.search.value)) this.list.querySelector<HTMLElement>(".log")?.click();
    };
    this.root = element(
      ".open-screen",
      this.settings,
      this.tabs,
      element("header", element("h1", "Combat Replayer"), element("p", "Watch arcdps logs of Guild Wars 2 from the point of view of any player.")),
      this.boss.picker,
      this.boss.root,
      element(".open-row", this.search, this.reload, button, file),
      this.status,
      this.folder.root,
      this.filters,
      this.more.panel,
      this.note,
      this.list,
      this.statistics.root,
      element("footer", "You can also drop a .zevtc file anywhere on this page. Logs are only read in your browser. They are not uploaded, unless you click on ⬆ next to one. The names of guilds are asked from the API of Guild Wars 2."),
    );
    this.showSettings();
  }

  /** Builds the button of the settings anew, as a replay can have changed them */
  showSettings(): void {
    /* they take effect when a log is opened */
    this.settings.replaceChildren(this.rescan, buildSettings(loadSettings(), () => {}).root);
  }

  async load(): Promise<void> {
    const [folder] = await Promise.all([loadLogFolder(), this.details.ready]);
    if (folder) this.showFolder(folder);
  }

  /** Shows the page of the boss of a log from the command line, with only that log in the list */
  async showBossOf(path: string): Promise<void> {
    this.wanted = path;
    /* at the start, `load` is still on its way. Later the server has another log than the list. */
    if (!this.reload.hidden) await this.reloadLogs();
  }

  private showGiven(opened: LocalLog): void {
    this.wanted = undefined;
    /* the same log in the folder has more to it, like the name of its folder */
    const name = opened.path.split("/").at(-1);
    const given = this.logs.find((log) => log.size === opened.size && log.path.split("/").at(-1) === name) ?? describeLog(opened);
    this.tab = TABS[0];
    [...this.tabs.children].forEach((tab, index) => tab.setAttribute("aria-pressed", String(index === 0)));
    /* choosing forgets the given log, so it is set after that */
    this.boss.choose(given.bossId);
    this.given = given;
    this.showLogs();
  }

  /** What was searched for stays. */
  private async reloadLogs(): Promise<void> {
    this.reload.disabled = true;
    const folder = await loadLogFolder();
    this.reload.disabled = false;
    if (folder) this.showFolder(folder);
    this.setStatus(folder ? "" : new NoServer("The folder could not be read again").message, !folder);
  }

  private async rescanLogs(): Promise<void> {
    this.rescan.disabled = true;
    this.reload.disabled = true;
    this.setStatus("Preparing to rescan logs…");
    try {
      await this.details.rescan(this.logs, (progress) => {
        if (!this.status.classList.contains("error")) this.setStatus(rescanText(progress));
      });
      if (!this.status.classList.contains("error")) {
        this.setStatus("");
        this.showLogs();
      }
    } catch (error) {
      this.setStatus(`Could not rescan logs: ${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      this.rescan.disabled = false;
      this.reload.disabled = false;
    }
  }

  private showFolder(folder: LogFolder): void {
    this.autoBoonExportEnabled = true;
    this.reload.hidden = false;
    this.rescan.hidden = false;
    this.filters.hidden = false;
    this.tabs.hidden = false;
    this.folder.show(folder);
    this.logs = (folder.logs ?? []).map(describeLog);
    this.given = this.logs.find((log) => log.path === this.given?.path) ?? this.given;
    this.more.show(this.logs.map((log) => log.category));
    this.search.placeholder = this.logs.length > 0 ? `Search for a boss or a date, or ${PASTE_LINK[0].toLowerCase()}${PASTE_LINK.slice(1)}` : PASTE_LINK;
    /* somebody can already have pasted a link while the list was loading */
    if (this.wanted && folder.opened?.path === this.wanted) this.showGiven(folder.opened);
    else this.showLogs();
    if (folder.logs?.length === 0 && !this.search.value) setText(this.note, "There are no logs in this folder.");
    this.scheduleBoonStatisticsExport();
  }

  private scheduleBoonStatisticsExport(delay = BOON_EXPORT_DELAY): void {
    if (!this.autoBoonExportEnabled) return;
    clearTimeout(this.boonExportTimer);
    this.boonExportTimer = window.setTimeout(() => {
      this.boonExportTimer = undefined;
      void this.exportBoonStatistics();
    }, delay);
  }

  private async exportBoonStatistics(): Promise<void> {
    if (this.boonExportInProgress) {
      this.boonExportPending = true;
      return;
    }
    this.boonExportInProgress = true;
    try {
      do {
        this.boonExportPending = false;
        await saveBoonStatistics(boonStatisticsSnapshot(this.details.boons));
      } while (this.boonExportPending);
      if (this.status.textContent?.startsWith("Could not automatically save boon statistics:")) this.setStatus("");
    } catch (error) {
      this.setStatus(`Could not automatically save boon statistics: ${error instanceof Error ? error.message : String(error)}`, true);
      this.scheduleBoonStatisticsExport(BOON_EXPORT_RETRY_DELAY);
    } finally {
      this.boonExportInProgress = false;
    }
  }

  setStatus(text: string, isError = false): void {
    setText(this.status, text);
    this.status.classList.toggle("error", isError);
  }

  private showLogs(): void {
    this.details.clear();
    this.builds++;
    clearTimeout(this.refresh);
    this.refresh = undefined;
    const query = this.search.value.trim().toLowerCase();
    /* not the query, as links depend on capital letters */
    const report = parseReportLink(this.search.value);
    const isLink = Boolean(report || timeOfLink(query));
    const isList = isLink || this.tab === TABS[0];
    this.list.hidden = !isList;
    this.statistics.root.hidden = isList;
    /* the bosses are only part of the list, the choice is kept for the way back */
    const hasBoss = isList && this.boss.isActive;
    this.root.classList.toggle("has-boss", hasBoss);
    this.boss.picker.hidden = !isList;
    /* a boss that the bar does not have cannot be left, so all logs stay listed then */
    const given = hasBoss ? this.given : undefined;
    /* the filters are only there once there is a folder */
    this.filters.hidden = this.reload.hidden || given !== undefined;
    if (isLink) {
      this.boss.root.hidden = true;
      const log = findByLink(this.logs, query) as ListedLog | undefined;
      setText(this.note, noteFor(log, report));
      this.list.replaceChildren(...(log ? [this.buildRow(log)] : []), ...(report ? [this.buildReportRow(report)] : []));
      return;
    }
    /* commas separate several searches, and a log has to fit one of them with all its words */
    const searches = query.split(",").flatMap((search) => (search.trim() ? [search.trim().split(/\s+/)] : []));
    const { player, spec } = this.more;
    const matches = (log: ListedLog) => {
      if (player && !this.details.namesOf(log).includes(player)) return false;
      if (spec) {
        const detail = this.details.peek(log);
        const has = player ? detail?.players.some((entry) => entry.spec === spec && `${entry.name}\n${entry.account}`.toLowerCase().includes(player)) : detail?.own?.spec === spec;
        if (!has) return false;
      }
      return searches.length === 0 || searches.some((words) => words.every((word) => log.text.includes(word)));
    };
    const listed = this.logs.filter((log) => this.more.fits(log) && (!hasBoss || this.boss.fits(log.bossId)) && (this.modes.size > 0 || log.category === "Golems") && (!this.hideGolems || log.category !== "Golems"));
    /* all of them are read, as records and grades compare with the other logs */
    const found = this.filterByDetail(listed, matches);
    const readOf = (logs: ListedLog[]) =>
      logs.flatMap((log) => {
        const detail = this.details.peek(log);
        return detail ? [{ bossName: log.bossName, path: log.path, date: log.date, detail }] : [];
      });
    const read = readOf(found);
    this.standings = new Map([...standingsOf(readOf(this.logs), patches.at(-1)![0])].map(([log, standing]) => [log.path!, standing]));
    const givenDetail = given && this.details.peek(given);
    /* one from outside of the folder is not read with the others */
    if (given && givenDetail === undefined) {
      const build = this.builds;
      this.details.ask(given, () => {
        if (build === this.builds) this.refresh ??= window.setTimeout(() => this.showLogs());
      });
    }
    if (isList) this.boss.show(read, readingText(listed.filter((log) => this.details.peek(log) === undefined).length), this.hideFailed && this.modes.size > 0, givenDetail ? { path: given!.path, detail: givenDetail } : undefined, this.more.summary);
    else this.boss.root.hidden = true;
    if (!isList) {
      this.statistics.show(this.tab, read);
      return;
    }
    if (given) {
      this.list.replaceChildren(...this.buildDay(dayFormat.format(given.date), [given], true));
      return;
    }
    const byDay = new Map<string, ListedLog[]>();
    /* only the list hides them, as the success rates need them. With no mode ticked it is about golems, which are not killed */
    const shown = this.hideFailed && this.modes.size > 0 ? found.filter((log) => this.details.peek(log)?.isKill !== false) : found;
    for (const log of shown) {
      const day = dayFormat.format(log.date);
      if (!byDay.get(day)?.push(log)) byDay.set(day, [log]);
    }
    /* while logs are still read, the note says so */
    const onlyFailed = found.length > 0 && shown.length === 0;
    if (onlyFailed) setText(this.note, "No log fits your search.");
    let before = 0;
    const days = [...byDay].flatMap(([day, logs]) => {
      const isOpen = this.openDays.get(day) ?? before < OPEN_LOGS;
      before += logs.length;
      return this.buildDay(day, logs, isOpen);
    });
    this.list.replaceChildren(...days);
  }

  /** The list grows while the logs are read. */
  private filterByDetail(logs: ListedLog[], matches: (log: ListedLog) => boolean): ListedLog[] {
    const unread = logs.filter((log) => this.details.peek(log) === undefined);
    let left = unread.length;
    const build = this.builds;
    const showNote = (found: number) => {
      if (left > 0) setText(this.note, readingText(left));
      else setText(this.note, found === 0 && this.logs.length > 0 ? "No log fits your search." : "");
    };
    const found = logs.filter((log) => {
      const detail = this.details.peek(log);
      return matches(log) && (this.modes.size === MODES.length || this.modes.size === 0 || this.modes.has(detail?.mode ?? ""));
    });
    showNote(found.length);
    for (const log of unread) {
      this.details.ask(log, () => {
        if (build !== this.builds) return;
        left--;
        showNote(found.length);
        this.refresh ??= window.setTimeout(() => this.showLogs(), left > 0 ? FILTER_REFRESH : 0);
      });
    }
    return found;
  }

  /** The heading of a day, which opens and closes its logs. Their rows are only built once they are seen. */
  private buildDay(day: string, logs: ListedLog[], isOpen: boolean): HTMLElement[] {
    const toggle = element("button.day", element("span.date", day), element("span.count", logs.length === 1 ? "1 log" : `${logs.length} logs`));
    const rows = element(".day-logs");
    const show = (open: boolean) => {
      if (open && rows.childElementCount === 0) rows.append(...logs.map((log) => this.buildRow(log)));
      rows.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.onclick = () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      this.openDays.set(day, open);
      show(open);
    };
    show(isOpen);
    return [element("h2", toggle), rows];
  }

  private buildReportRow(report: ReportLink): HTMLElement {
    const date = dateIn(report.id);
    const row = element("button.log", icon(""), element("span.boss", `Report of ${report.website}`), element("span.time", date ? `${dayFormat.format(date)}, ${timeFormat.format(date)}` : ""));
    row.onclick = () => this.actions.openReport(report);
    return row;
  }

  private buildRow(log: ListedLog): HTMLElement {
    const mode = element("span.mode");
    const length = element("span.length");
    length.title = "Length of the fight";
    const standing = this.standings.get(log.path);
    const row = element("button.log", icon(iconUrl(speciesIcons[log.bossId])), element("span.boss", log.bossName), ...(standing ? buildStanding(standing, this.details.peek(log)?.own) : []), mode, length, element("span.time", timeFormat.format(log.date)), element("span.size", `${(log.size / 1e6).toFixed(1)} MB`));
    this.details.ask(log, (detail) => {
      if (!detail) return;
      const { mode: name, length: milliseconds, isKill } = detail;
      row.classList.toggle("failed", !isKill);
      if (!isKill) row.title = "Failed";
      setText(length, formatTime(milliseconds));
      if (!name) return;
      setText(mode, name);
      mode.title = name === "NM" ? "Normal mode" : name === "CM" ? "Challenge mode" : "Legendary challenge mode";
      mode.dataset.mode = name;
    });
    row.onclick = () => this.actions.openLocal(log.path);
    const label = `${log.bossName}, ${timeFormat.format(log.date)}`;
    const { button: upload, result } = this.uploads.viewOf(log.path, label, () => {
      this.expanded.add(log.path);
      this.showLogs();
    });
    const { button: expand, squad } = this.buildExpand(log, label, result);
    if (!hasFlameRules) return element(".log-row", expand, row, upload, squad);
    const flames = element("button.flames", "🔥");
    flames.title = "Flames of this log: who did what wrong or well";
    flames.setAttribute("aria-label", `Flames of ${label}`);
    flames.onclick = () => this.actions.openFlames(log.path);
    return element(".log-row", expand, row, flames, upload, squad);
  }

  /** The button left of a log, which opens and closes its details below it */
  private buildExpand(log: ListedLog, label: string, result: HTMLElement): { button: HTMLElement; squad: HTMLElement } {
    const button = element("button.expand");
    button.title = "Log details";
    button.setAttribute("aria-label", `Details of ${label}`);
    const squad = element(".squad", result);
    let isLoaded = false;
    const load = async () => {
      isLoaded = true;
      squad.replaceChildren(element("span.message", "Reading the log…"));
      try {
        squad.replaceChildren(result, ...buildSquad(await this.details.playersOf(log)));
      } catch (error) {
        isLoaded = false;
        squad.replaceChildren(result, element("span.message.error", error instanceof Error ? error.message : String(error)));
      }
    };
    const show = (open: boolean) => {
      squad.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      if (open && !isLoaded) void load();
    };
    button.onclick = () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      if (open) this.expanded.add(log.path);
      else this.expanded.delete(log.path);
      show(open);
    };
    show(this.expanded.has(log.path));
    return { button, squad };
  }
}
