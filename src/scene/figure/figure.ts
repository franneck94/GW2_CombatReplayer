import {
  BufferAttribute, Color, DoubleSide,
  AnimationMixer, Group, LoopOnce, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, Skeleton, SkinnedMesh, Vector3,
  type AnimationAction, type AnimationClip, type Bone, type BufferGeometry, type Material,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";
import type { Hands } from "../actors/look.ts";
import { setSeeThrough } from "../fade.ts";
import { BONES, type Skin } from "./anatomy.ts";
import type { Finish, Part } from "./armor.ts";
import { downedClips } from "./downed.ts";
import { Armory, BLADE_TURN, holdOf, TWO_HANDED, type Hold } from "./weapons.ts";

const UPPER_BODY = /^DEF-(?:spine00[123]|neck|head|shoulder|upper_arm|forearm|hand|f_|thumb)/;
/** The action of the upper body has to win against the one of the whole body. */
const UPPER_WEIGHT = 25;
export const BLEND_SPEED = 9;
const JOG_SPEED = 5.2;
const SPRINT_SPEED = 7.6;
const WALK_SPEED = 1.6;

export type BodyAnimation = "Idle_Loop" | "Walk_Loop" | "Jog_Fwd_Loop" | "Sprint_Loop" | "Crouch_Idle_Loop" | "Crouch_Fwd_Loop" | "Roll" | "Death01" | "Fixing_Kneeling" | "Jump_Loop" | "Swim_Idle_Loop" | "Sitting_Idle_Loop" | "Downed_Loop" | "Downed_Throw";
export type UpperAnimation = "Sword_Attack" | "Sword_Idle" | "Spell_Simple_Enter" | "Spell_Simple_Shoot" | "Spell_Simple_Idle_Loop" | "Pistol_Idle_Loop" | "Pistol_Shoot" | "Punch_Cross" | "Punch_Jab" | "Interact" | "Hit_Chest";

export interface FigurePose {
  body: BodyAnimation;
  /** 0 to 1 for something that happens once, otherwise it repeats */
  bodyProgress?: number;
  upper?: UpperAnimation;
  upperProgress?: number;
  /** In meters per second */
  speed: number;
  /** Where it moves to, relative to where it looks, in radians */
  moveAngle: number;
}

export interface FigureStyle {
  body: number;
  joints: number;
  outfit: Part[];
  materials: Record<Finish, Material>;
  /** Makes some bones and everything on them larger or smaller. */
  proportions?: Record<string, number>;
  /** In meters, see Costume */
  slim?: number;
  /** See Costume */
  upright?: number;
  narrow?: number;
  without?: RegExp;
  openHands?: number;
  dyes?: [bones: RegExp, color: number][];
  /** See Costume. With them the mannequin itself is not visible. */
  skins?: Skin[];
}

/**
 * What all figures of a replay share: the mannequin, its animations, clothes, and weapons.
 * They belong to one replay, as they would keep the memory of its scene in use after it is closed.
 */
export class FigureModel {
  readonly armory = new Armory();
  private readonly outfits = new Map<Part, BufferGeometry>();
  private readonly slimmed = new Map<string, BufferGeometry>();
  private readonly skins = new Map<Skin, BufferGeometry>();

  private constructor(
    readonly scene: Group,
    readonly clips: Map<string, AnimationClip>,
    readonly upperClips: Map<string, AnimationClip>,
    /** From the space of the figure into that of its bones, in the rest pose */
    readonly boneSpaces: Map<string, Matrix4>,
  ) {}

  static async load(url: string): Promise<FigureModel> {
    const { scene, animations } = await new GLTFLoader().loadAsync(url);
    scene.updateMatrixWorld(true);
    const boneSpaces = new Map<string, Matrix4>();
    scene.traverse((object) => {
      if (object.name.startsWith("DEF-")) boneSpaces.set(object.name.slice(4), object.matrixWorld.clone().invert());
    });
    /* so that the bones can have another size for some figures */
    for (const clip of animations) clip.tracks = clip.tracks.filter((track) => !track.name.endsWith(".scale"));
    const clips = new Map([...animations, ...downedClips(scene)].map((clip) => [clip.name, clip]));
    const upperClips = new Map(
      animations.map((clip) => {
        const upper = clip.clone();
        upper.tracks = upper.tracks.filter((track) => UPPER_BODY.test(track.name) && track.name.endsWith("quaternion"));
        return [clip.name, upper];
      }),
    );
    return new FigureModel(scene, clips, upperClips, boneSpaces);
  }

  /** The body of the mannequin, thinner. Kept, as several figures can be as thin as each other. */
  slimmedBody(mesh: SkinnedMesh, amount: number): BufferGeometry {
    const key = `${mesh.geometry.uuid} ${amount}`;
    let geometry = this.slimmed.get(key);
    if (!geometry) this.slimmed.set(key, (geometry = slimmed(mesh, amount)));
    return geometry;
  }

  /** In the space of the figure in its rest pose */
  geometryOfSkin(skin: Skin): BufferGeometry {
    let geometry = this.skins.get(skin);
    if (!geometry) this.skins.set(skin, (geometry = skin.build()));
    return geometry;
  }

  /** In the space of its bone */
  geometryOf(part: Part): BufferGeometry {
    let geometry = this.outfits.get(part);
    if (!geometry) this.outfits.set(part, (geometry = part.build().applyMatrix4(this.boneSpaces.get(part.bone)!)));
    return geometry;
  }
}

/** The bones of the parts that get thinner. Hands, feet and the head keep their size. */
const THINNING = /spine|hips|chest|breast|shoulder|upper_arm|forearm|thigh|shin/;

/** Moves the surface to the inside, as far as a vertex belongs to the bones that get thinner */
function slimmed(mesh: SkinnedMesh, amount: number): BufferGeometry {
  const geometry = mesh.geometry.clone();
  const { position, normal, skinIndex, skinWeight } = geometry.attributes;
  const places = Array.from({ length: position.count }, (_, index) => [position.getX(index), position.getY(index), position.getZ(index)].map((value) => Math.round(value * 1e4)).join());
  /* one direction for all vertices at a place, as the surface would tear apart at its edges */
  const directions = new Map<string, Vector3>();
  places.forEach((place, index) => {
    const sum = directions.get(place) ?? new Vector3();
    directions.set(place, sum.add(new Vector3().fromBufferAttribute(normal, index)));
  });
  /* the units of the mesh may not be meters */
  const unit = 1 / mesh.getWorldScale(new Vector3()).x;
  places.forEach((place, index) => {
    let weight = 0;
    for (let slot = 0; slot < 4; slot++) if (THINNING.test(mesh.skeleton.bones[skinIndex.getComponent(index, slot)].name)) weight += skinWeight.getComponent(index, slot);
    const moved = new Vector3().fromBufferAttribute(position, index).addScaledVector(directions.get(place)!.clone().normalize(), -amount * unit * weight);
    position.setXYZ(index, moved.x, moved.y, moved.z);
  });
  return geometry;
}

/** Paints the body by its bones. A vertex has the color of the bone that moves it most. */
function dyed(mesh: SkinnedMesh, dyes: [bones: RegExp, color: number][], skin: Color): BufferGeometry {
  const geometry = mesh.geometry.clone();
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const ofBones = mesh.skeleton.bones.map(({ name }) => {
    const dye = dyes.find(([bones]) => bones.test(name));
    return dye ? new Color(dye[1]) : skin.clone();
  });
  const colors = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index++) {
    const strongest = [0, 1, 2, 3].reduce((best, slot) => (skinWeight.getComponent(index, slot) > skinWeight.getComponent(index, best) ? slot : best), 0);
    ofBones[skinIndex.getComponent(index, strongest)].toArray(colors, index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

/** The body without the faces that belong to some bones */
function stripped(mesh: SkinnedMesh, bones: RegExp): BufferGeometry {
  const geometry = mesh.geometry.clone();
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const isGone = Array.from({ length: position.count }, (_, index) => {
    let weight = 0;
    for (let slot = 0; slot < 4; slot++) if (bones.test(mesh.skeleton.bones[skinIndex.getComponent(index, slot)].name)) weight += skinWeight.getComponent(index, slot);
    return weight > 0.5;
  });
  const corners = geometry.index ? Array.from(geometry.index.array) : Array.from({ length: position.count }, (_, index) => index);
  const kept: number[] = [];
  for (let index = 0; index < corners.length; index += 3) {
    const face = corners.slice(index, index + 3);
    if (!face.every((corner) => isGone[corner])) kept.push(...face);
  }
  geometry.setIndex(kept);
  return geometry;
}

/*
 * How the scythe of Dhuum is held, in the space of the figure: across the body, with its head up at the right side and the blade hanging down.
 * The upper hand is given from the chest, and the lower one from the upper one along the pole.
 */
const ALONG = new Vector3(-0.848, 0.53, 0);
const BLADE = new Vector3(-0.53, -0.848, 0);
const POLE_TURN = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(BLADE, ALONG, BLADE.clone().cross(ALONG))).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -BLADE_TURN));
const UPPER_GRIP = new Vector3(-0.49, 0.13, 0.5);
const LOWER_GRIP = new Vector3(0, -0.47, 0);
/** The flamethrower is held at the right hip, where the wall of flames starts: its grip from the chest, and its front handle from there. */
const UP = new Vector3(0, 1, 0);
const HIP_GRIP = new Vector3(-0.17, -0.3, 0.17);
const FRONT_GRIP = new Vector3(0, 0, 0.24);

