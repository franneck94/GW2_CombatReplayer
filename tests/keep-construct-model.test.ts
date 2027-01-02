import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { keepConstruct } from "../src/scene/actors/bosses/keep-construct.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const pose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 5, isFighting: true, isFalling: false, isGliding: false } as ActorPose;

describe("the model of the Keep Construct", () => {
  const body = keepConstruct(1);
  /* how far he reaches to the front and to the back, some seconds into a cast */
  const reach = (skill: number, seconds: number, length: number) => {
    body.update({ ...pose, action: { kind: "swing", skill, progress: seconds / length, since: seconds } }, 0.02);
    const { min, max } = new Box3().setFromObject(body.root, true);
    return { front: max.z, back: -min.z };
  };

  it("sweeps an arm ahead with Swipe and flings it back with Backhand", () => {
    const rest = reach(0, 0.01, 1);
    expect(reach(35047, 0.75, 1.52).front).toBeGreaterThan(rest.front + 0.5);
    expect(reach(35142, 1.35, 2.68).back).toBeGreaterThan(rest.back + 0.5);
  });
});
