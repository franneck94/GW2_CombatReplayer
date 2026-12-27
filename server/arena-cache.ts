/*
 * Gives the page the floor pictures of arenas that were baked from the user's own game, see docs/GW2_TEXTURES_PLAN.md.
 * Like the logs, they stay on this computer. Without them the replay paints its own floors.
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";
import { isFromThisPage } from "./local-logs.ts";

export const ROUTE = "/api/arenas";
/** Relative to the root of the project. Git ignores it, and the build does not copy it. */
export const CACHE_FOLDER = join(".cache", "arenas");
/** The key of an encounter and one of the two files. Nothing else can be read, so no path leads out of the folder. */
const CACHE_FILE = /^\/([A-Za-z0-9]+)\/(meta\.json|floor\.png)$/;

/** Without a file the answer is empty and not an error, as most arenas have none. */
export type ArenaAnswer = { status: 200; file: string; size: number; type: string } | { status: 204 | 400 };

/** The path is what comes after the route. */
export async function answerArenaRequest(path: string, folder: string): Promise<ArenaAnswer> {
  const match = CACHE_FILE.exec(path);
  if (!match) return { status: 400 };
  const [, key, name] = match;
  const file = join(folder, key, name);
  try {
    const stats = await stat(file);
    if (!stats.isFile()) return { status: 204 };
    return { status: 200, file, size: stats.size, type: name.endsWith(".png") ? "image/png" : "application/json" };
  } catch {
    return { status: 204 };
  }
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, folder: string): Promise<void> {
  const answer = isFromThisPage(request) ? await answerArenaRequest((request.url ?? "").split("?")[0], folder) : { status: 403 as const };
  if (answer.status !== 200) {
    response.writeHead(answer.status, { "Cache-Control": "no-store" });
    response.end();
    return;
  }
  response.writeHead(200, { "Content-Type": answer.type, "Content-Length": answer.size, "Cache-Control": "no-store" });
  await pipeline(createReadStream(answer.file), response).catch(() => undefined);
}

export function arenaCache(): Plugin {
  const addRoute = ({ middlewares, config }: ViteDevServer | PreviewServer) => {
    const folder = join(config.root, CACHE_FOLDER);
    middlewares.use(ROUTE, (request: IncomingMessage, response: ServerResponse) => void handleRequest(request, response, folder));
  };
  return { name: "arena-cache", configureServer: addRoute, configurePreviewServer: addRoute };
}