/** The axes of a weapon in the rest pose, where the arms point to the sides and the thumbs to the front */
function weaponMatrix(hold: Hold, isRight: boolean): Matrix4 {
  const side = isRight ? -1 : 1;
  const matrix = new Matrix4();
  const out = new Vector3(side, 0, 0);
  const front = new Vector3(0, 0, 1);
  const up = new Vector3(0, 1, 0);
  switch (hold) {
    case "grip":
      matrix.makeBasis(new Vector3(1, 0, 0), front, up.clone().negate());
      return matrix.setPosition(side * 0.81, 1.435, 0.005);
    case "aim":
    case "bow":
      matrix.makeBasis(front.clone().cross(out), front, out);
      return matrix.setPosition(side * 0.81, 1.435, 0.02);
    case "forearm":
      matrix.makeBasis(front.clone().cross(up), front, up);
      return matrix.setPosition(side * 0.62, 1.53, 0);
    case "float":
      return matrix.setPosition(side * 0.93, 1.5, 0.05);
  }
}

export class Figure {
  readonly root = new Group();
  private readonly model: Object3D;
  private readonly bones = new Map<string, Object3D>();
  private readonly mixer: AnimationMixer;
  private readonly bodyActions = new Map<string, AnimationAction>();
  private readonly upperActions = new Map<string, AnimationAction>();
  private readonly bodyMaterials: MeshStandardMaterial[] = [];
  /** For the parts with a color of their own */
  private readonly tints = new Map<string, MeshStandardMaterial>();
  private weapons: Object3D[] = [];
  /** The names of both weapons */
  private held = "";
  /** The main weapon while it stands beside somebody who sits */
  private resting?: Object3D;
  private legTurn = 0;
  /** From 0 to 1, how much both hands are on a long pole or a flamethrower */
  private grip = 0;
  /** From 0 to 1, how much the arms are where a move wants them, and where that was the last time */
  private raised = 0;
  private hands?: Hands;
  /** The bones of the legs in the rest pose, for those who keep their legs together */
  private readonly straight = new Map<Object3D, Quaternion>();
  /** The same for the fingers of open hands */
  private readonly fingers = new Map<Object3D, Quaternion>();
  /** How high the joints of the feet are in the rest pose */
  private ankles = 0;
  /** The bones that the legs were turned with, as the animation had left them */
  private readonly unturned = new Map<Object3D, Quaternion>();

