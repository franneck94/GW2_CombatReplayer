import { AnimationClip, Group, Object3D, Quaternion, QuaternionKeyframeTrack, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Figure, type FigureModel, type FigurePose } from "../src/scene/figure/figure.ts";

/** A figure with only hips and a spine, whose animations hold one rotation each */
function figure() {
  const scene = new Group();
  const hips = new Object3D();
  hips.name = "DEF-hips";
  const spine = new Object3D();
  spine.name = "DEF-spine001";
  scene.add(hips.add(spine));
  const clip = (name: string, angle: number) => {
    const rotation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle).toArray();
    return new AnimationClip(name, 1, [new QuaternionKeyframeTrack("DEF-hips.quaternion", [0, 1], [...rotation, ...rotation])]);
  };
  const clips = new Map([clip("Idle_Loop", 0), clip("Jog_Fwd_Loop", 0.4)].map((entry) => [entry.name, entry]));
  const built = new Figure({ scene, clips, upperClips: new Map() } as unknown as FigureModel, { body: 0, joints: 0, outfit: [], materials: {} as never });
  return { built, hips: () => built.bone("hips")!.quaternion.clone() };
}

const sideways: FigurePose = { body: "Jog_Fwd_Loop", speed: 5, moveAngle: Math.PI / 2 };
const standing: FigurePose = { body: "Idle_Loop", speed: 0, moveAngle: 0 };

describe("figure", () => {
  it("stands still while the replay is paused", () => {
    const { built, hips } = figure();
    for (let frame = 0; frame < 30; frame++) built.update(sideways, 1 / 60);
    built.update(sideways, 0);
    const paused = hips();
    for (let frame = 0; frame < 30; frame++) built.update(sideways, 0);
    expect(hips().angleTo(paused)).toBeLessThan(1e-6);
  });

  it("does not turn its legs further in each frame", () => {
    const { built, hips } = figure();
    for (let frame = 0; frame < 60; frame++) built.update(sideways, 1 / 60);
    const turned = hips();
    for (let frame = 0; frame < 60; frame++) built.update(sideways, 1 / 60);
    expect(hips().angleTo(turned)).toBeLessThan(1e-3);
  });

  it("takes a new pose at once after a jump in time", () => {
    const { built, hips } = figure();
    for (let frame = 0; frame < 30; frame++) built.update(sideways, 1 / 60);
    built.update(standing, 0);
    expect(hips().angleTo(new Quaternion())).toBeLessThan(1e-6);
  });
});
