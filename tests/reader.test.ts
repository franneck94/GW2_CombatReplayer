import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { InvalidLogError, readLog } from "../src/evtc/reader.ts";
import { LogBuilder } from "./log-builder.ts";

const builder = () =>
  new LogBuilder(20261115, 17154)
    .agent({ address: 1, name: "Tester", profession: 1, elite: 81, subgroup: 3 })
    .agent({ address: 2, name: "Deimos", species: 17154 })
    .agent({ address: 3, name: "Crystal", species: 24660, isGadget: true })
    .skill(9137, "Strike")
    .event({ time: 5_000_000_000, source: 1, target: 2, value: -7, skill: 9137 });

describe("readLog", () => {
  it("reads the header, agents and skills", () => {
    const log = builder().read();
    expect(log.build).toBe(20261115);
    expect(log.bossId).toBe(17154);
    expect(log.agents.map(({ kind, name, account, speciesId, elite, subgroup }) => ({ kind, name, account, speciesId, elite, subgroup }))).toEqual([
      { kind: "player", name: "Tester", account: "Tester.1234", speciesId: 0, elite: 81, subgroup: 3 },
      { kind: "npc", name: "Deimos", account: "", speciesId: 17154, elite: 0, subgroup: 0 },
      { kind: "gadget", name: "Crystal", account: "", speciesId: 24660, elite: 0, subgroup: 0 },
    ]);
    expect(log.skillNames.get(9137)).toBe("Strike");
  });

  it("reads events with times above 32 bits and negative values", () => {
    const [event] = [...builder().read().events].map(({ time, source, value, skill }) => ({ time, source, value, skill }));
    expect(event).toEqual({ time: 5_000_000_000, source: 1n, value: -7, skill: 9137 });
  });

  it("unpacks .zevtc files", () => {
    const zip = zipSync({ log: new Uint8Array(builder().toBuffer()) });
    expect(readLog(zip.slice().buffer).agents).toHaveLength(3);
  });

  it("explains why a file cannot be opened", () => {
    expect(() => readLog(new TextEncoder().encode("something else").buffer as ArrayBuffer)).toThrow(InvalidLogError);
    const old = new Uint8Array(builder().toBuffer());
    old[12] = 0;
    expect(() => readLog(old.buffer)).toThrow(/before 2019/);
  });
});
