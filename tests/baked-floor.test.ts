/* The floor pictures of arenas. All files here are made up, none is from the game. */
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { answerArenaRequest } from "../server/arena-cache.ts";
import { isOnFloor, loadBakedFloor, placeOnCanvas, readMeta } from "../src/scene/arena/baked-floor.ts";

const META = { rect: [-1000, 2000, 1000, 4000], z: -500, mapFile: 1, extractorVersion: 1 };

describe("the place of a floor picture", () => {
  it("is the whole canvas if both show the same", () => {
    expect(placeOnCanvas([0, 0, 100, 200], [0, 0, 100, 200], 50, 100)).toEqual([0, 0, 50, 100]);
  });

  it("has north at the top and east at the right", () => {
    const shown = [0, 0, 1000, 1000] as const;
    expect(placeOnCanvas([0, 500, 500, 1000], [...shown], 100, 100)).toEqual([0, 0, 50, 50]);
    expect(placeOnCanvas([500, 0, 1000, 500], [...shown], 100, 100)).toEqual([50, 50, 50, 50]);
  });

  it("can reach beyond the canvas", () => {
    expect(placeOnCanvas([-100, -100, 200, 200], [0, 0, 100, 100], 100, 100)).toEqual([-100, -100, 300, 300]);
  });

  it("only counts for platforms at its height and below it", () => {
    const meta = readMeta(META)!;
    expect(isOnFloor(meta, [0, 3000, 500, 3500], -490)).toBe(true);
    expect(isOnFloor(meta, [0, 3000, 500, 3500], 3000)).toBe(false);
    expect(isOnFloor(meta, [5000, 3000, 6000, 3500], -500)).toBe(false);
  });
});

describe("a cache that is broken", () => {
  it("is recognized by its description", () => {
    expect(readMeta(META)).toEqual({ rect: META.rect, z: -500 });
    const broken = [undefined, null, "", {}, { rect: META.rect }, { z: 0 }, { ...META, rect: [0, 0, 1] }, { ...META, rect: [0, 0, 0, 1] }, { ...META, rect: [0, 0, 1, "2"] }, { ...META, z: null }];
    for (const data of broken) expect(readMeta(data)).toBeUndefined();
  });

  const picture = {} as ImageBitmap;
  const load = (files: Record<string, () => Response>) => async (address: string) => files[address]?.() ?? new Response(null, { status: 204 });
  const meta = () => Response.json(META);
  const png = () => new Response("not really a picture");

  it("gives the picture if all is there", async () => {
    const files = { "api/arenas/Key/meta.json": meta, "api/arenas/Key/floor.png": png };
    expect(await loadBakedFloor("Key", load(files), async () => picture)).toEqual({ rect: META.rect, z: -500, image: picture });
  });

  it("gives nothing without it", async () => {
    const decode = async () => picture;
    expect(await loadBakedFloor(undefined, load({}), decode)).toBeUndefined();
    expect(await loadBakedFloor("Key", load({}), decode)).toBeUndefined();
    expect(await loadBakedFloor("Key", load({ "api/arenas/Key/meta.json": meta }), decode)).toBeUndefined();
    /* a website without the route can answer with its page */
    const page = () => new Response("<!doctype html>");
    expect(await loadBakedFloor("Key", load({ "api/arenas/Key/meta.json": page }), decode)).toBeUndefined();
    const offline = async (): Promise<Response> => Promise.reject(new TypeError("offline"));
    expect(await loadBakedFloor("Key", offline, decode)).toBeUndefined();
    const files = { "api/arenas/Key/meta.json": meta, "api/arenas/Key/floor.png": png };
    expect(await loadBakedFloor("Key", load(files), () => Promise.reject(new Error("broken")))).toBeUndefined();
  });
});

describe("the route of the floor pictures", () => {
  let folder: string;

  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "arenas-"));
    await mkdir(join(folder, "cache", "Key"), { recursive: true });
    await writeFile(join(folder, "cache", "Key", "meta.json"), "{}");
    await writeFile(join(folder, "cache", "Key", "notes.txt"), "private");
    await writeFile(join(folder, "meta.json"), "private");
  });

  afterAll(() => rm(folder, { recursive: true }));

  const ask = (path: string) => answerArenaRequest(path, join(folder, "cache"));

  it("answers with the files of the cache", async () => {
    expect(await ask("/Key/meta.json")).toMatchObject({ status: 200, size: 2, type: "application/json" });
    expect(await ask("/Key/floor.png")).toEqual({ status: 204 });
    expect(await ask("/Other/meta.json")).toEqual({ status: 204 });
  });

  it("answers nothing else", async () => {
    for (const path of ["/Key/notes.txt", "/../meta.json", "/%2e%2e/meta.json", "/Key/../../meta.json", "/meta.json", "/Key"]) expect(await ask(path)).toEqual({ status: 400 });
  });
});
