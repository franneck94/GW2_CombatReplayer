import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { fumaroller, ventshot } from "../src/scene/actors/bosses/titanspawn.ts";
import { ura } from "../src/scene/actors/bosses/ura.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const STANDING: ActorPose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false };
const [SLAM, PROPEL, TITANSPAWN_GEYSER, DIVE, RETURN, PRISON, BLAST, GEYSERS] = [74965, 74669, 75077, 74961, 74759, 74932, 75022, 74640];
const [GRINDER, ROCK_SMASH] = [75078, 75108];

function watch(body: ReturnType<typeof ura>) {
  const boxAt = (action?: ActorPose["action"], elapsed = 0.01) => {
    body.update({ ...STANDING, action }, elapsed);
    body.root.updateMatrixWorld(true);
    return new Box3().setFromObject(body.root, true);
  };
  /* long enough to be in the new pose */
  return { boxAt, casting: (skill: number, since: number) => boxAt({ kind: "swing", progress: since / 4.5, skill, since }, 2), rest: boxAt() };
}

describe("the attacks of Ura", () => {
  const { casting, rest } = watch(ura(1));

  it("rises and comes down for the hits of Slam", () => {
    expect(casting(SLAM, 4.7).max.y - rest.max.y).toBeGreaterThan(0.2);
    expect(casting(SLAM, 5).max.y).toBeLessThan(rest.max.y);
  });

  it.each([[PROPEL, 3.64], [TITANSPAWN_GEYSER, 3.24]])("is in the air during %i and lands at its end", (skill, landed) => {
    expect(casting(skill, 2).min.y - rest.min.y).toBeGreaterThan(0.5);
    expect(casting(skill, landed).min.y - rest.min.y).toBeLessThan(0.15);
  });

  it("dives below the ground and climbs out again", () => {
    expect(casting(DIVE, 9).max.y).toBeLessThan(0);
    expect(casting(RETURN, 0).max.y).toBeLessThan(0);
    expect(casting(RETURN, 9).max.y).toBeCloseTo(rest.max.y, 0);
  });

  it.each([SLAM, PROPEL, TITANSPAWN_GEYSER, PRISON, BLAST, GEYSERS])("never sinks into the ground for %i", (skill) => {
    for (let since = 0; since < 8; since += 0.2) expect(casting(skill, since).min.y, `at ${since}`).toBeGreaterThan(rest.min.y - 0.35); // one knee bends that low
  });
});

describe("the smaller titans of Ura", () => {
  it.each([[GRINDER, 0.6], [ROCK_SMASH, 0.15]])("the fumaroller moves for %i and goes back to its place", (skill, sunk) => {
    const { casting, boxAt, rest } = watch(fumaroller(1));
    const boxes = Array.from({ length: 35 }, (_, step) => casting(skill, step / 5));
    expect(Math.max(...boxes.map(({ max }) => max.y)) - rest.max.y).toBeGreaterThan(0.1);
    for (const { min } of boxes) expect(min.y).toBeGreaterThan(rest.min.y - sunk); // it grinds its springs into the ground as it rolls over them
    expect(boxAt(undefined, 3).max.y).toBeCloseTo(rest.max.y, 1);
  });

  it("the ventshot stands on the ground", () => {
    const { rest } = watch(ventshot(1));
    expect(rest.min.y).toBeCloseTo(0, 1);
    expect(rest.max.y).toBeCloseTo(2.18, 0);
  });
});
