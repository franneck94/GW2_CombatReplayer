/* The mannequin has no animation of somebody who is downed, so it is made here: they half lie on the ground, propped up on one arm. */
import { AnimationClip, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack, type Object3D } from "three";

type Direction = [x: number, y: number, z: number];

/** Where the bones point to, in the space of the figure: +x is its left, +y is up and +z is its front. Names are without "DEF-". */
type Pose = Record<string, Direction>;

/** The hips lean back by this much, in radians. */
const HIPS_LEAN = 0.6;
const HIPS_PLACE = new Vector3(0, 0.14, -0.2);
const UP = new Vector3(0, 1, 0);

const PROPPED: Pose = {
  spine001: [0.06, 0.74, -0.67],
  spine002: [0.07, 0.78, -0.62],
  spine003: [0.06, 0.85, -0.52],
  neck: [0, 0.98, -0.18],
  head: [0, 0.98, 0.2],
  /* the arm that holds them up */
  upper_armL: [0.42, -0.82, -0.39],
  forearmL: [0.14, -0.98, -0.12],
  handL: [0.3, -0.1, -0.95],
  /* the free hand lies on the leg */
  upper_armR: [-0.36, -0.91, 0.2],
  forearmR: [0.22, -0.35, 0.91],
  handR: [0.3, -0.5, 0.81],
  /* one leg stretched out, the other one drawn up */
  thighL: [0.2, -0.08, 0.98],
  shinL: [0.08, -0.07, 0.99],
  footL: [0.2, 0.55, 0.81],
  thighR: [-0.24, 0.6, 0.76],
  shinR: [0.05, -0.8, 0.6],
  footR: [-0.1, -0.25, 0.96],
};

/** They breathe heavily. */
const BREATH_IN: Pose = { ...PROPPED, spine002: [0.07, 0.8, -0.6], spine003: [0.06, 0.88, -0.47], head: [0, 0.99, 0.12] };

/** With the free hand they throw something, which most first skills of the downed do. */
const AIM: Pose = { ...PROPPED, upper_armR: [-0.7, 0.45, -0.55], forearmR: [-0.1, 0.99, -0.1], handR: [0, 0.9, -0.43], head: [0, 0.99, 0.1] };
const THROWN: Pose = { ...PROPPED, spine003: [0.02, 0.93, -0.36], upper_armR: [-0.28, 0.16, 0.95], forearmR: [-0.05, 0.05, 1], handR: [0, -0.3, 0.95] };

/** The rotation of each bone and the place of the hips, both relative to their parents */
function solve(rest: Object3D, pose: Pose): { rotations: Map<string, Quaternion>; hips: Vector3 } {
  const scene = rest.clone(true);
  scene.updateMatrixWorld(true);
  const rotations = new Map<string, Quaternion>();
  let hips = new Vector3();
  /* parents come before their children, so each is turned after what it hangs on */
  scene.traverse((bone) => {
    if (!bone.name.startsWith("DEF-") || !bone.parent) return;
    const name = bone.name.slice(4);
    const parent = bone.parent.getWorldQuaternion(new Quaternion());
    const direction = pose[name];
    if (name === "hips") {
      const lean = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -HIPS_LEAN);
      bone.quaternion.copy(parent.clone().invert().multiply(lean.multiply(bone.getWorldQuaternion(new Quaternion()))));
      hips = bone.parent.worldToLocal(HIPS_PLACE.clone());
      bone.position.copy(hips);
    } else if (direction) {
      const world = bone.getWorldQuaternion(new Quaternion());
      const turn = new Quaternion().setFromUnitVectors(UP.clone().applyQuaternion(world), new Vector3(...direction).normalize());
      bone.quaternion.copy(parent.invert().multiply(turn.multiply(world)));
    }
    bone.updateMatrixWorld(true);
    rotations.set(bone.name, bone.quaternion.clone());
  });
  return { rotations, hips };
}

/** Holds each pose at its time in seconds. */
function clip(name: string, rest: Object3D, keys: [time: number, pose: Pose][]): AnimationClip {
  const times = keys.map(([time]) => time);
  const poses = keys.map(([, pose]) => solve(rest, pose));
  const rotations = [...poses[0].rotations.keys()].map(
    (bone) => new QuaternionKeyframeTrack(`${bone}.quaternion`, times, poses.flatMap((pose) => pose.rotations.get(bone)!.toArray())),
  );
  const place = new VectorKeyframeTrack("DEF-hips.position", times, poses.flatMap((pose) => pose.hips.toArray()));
  return new AnimationClip(name, -1, [...rotations, place]);
}

/** Made from the figure in its rest pose */
export function downedClips(rest: Object3D): AnimationClip[] {
  return [
    clip("Downed_Loop", rest, [[0, PROPPED], [1.3, BREATH_IN], [2.6, PROPPED]]),
    clip("Downed_Throw", rest, [[0, PROPPED], [0.4, AIM], [0.62, THROWN], [1, PROPPED]]),
  ];
}
