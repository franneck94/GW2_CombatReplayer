import { describe, expect, it } from "vitest";
import { effects } from "../src/data/index.ts";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { guidOf } from "../src/replay/build/shapes.ts";
import { PORTAL_EFFECTS } from "../src/replay/build/portals.ts";
import { HitKind, Slot } from "../src/replay/model.ts";
import { buffAt, valueAt } from "../src/replay/tracks.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

/** A guardian who fights against Cairn */
function guardianLog(build?: number): LogBuilder {
  return new LogBuilder(build, 17194)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Cairn", species: 17194 })
    .skill(9137, "Strike")
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0)
    .move(START, BOSS, 100, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 });
}
const hit = (time: number, value: number, result = 0) => ({ time: START + time, source: PLAYER, target: BOSS, value, result, iff: 1, skill: 9137 });
const player = (log: LogBuilder) => buildReplay(log.read()).actors.find((actor) => actor.kind === "player")!;

describe("buildReplay", () => {
  it("counts the time from the start of the fight", () => {
    const replay = buildReplay(guardianLog().event(hit(1500, 1234, 1)).read());
    expect([...replay.hits.times]).toEqual([1500]);
    expect([...replay.hits.amounts]).toEqual([1234]);
    expect(replay.hits.kinds[0]).toBe(HitKind.Critical);
    expect(replay.startedAt).toBe(1_798_000_000);
    expect(replay.actors[replay.bosses[0]].name).toBe("Cairn");
  });

  it("leaves out those who do not fight", () => {
    const log = guardianLog().agent({ address: 3000, name: "Rat", species: 17293 }).move(START, 3000, 5, 5).event(hit(10, 1));
    expect(buildReplay(log.read()).actors.map((actor) => actor.name)).toEqual(["Tester", "Cairn"]);
  });

  it("knows when the boss is dead", () => {
    const log = guardianLog().event(hit(10, 1), { time: START + 900, state: StateChange.ChangeDead, source: BOSS });
    expect(buildReplay(log.read()).isSuccess).toBe(true);
    expect(buildReplay(guardianLog().event(hit(10, 1)).read()).isSuccess).toBe(false);
    const reward = (type: number) => buildReplay(guardianLog().event(hit(10, 1), { time: START + 900, state: StateChange.Reward, value: type }).read()).isSuccess;
    expect([reward(22797), reward(9)]).toEqual([true, false]);
  });

  it("keeps an enemy together that gets a new address after it was out of range", () => {
    const log = guardianLog()
      .agent({ address: 2001, name: "Cairn", species: 17194 })
      .event({ time: START, state: StateChange.HealthPercent, source: BOSS, target: 10_000, sourceInstance: 77 })
      .event({ time: START + 9000, state: StateChange.HealthPercent, source: 2001, target: 4000, sourceInstance: 77 })
      .move(START + 9900, 2001, 100, 0)
      .event(hit(10, 1), { ...hit(9500, 1), target: 2001 });
    const { actors } = buildReplay(log.read());
    const bosses = actors.filter((actor) => actor.name === "Cairn");
    expect(bosses).toHaveLength(1);
    expect([valueAt(bosses[0].health, 100, 0), valueAt(bosses[0].health, 9100, 0)]).toEqual([100, 40]);
    expect([valueAt(bosses[0].presence, 5000, 0), valueAt(bosses[0].presence, 9000, 0)]).toEqual([0, 1]);
  });

  it("finds the owner of a minion", () => {
    const log = guardianLog()
      .agent({ address: 3000, name: "Spirit Weapon", species: 5000 })
      .move(START, 3000, 5, 5)
      .event({ time: START, state: StateChange.HealthPercent, source: PLAYER, target: 10_000, sourceInstance: 5 })
      .move(START + 300, PLAYER, 10, 0)
      .event({ ...hit(20, 50), source: 3000, sourceInstance: 6, sourceMaster: 5 });
    const { actors } = buildReplay(log.read());
    const minion = actors.find((actor) => actor.name === "Spirit Weapon")!;
    expect(actors[minion.master].name).toBe("Tester");
    expect(minion.side).toBe("squad");
  });
});

