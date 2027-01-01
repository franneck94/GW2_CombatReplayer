import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import { addAttacks } from "../src/encounters/decima-attacks.ts";
import type { EncounterContext } from "../src/encounters/types.ts";
import type { GroundShape } from "../src/replay/model.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { decima, transcendentBoulder } from "../src/scene/actors/bosses/decima.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const STANDING: ActorPose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false };
const [FORESHOCK, MAINSHOCK, CRASH, REPOSITION, FLUXLANCE, EARTHREND, NOVA, FALL, GET_UP] = [74887, 74771, 74653, 75647, 75155, 74946, 74790, 74770, 74905];

describe("the movements of Decima", () => {
  const body = decima(1);
  const box = (action?: ActorPose["action"]) => {
    body.update({ ...STANDING, action }, 2);
    body.root.updateMatrixWorld(true);
    return new Box3().setFromObject(body.root, true);
  };
  const casting = (skill: number, since: number) => box({ kind: "swing", progress: 0.5, skill, since });
  const rest = box();

  it.each([[CRASH, 1.2, 1.9], [REPOSITION, 2.5, 3.7]])("is in the air during %i and lands for its hit", (skill, above, landed) => {
    expect(casting(skill, above).min.y - rest.min.y).toBeGreaterThan(0.5);
    expect(casting(skill, landed).min.y - rest.min.y).toBeLessThan(0.15);
  });

  it("holds her left arm up until the arrows are shot", () => {
    for (const since of [2.8, 4, 5.5]) expect(casting(FLUXLANCE, since).max.y - rest.max.y).toBeGreaterThan(0.5);
    expect(casting(FLUXLANCE, 7.3).max.y).toBeCloseTo(rest.max.y, 0);
  });

  it("lies on the ground after her defiance bar is broken, and gets up", () => {
    expect(casting(FALL, 3.1).max.y).toBeLessThan(rest.max.y - 0.5);
    expect(casting(GET_UP, 3.67).max.y).toBeCloseTo(rest.max.y, 1);
  });

  it.each([FORESHOCK, MAINSHOCK, CRASH, REPOSITION, FLUXLANCE, EARTHREND, NOVA, FALL, GET_UP])("never sinks into the ground for %i", (skill) => {
    const deepest = skill === FALL || skill === GET_UP ? 0.5 : 0.4; // she grazes the ground with her large arm, and lies on it, as in the game
    for (let since = 0; since < 8; since += 0.2) expect(casting(skill, since).min.y, `at ${since}`).toBeGreaterThan(rest.min.y - deepest);
  });

  it("has a boulder that stands on the ground", () => {
    expect(new Box3().setFromObject(transcendentBoulder(1).root, true).min.y).toBeCloseTo(0, 0);
  });
});

describe("the attacks of Decima", () => {
  const attacksOf = (...list: [name: string, time: number, end: number, x?: number][]) => {
    const source = {};
    const boss = { casts: [], path: { times: Int32Array.of(0), points: Float32Array.of(0, 0, 0), jumps: Uint8Array.of(0) } };
    const replay = { actors: [boss], bosses: [], shapes: [] as GroundShape[], fixtures: [] as { states: { times: number[] } }[] };
    const effects = list.map(([guid, time, end, x = 0]) => ({ guid, time, end, source, point: [x, 0, 0], rotation: 0 }));
    addAttacks({ events: { effects }, replay, actorOf: () => boss, guidOf: (name: string) => name } as unknown as EncounterContext);
    return { warnings: replay.shapes.filter(({ style }) => !style), bursts: replay.fixtures.map(({ states }) => states.times[0]) };
  };

  it("shows the three parts of Foreshock one after the other", () => {
    const { warnings, bursts } = attacksOf(["DecimaForeshockLeft", 1000, 3000], ["DecimaForeshockRight", 1000, 4000], ["DecimaForeshockFrontal", 1000, 6100]);
    expect(warnings.map(({ start, end }) => [start, end])).toEqual([[1000, 3000], [2300, 4000], [4000, 6100]]);
    expect(bursts).toEqual([3000, 4000, 6100]);
  });

  it("ends the rings of a jump when she lands", () => {
    const { warnings, bursts } = attacksOf(["DecimaSeismicCrashRings", 0, 3000], ["DecimaSeismicCrashHit", 1880, 6000]);
    expect(warnings.map(({ size: [radius] }) => radius)).toEqual([300, 440, 580, 720, 860, 1000, 1140]);
    expect(warnings.every(({ end }) => end === 1880)).toBe(true);
    expect(bursts).toEqual([1880]);
  });

  it("makes the circles of Aftershock larger on their way, and small again when they come back", () => {
    const { warnings } = attacksOf(["DecimaAftershockAoE", 0, 1500, 1075], ["DecimaAftershockAoE", 300, 1800, 1325], ["DecimaAftershockAoE", 600, 2100, -1825], ["DecimaAftershockAoE", 700, 2200, 1900], ["DecimaAftershockAoE", 900, 2400, 1760]);
    expect(warnings.map(({ size: [radius] }) => radius)).toEqual([200, 240, 320, 320, 200]);
  });

  it("shows the cone of a boulder to where it looks at its end", () => {
    const boulder = { id: 7, casts: [{ skill: 75484, start: 1000, end: 2000 }], facing: { times: Int32Array.of(0), values: Float32Array.of(1.5) } };
    const replay = { actors: [boulder], bosses: [], shapes: [] as GroundShape[], fixtures: [] };
    addAttacks({ events: { effects: [] }, replay, actorOf: () => undefined, guidOf: (name: string) => name } as unknown as EncounterContext);
    expect(replay.shapes).toEqual([expect.objectContaining({ kind: "pie", size: [6000, 120], start: 1000, end: 2000, rotation: 1.5, anchor: 7 })]);
  });
});
