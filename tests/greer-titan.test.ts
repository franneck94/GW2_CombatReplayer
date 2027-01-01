import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import { greerTitan } from "../src/scene/actors/bosses/greer-titan.ts";
import type { ActorPose } from "../src/scene/actors/body.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const STANDING: ActorPose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 9, isFighting: true, isFalling: false, isGliding: false };
const [SWEEP, RAKE] = [74804, 75036];

describe("the sweeps of Greer", () => {
  const body = greerTitan(1);
  const boxAt = (action: ActorPose["action"] | undefined, elapsed = 0.01) => {
    body.update({ ...STANDING, action }, elapsed);
    body.root.updateMatrixWorld(true);
    return new Box3().setFromObject(body.root, true);
  };
  const casting = (skill: number, since: number) => boxAt({ kind: "swing", progress: since / 4.5, skill, since });
  const rest = boxAt(undefined);

  it.each([["right", SWEEP, 2.3], ["left", RAKE, 3.2]] as const)("draw back the %s arm and have it in front when they hit", (side, skill, hit) => {
    const [back, front] = [casting(skill, hit - 0.2), casting(skill, hit)];
    const [drawn, still] = side === "right" ? [rest.min.x - back.min.x, back.max.x - rest.max.x] : [back.max.x - rest.max.x, rest.min.x - back.min.x];
    expect(drawn).toBeGreaterThan(0.3);
    expect(still).toBeLessThan(0.3);
    expect(front.max.z - rest.max.z).toBeGreaterThan(0.8);
    expect(Math.min(back.min.y, front.min.y)).toBeGreaterThan(rest.min.y - 0.05);
  });

  it("go back without a hit if they are interrupted", () => {
    casting(SWEEP, 2.2);
    expect(boxAt(undefined, 2).max.z - rest.max.z).toBeLessThan(0.1);
  });
});