describe("roles", () => {
  const CLONE = 8111;
  const STORM_SPIRIT = 6370;
  const ownedBy = (address: number, instance: number) => ({ time: START, state: StateChange.HealthPercent, source: address, target: 10_000, sourceMaster: instance });
  const rolesOf = (log: LogBuilder) => Object.fromEntries(buildReplay(log.read()).actors.map((actor) => [actor.name, actor.role]));

  it("tell clones, spirits and other minions of players from each other", () => {
    const log = guardianLog()
      .event({ time: START, state: StateChange.HealthPercent, source: PLAYER, target: 10_000, sourceInstance: 7 })
      .agent({ address: 3001, name: "Clone", species: CLONE })
      .agent({ address: 3002, name: "Storm Spirit", species: STORM_SPIRIT })
      .agent({ address: 3003, name: "Some new pet", species: 65_000 })
      .event(ownedBy(3001, 7), ownedBy(3002, 7), ownedBy(3003, 7), hit(10, 1), { ...hit(20, 1), source: 3003, sourceMaster: 7 });
    for (const address of [3001, 3002, 3003]) log.move(START, address, 10, 10);
    /* only the pet does any damage */
    expect(rolesOf(log)).toEqual({ Tester: "player", Cairn: "boss", Clone: "illusion", "Storm Spirit": "spirit", "Some new pet": "pet" });
  });

  it("tell the boss from the other enemies", () => {
    const log = new LogBuilder(undefined, 21105)
      .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
      .agent({ address: BOSS, name: "Nikare", species: 21105 })
      .agent({ address: 2001, name: "Kenut", species: 21089 })
      .agent({ address: 2002, name: "Shark", species: 65_001 })
      .event(hit(10, 1), { ...hit(20, 1), target: 2001 }, { ...hit(30, 1), target: 2002 });
    for (const address of [PLAYER, BOSS, 2001, 2002]) log.move(START, address, 10, 10);
    expect(rolesOf(log)).toEqual({ Tester: "player", Nikare: "boss", Kenut: "boss", Shark: "add" });
  });
});

describe("buffs", () => {
  it("also shows those without a known source", () => {
    const log = guardianLog().event(
      { time: START + 100, state: StateChange.BuffApply, source: 999, target: BOSS, skill: 736, value: 8000, id: 1 },
      { time: START + 200, state: StateChange.BuffInitial, target: BOSS, skill: 737, value: 5000, id: 2 },
    );
    const boss = buildReplay(log.event(hit(10, 1)).read()).actors.find((actor) => actor.name === "Cairn")!;
    expect(boss.buffs.map((buff) => buff.buff)).toEqual([736, 737]);
  });
});

