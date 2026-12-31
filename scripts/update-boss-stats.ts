/*
 * The numbers of the bosses, as the API of the game does not have them: the health is read from the local logs,
 * armor, defiance bar, hitbox, attack delay and the order of the bosses are those that gw2wingman shows.
 * Its list of balance patches is kept for the statistics.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { defaultLogFolder } from "../server/local-logs.ts";
import { encounters } from "../src/data/index.ts";
import { readLog } from "../src/evtc/reader.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { collectEvents } from "../src/replay/build/events.ts";
import { modeOf } from "../src/replay/mode.ts";

const WINGMAN = "https://gw2wingman.nevermindcreations.de/api/rev/bootstrap";
/** Per boss, the newest ones */
const LOGS = 12;
const folder = process.argv[2] ?? defaultLogFolder();
const byFolder = new Map<string, string[]>();
for (const path of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
  if (!/\.z?evtc$/.test(path)) continue;
  const key = path.split(/[\\/]/)[0];
  if (!byFolder.get(key)?.push(path)) byFolder.set(key, [path]);
}

interface WingmanBoss {
  health?: number;
  armor?: number;
  armorinfo?: string;
  defiance?: number | string;
  defianceinfo?: string;
  hitbox?: number;
  atkdelay?: number | string;
  sort?: number;
  /** The name of the page of the boss */
  short?: string;
}

const stats: Record<string, { health?: Record<string, number>; armor?: string; defiance?: string; hitbox?: number; attackDelay?: number | string; sort?: number; wingman?: string }> = {};
for (const paths of byFolder.values()) {
  const newest = paths.map((path) => join(folder, path)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs).slice(0, LOGS);
  for (const path of newest) {
    try {
      const bytes = readFileSync(path);
      const data = path.endsWith(".zevtc") ? Object.values(unzipSync(bytes))[0] : bytes;
      const log = readLog(new Uint8Array(data).buffer);
      const replay = buildReplay(log);
      const boss = replay.actors[replay.bosses[0]];
      if (!boss?.maxHealth || !encounters[boss.speciesId]) continue;
      const entry = (stats[boss.speciesId] ??= {});
      /* the newest log of each mode wins */
      (entry.health ??= {})[modeOf(log, collectEvents(log)) ?? "NM"] ??= boss.maxHealth;
    } catch (error) {
      console.warn(path.slice(folder.length), String(error));
    }
  }
}
const response = await fetch(WINGMAN);
if (!response.ok) throw new Error(`${WINGMAN} answered ${response.status}`);
const { bosses } = ((await response.json()) as { data?: { bosses: Record<string, WingmanBoss> } }).data!;
for (const [id, boss] of Object.entries(bosses)) {
  if (!encounters[id]) continue;
  const entry = (stats[id] ??= {});
  if (boss.sort) entry.sort = boss.sort;
  if (boss.short) entry.wingman = boss.short;
  if (!boss.armor) continue;
  if (boss.health) entry.health ??= { NM: boss.health };
  entry.armor = `${boss.armor} ${boss.armorinfo ?? ""}`.trim();
  if (boss.defiance) entry.defiance = `${boss.defiance.toLocaleString("en-US")} ${boss.defianceinfo ?? ""}`.trim();
  if (boss.hitbox) entry.hitbox = boss.hitbox;
  if (boss.atkdelay) entry.attackDelay = boss.atkdelay;
}

writeFileSync(new URL("../src/data/boss-stats.json", import.meta.url), `{\n${Object.entries(stats).map(([id, entry]) => `"${id}":${JSON.stringify(entry)}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(stats).length} bosses`);

const PATCHES = "https://gw2wingman.nevermindcreations.de/api/patches";
const answer = await fetch(PATCHES);
if (!answer.ok) throw new Error(`${PATCHES} answered ${answer.status}`);
const { patches } = (await answer.json()) as { patches: { from: string; name: string }[] };
const kept = patches
  .filter(({ name }) => name !== "All Eras" && !name.startsWith("GLITCHED"))
  .map(({ from, name }) => [from, name.replace(/^Balance Patch /, "")])
  .sort(([a], [b]) => a.localeCompare(b));
writeFileSync(new URL("../src/data/patches.json", import.meta.url), `[\n${kept.map((patch) => JSON.stringify(patch)).join(",\n")}\n]\n`);
