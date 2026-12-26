import { describe, expect, it } from "vitest";
import { ContentType, StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { guidOf } from "../src/replay/build/shapes.ts";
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

describe("Dagda", () => {
  it("has the large circle while the Tormented are there, but not for the blast before them", () => {
    const log = fight(25705, -5962).event(...cast(71082, 2000, 5000), ...cast(71082, 10_000, 13_000), gain(BOSS, 70516, 13_000, 60_000), lose(BOSS, 70516, 20_000));
    const circles = ofBoss(buildReplay(log.read()).shapes).map(({ size, start, end }) => [size[0], start, end]);
    expect(circles).toEqual([[800, 10_000, 11_900], [800, 11_900, 20_000]]);
  });

  it("marks the target of the Shooting Stars", () => {
    const { actors } = buildReplay(fight(25705, -5962).event(gain(PLAYER, 70026, 2000, 8000), lose(PLAYER, 70026, 10_000)).read());
    expect(actors.find((actor) => actor.kind === "player")!.marks).toMatchObject([{ start: 2000, end: 10_000 }]);
  });
});

describe("Captain Mai Trin", () => {
  it("has the safe circle on the side of the echo that the laser does not cross", () => {
    const PHANTOM = 3000;
    const guid = guidOf("AetherbladeHideoutPuzzleNormalMode")!;
    const log = fight(24033, -1801)
      .agent({ address: PHANTOM, name: "Phantom", species: 24396 })
      .move(START, PHANTOM, 2576, 2399, -1801)
      .event(
        { time: START, state: StateChange.Facing, source: PHANTOM, floats: [16, 0, -1] },
        { time: START, state: StateChange.IdToGuid, skill: 7, overstack: ContentType.Effect, bytes: [8, Uint8Array.from(guid.match(/../g)!, (byte) => parseInt(byte, 16))] },
        { time: START + 5000, state: StateChange.EffectGroundCreate, source: PHANTOM, skill: 7, shorts: [16, 257, 0, -181], bytes: [48, new Uint8Array(Uint32Array.of(9000).buffer)] },
      );
    const { shapes } = buildReplay(log.read());
    const safe = shapes.find((shape) => shape.color === "#40ff70")!;
    /* to the east of the middle, as the laser is to the west of it and goes from north to south */
    expect([safe.point.slice(0, 2), safe.ahead, safe.rotation]).toEqual([[2764, 1624], 375, expect.closeTo(0, 5)]);
    expect([safe.start, safe.end]).toEqual([5000, 14_000]);
  });
});

describe("Twin Largos", () => {
  it("warns ahead of her Vapor Jet, and lets the boons that it takes fly to her", () => {
    const log = fight(21105, -1320).event(...cast(51965, 4000, 6300), gain(PLAYER, 740, 2000, 60_000), gain(PLAYER, 725, 2000, 60_000), lose(PLAYER, 740, 5270), lose(PLAYER, 725, 5270));
    /* she looks to the west, where the player is */
    log.event({ time: START + 4100, state: StateChange.Facing, source: BOSS, floats: [16, -1, 0] });
    const { shapes, missiles, actors } = buildReplay(log.read());
    const boss = actors.find((actor) => actor.speciesId === 21105)!;
    expect(ofBoss(shapes)).toMatchObject([{ kind: "rectangle", size: [500, 250], start: 4000, end: 5270 }, { kind: "rectangle", start: 5270, style: "energy" }]);
    expect(missiles.filter((missile) => missile.target === boss.id)).toHaveLength(2);
  });
});

describe("Qadim", () => {
  it("has a green circle that fills until the lamp appears, and stays while it pulls", () => {
    const [x, y, z] = [-7417, 12078, -4731];
    const log = fight(20934, z).agent({ address: 3000, name: "Circle", isGadget: true, width: 50 }).move(START + 10_000, 3000, x, y, z).move(START + 13_000, 3000, x, y, z);
    const { shapes } = buildReplay(log.read());
    expect(ofBoss(shapes)).toMatchObject([{ size: [400], start: 7300, end: 10_000, isGrowing: true }, { size: [400], start: 10_000, end: 13_000, isGrowing: false }]);
  });
});
