import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import type { GroundShape } from "../src/replay/model.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

/** A player who hits the boss, so that the fight has started. The older format says it with fewer events. */
function fight(species: number, z: number): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, z)
    .move(START, BOSS, 100, 0, z)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const cast = (skill: number, from: number, to: number) => [
  { time: START + from, source: BOSS, skill, activation: 1, value: to - from, buffDamage: to - from },
  { time: START + to, source: BOSS, skill, activation: 3, value: to - from, buffDamage: to - from },
];
const gain = (target: number, skill: number, time: number, duration: number) => ({ time: START + time, source: target, target, skill, buff: 1, value: duration, id: skill });
const lose = (target: number, skill: number, time: number) => ({ time: START + time, source: target, target, skill, buff: 1, buffRemove: 1, value: 1000 });
const ofBoss = (shapes: GroundShape[]) => shapes.filter((shape) => !shape.isPlayerSkill);

describe("Cairn", () => {
  it("has green circles at the places of his skill until it hits", () => {
    const { shapes } = buildReplay(fight(17194, -1330).event(...cast(38074, 5000, 12_000)).read());
    const greens = ofBoss(shapes).filter((shape) => shape.kind === "circle");
    expect(greens).toHaveLength(5);
    expect(greens.every(({ start, end }) => start === 5000 && end === 11_300)).toBe(true);
    expect(greens.map(({ point }) => point.slice(0, 2))).toContainEqual([14631, 1700]);
  });

  it("shows who has the Shared Agony", () => {
    const { shapes, actors } = buildReplay(fight(17194, -1330).event(gain(PLAYER, 38049, 2000, 62_000), lose(PLAYER, 38049, 20_000)).read());
    const player = actors.find((actor) => actor.kind === "player")!;
    expect(ofBoss(shapes)).toMatchObject([{ size: [200], start: 2000, end: 20_000, anchor: player.id, isOutline: true }]);
  });
});

describe("Samarog", () => {
  it("jumps, stomps while his bar is there, and recovers after it", () => {
    const log = fight(17188, -5100).event(...cast(38136, 4000, 4900), ...cast(38013, 4900, 5900), ...cast(38013, 5900, 11_000), gain(BOSS, 38226, 4900, 60_000), lose(BOSS, 38226, 8000));
    const boss = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 17188)!;
    expect(boss.states).toEqual({ times: [4000, 4900, 8000, 11_000], names: ["jump", "stomp", "stagger", ""] });
  });

  it("has a large and a small green circle that somebody carries", () => {
    const { shapes } = buildReplay(fight(17188, -5100).event(gain(PLAYER, 37966, 2000, 6000), gain(PLAYER, 38247, 2000, 6000)).read());
    expect(ofBoss(shapes).map(({ size, start, end }) => [size[0], start, end])).toEqual([[300, 2000, 8000], [80, 2000, 8000]]);
  });
});

/* An effect on the ground or around the boss, with its GUID. The place is in tens of inches. */
const known = (id: number, guid: string) => ({ time: 0, state: StateChange.IdToGuid, skill: id, bytes: [8, Uint8Array.from(guid.match(/../g)!, (byte) => Number.parseInt(byte, 16))] as [number, Uint8Array] });
const ground = (id: number, time: number, x: number, y: number) => ({ time: START + time, state: StateChange.EffectGroundCreate, source: BOSS, skill: id, shorts: [16, x, y, 0] as [number, ...number[]], id: time + id });

describe("Ura", () => {
  it("throws up no water where it lands", () => {
    const log = fight(26712, -10630).event(known(1, "0E5D1FC6B4EA41468B291932B74342C4"), ground(1, 4000, 500, 900));
    const { shapes, fixtures } = buildReplay(log.read());
    expect(shapes.filter((shape) => shape.style === "water")).toEqual([]);
    expect(fixtures.filter((fixture) => fixture.kind === "splash")).toEqual([]);
  });

  it("has a bubble around those who float after its blast", () => {
    const { shapes, actors } = buildReplay(fight(26712, -10630).event(gain(PLAYER, 74754, 2000, 3000), lose(PLAYER, 74754, 3000)).read());
    const player = actors.find((actor) => actor.kind === "player")!;
    expect(shapes.filter((shape) => shape.style === "dome")).toMatchObject([{ start: 2000, end: 3000, anchor: player.id }]);
  });
});

describe("Greer", () => {
  it("shows with one arrow where the roots run to their cage", () => {
    /* the arrow has no rotation, so that it points a quarter turn to the right of the east */
    const log = fight(26725, -3000).event(known(1, "27563132F8532847B4DD2CA7AB5B9CE8"), known(2, "3A77C01985706240BCB7D04B82124F63"), ground(1, 4000, 0, 0), ground(2, 4000, 0, -140));
    const arrow = buildReplay(log.read()).shapes.filter((shape) => shape.kind === "pie" || shape.kind === "rectangle");
    expect(arrow.every((shape) => Math.abs(shape.point[0]) < 1 && shape.point[1] < 0 && shape.point[1] > -1400)).toBe(true);
    const [head] = arrow.toSorted((a, b) => b.size[0] - a.size[0]).filter((shape) => shape.kind === "pie");
    /* its point is just inside of the circle, which starts 1040 away */
    expect(head.point[1]).toBeCloseTo(-1080, 0);
  });

  it("is in a bubble while it cannot be hurt", () => {
    const log = fight(26725, -3000).event(known(1, "BB1DBC24ABF7A24880A98E7696DD2010"), { time: START + 4000, state: StateChange.EffectAgentCreate, source: BOSS, target: BOSS, skill: 1, id: 1 }, { time: START + 9000, state: StateChange.EffectAgentRemove, source: BOSS, id: 1 });
    const { shapes, actors } = buildReplay(log.read());
    const boss = actors.find((actor) => actor.speciesId === 26725)!;
    expect(shapes.filter((shape) => shape.style === "dome")).toMatchObject([{ size: [600], start: 4000, end: 9000, anchor: boss.id }]);
  });
});