  constructor(
    private readonly source: FigureModel,
    private readonly style: FigureStyle,
  ) {
    this.model = cloneSkeleton(source.scene);
    this.root.add(this.model);
    this.mixer = new AnimationMixer(this.model);
    this.model.traverse((object) => {
      if (object.name.startsWith("DEF-")) this.bones.set(object.name.slice(4), object);
      if (object instanceof SkinnedMesh) this.dress(object);
    });
    if (style.skins) this.putOn(style.skins);
    if (style.upright) for (const [name, bone] of this.bones) if (/^(?:thigh|shin|foot)/.test(name)) this.straight.set(bone, bone.quaternion.clone());
    if (style.upright) this.ankles = this.lowestAnkle();
    if (style.openHands) for (const [name, bone] of this.bones) if (/^(?:f_|thumb)/.test(name)) this.fingers.set(bone, bone.quaternion.clone());
    if (style.narrow) this.model.scale.set(style.narrow, 1, style.narrow);
    for (const part of style.outfit) this.addPart(part);
    for (const [bone, size] of Object.entries(style.proportions ?? {})) this.bones.get(bone)?.scale.setScalar(size);
  }

  private dress(mesh: SkinnedMesh): void {
    const isJoints = (mesh.material as Material).name === "M_Joints";
    const material = new MeshStandardMaterial({ color: isJoints ? this.style.joints : this.style.body, roughness: 0.7, metalness: 0.1 });
    mesh.material = material;
    if (this.style.slim) mesh.geometry = this.source.slimmedBody(mesh, this.style.slim);
    if (this.style.without) mesh.geometry = stripped(mesh, this.style.without);
    if (this.style.dyes) {
      mesh.geometry = dyed(mesh, this.style.dyes, material.color);
      material.color.set(0xffffff);
      material.vertexColors = true;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    /* the bounds of the rest pose do not fit when it is lying */
    mesh.frustumCulled = false;
    this.bodyMaterials.push(material);
  }

  /** A body and clothes of its own that bend with all bones, instead of the mannequin */
  private putOn(skins: Skin[]): void {
    const mannequin: SkinnedMesh[] = [];
    this.model.traverse((object) => void (object instanceof SkinnedMesh && mannequin.push(object)));
    for (const mesh of mannequin) mesh.removeFromParent();
    this.bodyMaterials.length = 0;
    const skeleton = new Skeleton(BONES.map((name) => this.bones.get(name) as Bone), BONES.map((name) => this.source.boneSpaces.get(name)!));
    for (const skin of skins) {
      const material = skin.material();
      const mesh = new SkinnedMesh(this.source.geometryOfSkin(skin), material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.model.add(mesh);
      mesh.bind(skeleton, new Matrix4());
      this.bodyMaterials.push(material);
    }
  }

  private addPart(part: Part): void {
    const mesh = new Mesh(this.source.geometryOf(part), part.tint === undefined ? this.style.materials[part.finish] : this.tinted(part.tint, part.shine, part.picture));
    mesh.castShadow = part.finish !== "glow";
    this.bones.get(part.bone)?.add(mesh);
  }

  private tinted(color: number, shine = 0, picture?: Part["picture"]): MeshStandardMaterial {
    const map = picture?.map();
    const key = `${color} ${shine} ${map?.uuid}`;
    let material = this.tints.get(key);
    if (!material) this.tints.set(key, (material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: shine, map: map ?? null, roughness: picture?.roughness ?? 0.6, side: DoubleSide, forceSinglePass: true })));
    return material;
  }

