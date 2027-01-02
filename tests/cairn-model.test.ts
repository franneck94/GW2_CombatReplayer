import { Mesh, Texture, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { cairn } from "../src/scene/actors/bosses/cairn.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const pose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 5, isFighting: true, isFalling: false, isGliding: false } as ActorPose;

describe("the model of Cairn", () => {
  const body = cairn(1);
  /* how far its right and its left side reach to the front, some seconds into a cast */
  const reach = (skill: number, seconds: number) => {
    body.update({ ...pose, action: { kind: "swing", skill, progress: seconds / 1.3, since: seconds } }, 0.02);
    body.root.updateMatrixWorld(true);
    let [right, left] = [0, 0];
    const corner = new Vector3();
    body.root.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const { position } = part.geometry.attributes;
      for (let index = 0; index < position.count; index++) {
        corner.fromBufferAttribute(position, index).applyMatrix4(part.matrixWorld);
        if (corner.x < -0.5) right = Math.max(right, corner.z);
        if (corner.x > 0.5) left = Math.max(left, corner.z);
      }
    });
    return { right, left };
  };

  it("punches with its right hand and then with its left one in Impact", () => {
    const [rest, first, second] = [reach(0, 0), reach(38102, 0.7), reach(37784, 0.55)];
    expect(first.right).toBeGreaterThan(rest.right + 0.25);
    expect(first.left).toBeLessThan(rest.left + 0.2);
    expect(second.left).toBeGreaterThan(rest.left + 0.25);
    expect(second.right).toBeLessThan(rest.right + 0.2);
  });
});
