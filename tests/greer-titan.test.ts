import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import { greerTitan } from "../src/scene/actors/bosses/greer-titan.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const STANDING: ActorPose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false };
const [SWEEP, RAKE, MIASMA, ERUPTION, CAGE, RIPPLES, RAIN, BLOB, WORLD] = [74804, 75036, 74851, 75037, 74917, 75456, 74679, 75089, 75287];

describe("the attacks of Greer", () => {
  const body = greerTitan(1);
  const boxAt = (action: ActorPose["action"] | undefined, elapsed = 0.01) => {
    body.update({ ...STANDING, action }, elapsed);
    body.root.updateMatrixWorld(true);
    return new Box3().setFromObject(body.root, true);
  };
  const casting = (skill: number, since: number) => boxAt({ kind: "swing", progress: since / 4.5, skill, since }, 2); // long enough to be in the new stance
  const rest = boxAt(undefined);

  it.each([["right", SWEEP, 2.3], ["left", RAKE, 3.2]] as const)("draw back the %s arm and have it in front when they hit", (side, skill, hit) => {
    const [back, front] = [casting(skill, hit - 0.2), casting(skill, hit)];
    const [drawn, still] = side === "right" ? [rest.min.x - back.min.x, back.max.x - rest.max.x] : [back.max.x - rest.max.x, rest.min.x - back.min.x];
    expect(drawn).toBeGreaterThan(0.3);
    expect(still).toBeLessThan(0.3);
    expect(front.max.z - rest.max.z).toBeGreaterThan(0.8);
    expect(Math.min(back.min.y, front.min.y)).toBeGreaterThan(rest.min.y - 0.05);
  });

  it.each([[BLOB, 1.7, 2.3], [CAGE, 1.6, 2], [RIPPLES, 3.5, 3.9]])("raise an arm and bring it down for %i", (skill, raised, hit) => {
    expect(casting(skill, raised).max.y - rest.max.y).toBeGreaterThan(0.2);
    expect(casting(skill, hit).max.y).toBeLessThan(rest.max.y);
  });

  it("stay down until the defiance bar of Rot the World is broken", () => {
    expect(rest.max.y - casting(WORLD, 3.2).max.y).toBeGreaterThan(0.3);
    expect(casting(WORLD, 13).max.y).toBeCloseTo(casting(WORLD, 3.2).max.y, 1);
  });

  it.each([MIASMA, ERUPTION, CAGE, RIPPLES, RAIN, BLOB, WORLD])("never reach through the ground for %i", (skill) => {
    for (let since = 0; since < 8; since += 0.2) expect(casting(skill, since).min.y).toBeGreaterThan(rest.min.y - 0.08);
  });

  it("go back without a hit if they are interrupted", () => {
    casting(SWEEP, 2.2);
    expect(boxAt(undefined, 2).max.z - rest.max.z).toBeLessThan(0.1);
  });
});
