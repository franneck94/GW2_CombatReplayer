import type { Group } from "three";
import { BLEND_SPEED, type Figure, type FigurePose, type UpperAnimation } from "../figure/figure.ts";
import type { Glider } from "../figure/glider.ts";
import { holdOf } from "../figure/weapons.ts";
import type { ActionKind, ActorPose, Body } from "./body.ts";
import type { Hands, Key, Move } from "./look.ts";

const RUN_SPEED = 1.9;
const SPRINT_SPEED = 7;
const DEATH_SECONDS = 1.6;
const MANNEQUIN_HEIGHT = 1.83;
/** For those without legs, in meters at the scale 1 */
const FLOAT_MOVE = 0.05;
/** How far somebody bends to the front under a glider, in radians */
const GLIDE_LEAN = 0.62;

/** The interesting part of each animation, as the start and end of its progress */
const ACTIONS: Record<ActionKind, { animation: UpperAnimation; from: number; to: number }> = {
  swing: { animation: "Sword_Attack", from: 0.08, to: 0.72 },
  thrust: { animation: "Punch_Cross", from: 0.05, to: 0.8 },
  shoot: { animation: "Pistol_Shoot", from: 0, to: 0.9 },
  spell: { animation: "Spell_Simple_Shoot", from: 0, to: 0.95 },
  roll: { animation: "Sword_Idle", from: 0, to: 1 },
  revive: { animation: "Interact", from: 0, to: 1 },
};

/** The scythe of Dhuum is too long for the usual strikes, so it stays in both hands and he turns with it. */
const REAP: Move = { upper: "Pistol_Idle_Loop", swings: 1.1 };
const REAPER_SPELL: Move = { upper: "Pistol_Idle_Loop", bends: 0.2 };

const mixHands = (from: Hands, to: Hands, part: number) => from.map((hand, side) => hand.map((value, axis) => value + (to[side][axis] - value) * part)) as Hands;

/** The pose of a move at this time. `weight` is how much the arms belong to it. */
export function keyedAt(keys: Key[], since: number) {
  const next = keys.findIndex(([at]) => at > since);
  const [start, from] = next < 0 ? keys[keys.length - 1] : (keys[next - 1] ?? [0, {}]);
  const [end, to] = next < 0 ? [start, {}] : keys[next];
  const linear = end > start ? Math.min(1, Math.max(0, (since - start) / (end - start))) : 1;
  const part = linear * linear * (3 - 2 * linear);
  const mix = (a = 0, b = 0) => a + (b - a) * part;
  return {
    hands: from.hands && to.hands ? mixHands(from.hands, to.hands, part) : (from.hands ?? to.hands),
    weight: mix(from.hands ? 1 : 0, to.hands ? 1 : 0),
    lean: mix(from.lean, to.lean),
    shakes: mix(from.shakes, to.shakes),
  };
}

/** How far somebody who sinks into the ground is below it, from 0 to 1 over the move: down, a moment under it, and up again */
export function sunkAt(part: number): number {
  const smooth = (value: number) => value * value * (3 - 2 * value);
  const clamped = (value: number) => Math.min(1, Math.max(0, value));
  return smooth(clamped(part / 0.4)) * smooth(clamped((1 - part) / 0.3));
}

/** Everybody with two arms and two legs */
export class Humanoid implements Body {
  readonly root: Group;
  readonly height: number;
  private weapon = "";
  private offHand = "";
  private time = 0;
  private lean = 0;
  /** The lean and the trembling of a keyed pose, which also fade if a cast is cut short */
  private bend = 0;
  private shiver = 0;

  constructor(
    readonly figure: Figure,
    scale: number,
    /** How high it hangs in the air, if it has no legs */
    private readonly floats?: number,
    private readonly moves: Record<number, Move> = {},
    private readonly glider?: Glider,
  ) {
    this.root = figure.root;
    if (glider) figure.wear(glider.object);
    this.root.scale.setScalar(scale);
    this.height = (MANNEQUIN_HEIGHT + (floats ?? 0)) * scale;
  }

  hold(mainHand: string, offHand: string): void {
    this.weapon = mainHand;
    this.offHand = offHand;
    this.figure.hold(mainHand, offHand);
  }

