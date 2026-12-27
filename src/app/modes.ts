/* The modes of the logs in the list. Each log has to be read for it, so they come one after the other and are kept in the browser. */
import type { Mode } from "../replay/mode.ts";
import { downloadLocalLog, type LocalLog } from "./logs.ts";
import type { ModeAnswer } from "./mode-worker.ts";

const STORE = "log-modes";

export class LogModes {
  /** By path and size, an empty text for a log without a mode */
  private readonly known: Record<string, string> = read();
  private queue: [log: LocalLog, show: (mode: Mode) => void][] = [];
  private worker: Worker | undefined;
  private isBusy = false;

  /** Forgets what was not read yet, as the list has changed */
  clear(): void {
    this.queue = [];
  }

  /** `show` is called now or later, unless the log has no mode. */
  ask(log: LocalLog, show: (mode: Mode) => void): void {
    const known = this.known[keyOf(log)];
    if (known !== undefined) {
      if (known) show(known as Mode);
      return;
    }
    this.queue.push([log, show]);
    void this.run();
  }

  private async run(): Promise<void> {
    if (this.isBusy) return;
    this.isBusy = true;
    let next;
    while ((next = this.queue.shift())) {
      const [log, show] = next;
      try {
        const mode = await this.read(await downloadLocalLog(log.path));
        this.known[keyOf(log)] = mode ?? "";
        keep(this.known);
        if (mode) show(mode);
      } catch {
        /* it is tried again the next time */
        this.worker?.terminate();
        this.worker = undefined;
      }
    }
    this.isBusy = false;
  }

  private read(buffer: ArrayBuffer): Promise<Mode | undefined> {
    const worker = (this.worker ??= new Worker(new URL("./mode-worker.ts", import.meta.url), { type: "module" }));
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<ModeAnswer>) => resolve(data.mode);
      worker.onerror = () => reject(new Error("The log could not be read."));
      worker.postMessage(buffer, [buffer]);
    });
  }
}

const keyOf = ({ path, size }: LocalLog) => `${path}|${size}`;

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function keep(known: Record<string, string>): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(known));
  } catch {
    /* then they are read again the next time */
  }
}
