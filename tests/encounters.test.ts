import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { ContentType, StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { guidOf } from "../src/replay/build/shapes.ts";
import type { GroundShape } from "../src/replay/model.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { samarog } from "../src/scene/actors/bosses/samarog.ts";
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
/** What his attacks draw, without the border of his hitbox */
const ofBoss = (shapes: GroundShape[]) => shapes.filter((shape) => !shape.isPlayerSkill && shape.style !== "border");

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

describe("Mursaat Overseer", () => {
  it("has a bubble that unfolds out of the circle of Protect", () => {
    const guid = Uint8Array.from("17BC358A51ED2D43BF2ABE8AB642B86B".match(/../g)!, (part) => Number.parseInt(part, 16));
    const log = fight(17172, -4180).event(
      { time: START, state: StateChange.IdToGuid, skill: 7, overstack: 0, bytes: [8, guid] },
      { time: START + 2000, state: StateChange.EffectGroundCreate, source: PLAYER, skill: 7, shorts: [16, 0, 0, -418] },
    );
    const around = buildReplay(log.read()).shapes.filter((shape) => shape.size[0] === 180);
    expect(around.map(({ style, startRadius, isPlayerSkill }) => [style, startRadius, isPlayerSkill])).toEqual(expect.arrayContaining([[undefined, undefined, false], ["dome", 0, false]]));
  });
});

describe("the blue tiles of the Mursaat Overseer", () => {
  it("are for each player those four of one pattern that they stood on", () => {
    const log = fight(17172, -4180).event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 30_000_000 });
    for (let east = 0; east < 4; east++) {
      for (let north = 0; north < 4; north++) {
        const address = 5000 + east * 4 + north;
        log.agent({ address, name: "Tile", species: 50542, isGadget: true, hitbox: 449 }).move(START, address, east * 628, north * 628, -4180);
      }
    }
    log.move(START + 1, PLAYER, 628, 1884, -4180).move(START + 40_000, PLAYER, 628, 1884, -4180);
    const own = buildReplay(log.read()).shapes.filter((shape) => shape.onlyFor !== undefined && shape.start === 27_000 && !shape.isOutline);
    expect(own.map(({ point: [x, y] }) => [x / 628, y / 628]).sort()).toEqual([[0, 0], [1, 3], [2, 2], [3, 1]]);
  });
});

describe("Greer", () => {
  it("marks when a helper leaves at 75 % and when it dies", () => {
    const helper = 3000;
    const health = (time: number, percent: number) => ({ time: START + time, state: StateChange.HealthPercent, source: helper, target: percent * 100 });
    const targetable = (time: number, value: number) => ({ time: START + time, state: StateChange.Targetable, source: helper, target: value });
    const log = fight(26725, 0).agent({ address: helper, name: "Gree", species: 26771 }).move(START, helper, 300, 0).move(START + 20_000, helper, 300, 0)
      .event(targetable(1000, 1), health(2000, 100), health(5000, 75), targetable(5000, 0), targetable(8000, 1), health(9000, 60), targetable(9000, 0), { time: START + 12_000, state: StateChange.ChangeDead, source: helper });
    expect(buildReplay(log.read()).highlights!.map(({ name, start }) => [name, start])).toEqual([["Gree gone at 75%", 5000], ["Gree killed", 12_000]]);
  });
});

