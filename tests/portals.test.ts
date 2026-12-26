import { describe, expect, it } from "vitest";
import { ContentType, StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder, type TestEvent } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const GADGET = 3000;
const START = 50_000;

const WAITING = 1;
const OPEN = 2;
const APERTURE = 3;

const guid = (hex: string) => Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));
const known = (skill: number, hex: string): TestEvent => ({ time: START, state: StateChange.IdToGuid, skill, overstack: ContentType.Effect, bytes: [8, guid(hex)] });

/** An effect of the player on the ground. The place is in tens of inches, and it is removed by its id. */
const place = (skill: number, time: number, x: number, id: number, duration = 0): TestEvent =>
  ({ time: START + time, state: StateChange.EffectGroundCreate, source: PLAYER, skill, shorts: [16, x, 0, -100], bytes: [48, new Uint8Array(Uint32Array.of(duration).buffer)], id });
const remove = (time: number, id: number): TestEvent => ({ time: START + time, state: StateChange.EffectGroundRemove, id });

function fight(): LogBuilder {
  return new LogBuilder()
    .agent({ address: PLAYER, name: "Tester", profession: 7, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species: 17154 })
    .agent({ address: GADGET, name: "Portal", species: 47259, isGadget: true, hitbox: 120 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 })
    .move(START, PLAYER, 0, 0, -1000)
    .move(START, BOSS, 100, 0, -1000)
    .event(known(WAITING, "F3CD4D9BFC8EAD45AAA1EA7A3AB148BF"), known(OPEN, "3C346BE32EFB9E40BE39E379B061C803"), known(APERTURE, "9246D82C91B5274396DBAB561DC8EFAF"))
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 200_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const portals = (log: LogBuilder) =>
  buildReplay(log.read())
    .shapes.filter((shape) => shape.style === "portal")
    .map(({ start, end, point, size, opacity }) => ({ start, end, x: point[0], radius: size[0], isOpen: opacity > 0.5 }));

const weaving = (time: number): TestEvent => ({ time: START + time, state: StateChange.BuffRemoveAll, source: PLAYER, target: PLAYER, skill: 10198 });

describe("portals of a mesmer", () => {
  it("has a waiting entrance until both are open", () => {
    const log = fight().event(
      place(WAITING, 10_000, 100, 1, 91_000),
      /* the exit is charged first, and the buff of the entrance ends then */
      place(WAITING, 20_000, 200, 2, 3000),
      weaving(20_000),
      place(OPEN, 21_000, 100, 3, 0xffffffff),
      place(OPEN, 21_000, 200, 4, 0xffffffff),
      remove(21_000, 1),
      remove(31_000, 3),
      remove(31_000, 4),
    );
    expect(portals(log)).toEqual([
      { start: 10_000, end: 21_000, x: 1000, radius: 90, isOpen: false },
      { start: 20_000, end: 21_000, x: 2000, radius: 90, isOpen: false },
      { start: 21_000, end: 31_000, x: 1000, radius: 90, isOpen: true },
      { start: 21_000, end: 31_000, x: 2000, radius: 90, isOpen: true },
    ]);
    const { shapes, sparks } = buildReplay(log.read());
    /* nothing else is drawn for these effects */
    expect([shapes.filter((shape) => shape.style !== "portal" && shape.style !== "border"), sparks.times.length]).toEqual([[], 0]);
    expect(shapes.find((shape) => shape.style === "portal")!.source).toBe(0);
  });

  it("loses its entrance when the time for the exit is over", () => {
    const log = fight().event(place(WAITING, 10_000, 100, 1, 91_000), weaving(70_000), remove(101_000, 1));
    expect(portals(log)).toEqual([{ start: 10_000, end: 70_000, x: 1000, radius: 90, isOpen: false }]);
  });

  it("does not stay forever without its end in the log", () => {
    const log = fight().event(place(WAITING, 10_000, 100, 1, 91_000), place(OPEN, 80_000, 500, 2, 0xffffffff));
    expect(portals(log).map(({ start, end }) => [start, end])).toEqual([[10_000, 70_000], [80_000, 90_000]]);
  });

  it("has the single portal of Dimensional Aperture as long as it is there", () => {
    const log = fight().event(
      place(APERTURE, 30_000, 300, 1, 333),
      { time: START + 30_000, state: StateChange.BuffApply, source: PLAYER, target: GADGET, skill: 71890, value: 0x7fffffff, id: 7 },
      { time: START + 34_000, state: StateChange.Despawn, source: GADGET },
    );
    expect(portals(log)).toEqual([{ start: 30_000, end: 34_000, x: 3000, radius: 120, isOpen: true }]);
  });
});