  /** Attaches something to a bone, given in the rest pose of the figure. */
  attach(bone: string, object: Object3D, matrix: Matrix4): void {
    const local = this.source.boneSpaces.get(bone)!.clone().multiply(matrix);
    local.decompose(object.position, object.quaternion, object.scale);
    this.bones.get(bone)?.add(object);
  }

  /** Something on the back that moves and bends with the whole body */
  wear(object: Object3D): void {
    this.model.add(object);
  }

  /** Moves the body up within its root, bends it to the front and turns it. */
  lift(height: number, lean: number, turn = 0): void {
    this.model.position.y = height;
    this.model.rotation.set(lean, turn, 0, "YXZ");
  }

  /** How much it has to be lifted after it bends by this, so that its lowest foot stays where it stands */
  plant(lean: number): number {
    if (Math.abs(lean) < 0.001) return 0;
    this.model.updateWorldMatrix(true, true);
    const feet = [...this.bones].filter(([name]) => /^(?:foot|toe)/.test(name)).map(([, bone]) => this.model.worldToLocal(bone.getWorldPosition(new Vector3())).multiply(this.model.scale));
    return Math.min(...feet.map(({ y }) => y)) - Math.min(...feet.map(({ y, z }) => y * Math.cos(lean) - z * Math.sin(lean)));
  }

  bone(name: string): Object3D | undefined {
    return this.bones.get(name);
  }

  hold(mainHand: string, offHand: string): void {
    const key = `${mainHand}+${offHand}`;
    if (key === this.held) return;
    this.held = key;
    for (const weapon of this.weapons) weapon.removeFromParent();
    this.weapons = [];
    if (mainHand) this.holdWeapon(mainHand, holdOf(mainHand) !== "bow");
    if (offHand && !TWO_HANDED.has(mainHand)) this.holdWeapon(offHand, false);
  }

