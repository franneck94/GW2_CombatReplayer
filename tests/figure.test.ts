import { AnimationClip, Group, Matrix4, Object3D, Quaternion, QuaternionKeyframeTrack, Vector3 } from "three";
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

/** Two straight arms to the sides, and a scythe */
function reaper() {
  const scene = new Group();
  const scythe = new Group();
  const chest = new Object3D();
  chest.name = "DEF-spine003";
  chest.position.set(0, 1.27, -0.06);
  scene.add(chest);
  const joints = [["upper_arm", 0.2, 1.45], ["forearm", 0.27, 0], ["hand", 0.27, 0]] as const;
  for (const [side, sign] of [["L", 1], ["R", -1]] as const) {
    let parent: Object3D = scene;
    for (const [name, x, y] of joints) {
      const bone = new Object3D();
      bone.name = `DEF-${name}${side}`;
      bone.position.set(x * sign, y, 0);
      parent.add(bone);
      parent = bone;
    }
  }
  const upperClips = new Map([["Pistol_Idle_Loop", new AnimationClip("Pistol_Idle_Loop", 1, [])]]);
  const boneSpaces = new Map([["handR", new Matrix4().makeTranslation(0.74, -1.45, 0)], ["handL", new Matrix4().makeTranslation(-0.74, -1.45, 0)]]);
  const clips = new Map([["Idle_Loop", new AnimationClip("Idle_Loop", 1, [])]]);
  const built = new Figure({ scene, clips, upperClips, boneSpaces, armory: { build: () => scythe } } as unknown as FigureModel, { body: 0, joints: 0, outfit: [], materials: {} as never });
  built.hold("Soulscythe", "");
  /* the middle of a fist, seen from its wrist */
  const fist = (side: "L" | "R") => built.bone(`hand${side}`)!.localToWorld(new Vector3(side === "L" ? 0.07 : -0.07, -0.015, 0.005));
  return { built, scythe, left: () => fist("L"), right: () => fist("R") };
}

const sideways: FigurePose = { body: "Jog_Fwd_Loop", speed: 5, moveAngle: Math.PI / 2 };
const standing: FigurePose = { body: "Idle_Loop", speed: 0, moveAngle: 0 };

describe("figure", () => {
  it("holds a long pole with the hands apart, in each frame the same", () => {
    const { built, scythe, left, right } = reaper();
    const gripping: FigurePose = { body: "Idle_Loop", upper: "Pistol_Idle_Loop", speed: 0, moveAngle: 0 };
    built.update(gripping, 0);
    const before = right();
    for (let frame = 0; frame < 30; frame++) built.update(gripping, 0);
    expect(right().distanceTo(before)).toBeLessThan(1e-6);
    expect(left().distanceTo(right())).toBeGreaterThan(0.3);
    /* both fists are on the line of the pole, and in line with it */
    const direction = new Vector3(0, 1, 0).transformDirection(scythe.matrixWorld);
    expect(left().sub(right()).normalize().dot(direction)).toBeCloseTo(-1, 3);
    for (const hand of ["handL", "handR"]) expect(new Vector3(0, 0, 1).transformDirection(built.bone(hand)!.matrixWorld).dot(direction)).toBeCloseTo(1, 3);
  });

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
