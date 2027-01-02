import { describe, expect, it } from "vitest";
import { ContentType, StateChange } from "../src/evtc/statechange.ts";
import { turningWith } from "../src/encounters/cerus.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { guidOf } from "../src/replay/build/shapes.ts";
import { facingAt } from "../src/replay/tracks.ts";
import { LogBuilder, type TestEvent } from "./log-builder.ts";

const [PLAYER, OTHER, BOSS, GLUTTONY] = [1000, 1001, 2000, 2001];
const CERUS = 25989;
const START = 50_000;
/** His feet, near the middle of the arena */
const [X, Y, Z] = [-10, -4000, -7000];
/** The second of the three large orbs of a normal cast, which starts 1080 ms after it */
const ORB = 70091;
const HUNGER = 70385;

/** Cerus, and two players at these distances to the east of him */
function fight(first: number, second = first): LogBuilder {
  return new LogBuilder(20250101, CERUS)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: OTHER, name: "Second", profession: 2, elite: 0 })
    .agent({ address: BOSS, name: "Cerus", species: CERUS })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, X + first, Y, Z)
    .move(START, OTHER, X + second, Y, Z)
    .move(START, BOSS, X, Y, Z)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const cast = (source: number, skill: number, from: number): TestEvent[] => [
  { time: START + from, source, skill, activation: 1, value: 3000, buffDamage: 3000 },
  { time: START + from + 3000, source, skill, activation: 3, value: 3000, buffDamage: 3000 },
];
/** The player gets Insatiable and the hit of the orb that goes with it. */
const caught = (player: number, time: number, skill = ORB): TestEvent[] => [
  { time: START + time, source: BOSS, target: player, value: 5, iff: 1, skill },
  { time: START + time, source: player, target: player, skill: 70253, buff: 1, value: 60_000, id: 70253 },
];
const orbsOf = (log: LogBuilder) => buildReplay(log.read()).missiles;

describe("Cerus, orbs in logs without missiles", () => {
  /* it starts 1900 inches away: at 10 s it is 1900 - 784 inches from him, at 12 s 1900 - 1184 */
  it("draws one orb through the places where players caught it", () => {
    const log = fight(1116, 716).event(...cast(BOSS, HUNGER, 5000), ...caught(PLAYER, 10_000), ...caught(OTHER, 12_000));
    const replay = buildReplay(log.read());
    const boss = replay.actors.find(({ speciesId }) => speciesId === CERUS)!;
    expect(replay.missiles).toMatchObject([{ source: boss.id, skill: ORB, target: -1, start: 6080, end: 12_000 }]);
    const [{ from, to }] = replay.missiles;
    expect([from, to].map((point) => point.map(Math.round))).toEqual([[X + 1900, Y, Z - 56], [X + 716, Y, Z - 56]]);
  });

  it("draws none for Insatiable without a hit of an orb", () => {
    expect(orbsOf(fight(1116).event(...cast(BOSS, HUNGER, 5000), caught(PLAYER, 10_000)[1]))).toEqual([]);
  });

  it("draws none that would not start at the edge", () => {
    expect(orbsOf(fight(100).event(...cast(BOSS, HUNGER, 5000), ...caught(PLAYER, 10_000)))).toEqual([]);
  });

  it("draws none in logs that have the missiles", () => {
    const log = fight(1116).event(
      ...cast(BOSS, HUNGER, 5000),
      ...caught(PLAYER, 10_000),
      { time: START + 6080, state: StateChange.MissileCreate, source: BOSS, skill: ORB, id: 1 },
      { time: START + 6080, state: StateChange.MissileLaunch, source: BOSS, skill: ORB, id: 1 },
      { time: START + 7000, state: StateChange.MissileRemove, source: BOSS, skill: ORB, id: 1 },
    );
    expect(orbsOf(log).map(({ start, look }) => [start, look])).toEqual([[6080, undefined]]);
  });

  it("flies the orb of the permanent Gluttony to Cerus", () => {
    const log = fight(1116)
      .agent({ address: GLUTTONY, name: "Embodiment of Gluttony", species: 25677 })
      .move(START, GLUTTONY, X - 800, Y, Z)
      /* 72344 starts 80 ms after the cast, so at 10 s it is 1900 - 984 inches from him */
      .move(START, PLAYER, X + 916, Y, Z)
      .event(...cast(GLUTTONY, 72261, 5000), ...caught(PLAYER, 10_000, 72344));
    const replay = buildReplay(log.read());
    const boss = replay.actors.find(({ speciesId }) => speciesId === CERUS)!;
    expect(replay.missiles).toMatchObject([{ source: boss.id, start: 5080, end: 10_000 }]);
    expect(replay.missiles[0].from.map(Math.round)).toEqual([X + 1900, Y, Z - 56]);
  });
});

