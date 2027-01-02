/* Bodies with joints that move as they do in the game, and whose skin bends with them. */
import { Bone as Joiner, BufferAttribute, Group, Quaternion, Skeleton, SkinnedMesh, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { joinMapped } from "../../figure/geometry.ts";
import { once } from "../../figure/painting.ts";
import type { ActorPose } from "../body.ts";
import { Creature } from "../creature.ts";
import type { Point } from "./bones.ts";
import { poseAt, type Key } from "./moves.ts";

/** Where a part turns, and the part that it hangs on. The place is that in the whole body, in meters. */
export interface Joint<Bone extends string> { on?: Bone; at: Point }
/** The numbers of a pose turn a bone around its joint, as an axis with the length of the angle. Three more move it. */
export type Clip<Bone extends string> = { length: number } & { [bone in Bone]?: Key[] };
/** A shape in the whole body. With several bones in a row it bends from one to the next. */
export type Piece<Bone extends string, Surface extends string> = [bones: Bone[], surface: Surface, shape: BufferGeometry];

export interface PuppetPlan<Bone extends string, Surface extends string> {
  height: number;
  joints: Record<Bone, Joint<Bone>>;
  clips: Record<string, Clip<Bone>>;
  surfaces: Record<Surface, () => MeshStandardMaterial>;
  pieces(): Piece<Bone, Surface>[];
  /** The movement of each skill or state, and how fast it is played. One that repeats stops where it walks. */
  acts: Record<string, [clip: string, rate: number, isLoop?: boolean]>;
  /** How it goes: from which speed on, and the meters of one round of the movement. The fastest comes last. */
  gaits: [from: number, clip: string, meters: number][];
}

/** In meters: how far a skin is bent around a joint */
const SOFT = 0.9;
const STILL = [0, 0, 0];

/** How much each bone moves each corner. From one bone to the next it changes at the joint between them. */
function weigh<Bone extends string>(shape: BufferGeometry, bones: Bone[], joints: Record<Bone, Joint<Bone>>, numbers: Map<Bone, number>): void {
  const { position } = shape.attributes;
  const [indices, weights] = [new Uint16Array(position.count * 4), new Float32Array(position.count * 4)];
  const bends = bones.slice(1).map((bone, index) => {
    const before = bones[index];
    const [from, to] = [before, bone].map((name) => new Vector3(...joints[name].at));
    const pivot = joints[bone].on === before ? to : joints[before].on === bone ? from : from.clone().lerp(to, 0.5);
    return { pivot, along: to.clone().sub(from).normalize() };
  });
  const corner = new Vector3();
  for (let index = 0; index < position.count; index++) {
    const shares: [number: number, share: number][] = [[numbers.get(bones[0])!, 1]];
    bends.forEach(({ pivot, along }, bend) => {
      const part = Math.min(1, Math.max(0, corner.fromBufferAttribute(position, index).sub(pivot).dot(along) / SOFT + 0.5));
      for (const share of shares) share[1] *= 1 - part;
      shares.push([numbers.get(bones[bend + 1])!, part]);
    });
    shares.sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([number, share], place) => { indices[index * 4 + place] = number; weights[index * 4 + place] = share; });
  }
  shape.setAttribute("skinIndex", new BufferAttribute(indices, 4)).setAttribute("skinWeight", new BufferAttribute(weights, 4));
}

class Puppet<Bone extends string> extends Creature {
  private readonly bones: { name: Bone; joiner: Joiner; rest: Vector3; from: { place: Vector3; turn: Quaternion } }[] = [];
  private readonly plan: PuppetPlan<Bone, string>;
  private readonly isLying: boolean;
  /** What it did, and when it began with that */
  private doing = "";
  private done = 0;
  private changed = -Infinity;
  /** The seconds since it died */
  private dead?: number;
  private isPaused = false;

  constructor(plan: PuppetPlan<Bone, string>, skins: [surface: string, skin: BufferGeometry][], scale: number, isLying: boolean) {
    super(plan.height * scale, scale);
    [this.plan, this.isLying] = [plan, isLying];
    const joiners = new Map<Bone, Joiner>();
    for (const [key, { on, at }] of Object.entries<Joint<Bone>>(plan.joints)) {
      const [name, joiner] = [key as Bone, new Joiner()];
      const rest = new Vector3(...at).sub(new Vector3(...(on ? plan.joints[on].at : [0, 0, 0])));
      joiner.position.copy(rest);
      ((on && joiners.get(on)) ?? this.body).add(joiner);
      joiners.set(name, joiner);
      this.bones.push({ name, joiner, rest, from: { place: rest.clone(), turn: new Quaternion() } });
    }
    /* the skins are bound to the joints at the scale 1 */
    const unscaled = new Group();
    unscaled.add(this.body);
    unscaled.updateMatrixWorld(true);
    const skeleton = new Skeleton([...joiners.values()]);
    for (const [name, skin] of skins) {
      const surface = plan.surfaces[name]();
      const mesh = new SkinnedMesh(skin, surface);
      mesh.castShadow = true;
      /* it moves far away from where it is built */
      mesh.frustumCulled = false;
      this.body.add(mesh);
      mesh.bind(skeleton, mesh.matrixWorld);
      this.use(surface);
    }
    this.root.add(this.body);
  }