describe("effects", () => {
  const WELL = "93814D6A5B2E4B8A8C7F0E1D2C3B4A59";
  /* portals have a shape of their own */
  const known = Object.entries(effects).find(([guid, effect]) => !PORTAL_EFFECTS.includes(guid) && effect?.skill?.shapes.some((shape) => shape.shape === "circle" && !shape.onAgent))![0];
  const guidBytes = (guid: string) => Uint8Array.from(guid.match(/../g)!, (byte) => Number.parseInt(byte, 16));
  const define = (id: number, guid: string) => ({ time: 0, state: StateChange.IdToGuid, skill: id, bytes: [8, guidBytes(guid)] as [number, Uint8Array] });

  it("become an area if their size is known, and otherwise a light", () => {
    const log = guardianLog()
      .event(define(1, known), define(2, WELL), hit(10, 1))
      .event({ time: START + 500, state: StateChange.EffectGroundCreate, source: PLAYER, skill: 1, shorts: [16, 12, -34, 5], id: 1 })
      .event({ time: START + 500, state: StateChange.EffectGroundCreate, source: PLAYER, skill: 2, shorts: [16, 12, -34, 5], id: 2 });
    const { shapes, sparks } = buildReplay(log.read());
    expect(shapes[0]).toMatchObject({ kind: "circle", start: 500, point: [120, -340, 50], isPlayerSkill: true });
    expect([...sparks.points]).toEqual([120, -340, 50]);
  });

  it("belong to the boss if its helper makes them, and to the player if a minion does", () => {
    const [helper, pet, boss] = [7000, 7001, 7002];
    const log = guardianLog()
      .agent({ address: helper, name: "Helper", species: 900 })
      .agent({ address: pet, name: "Pet", species: 901 })
      .agent({ address: boss, name: "Other boss", species: 902 })
      .event(define(1, known), hit(10, 1))
      .event(...[[boss, 71], [PLAYER, 72]].flatMap(([source, sourceInstance]) => [START, START + 900].map((time) => ({ time, state: StateChange.HealthPercent, source, target: 10_000, sourceInstance }))))
      .event(...[[helper, 71], [pet, 72]].map(([source, sourceMaster], id) => ({ time: START + 500 + id, state: StateChange.EffectGroundCreate, source, sourceMaster, skill: 1, shorts: [16, 12, -34, 5] as [number, ...number[]], id: id + 1 })));
    expect(buildReplay(log.read()).shapes.filter(({ style }) => style !== "border").map(({ isPlayerSkill }) => isPlayerSkill)).toEqual([false, true]);
  });

  it("grow with their scale, and start before an effect that only marks the hit", () => {
    const [scaled, hitOnly] = ["NexusOfEternityVloxxEchoingBladeExcisionExtremisIndicator", "HarvestTempleZhaitanTailSlamImpact"].map((name) => guidOf(name)!);
    const at = (skill: number) => ({ time: START + 5000, state: StateChange.EffectGroundCreate, source: BOSS, skill, id: skill, shorts: [16, 12, -34, 5] as [number, ...number[]], bytes: [58, Uint8Array.of(0xb8, 0x0b)] as [number, Uint8Array] });
    const { shapes } = buildReplay(guardianLog().event(define(1, scaled), define(2, hitOnly), hit(10, 1), at(1), at(2)).read());
    expect(shapes.find(({ kind }) => kind === "pie")).toMatchObject({ size: [600, 180], start: 5000 });
    expect(shapes.find(({ size }) => size[0] === 620)).toMatchObject({ start: 2000, end: 5000 });
  });

  it("belong to the one who has it, and not to the one who made it", () => {
    const log = guardianLog().event(define(2, WELL), hit(10, 1), { time: START + 500, state: StateChange.EffectAgentCreate, source: BOSS, target: PLAYER, skill: 2, id: 1 });
    const { actors, sparks } = buildReplay(log.read());
    expect([sparks.sources[0], sparks.anchors[0]].map((id) => actors[id].kind)).toEqual(["npc", "player"]);
  });

  it("are left out if they belong to somebody who is not there", () => {
    const log = guardianLog()
      .agent({ address: 3000, name: "Rat", species: 17293 })
      .event(define(2, WELL), hit(10, 1), { time: START + 500, state: StateChange.EffectAgentCreate, source: 3000, skill: 2, id: 1 });
    expect(buildReplay(log.read()).sparks.times).toHaveLength(0);
  });
});

