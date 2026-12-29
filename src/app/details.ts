/* The mode, the length and the result of the logs in the list. Each log has to be read for them, so they come one after the other and are kept in the browser. */
import type { DetailAnswer, LogDetail, LogPlayer } from "./details-worker.ts";
import { downloadLocalLog, NoServer, type LocalLog } from "./logs.ts";

/* a new name whenever more is kept, so that the logs are read again */
const STORE = "log-details-2";

export class LogDetails {
  /** By path and size, null for a log that cannot be read */
  private readonly known: Record<string, LogDetail | null> = load();
  private queue: [log: LocalLog, show: (detail: LogDetail | null) => void][] = [];
  private worker: Worker | undefined;
  private isBusy = false;
  /** Of the logs that were read since the page was opened */
  private readonly players = new Map<string, Promise<LogPlayer[]>>();

  /** `onLost` hears why, if the logs cannot be loaded anymore. */
  constructor(private readonly onLost: (message: string) => void) {
    localStorage.removeItem("log-details");
  }

  /** Forgets what was not read yet, as the list has changed */
  clear(): void {
    this.queue = [];
  }

  /** Undefined if it was not read yet, null if it cannot be read */
  peek(log: LocalLog): LogDetail | null | undefined {
    return this.known[keyOf(log)];
  }

  /** `show` is called now or later, with null for a log that cannot be read. */
  ask(log: LocalLog, show: (detail: LogDetail | null) => void): void {
    const known = this.peek(log);
    if (known !== undefined) {
      show(known);
      return;
    }
    this.queue.push([log, show]);
    void this.run();
  }

  /** Who was in the log. It does not wait for the other logs of the list. */
  playersOf(log: LocalLog): Promise<LogPlayer[]> {
    const key = keyOf(log);
    let players = this.players.get(key);
    if (!players) {
      players = this.readPlayers(log);
      this.players.set(key, players);
      /* it is tried again the next time */
      players.catch(() => this.players.delete(key));
    }
    return players;
  }

  private async readPlayers(log: LocalLog): Promise<LogPlayer[]> {
    const buffer = await downloadLocalLog(log.path);
    const worker = createWorker();
    try {
      const answer = await read(worker, buffer);
      if (!answer) throw new Error("The log could not be read.");
      return answer.players;
    } finally {
      worker.terminate();
    }
  }

  private async run(): Promise<void> {
    if (this.isBusy) return;
    this.isBusy = true;
    let next;
    while ((next = this.queue.shift())) {
      const [log, show] = next;
      /* it can have been asked for again while it was read */
      const known = this.peek(log);
      if (known !== undefined) {
        show(known);
        continue;
      }
      try {
        const buffer = await downloadLocalLog(log.path);
        const answer = await read((this.worker ??= createWorker()), buffer);
        let detail: LogDetail | null = null;
        if (answer) {
          const { players, ...rest } = answer;
          this.players.set(keyOf(log), Promise.resolve(players));
          detail = rest;
        }
        this.known[keyOf(log)] = detail;
        keep(this.known);
        show(detail);
      } catch (error) {
        /* none of the others could be loaded either */
        if (error instanceof NoServer) {
          this.queue = [];
          this.onLost(error.message);
        }
        /* it is tried again the next time */
        this.worker?.terminate();
        this.worker = undefined;
      }
    }
    this.isBusy = false;
  }
}

const createWorker = () => new Worker(new URL("./details-worker.ts", import.meta.url), { type: "module" });

function read(worker: Worker, buffer: ArrayBuffer): Promise<DetailAnswer> {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<DetailAnswer>) => resolve(data);
    worker.onerror = () => reject(new Error("The log could not be read."));
    worker.postMessage(buffer, [buffer]);
  });
}

const keyOf = ({ path, size }: LocalLog) => `${path}|${size}`;

function load(): Record<string, LogDetail | null> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, LogDetail | null>;
  } catch {
    return {};
  }
}

function keep(known: Record<string, LogDetail | null>): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(known));
  } catch {
    /* then they are read again the next time */
  }
}
