/*
 * Writes src/data/floor-heights.json: how high the floor of each arena is, from the logs of this computer.
 * Reports of Elite Insights only have positions on the map, so their replays take the heights from there.
 * Nothing about the players gets into the file. Arenas without a log keep the heights that are already in it.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defaultLogFolder } from "../server/local-logs.ts";
import { encounters } from "../src/data/index.ts";
import { readLog } from "../src/evtc/reader.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { collectSamples, Floor, splitStages, type Sample } from "../src/scene/arena/heights.ts";

const OUTPUT = join(import.meta.dirname, "..", "src", "data", "floor-heights.json");
const LOGS_PER_BOSS = 3;
/** Shorter fights do not reach all of the arena. */
const MIN_SIZE = 300_000;
const CELLS = 24;

type Heights = { level: number; rect?: number[]; cells?: number[] };

function newestLogs(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".zevtc"))
    .map((path) => ({ path: join(folder, path), stats: statSync(join(folder, path)) }))
    .filter(({ stats }) => stats.size > MIN_SIZE)
    .sort((a, b) => b.stats.mtimeMs - a.stats.mtimeMs)
    .slice(0, LOGS_PER_BOSS)
    .map(({ path }) => path);
}

function heightsOf(samples: Sample[], rect: [number, number, number, number]): Heights {
  const floor = new Floor(samples, { rect, outlines: [] });
  const level = Math.round(floor.level);
  if (floor.isFlat) return { level };
  const [minX, minY, maxX, maxY] = rect;
  const cells = Array.from({ length: CELLS * CELLS }, (_, cell) => {
    const [column, row] = [cell % CELLS, Math.floor(cell / CELLS)];
    return Math.round(floor.at(minX + ((column + 0.5) / CELLS) * (maxX - minX), minY + ((row + 0.5) / CELLS) * (maxY - minY)));
  });
  return { level, rect, cells };
}

const samples = new Map<string, { rect: [number, number, number, number]; samples: Sample[] }>();
const logs = process.argv[2] ?? defaultLogFolder();
for (const folder of readdirSync(logs, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  for (const path of newestLogs(join(logs, folder.name))) {
    try {
      const bytes = readFileSync(path);
      const replay = buildReplay(readLog(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer));
      const arena = encounters[replay.bossId]?.arena;
      if (!arena || !replay.encounter) continue;
      const [stage] = splitStages(collectSamples(replay.actors));
      const known = samples.get(replay.encounter) ?? { rect: arena.rect, samples: [] };
      known.samples.push(...(stage ?? []));
      samples.set(replay.encounter, known);
    } catch (error) {
      console.warn(`${folder.name}: ${error instanceof Error ? error.message : error}`);
    }
  }
}

let known: Record<string, Heights> = {};
try {
  known = JSON.parse(readFileSync(OUTPUT, "utf8")) as Record<string, Heights>;
} catch {
  /* the first time */
}
for (const [encounter, { rect, samples: all }] of samples) if (all.length > 0) known[encounter] = heightsOf(all, rect);
const lines = Object.entries(known).sort(([a], [b]) => (a < b ? -1 : 1)).map(([encounter, heights]) => `  ${JSON.stringify(encounter)}: ${JSON.stringify(heights)}`);
writeFileSync(OUTPUT, `{\n${lines.join(",\n")}\n}\n`);
console.log(`Heights of ${samples.size} arenas from ${logs}`);
