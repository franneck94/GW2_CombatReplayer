import { Box3, Texture, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import type { ActorPose } from "../src/scene/actors/body.ts";
import { clawedDeimos, deimos } from "../src/scene/actors/bosses/bastion.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const pose = (speed: number) => ({ speed, moveAngle: 0, life: "alive", lifeTime: 5, isFighting: true, isFalling: false, isGliding: false }) as ActorPose;

describe("the model of Deimos", () => {
  const body = deimos(1);

  it("has the size of the game", () => {
    body.update(pose(0), 0.01);
    const { min, max } = new Box3().setFromObject(body.root);
    expect(max.y - min.y).toBeCloseTo(9.84, 0);
    expect(min.y).toBeCloseTo(0, 0);
  });

  it("keeps its feet at the ground while it walks", () => {
    for (let step = 0; step < 40; step++) {
      body.update(pose(6), 0.05);
      expect(Math.abs(new Box3().setFromObject(body.root).min.y)).toBeLessThan(0.3);
    }
  });

  it("slams both maces down in front of him when the slices hit", () => {
    const place = new Vector3();
    /* the seconds of the cast, and where the maces are */
    const macesAt = (seconds: number) => {
      body.update({ ...pose(0), action: { kind: "swing", skill: 38208, progress: seconds / 4.75 } }, 0.02);
      body.root.updateMatrixWorld(true);
      body.update({ ...pose(0), action: { kind: "swing", skill: 38208, progress: seconds / 4.75 } }, 0.02);
      return body.loose!.children.map((flail) => flail.children[0].getWorldPosition(place).toArray());
    };
    for (const [, , z] of macesAt(1.1)) expect(z).toBeLessThan(-5);
    for (const [, y] of macesAt(1.9)) expect(y).toBeGreaterThan(9);
    for (const [, y, z] of macesAt(2.4)) {
      expect(y).toBeLessThan(1.2);
      expect(z).toBeGreaterThan(10);
    }
  });

  it("does not sink into the ground during Annihilate", () => {
    for (let progress = 0; progress <= 1; progress += 0.02) {
      body.update({ ...pose(0), action: { kind: "swing", skill: 38208, progress } }, 0.05);
      expect(new Box3().setFromObject(body.root, true).min.y, progress.toFixed(2)).toBeGreaterThan(-0.4);
    }
  });

  it("only holds maces in the Bastion of the Penitent", () => {
    const clawed = clawedDeimos(0.75);
    clawed.update(pose(0), 0.01);
    expect(body.loose?.children).toHaveLength(2);
    expect(clawed.loose?.children).toHaveLength(0);
  });
});