describe("Cerus, orbs in logs with missiles", () => {
  /** One that starts 1900 inches east of him, is aimed at him and is removed after a while */
  const missile = (skill: number, lived = 5000): TestEvent[] => {
    const common = { source: BOSS, skill, id: 1 };
    const [from, to] = [[X + 1900, Y, Z - 90], [X, Y, Z - 90]].map((point) => point.map((value) => value / 10));
    return [
      { ...common, time: START + 6000, state: StateChange.MissileCreate, shorts: [24, ...from] },
      { ...common, time: START + 6000, state: StateChange.MissileLaunch, target: BOSS, shorts: [24, ...to, ...from] },
      { ...common, time: START + 6000 + lived, state: StateChange.MissileRemove },
    ];
  };

  it("does not fly a reflected missile on to its first target", () => {
    const [launched, sent] = missile(9137).slice(0, 2);
    const speed: TestEvent["bytes"] = [58, new Uint8Array([1200 & 255, 1200 >> 8])];
    const log = fight(1116).event(launched, { ...sent, bytes: speed }, { ...sent, time: START + 6500, target: PLAYER, bytes: speed });
    const [first] = orbsOf(log);
    expect(first).toMatchObject({ target: -1, start: 6000, end: 6500 });
    expect(first.to.map(Math.round)[0]).toBe(X + 1300);
  });

  it("stops a large orb where it was caught and not at the caster", () => {
    const [orb] = orbsOf(fight(1116).event(...missile(ORB)));
    expect(orb).toMatchObject({ target: -1, start: 6000, end: 11_000, look: { radius: 45 } });
    expect([orb.from, orb.to].map((point) => point.map(Math.round))).toEqual([[X + 1900, Y, Z - 56], [X + 900, Y, Z - 56]]);
  });

  it("lets a small orb fly its own speed, past the caster", () => {
    const [orb] = orbsOf(fight(1116).event(...missile(72261, 6000)));
    expect(orb.look?.radius).toBe(15);
    expect(orb.to.map(Math.round)).toEqual([X - 200, Y, Z - 56]);
  });

  it("leaves other missiles alone", () => {
    expect(orbsOf(fight(1116).event(...missile(9137))).map(({ look }) => look)).toEqual([undefined]);
  });
});

describe("Cerus, the embodiments of the whole fight", () => {
  const [ENVY, KILLABLE] = [2002, 2003];
  const withEnvy = () =>
    fight(1116)
      .agent({ address: ENVY, name: "Embodiment of Envy", species: 25967 })
      .move(START, ENVY, X - 800, Y, Z)
      .event({ time: START + 20_000, source: ENVY, target: PLAYER, value: 5, iff: 1, skill: 69814 });
  const absenceOf = (log: LogBuilder, species = 25967) => {
    const { absent } = buildReplay(log.read()).actors.find(({ speciesId }) => speciesId === species)!;
    return absent && Array.from(absent.times, (time, index) => [time, absent.values[index]]).slice(1);
  };
  /** A cast of which the log says that it took 50 ms */
  const short = (from: number, skill = 69814): TestEvent[] => [
    { time: START + from, source: ENVY, skill, activation: 1, value: 50, buffDamage: 50 },
    { time: START + from + 50, source: ENVY, skill, activation: 3, value: 50, buffDamage: 50 },
  ];
  const targetable = (time: number, isOpen: boolean): TestEvent => ({ time: START + time, state: StateChange.Targetable, source: ENVY, target: isOpen ? 1 : 0 });

  it("shows one only around its casts in logs without targetability", () => {
    expect(absenceOf(withEnvy().event(...short(10_000), ...short(1000, 23284)))).toEqual([[6000, 0], [28_750, 1]]);
  });

  it("takes it away at the next split", () => {
    const split = { time: START + 15_000, source: BOSS, target: BOSS, skill: 69722, buff: 1, value: 10_000, id: 69722 };
    expect(absenceOf(withEnvy().event(...short(10_000), split))).toEqual([[6000, 0], [15_000, 1]]);
  });

  it("never shows one that does not cast", () => {
    expect(absenceOf(withEnvy())).toEqual([]);
  });

  it("goes by targetability where the log has it", () => {
    expect(absenceOf(withEnvy().event(...short(10_000), targetable(8000, true), targetable(12_000, false)))).toEqual([[8000, 0], [12_000, 1]]);
  });

  it("leaves those that come later alone", () => {
    const log = fight(1116)
      .agent({ address: KILLABLE, name: "Embodiment of Envy", species: 25967 })
      .move(START + 5000, KILLABLE, X - 800, Y, Z)
      .event({ time: START + 20_000, source: PLAYER, target: KILLABLE, value: 5, iff: 1, skill: 9137 });
    expect(absenceOf(log)).toBeUndefined();
  });
});