describe("casts", () => {
  it("have a name, unless the log only knows a number", () => {
    const log = guardianLog().skill(38272, "38272").skill(9081, "Wirbelnder Zorn").cast(START + 100, START + 900, BOSS, 38272).cast(START + 1000, START + 1600, PLAYER, 9081);
    const { skillNames, messages } = buildReplay(log.event(hit(10, 1)).read());
    expect([skillNames[38272], skillNames[9081]]).toEqual(["", "Wirbelnder Zorn"]);
    expect(messages).toEqual([]);
  });

  it("shows how long they took and when they were cancelled", () => {
    const log = guardianLog().cast(START + 1000, START + 1600, PLAYER, 9081);
    log.event({ time: START + 3000, state: StateChange.AnimationStart, source: PLAYER, skill: 9080, value: 900, buffDamage: 1000 });
    log.event({ time: START + 3200, state: StateChange.AnimationStop, source: PLAYER, skill: 9080, value: 200, buffDamage: 200, activation: 4 });
    const [first, second] = player(log).casts;
    expect(first).toMatchObject({ skill: 9081, start: 1000, end: 1600, isCancelled: false });
    expect(second).toMatchObject({ skill: 9080, start: 3000, end: 3200, isCancelled: true });
  });

  it("reads casts and buffs from before 2026", () => {
    const log = guardianLog(20250101)
      .event({ time: START + 1000, source: PLAYER, skill: 9081, activation: 1, value: 500, buffDamage: 600 })
      .event({ time: START + 1500, source: PLAYER, skill: 9081, activation: 3, value: 500, buffDamage: 500 })
      .event({ time: START + 100, source: PLAYER, target: PLAYER, skill: 725, buff: 1, value: 4000, id: 1 })
      .event({ time: START + 2000, source: PLAYER, target: PLAYER, skill: 725, buff: 1, buffRemove: 1, value: 2100 });
    const actor = player(log);
    expect(actor.casts).toMatchObject([{ skill: 9081, start: 1000, end: 1500 }]);
    const fury = actor.buffs.find((buff) => buff.buff === 725)!;
    expect([...fury.stacks]).toEqual([1, 0]);
  });
});

