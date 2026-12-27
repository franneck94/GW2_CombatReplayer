import { readFileSync } from "node:fs";
import { AnimationMixer, Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { downedClips } from "../src/scene/figure/downed.ts";

interface Node {
  name: string;
  children?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
}

/** Only the bones of the mannequin, named as the loader of three.js names them */
function skeleton(): Object3D {
  const file = readFileSync(new URL("../public/models/mannequin.glb", import.meta.url));
  const gltf = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as { nodes: Node[]; scenes: { nodes: number[] }[] };
  const build = (index: number): Object3D => {
    const { name, children = [], translation, rotation } = gltf.nodes[index];
    const object = new Object3D();
    object.name = name.replaceAll(".", "");
    if (translation) object.position.fromArray(translation);
    if (rotation) object.quaternion.fromArray(rotation);
    for (const child of children) object.add(build(child));
    return object;
  };
  return new Object3D().add(...gltf.scenes[0].nodes.map(build));
}

/** Where the joints are at a time of an animation */
function joints(name: string, time: number): (bone: string) => Vector3 {
  const scene = skeleton();
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(downedClips(scene.clone()).find((clip) => clip.name === name)!).play();
  mixer.update(time);
  scene.updateMatrixWorld(true);
  return (bone) => scene.getObjectByName(`DEF-${bone}`)!.getWorldPosition(new Vector3());
}

describe("somebody downed", () => {
  it("lies on the ground, propped up on one arm", () => {
    const at = joints("Downed_Loop", 0);
    for (const bone of ["handL", "footL", "footR"]) expect(at(bone).y, bone).toBeGreaterThan(-0.02);
    for (const bone of ["handL", "footL", "footR", "hips"]) expect(at(bone).y, bone).toBeLessThan(0.2);
    expect(at("head").y).toBeGreaterThan(0.5);
    expect(at("head").y).toBeLessThan(1);
    expect(at("head").z).toBeLessThan(at("hips").z);
  });

  it("raises the free hand to throw", () => {
    expect(joints("Downed_Throw", 0.4)("handR").y).toBeGreaterThan(joints("Downed_Throw", 0)("handR").y + 0.5);
  });
});
