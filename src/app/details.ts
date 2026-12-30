/* The mode, the length and the result of the logs in the list, and who was in them for the search. Each log has to be read for them, so they come one after the other and are kept in the browser. */
import type { DetailAnswer, LogDetail, LogPlayer } from "./details-worker.ts";
import { downloadLocalLog, NoServer, type LocalLog } from "./logs.ts";

/* a new name whenever more is kept, so that the logs are read again */
const STORE = "log-details-3";

/** `who` are positions in the list of names, so that a name is stored only once and the storage does not fill up */
type KnownDetail = LogDetail & { who: number[] };
interface Stored {
  names: string[];
  logs: Record<string, KnownDetail | null>;
}

export class LogDetails {
  /** By path and size, null for a log that cannot be read */
  private readonly stored = load();
  private queue: [log: LocalLog, show: (detail: LogDetail | null) => void][] = [];
  private worker: Worker | undefined;
  private isBusy = false;
  /** Of the logs that were read since the page was opened */
  private readonly players = new Map<string, Promise<LogPlayer[]>>();

  /** `onLost` hears why, if the logs cannot be loaded anymore. */
  constructor(private readonly onLost: (message: string) => void) {
    localStorage.removeItem("log-details");
    localStorage.removeItem("log-details-2");
  }

  /** Forgets what was not read yet, as the list has changed */
  clear(): void {
    this.queue = [];
  }

  /** Undefined if it was not read yet, null if it cannot be read */
  peek(log: LocalLog): KnownDetail | null | undefined {
    return this.stored.logs[keyOf(log)];
  }

  /** The character and account names of a log in lower case, empty if it was not read yet */
  namesOf(log: LocalLog): string {
    return this.peek(log)?.who.map((index) => this.stored.names[index]).join("\n") ?? "";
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

  private indexOf(name: string): number {
    const index = this.stored.names.indexOf(name);
    return index < 0 ? this.stored.names.push(name) - 1 : index;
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
        let detail: KnownDetail | null = null;
        if (answer) {
          const { players, ...rest } = answer;
          this.players.set(keyOf(log), Promise.resolve(players));
          detail = { ...rest, who: players.flatMap(({ name, account }) => [name, account.replace(/^:/, "")]).filter(Boolean).map((name) => this.indexOf(name.toLowerCase())) };
        }
        this.stored.logs[keyOf(log)] = detail;
        keep(this.stored);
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

function load(): Stored {
  try {
    const stored = localStorage.getItem(STORE);
    if (stored) return JSON.parse(stored) as Stored;
  } catch {
    /* then the logs are read again */
  }
  return { names: [], logs: {} };
}

function keep(stored: Stored): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(stored));
  } catch {
    /* then they are read again the next time */
  }
}
