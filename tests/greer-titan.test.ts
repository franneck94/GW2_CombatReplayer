import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import { greerTitan } from "../src/scene/actors/bosses/greer-titan.ts";
import { acting, inTurn, poseAt, type Key } from "../src/scene/actors/bosses/moves.ts";
import { blightBeast } from "../src/scene/actors/bosses/titanspawn.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const STANDING: ActorPose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false };
const [STOMP, SWEEP, RAKE, MIASMA, ERUPTION, CAGE, RIPPLES, RAIN, BLOB, WORLD, SPOREBLAST, ORB] = [74710, 74804, 75036, 74851, 75037, 74917, 75456, 74679, 75089, 75287, 75330, 75154];
const [STAB, CAST] = [74299, 75046];

function watch(body: ReturnType<typeof greerTitan>) {
  const boxAt = (action?: ActorPose["action"], elapsed = 0.01) => {
    body.update({ ...STANDING, action }, elapsed);
    body.root.updateMatrixWorld(true);
    return new Box3().setFromObject(body.root, true);
  };
  /* long enough to be in the new pose */
  return { boxAt, casting: (skill: number, since: number) => boxAt({ kind: "swing", progress: since / 4.5, skill, since }, 2), rest: boxAt() };
}

describe("the attacks of Greer", () => {
  const { boxAt, casting, rest } = watch(greerTitan(1));

  it.each([[STOMP, 4.7, 5], [SWEEP, 2, 2.35], [BLOB, 2, 2.35], [RIPPLES, 3.5, 3.9]])("rise and come down for the hit of %i", (skill, raised, hit) => {
    expect(casting(skill, raised).max.y - rest.max.y).toBeGreaterThan(0.2);
    expect(casting(skill, hit).max.y).toBeLessThan(rest.max.y);
  });

  it("leap off the ground for Cage of Decay and land as the second arrows come", () => {
    expect(casting(CAGE, 1.6).min.y - rest.min.y).toBeLessThan(0.1); // the blight stays on the ground
    expect(casting(CAGE, 1.6).max.y - rest.max.y).toBeGreaterThan(0.4);
    expect(casting(CAGE, 2.3).max.y).toBeLessThan(rest.max.y + 0.1);
  });

  it("hold up the arms until the defiance bar of Rot the World is broken", () => {
    expect(casting(WORLD, 1.6).max.y).toBeLessThan(rest.max.y);
    expect(casting(WORLD, 3.5).max.y - rest.max.y).toBeGreaterThan(0.5);
    expect(casting(WORLD, 13).max.y).toBeCloseTo(casting(WORLD, 4).max.y, 1);
  });

  it.each([STOMP, SWEEP, RAKE, MIASMA, ERUPTION, CAGE, RIPPLES, RAIN, BLOB, WORLD, SPOREBLAST, ORB])("never reach through the ground for %i", (skill) => {
    for (let since = 0; since < 8; since += 0.2) expect(casting(skill, since).min.y, `at ${since}`).toBeGreaterThan(rest.min.y - 0.15);
  });

  it("go back without a hit if they are interrupted", () => {
    casting(SWEEP, 2);
    expect(boxAt(undefined, 2).max.y - rest.max.y).toBeLessThan(0.1);
  });
});

describe("the beasts of Greer", () => {
  const { casting, rest } = watch(blightBeast(1));

  it.each([[STAB, 1, 1.75], [CAST, 5, 6.5]])("rise and drop down for %i", (skill, raised, hit) => {
    expect(casting(skill, raised).max.y - rest.max.y).toBeGreaterThan(0.4);
    expect(casting(skill, hit).max.y).toBeLessThan(rest.max.y + 0.2);
  });
});

describe("movements", () => {
  const KEYS: Key[] = [[0, 0], [1, 2], [2, 2], [3, 0]];

  it("pass through their poses and never further than them", () => {
    expect([-1, 0, 1, 2, 3, 9].map((time) => poseAt(KEYS, time)[0])).toEqual([0, 0, 2, 2, 0, 0]);
    for (let time = 0; time < 3; time += 0.05) expect(Math.abs(poseAt(KEYS, time)[0] - 1)).toBeLessThanOrEqual(1);
  });

  it("are cut off where the next one starts", () => {
    expect(inTurn([0, KEYS], [1.5, KEYS]).map(([at]) => at)).toEqual([0, 1, 1.5, 2.5, 3.5, 4.5]);
  });

  it("do not turn back after a whole turn", () => {
    const now = [0];
    const move = acting(now, [0], new Map<number, Key[]>([[1, [[0, 0], [1, Math.PI * 2]]]]), 0);
    const at = (time: number, since?: number) => move(undefined!, { time, stride: 0, strike: 0, pose: { ...STANDING, action: since === undefined ? undefined : { kind: "swing", progress: 0, skill: 1, since } } });
    at(0, 0);
    at(1, 1);
    at(1.1);
    expect(now[0]).toBeCloseTo(0, 5);
  });
});