  /** While sitting, the main weapon stands upright beside the seat, with its blade to the front, instead of being in the hand. */
  rest(isResting: boolean): void {
    if (isResting === (this.resting !== undefined)) return;
    const [main] = this.weapons;
    if (!main) return;
    if (isResting) {
      this.resting = main.clone();
      this.resting.position.set(-0.5, 0.98, 0.15);
      this.resting.rotation.set(0, -Math.PI / 2, 0);
      /* the scythe of Dhuum is longer, and its blade shows to the side */
      if (this.held.startsWith("Soulscythe")) {
        this.resting.position.y = 0.86;
        this.resting.rotation.y = Math.PI - BLADE_TURN;
      }
      this.resting.scale.setScalar(1);
      this.model.add(this.resting);
    } else {
      this.resting!.removeFromParent();
      this.resting = undefined;
    }
    for (const weapon of this.weapons) weapon.visible = !isResting;
  }

  private holdWeapon(weapon: string, isRight: boolean): void {
    const model = this.source.armory.build(weapon, this.style.materials.glow);
    const hold = holdOf(weapon);
    this.attach(`${hold === "forearm" ? "forearm" : "hand"}${isRight ? "R" : "L"}`, model, weaponMatrix(hold, isRight));
    this.weapons.push(model);
  }

  private action(clips: Map<string, AnimationClip>, actions: Map<string, AnimationAction>, name: string): AnimationAction {
    let action = actions.get(name);
    if (!action) {
      action = this.mixer.clipAction(clips.get(name)!);
      action.enabled = true;
      action.setEffectiveWeight(0);
      action.play();
      actions.set(name, action);
    }
    return action;
  }

  /** The time is in seconds. It is 0 while the replay is paused and after a jump in time, then the pose is taken at once. */
  update(pose: FigurePose, elapsed: number): void {
    const blend = elapsed > 0 ? Math.min(1, elapsed * BLEND_SPEED) : 1;
    /* the mixer only writes bones whose animation changed, so without this the turns of each frame would add up */
    for (const [bone, rotation] of this.unturned) bone.quaternion.copy(rotation);
    this.unturned.clear();
    this.blend(this.source.clips, this.bodyActions, pose.body, pose.bodyProgress, 1, blend, this.playbackSpeed(pose));
    this.blend(this.source.upperClips, this.upperActions, pose.upper, pose.upperProgress, UPPER_WEIGHT, blend, 1);
    this.mixer.update(elapsed);
    this.straighten(pose);
    for (const [bone, rest] of this.fingers) {
      this.unturned.set(bone, bone.quaternion.clone());
      bone.quaternion.slerp(rest, this.style.openHands!);
    }
    this.turnLegs(pose, blend);
    this.gripPole(pose, blend);
  }

  /** Takes the hands to places that no animation has, and back once there are none. To be called after `update`. */
  gesture(hands: Hands | undefined, weight: number, elapsed: number): void {
    this.hands = hands ?? this.hands;
    this.raised += ((hands ? weight : 0) - this.raised) * (elapsed > 0 ? Math.min(1, elapsed * BLEND_SPEED) : 1);
    if (this.raised < 0.01 || !this.hands) return;
    this.model.updateMatrixWorld(true);
    const model = this.model.getWorldQuaternion(new Quaternion());
    for (const [index, side] of (["R", "L"] as const).entries()) {
      const [shoulder, elbow, wrist] = ["upper_arm", "forearm", "hand"].map((name) => this.bones.get(name + side)!.getWorldPosition(new Vector3()));
      const [out, up, front] = this.hands[index];
      const target = new Vector3(side === "L" ? out : -out, up, front).multiplyScalar(shoulder.distanceTo(elbow) + elbow.distanceTo(wrist)).applyQuaternion(model).add(shoulder);
      this.reach(side, wrist.lerp(target, this.raised));
    }
  }

