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

describe("Dhuum", () => {
  const atThrone = () => fight(19450, -6225).move(START, BOSS, 16964, 669, -6225);

  it("sits on his throne until he stands up, and walks down to the floor", () => {
    const log = atThrone().event(...cast(47489, 5000, 15_000)).move(START + 16_000, BOSS, 16900, 800, -6225);
    const boss = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 19450)!;
    expect([...boss.sitting!.times]).toEqual([0, 8000]);
    expect([...boss.sitting!.values]).toEqual([1, 0]);
    expect([...boss.path.points.subarray(0, 3)]).toEqual([18070, 660, -6465]);
    const last = [...boss.path.times].indexOf(15_000);
    expect([...boss.path.points.subarray(last * 3, last * 3 + 3)]).toEqual([16964, 669, -6225]);
  });

  it("shows the bomb above the head until it goes off", () => {
    const { actors } = buildReplay(atThrone().event(gain(PLAYER, 47646, 2000, 13_000), lose(PLAYER, 47646, 9000)).read());
    expect(actors.find((actor) => actor.kind === "player")!.countdowns).toEqual([{ start: 2000, end: 9000, zero: 15_000, title: "Bomb" }]);
  });

  it("has a pillar of light while somebody is a spirit above the arena", () => {
    const { fixtures } = buildReplay(atThrone().event(gain(PLAYER, 48281, 3000, 15_000), lose(PLAYER, 48281, 12_000)).read());
    expect(fixtures.filter((fixture) => fixture.kind === "pillar").map((fixture) => fixture.states)).toEqual([{ times: [3000, 12_000], names: ["on", "off"] }]);
  });
});
