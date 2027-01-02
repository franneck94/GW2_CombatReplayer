import { expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { guidOf } from "../src/replay/build/shapes.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;
const [GREEN, EXPLOSION] = ["NexusOfEternityAscensionsSacrifice2PeopleGreenSelect", "NexusOfEternityEternalReflectionAscensionsSacrificeExplosionAoE"].map((name) => guidOf(name)!);
const FAILED = "#454b1b";
/** Judgment of Eternity, whose effect has the name of one of Greer */
const JUDGMENT = guidOf("GreerEruptionofRotGreen3")!;

const define = (id: number, guid: string) => ({ time: START, state: StateChange.IdToGuid, skill: id, bytes: [8, Uint8Array.from(guid.match(/../g)!, (byte) => Number.parseInt(byte, 16))] as [number, Uint8Array] });
const explosion = (time: number) => ({ time: START + time, state: StateChange.EffectGroundCreate, source: BOSS, skill: 2, shorts: [16, 10, 20, 0] as [number, ...number[]], id: 2 });
const hit = (time: number, value: number) => ({ time: START + time, source: BOSS, target: PLAYER, value, iff: 1, skill: 81076 });
const ascension = { source: PLAYER, target: PLAYER, skill: 80368, buff: 1 };
/** Two stacks, and only one of them goes */
const stackLost = (time: number) => [
  { time: START, state: StateChange.BuffInfo, skill: 80368, sourceMaster: 5, id: 0 },
  ...[1, 2].map((id) => ({ ...ascension, time: START + 1000, value: 600_000, id })),
  { ...ascension, time: START + time, buffRemove: 2, value: 1000, id: 1 },
];

/** A green circle from 2 to 7 s */
function fight(...events: Parameters<LogBuilder["event"]>) {
  const log = new LogBuilder(20250101, 28106)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Vloxx", species: 28106 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER }, define(1, GREEN), define(2, EXPLOSION))
    .move(START, PLAYER, 50, 0)
    .move(START, BOSS, 100, 0)
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 })
    .event({ time: START + 2000, state: StateChange.EffectAgentCreate, source: BOSS, target: PLAYER, skill: 1, id: 1 })
    .event(...events);
  return buildReplay(log.read());
}

it.each([
  ["without an explosion", [hit(2000, 0)], 0],
  ["with an explosion of another attack at its end", [explosion(7000)], 0],
  ["with a hit at another time", [explosion(7000), hit(4000, 500)], 0],
  ["whose explosion hits the player", [explosion(7000), hit(7000, 500)], 1],
  ["that takes one stack of Ascension", [explosion(7000), ...stackLost(7000)], 1],
  ["after which Ascension goes at another time", [explosion(7000), ...stackLost(8000)], 0],
])("a green circle of Vloxx %s", (_, events, failures) => {
  const { shapes, links, actors } = fight(...events);
  expect(actors.find(({ kind }) => kind === "player")!.marks).toMatchObject([{ start: 2000, end: 7000, symbol: "greenThree" }]);
  expect(shapes.filter(({ color }) => color === "#008000")).toMatchObject([{ start: 2000, end: 7000, size: [150], anchor: expect.any(Number) }]);
  expect(shapes.filter(({ color }) => color === FAILED)).toHaveLength(failures);
  expect(links.filter(({ kind }) => kind === "braid")).toMatchObject([{ start: 2500, end: 7000 }]);
});

it("has the sign for three above who has the circle of Judgment of Eternity", () => {
  const { actors, shapes } = fight(define(3, JUDGMENT), { time: START + 12_000, state: StateChange.EffectAgentCreate, source: BOSS, target: PLAYER, skill: 3, id: 3, bytes: [48, new Uint8Array(Uint32Array.of(8000).buffer)] });
  const marks = actors.find(({ kind }) => kind === "player")!.marks!;
  expect(marks).toContainEqual(expect.objectContaining({ start: 12_000, end: 20_000, symbol: "greenThree" }));
  expect(shapes.filter(({ color, size }) => color === "#008000" && size[0] === 240)).toMatchObject([{ start: 12_000, end: 20_000 }]);
});