  /** No animation has the hands apart on a pole or low at the hip, so the arms are bent to it and the fists are closed around it. */
  private gripPole({ upper }: FigurePose, blend: number): void {
    const isThrower = this.held.startsWith("Flamethrower");
    const isGripping = (isThrower || this.held.startsWith("Soulscythe")) && !this.resting && upper === "Pistol_Idle_Loop";
    this.grip += ((isGripping ? 1 : 0) - this.grip) * blend;
    const [pole] = this.weapons;
    if (this.grip < 0.01 || !pole) return;
    this.model.updateMatrixWorld(true);
    const model = this.model.getWorldQuaternion(new Quaternion());
    const size = this.model.getWorldScale(new Vector3());
    const chest = this.bones.get("spine003")!.getWorldPosition(new Vector3());
    /* the front handle of the flamethrower stands upright, and the weapon points to where the figure looks */
    const along = (isThrower ? UP : ALONG).clone().applyQuaternion(model);
    const turn = isThrower ? model.clone() : model.clone().multiply(POLE_TURN);
    this.grasp("R", chest.add((isThrower ? HIP_GRIP : UPPER_GRIP).clone().multiply(size).applyQuaternion(model)), turn, pole);
    /* the left hand lies on the pole like the right one, with its fingers away from the shoulder */
    const lower = pole.localToWorld((isThrower ? FRONT_GRIP : LOWER_GRIP).clone());
    const out = lower.clone().sub(this.bones.get("upper_armL")!.getWorldPosition(new Vector3()));
    out.addScaledVector(along, -out.dot(along)).normalize();
    const palm = new Object3D();
    this.source.boneSpaces.get("handL")!.clone().multiply(weaponMatrix("grip", false)).decompose(palm.position, palm.quaternion, palm.scale);
    this.grasp("L", lower, new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(out, along, out.clone().cross(along))), palm);
    for (const { name, values } of this.source.upperClips.get("Idle_Loop")?.tracks ?? []) {
      const finger = /DEF-((?:f_|thumb)\w+)/.exec(name);
      const bone = finger && this.bones.get(finger[1]);
      if (!bone) continue;
      if (!this.unturned.has(bone)) this.unturned.set(bone, bone.quaternion.clone());
      bone.quaternion.slerp(new Quaternion().fromArray(values), this.grip);
    }
  }

  /** Brings what a hand holds to a place and a rotation of the world. `held` is where it is in the hand. */
  private grasp(side: "L" | "R", place: Vector3, rotation: Quaternion, held: Object3D): void {
    const hand = this.bones.get(`hand${side}`)!;
    const wanted = rotation.multiply(held.quaternion.clone().invert());
    const wrist = place.sub(held.position.clone().multiply(hand.getWorldScale(new Vector3())).applyQuaternion(wanted));
    const turned = hand.getWorldQuaternion(new Quaternion()).slerp(wanted, this.grip);
    this.reach(side, hand.getWorldPosition(new Vector3()).lerp(wrist, this.grip));
    this.turnTo(hand, turned);
  }

  /** Bends an arm until its wrist is at a place of the world, with the elbow low and outside */
  private reach(side: "L" | "R", target: Vector3): void {
    const [upper, lower, hand] = ["upper_arm", "forearm", "hand"].map((name) => this.bones.get(name + side)!);
    const place = (bone: Object3D) => bone.getWorldPosition(new Vector3());
    const [shoulder, elbow, wrist] = [upper, lower, hand].map(place);
    const [first, second] = [shoulder.distanceTo(elbow), elbow.distanceTo(wrist)];
    const along = target.clone().sub(shoulder);
    const distance = Math.min(along.length(), (first + second) * 0.995);
    along.normalize();
    /* what is too far away is reached for as far as the arm goes */
    const end = shoulder.clone().addScaledVector(along, distance);
    const hint = new Vector3(side === "L" ? 0.6 : -0.6, -1, -0.2).transformDirection(this.model.matrixWorld);
    hint.addScaledVector(along, -hint.dot(along)).normalize();
    const forward = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance);
    const bend = shoulder.clone().addScaledVector(along, forward).addScaledVector(hint, Math.sqrt(Math.max(0, first ** 2 - forward ** 2)));
    this.turnTo(upper, new Quaternion().setFromUnitVectors(elbow.sub(shoulder).normalize(), bend.clone().sub(shoulder).normalize()).multiply(upper.getWorldQuaternion(new Quaternion())));
    const from = place(hand).sub(place(lower)).normalize();
    this.turnTo(lower, new Quaternion().setFromUnitVectors(from, end.sub(place(lower)).normalize()).multiply(lower.getWorldQuaternion(new Quaternion())));
  }

  /** Gives a bone a rotation in the world until the next frame */
  private turnTo(bone: Object3D, rotation: Quaternion): void {
    if (!this.unturned.has(bone)) this.unturned.set(bone, bone.quaternion.clone());
    bone.quaternion.copy(bone.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(rotation));
    bone.updateWorldMatrix(false, true);
  }

  /** The steps should fit the speed, and go backward if it moves backward. */
  private playbackSpeed({ body, speed, moveAngle }: FigurePose): number {
    const natural = { Walk_Loop: WALK_SPEED, Jog_Fwd_Loop: JOG_SPEED, Sprint_Loop: SPRINT_SPEED, Crouch_Fwd_Loop: 1.2 }[body as string];
    if (!natural) return 1;
    return Math.min(1.7, Math.max(0.5, speed / natural)) * (Math.abs(moveAngle) > Math.PI * 0.6 ? -1 : 1);
  }

  private blend(clips: Map<string, AnimationClip>, actions: Map<string, AnimationAction>, name: string | undefined, progress: number | undefined, weight: number, blend: number, speed: number): void {
    if (name) this.action(clips, actions, name);
    for (const [key, action] of actions) {
      const target = key === name ? weight : 0;
      const current = action.getEffectiveWeight();
      /* without a change from before there is nothing to blend from */
      const next = blend >= 1 || actions.size === 1 ? target : current + (target - current) * blend;
      action.setEffectiveWeight(Math.abs(next) < 0.001 ? 0 : next);
      if (key !== name) continue;
      if (progress === undefined) {
        action.paused = false;
        action.setEffectiveTimeScale(speed);
      } else {
        action.loop = LoopOnce;
        action.clampWhenFinished = true;
        action.paused = true;
        action.time = Math.min(0.999, Math.max(0, progress)) * action.getClip().duration;
      }
    }
  }

  /** Brings the legs together while it stands or walks */
  private straighten({ body }: FigurePose): void {
    if (this.straight.size === 0 || (body !== "Idle_Loop" && body !== "Walk_Loop")) return;
    for (const [bone, rest] of this.straight) {
      this.unturned.set(bone, bone.quaternion.clone());
      bone.quaternion.slerp(rest, this.style.upright! * (body === "Idle_Loop" ? 1 : 0.4));
    }
    /* straight legs are longer, so the hips have to be higher */
    const hips = this.bones.get("hips");
    if (!hips?.parent) return;
    const missing = this.ankles - this.lowestAnkle();
    const [from, to] = [new Vector3(), new Vector3(0, missing, 0)].map((place) => hips.parent!.worldToLocal(this.model.localToWorld(place)));
    hips.position.add(to.sub(from));
  }

  private lowestAnkle(): number {
    this.model.updateWorldMatrix(true, true);
    return Math.min(...["footL", "footR"].map((name) => this.model.worldToLocal(this.bones.get(name)!.getWorldPosition(new Vector3())).y));
  }

  /** Runs to the side with the legs while the upper body keeps looking at the target. */
  private turnLegs({ moveAngle, speed, body }: FigurePose, blend: number): void {
    const isBackward = Math.abs(moveAngle) > Math.PI * 0.6;
    const angle = isBackward ? moveAngle - Math.sign(moveAngle) * Math.PI : moveAngle;
    const target = speed > 0.5 && body.endsWith("_Loop") ? Math.max(-1.1, Math.min(1.1, angle)) : 0;
    this.legTurn += (target - this.legTurn) * blend;
    if (Math.abs(this.legTurn) < 0.01) return;
    this.turnBone("hips", this.legTurn);
    this.turnBone("spine001", -this.legTurn);
  }

  /** Around the vertical axis of the figure */
  private turnBone(name: string, angle: number): void {
    const bone = this.bones.get(name);
    if (!bone?.parent) return;
    this.model.updateMatrixWorld(true);
    const parentRotation = bone.parent.getWorldQuaternion(new Quaternion());
    const rootRotation = this.root.getWorldQuaternion(new Quaternion());
    const axis = new Vector3(0, 1, 0).applyQuaternion(rootRotation).applyQuaternion(parentRotation.invert());
    this.unturned.set(bone, bone.quaternion.clone());
    bone.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis.normalize(), angle));
  }

  setOpacity(opacity: number): void {
    this.root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.visible = opacity > 0.02;
    });
    for (const material of this.surfaces) setSeeThrough(material, opacity);
  }

  /** Of the body and everything it wears, without what it holds */
  get surfaces(): Material[] {
    return [...this.bodyMaterials, ...this.tints.values(), ...Object.values(this.style.materials)];
  }
}
