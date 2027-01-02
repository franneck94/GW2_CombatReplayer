/*
 * The mode, the length, the result and the players of the logs, for the list, its search and the statistics.
 * Each log has to be read for them, so what was read is kept in the browser. Everything else is added up from
 * it when it is shown, except the boon uptimes of the players, which are also kept by player.
 */
import type { DetailAnswer, LogDetail, LogPlayer } from "./details-worker.ts";
import { downloadLocalLog, NoServer, type LocalLog } from "./logs.ts";
import { recordBoons, type BoonFight, type BoonRecords } from "./statistics.ts";

/* a new name whenever more is kept, so that the logs are read again */
const DATABASE = "log-details-14";
const STORE = "logs";
/* of its own and never renamed, as it has fights whose logs are gone */
const BOON_DATABASE = "boon-players-3";
/** How many logs are read at once */
const READERS = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));

export type KnownDetail = LogDetail & { players: LogPlayer[] };

export interface DetailProgress {
  total: number;
  completed: number;
  startedAt: number;
}

export class LogDetails {
  /** By path and size, null for a log that cannot be read */
  private readonly known = new Map<string, KnownDetail | null>();
  private readonly names = new Map<string, string>();
  private readonly reading = new Map<string, Promise<KnownDetail | null>>();
  private queue: [log: LocalLog, show: (detail: KnownDetail | null) => void][] = [];
  private readers = 0;
  private generation = 0;
  private database: IDBDatabase | undefined;
  private boonDatabase: IDBDatabase | undefined;
  readonly boons: BoonRecords = new Map();
  /** Resolves once what was kept is loaded */
  readonly ready: Promise<void>;

  /** `onLost` hears why, if the logs cannot be loaded anymore. */
  constructor(
    private readonly onLost: (message: string) => void,
    private readonly onBoonsChanged: () => void = () => {},
  ) {
    for (const old of ["log-details", "log-details-2", "log-details-3"]) localStorage.removeItem(old);
    for (const old of [4, 5, 6, 7, 8, 9, 10, 11]) globalThis.indexedDB?.deleteDatabase(`log-details-${old}`);
    this.ready = this.load().catch(() => {
      /* without a database the logs are read again the next time */
    });
  }

  /** Forgets what was not read yet, as the list has changed */
  clear(): void {
    this.queue = [];
  }

  /** Deletes what was kept of the logs, so that every log is read again. The boon records of the players stay. */
  async forget(): Promise<void> {
    await this.ready;
    this.queue = [];
    this.generation++;
    this.known.clear();
    this.names.clear();
    this.reading.clear();
    if (this.database) await clearStore(this.database);
  }

  /** Re-reads every log and reports completed attempts as they finish. */
  async rescan(logs: LocalLog[], onProgress: (progress: DetailProgress) => void): Promise<void> {
    await this.forget();
    const progress: DetailProgress = { total: logs.length, completed: 0, startedAt: Date.now() };
    onProgress(progress);
    await Promise.all(
      logs.map(
        (log) =>
          new Promise<void>((resolve) => {
            this.ask(log, () => {
              progress.completed++;
              onProgress(progress);
              resolve();
            });
          }),
      ),
    );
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
      const generation = this.generation;
      let reading: Promise<KnownDetail | null>;
      reading = downloadLocalLog(log.path)
        .then((buffer) => parse(worker(), buffer))
        .then((answer) => {
          if (generation === this.generation) this.keep(key, answer ?? null);
          return answer ?? null;
        })
        .finally(() => {
          if (this.reading.get(key) === reading) this.reading.delete(key);
        });
      detail = reading;
      this.reading.set(key, reading);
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
        show(null);
        if (error instanceof NoServer) {
          for (const [, pending] of this.queue.splice(0)) pending(null);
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
    /* a failure is not kept, as a later version may read the log */
    if (!detail) return;
    this.database?.transaction(STORE, "readwrite").objectStore(STORE).put(detail, key);
    this.record(key, detail);
  }

  private record(key: string, detail: KnownDetail): void {
    const changed = recordBoons(this.boons, detail, key);
    if (changed.length === 0) return;
    if (this.boonDatabase) {
      const store = this.boonDatabase.transaction(STORE, "readwrite").objectStore(STORE);
      for (const account of changed) store.put(this.boons.get(account), account);
    }
    this.onBoonsChanged();
  }

  private async load(): Promise<void> {
    /* the records first, as writing one that was not loaded would lose its older fights */
    const boons = await openStore(BOON_DATABASE);
    for (const [account, fights] of await entriesOf(boons)) this.boons.set(account, fights as Map<string, BoonFight>);
    this.boonDatabase = boons;
    this.database = await openStore(DATABASE);
    for (const [key, detail] of await entriesOf(this.database)) if (detail) this.known.set(key, detail as KnownDetail);
    /* logs that were read before there were records */
    for (const [key, detail] of this.known) if (detail) this.record(key, detail);
  }
}

function openStore(name: string): Promise<IDBDatabase> {
  const open = indexedDB.open(name);
  open.onupgradeneeded = () => open.result.createObjectStore(STORE);
  return done(open);
}

function clearStore(database: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("The log database could not be cleared."));
    transaction.onabort = () => reject(transaction.error ?? new Error("The log database could not be cleared."));
    transaction.objectStore(STORE).clear();
  });
}

async function entriesOf(database: IDBDatabase): Promise<[key: string, value: unknown][]> {
  const store = database.transaction(STORE).objectStore(STORE);
  const [keys, values] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
  return keys.map((key, index) => [String(key), values[index]]);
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