  update(pose: ActorPose, elapsed: number): void {
    this.figure.update(this.toFigurePose(pose), elapsed);
    this.figure.rest(pose.isSitting === true && pose.life === "alive");
    this.time += elapsed;
    if (this.glider) return this.glide(this.glider, pose, elapsed);
    const isUp = pose.life === "alive" && pose.lyingFor === undefined;
    const isFloating = this.floats !== undefined && this.floats > 0 && pose.life !== "dead";
    const [height, lean] = isFloating ? [this.floats! + Math.sin(this.time * 1.4) * FLOAT_MOVE, Math.min(0.3, (pose.speed / this.root.scale.x) * 0.06)] : [Math.min(0, this.floats ?? 0), 0];
    const move = isUp ? this.moveOf(pose.action) : undefined;
    this.root.userData.isSunk = height < 0;
    this.figure.hold(move?.weapon ?? this.weapon, move?.weapon ? "" : this.offHand);
    const keyed = move?.keys && keyedAt(move.keys, pose.action!.since ?? 0);
    this.figure.gesture(keyed?.hands, keyed?.weight ?? 0, elapsed);
    const blend = elapsed > 0 ? Math.min(1, elapsed * BLEND_SPEED) : 1;
    this.bend += ((keyed?.lean ?? 0) - this.bend) * blend;
    this.shiver += ((keyed?.shakes ?? 0) - this.shiver) * blend;
    const bend = this.bend + Math.sin(this.time * 47) * this.shiver;
    const [raised, tipped] = [height + this.figure.plant(bend), lean + bend];
    if (!move) return this.figure.lift(raised, tipped);
    const { during: [from, to] = [0, 1], turns = 0, swings = 0, rises = 0, sinks = 0, bends = 0, trembles = false, braces } = move;
    const part = Math.min(1, Math.max(0, (pose.action!.progress - from) / (to - from)));
    const smooth = part * part * (3 - 2 * part);
    /* it takes half a second to get into the stance and out of it */
    const since = pose.action!.since ?? 0;
    const brace = braces ? Math.max(0, Math.min(1, (since - braces[0]) * 2 + 1, (braces[1] - since) * 2 + 1)) : 0;
    const shake = Math.sin(this.time * 47) * (trembles ? 0.02 : brace * 0.012);
    const sunk = sunkAt(part) * sinks;
    /* the outline of the target is drawn over the floor, which would show what is below it */
    this.root.userData.isSunk = height < 0 || sunk > 0;
    this.figure.lift(raised + Math.sin(Math.min(1, part * 1.15) * Math.PI) * rises + brace * 0.03 - sunk, tipped + Math.max(0, Math.sin((part - 0.35) * 1.54 * Math.PI)) * bends + brace * 0.14 + shake, -smooth * turns * Math.PI * 2 + Math.sin(part * Math.PI * 2) * swings);
  }

  private moveOf(action: ActorPose["action"]): Move | undefined {
    if (!action) return undefined;
    const own = action.skill === undefined ? undefined : this.moves[action.skill];
    if (own || this.weapon !== "Soulscythe" || action.kind === "roll" || action.kind === "revive") return own;
    return action.kind === "swing" || action.kind === "thrust" ? REAP : REAPER_SPELL;
  }

  private glide(glider: Glider, { isGliding, life }: ActorPose, elapsed: number): void {
    const isOpen = isGliding && life === "alive";
    glider.update(isOpen, elapsed, this.time);
    const goal = isOpen ? GLIDE_LEAN : 0;
    this.lean += (goal - this.lean) * (elapsed > 0 ? Math.min(1, elapsed * 7) : 1);
    this.figure.lift(0, Math.abs(this.lean) < 0.005 ? 0 : this.lean);
  }

  setOpacity(opacity: number): void {
    this.figure.setOpacity(opacity);
  }

  private toFigurePose({ speed, moveAngle, life, lifeTime, control, action, isFighting, isFalling, isGliding, isSitting, lyingFor }: ActorPose): FigurePose {
    /* large figures make larger steps */
    const pace = speed / this.root.scale.x;
    const base = { speed: pace, moveAngle };
    /* before death, so that whoever dies while lying does not fall a second time */
    if (lyingFor !== undefined) return { ...base, speed: 0, body: "Death01", bodyProgress: Math.min(1, lyingFor / DEATH_SECONDS) };
    if (life === "dead") return { ...base, body: "Death01", bodyProgress: Math.min(1, lifeTime / DEATH_SECONDS) };
    if (life === "down") return { ...base, speed: 0, body: action ? "Downed_Throw" : "Downed_Loop", bodyProgress: action?.progress };
    /* lying on the ground or in the air, the legs do not walk */
    if (control && control.kind !== "fear") return { ...base, speed: 0, body: control.kind === "knockdown" ? "Idle_Loop" : "Jump_Loop" };
    if (action?.kind === "roll") return { ...base, body: "Roll", bodyProgress: 0.05 + action.progress * 0.8 };
    if (action?.kind === "revive") return { ...base, body: "Fixing_Kneeling" };
    if (isSitting) return { ...base, speed: 0, body: "Sitting_Idle_Loop" };
    if (this.floats !== undefined) return { ...base, speed: 0, body: "Idle_Loop", ...this.upperOf(action) };
    if (isGliding || isFalling) return { ...base, body: "Jump_Loop" };
    const body = pace > SPRINT_SPEED ? "Sprint_Loop" : pace > RUN_SPEED ? "Jog_Fwd_Loop" : pace > 0.35 ? "Walk_Loop" : "Idle_Loop";
    const upper = this.upperOf(action) ?? ((isFighting && pace < RUN_SPEED) || this.weapon === "Soulscythe" ? this.readyPose() : undefined);
    return { ...base, body, ...upper };
  }

  private upperOf(action: ActorPose["action"]): Pick<FigurePose, "upper" | "upperProgress"> | undefined {
    if (!action || action.kind === "roll") return undefined;
    const own = this.moveOf(action)?.upper;
    if (own) return { upper: own, upperProgress: own.endsWith("_Loop") ? undefined : action.progress };
    const { animation, from, to } = ACTIONS[action.kind];
    return { upper: animation, upperProgress: from + action.progress * (to - from) };
  }

  private readyPose(): Pick<FigurePose, "upper"> | undefined {
    if (!this.weapon) return undefined;
    const hold = holdOf(this.weapon);
    /* both hands in front of the chest */
    if (hold === "aim" || this.weapon === "Soulscythe") return { upper: "Pistol_Idle_Loop" };
    if (hold === "bow" || this.weapon === "Staff" || this.weapon === "Scepter") return undefined;
    return { upper: "Sword_Idle" };
  }
}
