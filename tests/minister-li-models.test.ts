import { Box3, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { canthanSpirit } from "../src/scene/actors/bosses/canthan-spirit.ts";
import { ministryMech, playerMech } from "../src/scene/actors/jade-mech.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const pose = (speed: number) => ({ speed, moveAngle: 0, life: "alive", lifeTime: 5, isFighting: true, isFalling: false, isGliding: false }) as ActorPose;
const sizeOf = (body: ReturnType<typeof playerMech>) => {
  body.update(pose(0), 0.01);
  return new Box3().setFromObject(body.root);
};

describe("the mech and the spirits at Minister Li", () => {
  it("shows the mech at the size of the game, and that of a player at a third of it", () => {
    const [large, small] = [sizeOf(ministryMech(3)), sizeOf(playerMech(1))];
    expect(large.max.y).toBeCloseTo(10.1, 0);
    expect(large.min.y).toBeCloseTo(0, 0);
    expect(small.max.y).toBeCloseTo(3.35, 1);
  });

  it("stands the mech broader than that of a player", () => {
    expect(sizeOf(ministryMech(1)).max.x).toBeGreaterThan(sizeOf(playerMech(1)).max.x + 0.05);
  });

  it.each(["pain", "destruction"] as const)("lets the spirit of %s hang in the air", (kind) => {
    const { min, max } = sizeOf(canthanSpirit(kind)(3));
    expect(min.y).toBeCloseTo(0.7, 0);
    expect(max.y).toBeGreaterThan(4);
  });
});
