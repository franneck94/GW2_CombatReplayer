/* Which boss a log in the list is about */
import { encounters } from "../data/index.ts";
import type { LocalLog } from "./logs.ts";

/** arcdps names the folders of the bosses like "Deimos (17154)". */
const FOLDER = /^(.*?)\s*\((\d+)\)$/;

/** From the name of the class in Elite Insights, like HarvestTemple or WvWLogic */
function encounterName(id: number): string | undefined {
  return encounters[id]?.key.replace(/Logic$/, "").replace(/([a-z])([A-Z][a-z])/g, "$1 $2");
}

/** The id is 0 if it is not known. */
export function bossOf({ path, boss }: Pick<LocalLog, "path" | "boss">): { name: string; id: number } {
  /* the chosen folder can also be one above the folders of the bosses */
  const parts = path.split("/");
  for (const part of parts) {
    const [, name, id] = FOLDER.exec(part) ?? [];
    if (name) return { name, id: Number(id) };
  }
  if (boss) return { name: boss.name ?? encounterName(boss.id) ?? `Unknown boss (${boss.id})`, id: boss.id };
  return { name: parts[0], id: 0 };
}
