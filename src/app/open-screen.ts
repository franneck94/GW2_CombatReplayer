import { encounters, iconUrl, speciesIcons } from "../data/index.ts";
import { element, icon, setText } from "../hud/dom.ts";
import { FolderChooser } from "./folder-chooser.ts";
import { findByLink, loadLogFolder, parseReportLink, timeOfLink, type LocalLog, type LogFolder, type ReportLink } from "./logs.ts";
import { LogModes } from "./modes.ts";
import { buildSettings, loadSettings } from "./settings.ts";

const SHOWN_LOGS = 150;
const PASTE_LINK = "Paste a link from Wingman or dps.report";
const FOLDER = /^(.*?)\s*\((\d+)\)$/;
const LOG_NAME = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/;

interface ListedLog extends LocalLog {
  boss: string;
  bossId: number;
  date: Date;
  /** For the search */
  text: string;
}

function dateIn(text: string): Date | undefined {
  const time = LOG_NAME.exec(text);
  return time ? new Date(+time[1], +time[2] - 1, +time[3], +time[4], +time[5], +time[6]) : undefined;
}

function describe(log: LocalLog): ListedLog {
  /* the chosen folder can also be one above the folders of the bosses */
  const parts = log.path.split("/");
  const folder = parts.find((part) => FOLDER.test(part)) ?? parts[0];
  const [, boss = folder, id = "0"] = FOLDER.exec(folder) ?? [];
  const date = dateIn(log.path) ?? new Date(log.modified);
  const wing = /W(\d)$/.exec(encounters[id]?.folder ?? "")?.[1];
  return { ...log, boss, bossId: Number(id), date, text: `${boss} ${wing ? `w${wing} wing ${wing}` : ""} ${log.path}`.toLowerCase() };
}

const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

function noteFor(log: ListedLog | undefined, report: ReportLink | undefined): string {
  if (!report) return log ? "" : "This log is not on this computer.";
  const limits = "Reports do not contain attacks on the ground, effects and single hits.";
  return log ? `This fight is also on this computer, and shows more from there. ${limits}` : limits;
}

export interface OpenActions {
  openFile(file: File): void;
  openLocal(path: string): void;
  openReport(link: ReportLink): void;
}

/** The first page: the logs of this computer, and a place to drop others */
export class OpenScreen {
  readonly root: HTMLElement;
  private readonly list = element(".log-list");
  private readonly settings = element(".open-settings");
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
  private readonly modes = new LogModes();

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

    this.search.type = "search";
    this.search.placeholder = PASTE_LINK;
    this.search.oninput = () => this.showLogs();
    this.search.onkeydown = ({ key }) => {
      if (key === "Enter" && parseReportLink(this.search.value)) this.list.querySelector<HTMLElement>(".log")?.click();
    };
    this.root = element(
      ".open-screen",
      this.settings,
      element("header", element("h1", "Combat Replayer"), element("p", "Watch arcdps logs of Guild Wars 2 from the point of view of any player.")),
      element(".open-row", this.search, this.reload, button, file),
      this.status,
      this.folder.root,
      this.note,
      this.list,
      element("footer", "You can also drop a .zevtc file anywhere on this page. Logs are only read in your browser and are not uploaded."),
    );
    this.showSettings();
  }

  /** Builds the button of the settings anew, as a replay can have changed them */
  showSettings(): void {
    /* they take effect when a log is opened */
    this.settings.replaceChildren(buildSettings(loadSettings(), () => {}).root);
  }

  async load(): Promise<void> {
    const folder = await loadLogFolder();
    if (folder) this.showFolder(folder);
  }

  /** What was searched for stays. */
  private async reloadLogs(): Promise<void> {
    this.reload.disabled = true;
    const folder = await loadLogFolder();
    this.reload.disabled = false;
    if (folder) this.showFolder(folder);
    this.setStatus(folder ? "" : "The logs could not be read again. Is the server of this page still running?", !folder);
  }

  private showFolder(folder: LogFolder): void {
    this.reload.hidden = false;
    this.folder.show(folder);
    this.logs = (folder.logs ?? []).map(describe);
    this.search.placeholder = this.logs.length > 0 ? `Search for a boss or a date, or ${PASTE_LINK[0].toLowerCase()}${PASTE_LINK.slice(1)}` : PASTE_LINK;
    /* somebody can already have pasted a link while the list was loading */
    this.showLogs();
    if (folder.logs?.length === 0 && !this.search.value) setText(this.note, "There are no logs in this folder.");
  }

  setStatus(text: string, isError = false): void {
    setText(this.status, text);
    this.status.classList.toggle("error", isError);
  }

  private showLogs(): void {
    this.modes.clear();
    const query = this.search.value.trim().toLowerCase();
    /* not the query, as links depend on capital letters */
    const report = parseReportLink(this.search.value);
    if (report || timeOfLink(query)) {
      const log = findByLink(this.logs, query) as ListedLog | undefined;
      setText(this.note, noteFor(log, report));
      this.list.replaceChildren(...(log ? [this.buildRow(log)] : []), ...(report ? [this.buildReportRow(report)] : []));
      return;
    }
    const words = query.split(/\s+/);
    const found = this.logs.filter((log) => words.every((word) => log.text.includes(word)));
    setText(this.note, found.length > SHOWN_LOGS ? `The latest ${SHOWN_LOGS} of ${found.length.toLocaleString()} logs` : this.logs.length > 0 && found.length === 0 ? "No log fits your search." : "");
    const rows: HTMLElement[] = [];
    let day = "";
    for (const log of found.slice(0, SHOWN_LOGS)) {
      const logDay = dayFormat.format(log.date);
      if (logDay !== day) rows.push(element("h2", logDay));
      day = logDay;
      rows.push(this.buildRow(log));
    }
    this.list.replaceChildren(...rows);
  }

  private buildReportRow(report: ReportLink): HTMLElement {
    const date = dateIn(report.id);
    const row = element("button.log", icon(""), element("span.boss", `Report of ${report.website}`), element("span.time", date ? `${dayFormat.format(date)}, ${timeFormat.format(date)}` : ""));
    row.onclick = () => this.actions.openReport(report);
    return row;
  }

  private buildRow(log: ListedLog): HTMLElement {
    const mode = element("span.mode");
    this.modes.ask(log, (name) => {
      setText(mode, name);
      mode.title = name === "NM" ? "Normal mode" : name === "CM" ? "Challenge mode" : "Legendary challenge mode";
      mode.dataset.mode = name;
    });
    const row = element("button.log", icon(iconUrl(speciesIcons[log.bossId])), element("span.boss", log.boss), mode, element("span.time", timeFormat.format(log.date)), element("span.size", `${(log.size / 1e6).toFixed(1)} MB`));
    row.onclick = () => this.actions.openLocal(log.path);
    return row;
  }
}
