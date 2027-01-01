import { hasFlameRules, loadFlameRules } from "../flames/domain.ts";
import { element } from "../hud/dom.ts";
import { CompareScreen } from "./compare-screen.ts";
import { FlameScreen } from "./flame-screen.ts";
import { downloadLocalLog, downloadReport, linkOf, parseFlames, parseLog, parseReportLink, type ReportLink } from "./logs.ts";
import { OpenScreen } from "./open-screen.ts";
import { ReplayScreen } from "./replay-screen.ts";
import { buildReportScreen } from "./report-screen.ts";
import { loadSettings } from "./settings.ts";
import { REPORT_PAGE } from "./uploads.ts";

const waitingFor = ({ website }: ReportLink) => `Waiting for the report of ${website}, this can take half a minute`;

/** Shows either the list of logs or one of them, as a replay, with its flames or as the page of dps.report. The address contains the open log, so that it can be reloaded. */
export class App {
  private readonly openScreen: OpenScreen;
  private readonly loading = element(".loading", element(".spinner"), element("span"));
  private replayScreen: ReplayScreen | undefined;
  private flameScreen: FlameScreen | undefined;
  private compareScreen: CompareScreen | undefined;
  private reportScreen: HTMLElement | undefined;
  /** Changes with everything that is opened or closed, so that a slow log does not appear after that. */
  private current = 0;

  constructor(private readonly container: HTMLElement) {
    this.openScreen = new OpenScreen({
      openFile: (file) => void this.openFile(file),
      openLocal: (path) => void this.openLocal(path),
      openReport: (link) => void this.openReport(link),
      openFlames: (path) => void this.openFlames(path),
      openPage: (link) => this.openPage(link),
      openCompare: (left, right) => void this.openCompare(left, right),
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
    const flames = parameters.get("flames");
    const report = parseReportLink(parameters.get("report") ?? "");
    const page = parameters.get("page") ?? "";
    const [left, right] = [parameters.get("compare"), parameters.get("with")];
    const boss = parameters.get("boss");
    if (left && right) await this.showCompare(left, right);
    else if (boss) {
      this.close();
      await this.openScreen.showBossOf(boss);
    } else if (path) await this.open(`Reading ${path.split("/").at(-1)}`, () => downloadLocalLog(path), time);
    else if (flames && hasFlameRules) await this.showFlames(flames);
    else if (report) await this.open(waitingFor(report), () => downloadReport(report), time, linkOf(report));
    else if (REPORT_PAGE.test(page)) this.showPage(page);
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

  private async openFlames(path: string): Promise<void> {
    history.pushState(undefined, "", `#flames=${encodeURIComponent(path)}`);
    await this.showFlames(path);
  }

  private async openReport(report: ReportLink): Promise<void> {
    history.pushState(undefined, "", `#report=${encodeURIComponent(linkOf(report))}`);
    await this.open(waitingFor(report), () => downloadReport(report), 0, linkOf(report));
  }

  private async openCompare(left: string, right: string): Promise<void> {
    history.pushState(undefined, "", `#compare=${encodeURIComponent(left)}&with=${encodeURIComponent(right)}`);
    await this.showCompare(left, right);
  }

  private showCompare(left: string, right: string): Promise<void> {
    return this.present("Reading both logs", async (isOutdated) => {
      const read = async (path: string) => parseLog(await downloadLocalLog(path));
      const replays = await Promise.all([read(left), read(right)]);
      if (isOutdated()) return;
      const screen = await CompareScreen.create(replays, () => this.showLogs(), (percent) => {
        if (!isOutdated()) this.loading.lastElementChild!.textContent = `Building the arenas ${percent}%`;
      });
      if (isOutdated()) {
        screen.close();
        return;
      }
      this.compareScreen = screen;
      this.container.append(screen.root);
      this.openScreen.root.hidden = true;
      document.title = `Compare ${replays[0].name} · Combat Replayer`;
    });
  }

  private openPage(link: string): void {
    history.pushState(undefined, "", `#page=${encodeURIComponent(link)}`);
    this.showPage(link);
  }

  private showPage(link: string): void {
    this.close();
    this.reportScreen = buildReportScreen(link, () => this.showLogs());
    this.container.append(this.reportScreen);
    this.openScreen.root.hidden = true;
    document.title = "Report · Combat Replayer";
  }

  private open(message: string, load: () => Promise<ArrayBuffer>, time = 0, keepAs?: string): Promise<void> {
    return this.present(message, async (isOutdated) => {
      const replay = await parseLog(await load(), keepAs);
      if (isOutdated()) return;
      if (!replay.actors.some((actor) => actor.kind === "player")) throw new Error("There are no players in this log.");
      this.loading.lastElementChild!.textContent = "Building the arena";
      const screen = await ReplayScreen.create(this.container, replay, () => this.showLogs(), (percent) => {
        if (!isOutdated()) this.loading.lastElementChild!.textContent = `Building the arena ${percent}%`;
      });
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
    });
  }

  private showFlames(path: string): Promise<void> {
    return this.present(`Reading ${path.split("/").at(-1)}`, async (isOutdated) => {
      const [fight, rules] = await Promise.all([downloadLocalLog(path).then(parseFlames), loadFlameRules()]);
      if (isOutdated()) return;
      if (fight.players.length === 0) throw new Error("There are no players in this log.");
      this.flameScreen = new FlameScreen(rules, fight, loadSettings().hidesNames, { close: () => this.showLogs(), watch: () => void this.openLocal(path) });
      this.container.append(this.flameScreen.root);
      this.openScreen.root.hidden = true;
      document.title = `Flames of ${fight.name} · Combat Replayer`;
    });
  }

  /** Closes what is open, and says why if the next one cannot be shown. Whatever takes long has to ask whether it is outdated. */
  private async present(message: string, show: (isOutdated: () => boolean) => Promise<void>): Promise<void> {
    this.close();
    const { current } = this;
    const isOutdated = () => current !== this.current;
    this.openScreen.setStatus("");
    this.loading.hidden = false;
    this.loading.lastElementChild!.textContent = message;
    try {
      await show(isOutdated);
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
    this.compareScreen?.close();
    this.compareScreen = undefined;
    this.flameScreen?.root.remove();
    this.flameScreen = undefined;
    this.reportScreen?.remove();
    this.reportScreen = undefined;
    this.openScreen.root.hidden = false;
    this.openScreen.showSettings();
    document.title = "Combat Replayer";
  }
}
