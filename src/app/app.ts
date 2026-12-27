import { element } from "../hud/dom.ts";
import { downloadLocalLog, downloadReport, linkOf, parseLog, parseReportLink, type ReportLink } from "./logs.ts";
import { OpenScreen } from "./open-screen.ts";
import { ReplayScreen } from "./replay-screen.ts";

const waitingFor = ({ website }: ReportLink) => `Waiting for the report of ${website}, this can take half a minute`;

/** Shows either the list of logs or one of them. The address contains the open log, so that it can be reloaded. */
export class App {
  private readonly openScreen: OpenScreen;
  private readonly loading = element(".loading", element(".spinner"), element("span"));
  private replayScreen: ReplayScreen | undefined;
  /** Changes with everything that is opened or closed, so that a slow log does not appear after that. */
  private current = 0;

  constructor(private readonly container: HTMLElement) {
    this.openScreen = new OpenScreen({
      openFile: (file) => void this.openFile(file),
      openLocal: (path) => void this.openLocal(path),
      openReport: (link) => void this.openReport(link),
    });
    this.loading.hidden = true;
    container.append(this.openScreen.root, this.loading);
    this.listen();
  }

  async start(): Promise<void> {
    void this.openScreen.load();
    await this.openFromAddress();
  }

  private listen(): void {
    window.addEventListener("dragover", (event) => event.preventDefault());
    window.addEventListener("drop", (event) => {
      event.preventDefault();
      const file = event.dataTransfer?.files[0];
      if (file) void this.openFile(file);
    });
    window.addEventListener("popstate", () => void this.openFromAddress());
  }

  private async openFromAddress(): Promise<void> {
    const parameters = new URLSearchParams(location.hash.slice(1));
    const time = Number(parameters.get("t")) * 1000;
    const path = parameters.get("log");
    const report = parseReportLink(parameters.get("report") ?? "");
    if (path) await this.open(`Reading ${path.split("/").at(-1)}`, () => downloadLocalLog(path), time);
    else if (report) await this.open(waitingFor(report), () => downloadReport(report), time, linkOf(report));
    else this.close();
  }

  private async openFile(file: File): Promise<void> {
    /* a file does not have an address */
    history.pushState(undefined, "", location.pathname);
    await this.open(`Reading ${file.name}`, () => file.arrayBuffer());
  }

  private async openLocal(path: string): Promise<void> {
    history.pushState(undefined, "", `#log=${encodeURIComponent(path)}`);
    await this.open(`Reading ${path.split("/").at(-1)}`, () => downloadLocalLog(path));
  }

  private async openReport(report: ReportLink): Promise<void> {
    history.pushState(undefined, "", `#report=${encodeURIComponent(linkOf(report))}`);
    await this.open(waitingFor(report), () => downloadReport(report), 0, linkOf(report));
  }

  private async open(message: string, load: () => Promise<ArrayBuffer>, time = 0, keepAs?: string): Promise<void> {
    this.close();
    const { current } = this;
    const isOutdated = () => current !== this.current;
    this.openScreen.setStatus("");
    this.loading.hidden = false;
    this.loading.lastElementChild!.textContent = message;
    try {
      const replay = await parseLog(await load(), keepAs);
      if (isOutdated()) return;
      if (!replay.actors.some((actor) => actor.kind === "player")) throw new Error("There are no players in this log.");
      this.loading.lastElementChild!.textContent = "Building the arena";
      const screen = await ReplayScreen.create(this.container, replay, () => this.showLogs());
      if (isOutdated()) {
        screen.close();
        return;
      }
      this.replayScreen = screen;
      this.container.append(screen.root);
      this.openScreen.root.hidden = true;
      document.title = `${replay.name} · Combat Replayer`;
      if (time > 0) screen.player.seek(time);
      screen.player.play();
    } catch (error) {
      if (isOutdated()) return;
      this.openScreen.root.hidden = false;
      this.openScreen.setStatus(error instanceof Error ? error.message : String(error), true);
    } finally {
      if (!isOutdated()) this.loading.hidden = true;
    }
  }

  private showLogs(): void {
    history.pushState(undefined, "", location.pathname);
    this.close();
  }

  private close(): void {
    this.current++;
    this.loading.hidden = true;
    this.replayScreen?.close();
    this.replayScreen = undefined;
    this.openScreen.root.hidden = false;
    this.openScreen.showSettings();
    document.title = "Combat Replayer";
  }
}