describe("Deimos", () => {
  it("marks the times of his Unnatural Signet for the timeline", () => {
    const log = fight(17154, -4013).event(gain(BOSS, 38224, 4000, 10_000), lose(BOSS, 38224, 14_000));
    expect(buildReplay(log.read()).highlights).toEqual([{ name: "Burst 1 (Unnatural Signet)", start: 4000, end: 14_000 }]);
  });

  it("ends a signet after its time, if the log misses that it was removed", () => {
    const log = fight(17154, -4013).event(gain(BOSS, 38224, 4000, 10_000), gain(BOSS, 38224, 20_000, 10_000), lose(BOSS, 38224, 30_000));
    expect(buildReplay(log.read()).highlights!.map(({ start, end }) => [start, end])).toEqual([[4000, 14_000], [20_000, 30_000]]);
  });

  it("has the one slice of Annihilate in the demonic realm, until it hits", () => {
    const guid = Uint8Array.from("A94E1EFBE56CA2469D137736D58A3146".match(/../g)!, (part) => Number.parseInt(part, 16));
    const log = fight(17154, -14_083).event(
      { time: START, state: StateChange.IdToGuid, skill: 7, overstack: ContentType.Effect, bytes: [8, guid] },
      { time: START + 2000, state: StateChange.EffectGroundCreate, source: BOSS, skill: 7, shorts: [16, -808, 417, -1408], bytes: [48, new Uint8Array(Uint32Array.of(2000).buffer)] },
    );
    expect(ofBoss(buildReplay(log.read()).shapes)).toMatchObject([{ kind: "pie", size: [900, 36], start: 2000, end: 3500 }]);
  });

  it("frees Saul when the last chain breaks", () => {
    const [chains, prisoner] = [[[-8368, 4256], [-8447, 1882], [-7237, 3035], [-9611, 3119]], 4000];
    /* "off", with five bits for each letter */
    const off = 15 + 6 * 32 + 6 * 1024;
    const log = fight(17154, -4013).agent({ address: prisoner, name: "Shackled Prisoner", species: 500, isGadget: true }).move(START, prisoner, -8412, 3089, -4110)
      .event({ time: START, state: StateChange.MaxHealth, source: prisoner, target: 1_000_980 }, { time: START + 20, source: PLAYER, target: prisoner, value: 5, iff: 1, skill: 9137 });
    chains.forEach(([x, y], index) => {
      const address = 5000 + index;
      log.agent({ address, name: "Chain", species: 600 + index, isGadget: true }).move(START, address, x, y, -4011)
        .event({ time: START + 6000 + index * 1000, state: StateChange.GadgetAnimation, source: address, target: off });
    });
    const { fixtures, actors } = buildReplay(log.read());
    expect(fixtures.find(({ kind }) => kind === "cage")!.states).toEqual({ times: [9000], names: ["off"] });
    const saul = actors.find(({ look }) => look === "saul")!;
    expect([saul.name, saul.presence.times[0], saul.presence.values[0]]).toEqual(["Saul D'Alessio", 9000, 1]);
  });
});

describe("Samarog", () => {
  it("recovers after his bar is broken, until he is done with the last stomp", () => {
    const log = fight(17188, -5100).event(...cast(38136, 4000, 4900), ...cast(38013, 4900, 5900), ...cast(38013, 5900, 11_000), gain(BOSS, 38226, 4900, 60_000), lose(BOSS, 38226, 8000));
    const boss = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 17188)!;
    expect(boss.states).toEqual({ times: [8000, 11_000], names: ["stagger", ""] });
  });

  it("bends down after his bar is broken, and lets his head hang only while he does not walk", () => {
    const heightOf = (more: Partial<ActorPose>) => {
      const body = samarog(1);
      body.update({ speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false, ...more }, 0);
      body.root.updateMatrixWorld(true);
      return body.root.getObjectsByProperty("type", "Bone").map((bone) => bone.getWorldPosition(new Vector3()).y).join();
    };
    const dazed = { action: { kind: "swing", progress: 0.5, skill: 38008, since: 1 } } as const;
    expect(heightOf({ state: { name: "stagger", since: 2 } })).not.toBe(heightOf({}));
    expect(heightOf(dazed)).not.toBe(heightOf({}));
    /* it starts again after three seconds */
    expect(heightOf({ action: { ...dazed.action, since: 4 } })).toBe(heightOf(dazed));
    expect(heightOf({ ...dazed, speed: 3 })).toBe(heightOf({ speed: 3 }));
  });

  it("has spears in front of the recess in the west while he stands in it", () => {
    const log = fight(17188, -5100).move(START + 4000, BOSS, -5435, 3021, -5100).move(START + 9000, BOSS, -3700, 3000, -5100);
    const { fixtures } = buildReplay(log.read());
    expect(fixtures.filter((fixture) => fixture.kind === "palisade").map((fixture) => fixture.states)).toEqual([{ times: [4000, 9000], names: ["on", "off"] }]);
  });

  it("has a large circle that fills with red, and a small green one", () => {
    const { shapes } = buildReplay(fight(17188, -5100).event(gain(PLAYER, 37966, 2000, 6000), gain(PLAYER, 38247, 2000, 6000)).read());
    expect(ofBoss(shapes).map(({ size, start, end }) => [size[0], start, end])).toEqual([[300, 2000, 8000], [300, 2000, 8000], [80, 2000, 8000]]);
  });
});