/* the arena has a border of its own */
const bursts = <T extends { color: string }>(shapes: T[]) => shapes.filter(({ color }) => color === "#e0203c");

/** The effect on the caster and the charges of Empowered that an orb gives him when it arrives */
const arrival = (time: number, charges: number, from = BOSS): TestEvent[] => [
  { time: START, state: StateChange.IdToGuid, skill: 7, overstack: ContentType.Effect, bytes: [8, Uint8Array.from("D8674E088ABB26409F0137230C524D29".match(/../g)!, (byte) => parseInt(byte, 16))] },
  { time: START + time, state: StateChange.EffectAgentCreate, source: BOSS, target: BOSS, skill: 7 },
  ...Array.from({ length: charges }, () => ({ time: START + time, source: from, target: BOSS, skill: 69550, buff: 1, value: 60_000, id: 69550 })),
];

describe("Cerus, orbs that reach him", () => {
  /* it starts at 6080 ms 1900 inches away, so it is 90 inches from him after 9050 ms */
  it("flies the orb on until it arrives, with a ring and a burst", () => {
    const log = fight(1116, 716).event(...cast(BOSS, HUNGER, 5000), ...caught(PLAYER, 10_000), ...caught(OTHER, 12_000), ...arrival(15_200, 1));
    const { actors, missiles, shapes } = buildReplay(log.read());
    const boss = actors.find(({ speciesId }) => speciesId === CERUS)!;
    expect(missiles).toMatchObject([{ start: 6080, end: 15_200 }]);
    expect(missiles[0].to.map(Math.round)).toEqual([X + 76, Y, Z - 56]);
    expect(bursts(shapes).map(({ anchor, start, end, style }) => [anchor, start, end, style])).toEqual([[boss.id, 14_500, 15_200, undefined], [boss.id, 15_200, 15_800, "burst"], [boss.id, 15_200, 15_800, undefined]]);
  });

  it("shows only the burst of an orb that nobody touched", () => {
    const log = fight(1116).event(...cast(BOSS, HUNGER, 5000), ...caught(PLAYER, 10_000), ...arrival(15_200, 3));
    const replay = buildReplay(log.read());
    expect(replay.missiles).toMatchObject([{ end: 10_000 }]);
    expect(bursts(replay.shapes)).toHaveLength(3);
  });

  it("does not take an orb that is too late for it", () => {
    const log = fight(1116, 716).event(...cast(BOSS, HUNGER, 5000), ...caught(PLAYER, 10_000), ...caught(OTHER, 12_000), ...arrival(16_000, 1));
    const replay = buildReplay(log.read());
    expect(replay.missiles).toMatchObject([{ end: 12_000 }]);
    expect(bursts(replay.shapes)).toHaveLength(3);
  });

  it("takes no Empowered of a shadow, and none without the effect, for an orb", () => {
    const shadow = fight(1116).event(...arrival(15_200, 1, OTHER));
    const noEffect = fight(1116).event(...arrival(15_200, 1).slice(2));
    for (const log of [shadow, noEffect]) expect(bursts(buildReplay(log.read()).shapes)).toEqual([]);
  });
});

describe("Cerus and his wall", () => {
  it("turns with it, and faces as before when it is gone", () => {
    const facing = turningWith({ times: Int32Array.of(0), values: Float32Array.of(1) }, [{ start: 1000, end: 3000, rotation: 1, spin: 0.5 }]);
    expect([500, 2000, 4000].map((time) => facingAt(facing, time, 0))).toEqual([1, 1.5, 1]);
  });
});

describe("Cerus and his pools of despair", () => {
  it("hangs an orb above who has the circle, until it falls", () => {
    const guid = Uint8Array.from(guidOf("TempleOfFebeWailOfDespair")!.match(/../g)!, (part) => Number.parseInt(part, 16));
    const log = fight(500).event(
      { time: START, state: StateChange.IdToGuid, skill: 7, overstack: ContentType.Effect, bytes: [8, guid] },
      { time: START + 2000, state: StateChange.EffectAgentCreate, source: BOSS, target: PLAYER, skill: 7, id: 1, bytes: [48, new Uint8Array(Uint32Array.of(5000).buffer)] },
    );
    const replay = buildReplay(log.read());
    const player = replay.actors.find(({ kind }) => kind === "player")!;
    expect(replay.missiles).toMatchObject([{ start: 2000, end: 6650, target: player.id, hovers: 150 }]);
  });
});
