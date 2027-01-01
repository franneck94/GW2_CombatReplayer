/*
 * The mode, the length, the result and the players of the logs, for the list, its search and the statistics.
 * Each log has to be read for them, so what was read is kept in the browser. Only that is kept, and everything
 * else is added up from it when it is shown.
 */
import type { DetailAnswer, LogDetail, LogPlayer } from "./details-worker.ts";
import { downloadLocalLog, NoServer, type LocalLog } from "./logs.ts";

/* a new name whenever more is kept, so that the logs are read again */
const DATABASE = "log-details-11";
const STORE = "logs";
/** How many logs are read at once */
const READERS = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));

export type KnownDetail = LogDetail & { players: LogPlayer[] };

export class LogDetails {
  /** By path and size, null for a log that cannot be read */
  private readonly known = new Map<string, KnownDetail | null>();
  private readonly names = new Map<string, string>();
  private readonly reading = new Map<string, Promise<KnownDetail | null>>();
  private queue: [log: LocalLog, show: (detail: KnownDetail | null) => void][] = [];
  private readers = 0;
  private database: IDBDatabase | undefined;
  /** Resolves once what was kept is loaded */
  readonly ready: Promise<void>;

  /** `onLost` hears why, if the logs cannot be loaded anymore. */
  constructor(private readonly onLost: (message: string) => void) {
    for (const old of ["log-details", "log-details-2", "log-details-3"]) localStorage.removeItem(old);
    for (const old of [4, 5, 6, 7, 8, 9, 10]) globalThis.indexedDB?.deleteDatabase(`log-details-${old}`);
    this.ready = this.load().catch(() => {
      /* without a database the logs are read again the next time */
    });
  }

  /** Forgets what was not read yet, as the list has changed */
  clear(): void {
    this.queue = [];
  }

  /** Deletes all that was kept, so that every log is read again */
  forget(): void {
    this.queue = [];
    this.known.clear();
    this.names.clear();
    this.database?.transaction(STORE, "readwrite").objectStore(STORE).clear();
  }

  /** Undefined if it was not read yet, null if it cannot be read */
  peek(log: LocalLog): KnownDetail | null | undefined {
    return this.known.get(keyOf(log));
  }

  /** The character and account names of a log in lower case, empty if it was not read yet */
  namesOf(log: LocalLog): string {
    const key = keyOf(log);
    let names = this.names.get(key);
    if (names === undefined) {
      const detail = this.known.get(key);
      if (!detail) return "";
      names = detail.players.flatMap(({ name, account }) => [name, account]).join("\n").toLowerCase();
      this.names.set(key, names);
    }
    return names;
  }

  /** `show` is called now or later, with null for a log that cannot be read. */
  ask(log: LocalLog, show: (detail: KnownDetail | null) => void): void {
    const known = this.peek(log);
    if (known !== undefined) {
      show(known);
      return;
    }
    this.queue.push([log, show]);
    while (this.readers < Math.min(READERS, this.queue.length)) void this.run();
  }

  /** Who was in the log. It does not wait for the other logs of the list. */
  async playersOf(log: LocalLog): Promise<LogPlayer[]> {
    await this.ready;
    const known = this.peek(log);
    if (known !== undefined) {
      if (!known) throw new Error("The log could not be read.");
      return known.players;
    }
    const worker = createWorker();
    try {
      const detail = await this.read(log, () => worker);
      if (!detail) throw new Error("The log could not be read.");
      return detail.players;
    } finally {
      worker.terminate();
    }
  }

  /** A log that is already being read is not read a second time. */
  private read(log: LocalLog, worker: () => Worker): Promise<KnownDetail | null> {
    const key = keyOf(log);
    let detail = this.reading.get(key);
    if (!detail) {
      detail = downloadLocalLog(log.path)
        .then((buffer) => parse(worker(), buffer))
        .then((answer) => {
          this.keep(key, answer ?? null);
          return answer ?? null;
        })
        .finally(() => this.reading.delete(key));
      this.reading.set(key, detail);
    }
    return detail;
  }

  private async run(): Promise<void> {
    this.readers++;
    await this.ready;
    let worker: Worker | undefined;
    let next;
    while ((next = this.queue.shift())) {
      const [log, show] = next;
      /* it can have been kept, or asked for again while it was read */
      const known = this.peek(log);
      if (known !== undefined) {
        show(known);
        continue;
      }
      try {
        show(await this.read(log, () => (worker ??= createWorker())));
      } catch (error) {
        /* none of the others could be loaded either */
        if (error instanceof NoServer) {
          this.queue = [];
          this.onLost(error.message);
        }
        /* it is tried again the next time */
        worker?.terminate();
        worker = undefined;
      }
    }
    worker?.terminate();
    this.readers--;
  }

  private keep(key: string, detail: KnownDetail | null): void {
    this.known.set(key, detail);
    this.database?.transaction(STORE, "readwrite").objectStore(STORE).put(detail, key);
  }

  private async load(): Promise<void> {
    const open = indexedDB.open(DATABASE);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    this.database = await done(open);
    const store = this.database.transaction(STORE).objectStore(STORE);
    const [keys, values] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
    keys.forEach((key, index) => this.known.set(String(key), values[index] as KnownDetail | null));
  }
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const createWorker = () => new Worker(new URL("./details-worker.ts", import.meta.url), { type: "module" });

function parse(worker: Worker, buffer: ArrayBuffer): Promise<DetailAnswer> {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<DetailAnswer>) => resolve(data);
    worker.onerror = () => reject(new Error("The log could not be read."));
    worker.postMessage(buffer, [buffer]);
  });
}

const keyOf = ({ path, size }: LocalLog) => `${path}|${size}`;