describe("Dagda", () => {
  it("has the large circle while the Tormented are there, but not for the blast before them", () => {
    const log = fight(25705, -5962).event(...cast(71082, 2000, 5000), ...cast(71082, 10_000, 13_000), gain(BOSS, 70516, 13_000, 60_000), lose(BOSS, 70516, 20_000));
    const circles = ofBoss(buildReplay(log.read()).shapes).map(({ size, start, end }) => [size[0], start, end]);
    expect(circles).toEqual([[800, 10_000, 11_900], [800, 11_900, 20_000]]);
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
    const log = fight(20934, z).agent({ address: 3000, name: "Circle", isGadget: true, hitbox: 50 }).move(START + 10_000, 3000, x, y, z).move(START + 13_000, 3000, x, y, z);
    const { shapes } = buildReplay(log.read());
    expect(ofBoss(shapes)).toMatchObject([{ size: [400], start: 7300, end: 10_000, isGrowing: true }, { size: [400], start: 10_000, end: 13_000, isGrowing: false }]);
  });
});

describe("Qadim the Peerless", () => {
  it("shows dropped magma as fire without a growing transition", () => {
    const { shapes } = buildReplay(fight(22000, 0).event(known(1, "E269977C2FC9474EAAD1051CDAFAD653"), ground(1, 5000, 100, 200)).read());
    const field = shapes.find(({ color, size, start }) => color === "#ff6a0a" && size[0] === 420 && start === 5000);
    expect(field).toMatchObject({ start: 5000, end: 9000, color: "#ff6a0a", style: "fire" });
    expect(field?.isGrowing).toBe(false);
  });

  it("keeps the dome through magma drops and pylon CC, but not the final 20% knockback", () => {
    const gaps = [[5000, 7000], [12000, 14000], [19000, 22000], [28000, 31000], [35000, 38000]];
    const transitions = [
      { time: START, state: StateChange.Targetable, source: BOSS, target: 1 },
      ...gaps.flatMap(([start, end]) => [
        { time: START + start, state: StateChange.Targetable, source: BOSS, target: 0 },
        { time: START + end, state: StateChange.Targetable, source: BOSS, target: 1 },
      ]),
    ];
    const events = [
      ...cast(56223, 2000, 3000),
      ...cast(56223, 9000, 10000),
      ...cast(56223, 16000, 17000),
      ...cast(56223, 25000, 26000),
      ...cast(56223, 34000, 35000),
      ...transitions,
      { time: START, state: StateChange.HealthPercent, source: BOSS, target: 10_000 },
      { time: START + 34_000, state: StateChange.HealthPercent, source: BOSS, target: 2_000 },
    ];
    const replay = buildReplay(fight(22000, 0).event(...events, { time: START + 50_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }).read());
    const boss = replay.actors.find(({ speciesId }) => speciesId === 22000)!;
    const domes = replay.shapes
      .filter(({ style, anchor }) => style === "dome" && anchor === boss.id)
      .map(({ start, end }) => [start, end]);
    expect(domes).toEqual([[2000, 7000], [9000, 14000], [16000, 22000], [25000, 31000], [34000, 36600]]);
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

  it("tells how many have to share a green circle, which is filled from the start", () => {
    const green = (skill: number, time: number) => ({ time: START + time, state: StateChange.EffectAgentCreate, source: PLAYER, target: PLAYER, skill, id: skill });
    const gone = (id: number, time: number) => ({ time: START + time, state: StateChange.EffectAgentRemove, source: PLAYER, id });
    const log = fight(26725, -3000).event(known(1, "3E7B9E8C7FFF3A42B02F8FE8E5AC4709"), known(2, "BC9F7038322C6B4DBD8C4C4F8B68EE70"), green(1, 1000), gone(1, 3000), green(2, 4000), gone(2, 6000));
    const { shapes, actors } = buildReplay(log.read());
    const player = actors.find((actor) => actor.kind === "player")!;
    expect(player.marks).toMatchObject([{ start: 4000, end: 6000, symbol: "greenThree" }, { start: 1000, end: 3000, symbol: "greenTwo" }]);
    expect(shapes.filter((shape) => shape.anchor === player.id)).toMatchObject([1000, 4000].map((start) => ({ start, size: [240], opacity: 1, isGrowing: true })));
  });

  it("is in a bubble while it cannot be hurt", () => {
    const log = fight(26725, -3000).event(known(1, "BB1DBC24ABF7A24880A98E7696DD2010"), { time: START + 4000, state: StateChange.EffectAgentCreate, source: BOSS, target: BOSS, skill: 1, id: 1 }, { time: START + 9000, state: StateChange.EffectAgentRemove, source: BOSS, id: 1 });
    const { shapes, actors } = buildReplay(log.read());
    const boss = actors.find((actor) => actor.speciesId === 26725)!;
    expect(shapes.filter((shape) => shape.style === "dome")).toMatchObject([{ size: [600], start: 4000, end: 9000, anchor: boss.id }]);
  });

  it("has helpers that vanish and come back at another place", () => {
    const helper = 3000;
    const seen = (time: number, isVisible: number) => ({ time: START + time, state: StateChange.Stealth, source: helper, target: isVisible });
    const log = fight(26725, -3000)
      .agent({ address: helper, name: "Reeg", species: 26742 })
      .event(seen(20, 1))
      .move(START + 20, helper, 100, 0, -3000)
      /* its phase ends shortly before the log says that it vanishes */
      .event({ time: START + 2300, state: StateChange.Targetable, source: helper, target: 0 }, seen(5000, 0), seen(9000, 1))
      .move(START + 9200, helper, 2000, 3000, -3000);
    const { absent, path } = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 26742)!;
    expect([[...absent!.times], [...absent!.values]]).toEqual([[2300, 9200], [1, 0]]);
    /* it does not walk there */
    expect(path.jumps[[...path.times].indexOf(9200)]).toBe(1);
  });
});

describe("River of Souls", () => {
  const KING = 3000;
  const withKing = (isFoe: boolean) => fight(19828, -4393).agent({ address: KING, name: "Broken King", species: 19691 }).move(START, KING, 4753, 8288, -4393)
    .event({ time: START + 20, source: isFoe ? PLAYER : KING, target: isFoe ? KING : PLAYER, value: 5, iff: 1, skill: 9137 });

  it("is the fight at a statue if the players hit its boss", () => {
    const { bossId, encounter, bosses, actors } = buildReplay(withKing(true).read());
    expect([bossId, encounter]).toEqual([19691, "StatueOfIce"]);
    expect(bosses.map((id) => actors[id].speciesId)).toEqual([19691]);
  });

  it("stays the river otherwise", () => {
    expect(buildReplay(withKing(false).read()).encounter).toBe("River");
  });
});

describe("Dhuum", () => {
  const atThrone = () => fight(19450, -6225).move(START, BOSS, 16964, 669, -6225);

  it("sits on his throne until he stands up, and walks down to the floor", () => {
    const log = atThrone().event(...cast(47489, 5000, 15_000)).move(START + 16_000, BOSS, 16900, 800, -6225);
    const boss = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 19450)!;
    expect([...boss.sitting!.times]).toEqual([0, 8000]);
    expect([...boss.sitting!.values]).toEqual([1, 0]);
    expect([...boss.path.points.subarray(0, 3)]).toEqual([18010, 623, -6465]);
    const last = [...boss.path.times].indexOf(15_000);
    expect([...boss.path.points.subarray(last * 3, last * 3 + 3)]).toEqual([16964, 669, -6225]);
  });

  it("has wind rushing into him for as long as his Cataclysmic Cycle", () => {
    const { fixtures } = buildReplay(atThrone().event(...cast(48398, 20_000, 33_500)).read());
    expect(fixtures.filter((fixture) => fixture.kind === "inflow").map((fixture) => fixture.states)).toEqual([{ times: [20_000, 33_500], names: ["on", "off"] }]);
  });

  it("lies on the ground from the start of the ritual", () => {
    const log = atThrone().event(...cast(47396, 200_000, 220_000), ...cast(47304, 220_000, 240_000));
    const boss = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 19450)!;
    expect([...boss.lying!.times]).toEqual([220_000]);
    expect([...boss.lying!.values]).toEqual([1]);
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

describe("Decima", () => {
  it("shows the number of an arrow above who it aims at, and the green arrow of the last phase", () => {
    const log = fight(26774, -5450).agent({ address: 3000, name: "Arrow", species: 26708 }).move(START, 3000, 100, 0, -5450).event(gain(PLAYER, 75151, 2000, 6000), gain(3000, 75092, 4000, 5000));
    const { actors, shapes } = buildReplay(log.read());
    expect(actors.find((actor) => actor.kind === "player")!.marks).toMatchObject([{ start: 2000, end: 8000, symbol: "two" }]);
    expect(shapes.filter((shape) => shape.kind === "arrow")).toMatchObject([{ start: 4000, end: 9000, color: "#3ee05a" }]);
  });
});

describe("Kodan", () => {
  it("jump and dive into the ground before a teleport brings them to their new place", () => {
    const log = fight(22343, -7075).event(...cast(58382, 5000, 8000)).move(START + 9400, BOSS, 100, 0, -7075).move(START + 9700, BOSS, 900, 0, -7075);
    const voice = buildReplay(log.read()).actors.find((actor) => actor.speciesId === 22343)!;
    expect(voice.states).toEqual({ times: [8000, 10_300], names: ["dive", "idle"] });
  });
});
