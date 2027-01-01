import { Raycaster, Vector3 } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { Amalgamate } from "../src/scene/actors/bosses/amalgamate.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const SWORD = 1500;
const BODY = 2000;
const LEFT = 2001;
const RIGHT = 2002;
const START = 50_000;
const FLOOR = -2064;

/** The player stands 700 inches west of the place where the body can be hit, and looks to it. */
const PLACE = [-4030, -12920] as const;

function fight(): LogBuilder {
  const log = new LogBuilder(20261115, 43974)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: SWORD, name: "Conjured Greatsword", species: 21237 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, ...PLACE, FLOOR);
  for (const [address, species, y] of [[BODY, 43974, -12914], [LEFT, 37464, -13349], [RIGHT, 10142, -12465]]) {
    log
      .agent({ address, name: "Conjured Amalgamate", species, isGadget: true })
      .move(START, address, -2879, y, -2048)
      .event({ time: START, state: StateChange.MaxHealth, source: address, target: 5_000_000 }, { time: START + 10, source: PLAYER, target: address, value: 5, iff: 1, skill: 9137, sourceInstance: 7 });
  }
  return log.event({ time: START + 30_000, source: PLAYER, target: BODY, value: 5, iff: 1, skill: 9137, sourceInstance: 7 });
}

const bytesOf = (guid: string) => Uint8Array.from(guid.match(/../g)!, (part) => Number.parseInt(part, 16));
const known = (id: number, guid: string) => ({ time: START, state: StateChange.IdToGuid, skill: id, overstack: 0, bytes: [8, bytesOf(guid)] as [number, Uint8Array] });
const effect = (id: number, time: number, x: number, y: number) => ({ time: START + time, state: StateChange.EffectGroundCreate, source: PLAYER, skill: id, shorts: [16, x / 10, y / 10, FLOOR / 10] as [number, number, number, number] });
/** The names of the animations of gadgets are packed with five bits for each letter. */
const animation = (name: string) => [...name].reduce((packed, letter, index) => packed + (letter.charCodeAt(0) - 96) * 32 ** index, 0);

const SLASH = "2276474BB76B644F85FEC649D39448DA";
const WALL = "9884E51CB78E7E458F7DB3768A3F469C";
const JUNK = "41F2FD5523287D4AA3DABFF4948517A6";

describe("Conjured Amalgamate", () => {
  it("has the great sword of a player strike along a line", () => {
    const { thrown, shapes, actors } = buildReplay(fight().event(known(1, SLASH), effect(1, 5000, -3630, -12920)).read());
    const player = actors.find((actor) => actor.kind === "player")!;
    expect(thrown).toMatchObject([{ kind: "sword", start: 4500, hit: 6040, source: player.id, from: [...PLACE, FLOOR] }]);
    const line = shapes.find((shape) => shape.kind === "rectangle")!;
    expect(line).toMatchObject({ start: 6040, size: [600, 200], isPlayerSkill: true });
    expect(line.point[0]).toBeCloseTo(PLACE[0] + 400);
  });

  it("sends the sword into the body that it hits", () => {
    const log = fight().event(
      known(1, SLASH), effect(1, 5000, -3630, -12920),
      { time: START + 6040, source: SWORD, target: BODY, value: 300_000, iff: 1, skill: 52370, sourceMaster: 7, sourceInstance: 9 },
    );
    expect(buildReplay(log.read()).thrown![0].to).toEqual([-3325, -12925, -2451]);
  });

  it("counts all swords that are thrown at once", () => {
    const swords = { source: PLAYER, target: PLAYER, skill: 52667, buff: 1 };
    const log = fight().event(
      known(1, SLASH),
      /* the swords stack in intensity */
      { time: START, state: StateChange.BuffInfo, skill: 52667, sourceMaster: 99, id: 0 },
      ...[1, 2, 3].map((id) => ({ ...swords, time: START + 1000 * id, state: StateChange.BuffApply, value: 60_000, id })),
      effect(1, 5000, -3630, -12920),
      { ...swords, time: START + 6600, state: StateChange.BuffRemoveAll, value: 1 },
    );
    const { mechanics } = buildReplay(log.read());
    expect(mechanics!.find(({ name }) => name === "Swords\nthrown")!.events).toMatchObject([{ time: 5000, amount: 3 }]);
  });

  it("has a wall of gold that moves from one row of its effects to the next", () => {
    const row = (time: number, y: number) => [0, 1, 2, 3, 4].map((part) => effect(2, time + part, -3200 - part * 300, y));
    const { thrown, links } = buildReplay(fight().event(known(2, WALL), ...row(5000, -13000), ...row(5560, -13200)).read());
    expect(thrown).toMatchObject([
      { kind: "coin-wall", start: 5000, end: 5560, from: [-3200, -13000, -2060], to: [-3200, -13200, -2060], wide: [[-4400, -13000, -2060], [-4400, -13200, -2060]] },
      { kind: "coin-wall", start: 5560, from: [-3200, -13200, -2060] },
    ]);
    expect(links.filter((link) => link.kind === "curtain")).toHaveLength(0);
  });

  it("has gold that only the throwing arm throws up, and that falls where the junk falls", () => {
    const state = (source: number, time: number, name: string) => ({ time: START + time, state: StateChange.GadgetAnimation, source, target: animation(name) });
    const log = fight().event(known(3, JUNK), state(BODY, 5000, "throw"), state(LEFT, 4900, "throw"), state(RIGHT, 5000, "ugmidle"), effect(3, 8100, -4000, -13000));
    const thrown = buildReplay(log.read()).thrown!;
    expect(thrown.every((entry) => entry.kind === "coins")).toBe(true);
    /* a heap in the hand, the same one flying up, and one that falls */
    expect(thrown.map(({ hit }) => hit)).toEqual([6900, 9000, 11_100]);
    expect(thrown[0].from[1]).toBeLessThan(-12_914);
    expect(thrown.at(-1)!.to).toEqual([-4000, -13000, -2060]);
  });
});

