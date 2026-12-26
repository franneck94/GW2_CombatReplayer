/*
 * Updates src/data after a balance patch or for new bosses:
 *   npm run update-data
 * The source of Elite Insights is downloaded to .cache. To use another copy of it:
 *   npm run update-data -- <folder>
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readApi } from "./lib/gw2-api.mjs";
import { readEliteInsights } from "./lib/elite-insights.mjs";

const REPOSITORY = "https://github.com/baaron4/GW2-Elite-Insights-Parser.git";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function downloadEliteInsights() {
  const folder = join(root, ".cache", "elite-insights");
  const git = (...args) => execFileSync("git", ["-c", "core.longpaths=true", ...args], { stdio: "inherit" });
  if (existsSync(folder)) {
    git("-C", folder, "fetch", "--depth", "1", "--quiet", "origin", "HEAD");
    git("-C", folder, "reset", "--hard", "--quiet", "FETCH_HEAD");
  } else {
    mkdirSync(dirname(folder), { recursive: true });
    git("clone", "--depth", "1", "--quiet", REPOSITORY, folder);
  }
  return folder;
}

/** One entry per line, so that changes are easy to see in git */
function writeData(name, data) {
  const lines = Array.isArray(data)
    ? ["[", data.map((entry) => JSON.stringify(entry)).join(",\n"), "]"]
    : ["{", Object.entries(data).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`).join(",\n"), "}"];
  writeFileSync(join(root, "src", "data", `${name}.json`), lines.join("\n") + "\n");
  console.log(`${name}: ${Array.isArray(data) ? data.length : Object.keys(data).length} entries`);
}

const eliteInsights = readEliteInsights(process.argv[2] ?? downloadEliteInsights());
const api = await readApi();

/* Elite Insights has better names and icons for some skills, and many that the API does not have. */
const skills = { ...api.skills };
for (const [id, override] of Object.entries(eliteInsights.skillOverrides)) skills[id] = { ...skills[id], ...override };

writeData("skills", skills);
writeData("professions", api.professions);
writeData("specs", api.specs);
writeData("legends", api.legends);
writeData("buffs", eliteInsights.buffs);
writeData("instant-casts", eliteInsights.instantCasts);
writeData("effects", eliteInsights.effects);
writeData("encounters", eliteInsights.encounters);
writeData("minions", eliteInsights.minions);
writeData("species-icons", eliteInsights.speciesIcons);
