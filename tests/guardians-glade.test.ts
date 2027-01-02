import { Box3 } from "three";
import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { positionAt } from "../src/replay/tracks.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { crocodile } from "../src/scene/actors/bosses/crocodile.ts";
import { kela } from "../src/scene/actors/bosses/kela.ts";
import { LogBuilder } from "./log-builder.ts";

const [PLAYER, KELA, CRAB, HELPER] = [1000, 2000, 2001, 2002];
const START = 50_000;
const FLOOR = -1700;

const bytesOf = (guid: string) => Uint8Array.from(guid.match(/../g)!, (part) => Number.parseInt(part, 16));
const known = (id: number, guid: string) => ({ time: START, state: StateChange.IdToGuid, skill: id, overstack: 0, bytes: [8, bytesOf(guid)] as [number, Uint8Array] });
const effect = (id: number, source: number, time: number, x: number, y: number) => ({ time: START + time, state: StateChange.EffectGroundCreate, source, skill: id, shorts: [16, x / 10, y / 10, FLOOR / 10] as [number, number, number, number] });

function fight(): LogBuilder {
  const log = new LogBuilder(20261218, 27124)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, -20000, 13000, FLOOR);
  for (const [address, species] of [[KELA, 27124], [CRAB, 27651], [HELPER, 27670]]) log.agent({ address, name: "Kela", species }).move(START, address, -20000, 13500, FLOOR).event({ time: START + 10, source: PLAYER, target: address, value: 5, iff: 1, skill: 9137 });
  return log.event({ time: START + 60_000, source: PLAYER, target: KELA, value: 5, iff: 1, skill: 9137 });
}

describe("Kela", () => {
  it("is under the ground while she is burrowed, and her place stays marked", () => {
    const burrowed = { source: KELA, target: KELA, skill: 79509, buff: 1 };
    const { actors, shapes } = buildReplay(fight().event({ ...burrowed, time: START + 5000, state: StateChange.BuffApply, value: 60_000, id: 1 }, { ...burrowed, time: START + 20_000, state: StateChange.BuffRemoveAll, value: 1 }).read());
    const boss = actors.find(({ speciesId }) => speciesId === 27124)!;
    expect(boss.states).toEqual({ times: [5000, 20_000], names: ["underground", ""] });
    expect(boss.absent).toBeUndefined();
    expect(shapes.filter(({ anchor, size }) => anchor === boss.id && size[0] === 320)).toMatchObject([{ start: 5000, end: 20_000 }, { start: 5000, end: 20_000 }]);
  });

  it("sends a wave that rolls a quarter turn to the left of its effect", () => {
    const { fixtures } = buildReplay(fight().event(known(1, "335B7269572CF149B8B1F20DCB83B2A8"), effect(1, HELPER, 5000, -18000, 14000)).read());
    const wave = fixtures.find(({ kind }) => kind === "wave")!;
    const places = [5000, 7000].map((time) => { const place = { x: 0, y: 0, z: 0 }; positionAt(wave.path, time, place); return [place.x, place.y].map(Math.round); });
    expect(places).toEqual([[-18000, 14000], [-18000, 16000]]);
  });

  it("has one disc of sand for all pulses of the log", () => {
    const pulses = [5000, 7000, 9000].map((time) => effect(2, CRAB, time, -20000, 13500));
    const { shapes } = buildReplay(fight().event(known(2, "826CD8C2ECB37243BC86C7556C977FA7"), ...pulses).read());
    const discs = shapes.filter(({ size, isOutline }) => size[0] === 240 && !isOutline);
    expect(discs[0]).toMatchObject({ start: 5000, startRadius: 240 });
    expect(discs.at(-1)!.end).toBeGreaterThanOrEqual(9000);
    for (const [index, disc] of discs.slice(1).entries()) expect(disc.start).toBe(discs[index].end);
  });
});

describe("the bodies of Kela's fight", () => {
  const pose = (extra: Partial<ActorPose> = {}): ActorPose => ({ speed: 0, moveAngle: 0, life: "alive", lifeTime: 0, isFighting: true, isFalling: false, isGliding: false, ...extra });
  const act = (skill: number, since: number) => pose({ action: { kind: "swing", progress: 0.5, skill, since } });
  /** Of all joints, in meters */
  const highest = (build: typeof kela, ...poses: ActorPose[]) => { const body = build(1); for (const entry of poses) body.update(entry, 0); body.root.updateMatrixWorld(true); const bones = new Box3(); body.root.traverse((part) => { if (part.type === "Bone") bones.expandByPoint(part.getWorldPosition(part.position.clone())); }); return bones.max.y; };

  it("leaps before the ambush hits, and sinks into the ground as she burrows", () => {
    expect(highest(kela, act(79425, 0.6))).toBeGreaterThan(highest(kela, pose()) + 3);
    expect(highest(kela, act(79472, 2.9))).toBeLessThan(0);
  });

  it("is in its new pose at once after a jump in the time", () => {
    for (const build of [kela, crocodile]) expect(highest(build, pose({ life: "dead", lifeTime: 9 }), pose())).toBeCloseTo(highest(build, pose()));
  });

  it("cannot be seen under the ground", () => {
    const body = kela(1);
    body.update(pose({ state: { name: "underground", since: 1 } }), 0);
    expect(body.root.children[0].visible).toBe(false);
  });
});
