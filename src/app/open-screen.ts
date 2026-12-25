import { encounters, iconUrl, speciesIcons } from "../data/index.ts";
import { element, icon, setText } from "../hud/dom.ts";
import { FolderChooser } from "./folder-chooser.ts";
import { findByLink, loadLogFolder, timeOfLink, type LocalLog, type LogFolder } from "./logs.ts";

const SHOWN_LOGS = 150;
const FOLDER = /^(.*?)\s*\((\d+)\)$/;
const LOG_NAME = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/;

interface ListedLog extends LocalLog {
  boss: string;
  bossId: number;
  date: Date;
  /** For the search */
  text: string;
}

function describe(log: LocalLog): ListedLog {
  /* the chosen folder can also be one above the folders of the bosses */
  const parts = log.path.split("/");
  const folder = parts.find((part) => FOLDER.test(part)) ?? parts[0];
  const [, boss = folder, id = "0"] = FOLDER.exec(folder) ?? [];
  const time = LOG_NAME.exec(log.path);
  const date = time ? new Date(+time[1], +time[2] - 1, +time[3], +time[4], +time[5], +time[6]) : new Date(log.modified);
  const wing = /W(\d)$/.exec(encounters[id]?.folder ?? "")?.[1];
  return { ...log, boss, bossId: Number(id), date, text: `${boss} ${wing ? `w${wing} wing ${wing}` : ""} ${log.path}`.toLowerCase() };
}

const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

export interface OpenActions {
  openFile(file: File): void;
  openLocal(path: string): void;
}

/** The first page: the logs of this computer, and a place to drop others */
export class OpenScreen {
  readonly root: HTMLElement;
  private readonly list = element(".log-list");
  private readonly note = element("p.note");
  private readonly status = element("p.status");
  private readonly search = element("input.search");
  private readonly folder = new FolderChooser((folder) => this.showFolder(folder));
  private logs: ListedLog[] = [];

  constructor(private readonly actions: OpenActions) {
    const file = element("input");
    file.type = "file";
    file.accept = ".zevtc,.evtc,.zip";
    file.hidden = true;
    file.onchange = () => file.files?.[0] && actions.openFile(file.files[0]);
    const button = element("button.primary", "Open a file");
    button.onclick = () => file.click();

    this.search.type = "search";
    this.search.placeholder = "Search for a boss or a date, or paste a link from Wingman or dps.report";
    this.search.oninput = () => this.showLogs();
    this.root = element(
      ".open-screen",
      element("header", element("h1", "Combat Replayer"), element("p", "Watch arcdps logs of Guild Wars 2 from the point of view of any player.")),
      element(".open-row", this.search, button, file),
      this.status,
      this.folder.root,
      this.note,
      this.list,
      element("footer", "You can also drop a .zevtc file anywhere on this page. Logs are only read in your browser and are not uploaded."),
    );
  }

  async load(): Promise<void> {
    const folder = await loadLogFolder();
    if (folder) this.showFolder(folder);
    else this.search.hidden = true;
  }

  private showFolder(folder: LogFolder): void {
    this.folder.show(folder);
    this.logs = (folder.logs ?? []).map(describe);
    this.search.hidden = this.logs.length === 0;
    this.search.value = "";
    this.showLogs();
    if (folder.logs?.length === 0) setText(this.note, "There are no logs in this folder.");
  }

  setStatus(text: string, isError = false): void {
    setText(this.status, text);
    this.status.classList.toggle("error", isError);
  }

  private showLogs(): void {
    const query = this.search.value.trim().toLowerCase();
    const linked = timeOfLink(query);
    if (linked) {
      const log = findByLink(this.logs, query) as ListedLog | undefined;
      setText(this.note, log ? "" : "This log is not on this computer. The websites do not offer the original file for download, so links only work for your own logs.");
      this.list.replaceChildren(...(log ? [this.buildRow(log)] : []));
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

  private buildRow(log: ListedLog): HTMLElement {
    const row = element("button.log", icon(iconUrl(speciesIcons[log.bossId])), element("span.boss", log.boss), element("span.time", timeFormat.format(log.date)), element("span.size", `${(log.size / 1e6).toFixed(1)} MB`));
    row.onclick = () => this.actions.openLocal(log.path);
    return row;
  }
}
