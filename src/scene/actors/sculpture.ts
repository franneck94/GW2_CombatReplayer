/* Bodies that are put together from parts. Each part turns around its own joint, and a motion moves it. */
import { Bone, Group, Skeleton, SkinnedMesh, type BufferGeometry, type MeshStandardMaterial } from "three";
import { join, joinMapped } from "../figure/geometry.ts";
import type { ActorPose } from "./body.ts";
import { add, Creature } from "./creature.ts";
import { createFlame, type Flame } from "./flames.ts";

/** What a motion depends on */
export interface Moment {
  /** In seconds */
  time: number;
  /** One more with each step */
  stride: number;
  /** From 0 to 1 and back while it uses a skill */
  strike: number;
  pose: ActorPose;
}

/** Turns or moves a part, starting from where it is attached */
export type Motion = (part: Group, moment: Moment) => void;

export interface Limb {
  /** Its joint, relative to that of the limb where it is attached */
  at?: [x: number, y: number, z: number];
  motion?: Motion;
  /** 1 without it */
  size?: number;
  /** The shapes of each material, relative to the joint */
  shapes: [surface: MeshStandardMaterial, ...geometries: BufferGeometry[]][];
  /** Smoke or fire that rises from it */
  flames?: Flame[];
  /** Attached to it, so that they move with it */
  limbs?: Limb[];
}

export interface Plan {
  /** In meters, at the scale 1 */
  height: number;
  /** Of the whole body */
  motion?: Motion;
  limbs: Limb[];
  /** One skin over all limbs that bends with them. Its corners have the numbers of their limbs as skinIndex: in the order of the plan, each one before those attached to it. */
  skin?: { surface: MeshStandardMaterial; shapes: BufferGeometry[] };
}

/** They look along +z, and their left side is at +x. */
export class Sculpture extends Creature {
  private readonly moves: [part: Group, motion: Motion][] = [];
  private readonly flames: ReturnType<typeof createFlame>[] = [];
  private readonly parts: Group[] = [];

  constructor({ height, motion, limbs, skin }: Plan, scale: number) {
    super(height * scale, scale);
    if (motion) this.moves.push([this.body, motion]);
    for (const limb of limbs) this.attach(this.body, limb);
    if (skin) this.cover(skin);
  }

  private attach(parent: Group, { at = [0, 0, 0], motion, size = 1, shapes, flames = [], limbs = [] }: Limb): void {
    const joint = new Group();
    joint.scale.setScalar(size);
    joint.position.set(...at);
    const part = new Group();
    parent.add(joint.add(part));
    this.parts.push(part);
    for (const [surface, ...geometries] of shapes) {
      add(part, (surface.map ? joinMapped : join)(...geometries), surface).castShadow = surface.opacity === 1;
      this.use(surface);
    }
    for (const plan of flames) {
      const flame = createFlame(plan, this.flames.length + 1);
      this.flames.push(flame);
      this.use(flame.material);
      part.add(flame.mesh);
    }
    if (motion) this.moves.push([part, motion]);
    for (const limb of limbs) this.attach(part, limb);
  }

  private cover({ surface, shapes }: NonNullable<Plan["skin"]>): void {
    const bones = this.parts.map((part) => {
      const bone = new Bone();
      part.add(bone);
      return bone;
    });
    this.root.updateMatrixWorld(true);
    const skeleton = new Skeleton(bones);
    for (const shape of shapes) {
      const mesh = new SkinnedMesh(shape, surface);
      mesh.castShadow = true;
      this.body.add(mesh);
      mesh.updateMatrixWorld(true);
      mesh.bind(skeleton);
    }
    this.use(surface);
  }

  protected animate(time: number, stride: number, pose: ActorPose): void {
    const strike = pose.action ? Math.sin(Math.min(1, pose.action.progress * 1.2) * Math.PI) : 0;
    const moment = { time, stride, strike, pose };
    for (const [part, motion] of this.moves) motion(part, moment);
    for (const flame of this.flames) flame.update(time);
  }
}

/** The same limb on both sides, 1 is the left and -1 the right one */
export const both = <T>(build: (side: 1 | -1) => T): [T, T] => [build(1), build(-1)];
/** Things around a circle, each with its number and its angle */
export const around = <T>(count: number, build: (angle: number, index: number) => T): T[] => Array.from({ length: count }, (_, index) => build((index / count) * Math.PI * 2, index));

/** A leg. Those with the phases 0 and 1 move against each other. */
export const stepping = (phase: number, reach = 0.5): Motion => (part, { stride }) => {
  part.rotation.x = Math.sin((stride + phase) * Math.PI) * reach;
};
/** A leg of a heavy body. It only swings while it walks, so that it stands as it was built when it stops. */
export const trudging = (phase: number, reach: number): Motion => (part, { stride, pose }) => {
  part.rotation.x = Math.sin((stride * 0.6 + phase) * Math.PI) * reach * Math.min(1, pose.speed / 1.5);
};
/** Leans forward with a skill. It sets the angle, as none of the other motions of a torso does that. */
export const lunging = (reach: number): Motion => (part, { strike }) => void (part.rotation.x = strike * reach);
/** The leg of a spider, which lifts off the ground and reaches to the front */
export const crawling = (phase: number, side: 1 | -1): Motion => (part, { time, stride, strike }) => {
  const angle = stride * Math.PI * 1.6 + phase;
  part.rotation.y = side * Math.sin(angle) * 0.24;
  part.rotation.z = side * (Math.max(0, Math.cos(angle)) * 0.16 + strike * 0.12 + Math.sin(time * 1.6 + phase) * 0.012);
};
/** An arm that swings with the steps and strikes from above */
export const striking = (side: 1 | -1, reach = 1.6): Motion => (part, { time, stride, strike }) => {
  part.rotation.x = Math.sin((stride + (side > 0 ? 1 : 0)) * Math.PI) * 0.35 - strike * reach * (side > 0 ? 1 : 0.75);
  part.rotation.z = side * Math.sin(time * 1.3 + side) * 0.035;
};
/** Hangs in the air and slowly moves up and down */
export const floating = (phase: number, height = 0.04): Motion => (part, { time }) => {
  part.position.y = Math.sin(time * 1.5 + phase * 2.4) * height;
  part.rotation.z = Math.sin(time * 0.9 + phase * 1.7) * height * 0.8;
};
/** Turns to one side and back all the time, like a tail or a tentacle */
export const waving = (axis: "x" | "y" | "z", reach: number, speed = 1.2, phase = 0): Motion => (part, { time }) => {
  part.rotation[axis] = Math.sin(time * speed + phase) * reach;
};
export const turning = (speed: number): Motion => (part, { time }) => {
  part.rotation.y = time * speed;
};
/** A head that looks around and comes forward with a strike */
export const nodding = (reach = 0.4): Motion => (part, { time, strike }) => {
  part.rotation.x = Math.sin(time * 1.1) * 0.05 + strike * reach;
  part.rotation.y = Math.sin(time * 0.6) * 0.12;
};
/** Several motions of one part, each for something else */
export const all = (...motions: Motion[]): Motion => (part, moment) => motions.forEach((motion) => motion(part, moment));
