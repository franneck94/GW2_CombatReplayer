import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync } from "fflate";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readLogBoss } from "../server/log-boss.ts";
import { bossOf } from "../src/app/log-boss.ts";
import { LogBuilder } from "./log-builder.ts";

let folder: string;
beforeAll(async () => void (folder = await mkdtemp(join(tmpdir(), "replayer-"))));
afterAll(() => rm(folder, { recursive: true }));

async function bossIn(content: Uint8Array) {
  const file = join(folder, "test.zevtc");
  await writeFile(file, content);
  return readLogBoss(file);
}

const deimos = () => new LogBuilder().agent({ address: 1, name: "Player", profession: 1 }).agent({ address: 2, name: "Saul", species: 17155 }).agent({ address: 3, name: "Deimos", species: 17154 });

describe("the boss at the start of a log", () => {
  it("is read with and without compression", async () => {
    const log = new Uint8Array(deimos().toBuffer());
    expect(await bossIn(log)).toEqual({ id: 17154, name: "Deimos" });
    expect(await bossIn(zipSync({ log }))).toEqual({ id: 17154, name: "Deimos" });
  });

  it("does not need the rest of the file", async () => {
    const start = new Uint8Array(deimos().toBuffer());
    const log = new Uint8Array(300_000);
    for (let index = 0; index < log.length; index++) log[index] = Math.random() * 256;
    log.set(start);
    const packed = zipSync({ log });
    expect(packed.length).toBeGreaterThan(200_000);
    expect(await bossIn(packed)).toEqual({ id: 17154, name: "Deimos" });
  });

  it("has no name if arcdps did not know it", async () => {
    const log = new LogBuilder().agent({ address: 3, name: "ch17154-321", species: 17154 });
    expect(await bossIn(new Uint8Array(log.toBuffer()))).toEqual({ id: 17154 });
  });

  it("is missing in other files", async () => {
    expect(await bossIn(new TextEncoder().encode("this is not a log at all"))).toBeUndefined();
    expect(await bossIn(new Uint8Array())).toBeUndefined();
  });
});

describe("the boss in the list", () => {
  it("is the one of the folder", () => {
    expect(bossOf({ path: "logs/Deimos (17154)/20261225-002826.zevtc" })).toEqual({ name: "Deimos", id: 17154 });
  });

  it("is the one of the log in every other folder", () => {
    const boss = { id: 17154, name: "Deimos" };
    for (const path of ["20261225-002826.zevtc", "20261225-002826(1).zevtc", "My raids/20261225-002826.zevtc"]) expect(bossOf({ path, boss })).toEqual(boss);
  });

  it("is named after the encounter if the log has no name", () => {
    expect(bossOf({ path: "a.zevtc", boss: { id: 43488 } }).name).toBe("Harvest Temple");
    expect(bossOf({ path: "a.zevtc", boss: { id: 1 } }).name).toBe("WvW");
    expect(bossOf({ path: "a.zevtc", boss: { id: 60000 } }).name).toBe("Unknown boss (60000)");
  });

  it("is the name of the file if it cannot be read", () => {
    expect(bossOf({ path: "a.zevtc" })).toEqual({ name: "a.zevtc", id: 0 });
  });
});