  /** It has its own way to die, if there is a clip for it. */
  override update(pose: ActorPose, elapsed: number): void {
    const isDead = pose.life === "dead" && this.plan.clips.death !== undefined;
    this.dead = this.isLying ? Infinity : isDead ? pose.lifeTime : undefined;
    this.isPaused = elapsed === 0;
    this.body.visible = pose.state?.name !== "underground";
    super.update(isDead ? { ...pose, life: "alive" } : pose, elapsed);
  }

  /** What it does now and the time in it */
  private clipOf(time: number, stride: number, { action, speed, state }: ActorPose): [name: string, since: number, isLoop: boolean] {
    const { clips, acts, gaits } = this.plan;
    if (this.dead !== undefined) return ["death", this.dead, false];
    const gait = gaits.findLast(([from]) => speed >= from);
    const inState = acts[state?.name ?? ""];
    const act = inState ?? acts[action?.skill ?? 0];
    if (act && !(act[2] && gait)) {
      const since = ((inState ? state : action)?.since ?? 0) * act[1];
      return [act[0], act[2] ? since % clips[act[0]].length : since, act[2] ?? false];
    }
    /* a stride is 0.9 m */
    return gait ? [gait[1], (((stride * 0.9) / gait[2]) % 1) * clips[gait[1]].length, true] : ["idle", time % clips.idle.length, true];
  }

  protected animate(time: number, stride: number, pose: ActorPose): void {
    const [clip, since, isLoop] = this.clipOf(time, stride, pose);
    /* where a movement begins it goes on from the pose that it has */
    if (clip !== this.doing || (!isLoop && since < this.done)) {
      /* nothing goes on while it is paused, so after a jump in the time it is in the new pose at once */
      this.changed = this.doing && !this.isPaused ? time : -Infinity;
      for (const { joiner, from } of this.bones) { from.place.copy(joiner.position); from.turn.copy(joiner.quaternion); }
    }
    [this.doing, this.done] = [clip, since];
    const before = Math.exp((this.changed - time) * 7);
    const axis = new Vector3();
    const moves = this.plan.clips[clip];
    for (const { name, joiner, rest, from } of this.bones) {
      const keys = moves[name];
      const [turnX, turnY, turnZ, x = 0, y = 0, z = 0] = keys ? poseAt(keys, since) : STILL;
      const angle = axis.set(turnX, turnY, turnZ).length();
      joiner.position.set(rest.x + x, rest.y + y, rest.z + z).lerp(from.place, before);
      joiner.quaternion.setFromAxisAngle(axis.divideScalar(angle || 1), angle).slerp(from.turn, before);
    }
  }
}

/** Everything of a surface as one shape, as a body has many small parts */
function skinsOf<Bone extends string>({ joints, pieces }: PuppetPlan<Bone, string>): [surface: string, skin: BufferGeometry][] {
  const numbers = new Map(Object.keys(joints).map((name, index) => [name as Bone, index]));
  /* those with the same bones first, so that the light on shapes that touch each other is the same as on one */
  const groups = new Map<string, { bones: Bone[]; surface: string; shapes: BufferGeometry[] }>();
  for (const [bones, surface, shape] of pieces()) {
    const key = [surface, ...bones].join();
    const group = groups.get(key);
    if (group) group.shapes.push(shape);
    else groups.set(key, { bones, surface, shapes: [shape] });
  }
  const skins = new Map<string, BufferGeometry[]>();
  for (const { bones, surface, shapes } of groups.values()) {
    const shape = joinMapped(...shapes);
    weigh(shape, bones, joints, numbers);
    skins.set(surface, [...(skins.get(surface) ?? []), shape]);
  }
  return [...skins].map(([surface, shapes]) => [surface, mergeGeometries(shapes)]);
}

/** Builds bodies of a kind, which share their shapes. One that is lying is down on the ground all the time. */
export function puppets<Bone extends string, Surface extends string>(plan: PuppetPlan<Bone, Surface>, isLying = false): (scale: number) => Creature {
  const skins = once(() => skinsOf(plan));
  return (scale) => new Puppet(plan, skins(), scale, isLying);
}