describe("skill bar", () => {
  it("fills the skills of a weapon from one that was used", () => {
    const { skillBar, casts } = player(guardianLog().cast(START + 1000, START + 1600, PLAYER, 9137));
    expect(skillBar!.modes[0]).toEqual({ mainHand: "Greatsword", offHand: "", skills: [9137, 9081, 9080, 9146, 9147] });
    expect(casts[0].slot).toBe(Slot.Weapon);
  });

  it("changes with the weapon set", () => {
    const log = guardianLog()
      .cast(START + 1000, START + 1600, PLAYER, 9137)
      .event({ time: START + 2000, state: StateChange.WeaponSwap, source: PLAYER, target: 5, value: 4 })
      .cast(START + 3000, START + 3600, PLAYER, 73055);
    const { skillBar } = player(log);
    const weaponAt = (time: number) => skillBar!.modes[valueAt(skillBar!.mode, time, -1)].mainHand;
    expect([weaponAt(500), weaponAt(1999), weaponAt(2000)]).toEqual(["Greatsword", "Greatsword", "Spear"]);
  });

  it.each([
    ["Harbinger", 64, 59964, 62611, 62563, [62611, 62621, 62672, 62539, 62563]],
    ["Ritualist", 76, 76958, 77061, 76607, [77061, 76864, 76961, 76684, 76607]],
  ])("shows the shroud of the %s while its buff is there", (_, elite, shroud, first, fifth, expected) => {
    const log = new LogBuilder(20250101, 17194)
      .agent({ address: PLAYER, name: "Tester", profession: 8, elite })
      .agent({ address: BOSS, name: "Cairn", species: 17194 })
      .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
      .move(START, PLAYER, 0, 0)
      .event({ time: START + 2000, source: PLAYER, target: PLAYER, skill: shroud, buff: 1, value: 60_000, id: 1 })
      .cast(START + 2000, START + 2500, PLAYER, first)
      .cast(START + 3000, START + 3500, PLAYER, fifth)
      .event({ time: START + 6000, source: PLAYER, target: PLAYER, skill: shroud, buff: 1, buffRemove: 1, value: 1, id: 1 });
    const { skillBar, casts } = player(log);
    const modeAt = (time: number) => skillBar!.modes[valueAt(skillBar!.mode, time, -1)];
    expect(modeAt(3000).skills).toEqual(expected);
    expect(modeAt(1000).isShroud).toBeUndefined();
    expect(modeAt(7000).isShroud).toBeUndefined();
    expect(casts.filter((cast) => [first, fifth].includes(cast.skill)).map((cast) => cast.slot)).toEqual([Slot.Weapon, Slot.Weapon + 4]);
  });

  const playerOf = (profession: number, elite: number) =>
    new LogBuilder(20250101, 17194)
      .agent({ address: PLAYER, name: "Tester", profession, elite })
      .agent({ address: BOSS, name: "Cairn", species: 17194 })
      .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
      .move(START, PLAYER, 0, 0);

  it.each([
    /* Demolish has a second part with an id of its own, and the id of Thorns does not tell its place. */
    ["Thorns, Demolish, Obliterate", [76705, 77163, 76693, 77013], [77163, 76927, 76806], [12, 10, 11, 11]],
    ["Obliterate, Thorns, Demolish", [77163, 76954, 77013, 76806], [76806, 77163, 76927], [11, 12, 12, 10]],
    ["Shred, Protect, Pierce", [77358, 77005, 77103], [77103, 76815, 76959], [12, 11, 10]],
  ])("has the morphs of an amalgam in their places: %s", (_, used, expected, places) => {
    const log = playerOf(3, 75);
    used.forEach((skill, index) => log.cast(START + 1000 + index * 1000, START + 1500 + index * 1000, PLAYER, skill));
    const { skillBar, casts } = player(log);
    expect(skillBar!.profession.slice(1, 4)).toEqual(expected);
    expect(casts.map((cast) => cast.slot)).toEqual(places.map((place) => place + 1));
    expect(casts.at(-1)!.ready).toBeGreaterThan(20_000);
  });

  it("keeps the cooldown of Demolish when its second part is cancelled", () => {
    const smash = { source: PLAYER, skill: 77013, value: 200, buffDamage: 1000 };
    const log = playerOf(3, 75)
      .cast(START + 1000, START + 1500, PLAYER, 76693)
      .event({ ...smash, time: START + 1500, activation: 1 }, { ...smash, time: START + 1700, activation: 4 });
    const last = player(log).casts.at(-1)!;
    expect(last).toMatchObject({ skill: 77013, isCancelled: true });
    expect(last.ready).toBeGreaterThan(20_000);
  });

  it.each([["Harbinger", 8, 64, 59964, 10_000], ["Specter", 5, 71, 63239, 8000]])("starts the recharge of the shroud of the %s when it is left", (_, profession, elite, shroud, recharge) => {
    const buff = { source: PLAYER, target: PLAYER, skill: shroud, buff: 1, id: 1 };
    const log = playerOf(profession, elite).event({ ...buff, time: START + 2000, value: 60_000 }, { ...buff, time: START + 9000, buffRemove: 1, value: 1 });
    const [entry, exit] = player(log).casts.filter((cast) => cast.slot >= Slot.Profession);
    expect(entry.ready).toBe(entry.start);
    expect(exit.start).toBe(9000);
    expect(exit.ready).toBe(9000 + recharge);
  });

  it("blocks Berserk while it is active", () => {
    const berserk = { source: PLAYER, target: PLAYER, skill: 29502, buff: 1, id: 1 };
    const log = playerOf(2, 18).event({ ...berserk, time: START + 2000, value: 15_000 }, { ...berserk, time: START + 6000, buffRemove: 1, value: 1 });
    const { slot, buff } = player(log).skillBar!.blocked!;
    expect(slot).toBe(Slot.Profession + 1);
    expect([1000, 3000, 7000].map((time) => buffAt(buff, time) !== undefined)).toEqual([false, true, false]);
  });

  it("puts later skills of a chain in the place of the first", () => {
    const { casts } = player(guardianLog().cast(START + 1000, START + 1600, PLAYER, 9138));
    expect(casts[0].slot).toBe(Slot.Weapon);
  });

  it("shows a cooldown until the skill is used again", () => {
    const { casts } = player(guardianLog().cast(START + 1000, START + 1600, PLAYER, 9081).cast(START + 4000, START + 4600, PLAYER, 9081));
    expect(casts[0].ready).toBe(4000);
    expect(casts[1].ready).toBeGreaterThan(8000);
  });
});
