import { element } from "../hud/dom.ts";
import { downloadLocalLog, parseLog } from "./logs.ts";
import { OpenScreen } from "./open-screen.ts";
import { ReplayScreen } from "./replay-screen.ts";

/** Shows either the list of logs or one of them. The address contains the open log, so that it can be reloaded. */
export class App {
  private readonly openScreen: OpenScreen;
  private readonly loading = element(".loading", element(".spinner"), element("span"));
  private replayScreen: ReplayScreen | undefined;

  constructor(private readonly container: HTMLElement) {
    this.openScreen = new OpenScreen({
      openFile: (file) => void this.open(file.name, () => file.arrayBuffer()),
      openLocal: (path) => void this.openLocal(path),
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
      if (file) void this.open(file.name, () => file.arrayBuffer());
    });
    window.addEventListener("popstate", () => void this.openFromAddress());
  }

  private async openFromAddress(): Promise<void> {
    const parameters = new URLSearchParams(location.hash.slice(1));
    const path = parameters.get("log");
    if (!path) {
      this.close();
      return;
    }
    await this.open(path, () => downloadLocalLog(path));
    const time = Number(parameters.get("t"));
    if (time > 0) this.replayScreen?.player.seek(time * 1000);
  }

  private async openLocal(path: string): Promise<void> {
    history.pushState(undefined, "", `#log=${encodeURIComponent(path)}`);
    await this.open(path, () => downloadLocalLog(path));
  }

  private async open(name: string, load: () => Promise<ArrayBuffer>): Promise<void> {
    this.close();
    this.openScreen.setStatus("");
    this.loading.hidden = false;
    this.loading.lastElementChild!.textContent = `Reading ${name.split("/").at(-1)}`;
    try {
      const replay = await parseLog(await load());
      if (!replay.actors.some((actor) => actor.kind === "player")) throw new Error("There are no players in this log.");
      this.loading.lastElementChild!.textContent = "Building the arena";
      this.replayScreen = await ReplayScreen.create(this.container, replay, () => this.showLogs());
      this.container.append(this.replayScreen.root);
      this.openScreen.root.hidden = true;
      document.title = `${replay.name} · Combat Replayer`;
      this.replayScreen.player.play();
    } catch (error) {
      this.openScreen.root.hidden = false;
      this.openScreen.setStatus(error instanceof Error ? error.message : String(error), true);
    } finally {
      this.loading.hidden = true;
    }
  }

  private showLogs(): void {
    history.pushState(undefined, "", location.pathname);
    this.close();
  }

  private close(): void {
    this.replayScreen?.close();
    this.replayScreen = undefined;
    this.openScreen.root.hidden = false;
    document.title = "Combat Replayer";
  }
}