describe("the arms of the Conjured Amalgamate", () => {
  /* the patterns of the stones are drawn on a canvas, which only browsers have */
  beforeAll(() => {
    const context = { createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }), putImageData: () => {} };
    vi.stubGlobal("OffscreenCanvas", class { getContext = () => context; });
  });
  afterAll(() => void vi.unstubAllGlobals());

  const pose = (state: ActorPose["state"]): ActorPose => ({ speed: 0, moveAngle: 0, life: "alive", lifeTime: 0, isFighting: true, isFalling: false, isGliding: false, state });
  /** Where its first finger lies after the blow, seen from the arm */
  const FINGER = { left: [-4.2, 39.4], right: [2.9, 40.5] };
  /** Whether a click from above on a finger of the hand that strikes finds the arm */
  const isHit = (side: "left" | "right", state: ActorPose["state"]) => {
    const arm = new Amalgamate(side);
    arm.update(pose(state), 0);
    arm.root.updateMatrixWorld(true);
    const down = new Raycaster(new Vector3(FINGER[side][0], 40, FINGER[side][1]), new Vector3(0, -1, 0));
    return arm.clickable.visible && down.intersectObject(arm.clickable).length > 0;
  };

  it("can be clicked where the hand lies, far away from the shoulder", () => {
    for (const side of ["left", "right"] as const) {
      expect(isHit(side, { name: `smash${side}a08`, since: 1 })).toBe(true);
      expect(isHit(side, { name: "ugmidle", since: 1 })).toBe(false);
    }
  });

  it("strikes when the blow hits the platform", () => {
    for (const side of ["left", "right"] as const) expect([1.5, 1.8].map((since) => isHit(side, { name: `smash${side}a04`, since }))).toEqual([false, true]);
  });

  it("has a movement for each state of the logs", () => {
    const placeOf = (name: string) => { const arm = new Amalgamate("left"); arm.update(pose({ name, since: 0.9 }), 0); return arm.clickable.children[0].position.toArray().join(); };
    const states = ["smashlefta04", "smashlefta12", "smashrighta04", "smashrighta12", "armlostla04", "armbackl", "clap", "throw", "absorb04", "absorb12", "death"];
    expect(states.filter((name) => placeOf(name) === placeOf("ugmidle"))).toEqual([]);
    expect(placeOf("smashleftb04")).toBe(placeOf("smashlefta04"));
  });

  it("moves with the whole body, but not while it is destroyed or after the death", () => {
    /* the numbers in the names of the animations are left out, as the letters are packed */
    const left = ["smashright", "armlostl", "smashright", "armbackl", "clap", "death", "ugmidle"];
    const log = fight().event(...left.map((name, index) => ({ time: START + 1000 * (index + 1), state: StateChange.GadgetAnimation, source: LEFT, target: animation(name) })));
    expect(buildReplay(log.read()).actors.find(({ look }) => look === "amalgamate-left")!.states!.names).toEqual(["smashright", "armlostl", "armbackl", "clap", "death"]);
  });

  it("cannot be clicked while it is destroyed", () => {
    const arm = new Amalgamate("left");
    arm.update(pose({ name: "armlostla08", since: 1 }), 0);
    expect(arm.clickable.visible).toBe(false);
  });
});

describe("Conjured Amalgamate, the arm slam", () => {
  it("colors the quarter of the platform where the arm comes down", () => {
    const smash = "C3B3FFF1000000000000000000000000";
    /* the two middle quarters, at the places where the logs have the slams */
    const { shapes } = buildReplay(fight().event(known(4, smash), effect(4, 5000, -4290, -13440), effect(4, 9000, -4360, -12520)).read());
    const quarters = shapes.filter((shape) => shape.kind === "pie");
    expect(quarters.map(({ start, end }) => [start, end])).toEqual([[5000, 6722], [6722, 7922], [6722, 7922], [9000, 10_722], [10_722, 11_922], [10_722, 11_922]]);
    expect(quarters[0].size.map(Math.round)).toEqual([1768, 45, 744]);
    expect(Number(quarters[0].rotation)).toBeCloseTo(-2.68, 1);
    expect(Math.cos(Number(quarters.at(-1)!.rotation) - 2.81)).toBeCloseTo(1, 2);
  });
});
