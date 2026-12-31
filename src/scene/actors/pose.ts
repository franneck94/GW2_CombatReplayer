/* Finds out from the log what an actor does at a moment. */
import { LifeState, Slot, type Actor, type Cast } from "../../replay/model.ts";
import { angleBetween, facingAt, indexAt, leapAt, positionAt, stateAt, valueAt, type Point } from "../../replay/tracks.ts";
import { METERS } from "../space.ts";
import type { ActionKind, ActorPose } from "./body.ts";

const DODGE = 23275;
const MIRAGE_CLOAK = -17;
const REVIVE = 1066;
const DODGE_DURATION = 750;
const INSTANT_GESTURE = 380;
const COMBAT_TIMEOUT = 5000;
const SPEED_INTERVAL = 90;
const FALL_SPEED = 3.5;
const KIT_SET = 2;
const TRANSFORM_SET = 3;

const SHOOTING = new Set(["Rifle", "Pistol", "Longbow", "Shortbow", "Short bow", "Speargun"]);
const CASTING = new Set(["Staff", "Scepter", "Focus", "Torch", "Warhorn", "Trident"]);
const THRUSTING = new Set(["Dagger", "Spear"]);
/** What specializations hold in their transformation or kit */
const FORM_WEAPONS: Record<string, string> = { Reaper: "Greatsword", Luminary: "Hammer", Bladesworn: "Greatsword", Holosmith: "Sword" };

/** The index of the cast that is active at this time, or -1 */
export function castIndexAt(casts: Cast[], times: Int32Array, time: number): number {
  for (let index = indexAt(times, time), seen = 0; index >= 0 && seen < 6; index--, seen++) {
    if (time < casts[index].end) return index;
  }
  return -1;
}

export interface Held {
  mainHand: string;
  offHand: string;
}

export function heldAt(actor: Actor, time: number): Held {
  const bar = actor.skillBar;
  if (!bar) return { mainHand: "", offHand: "" };
  const set = valueAt(actor.weaponSet, time, -1);
  if (set === TRANSFORM_SET || set === KIT_SET) return { mainHand: FORM_WEAPONS[actor.spec] ?? "", offHand: "" };
  return bar.modes[valueAt(bar.mode, time, 0)] ?? { mainHand: "", offHand: "" };
}

function actionOfWeapon(weapon: string, skill: number): ActionKind {
  if (SHOOTING.has(weapon)) return "shoot";
  if (CASTING.has(weapon)) return "spell";
  if (THRUSTING.has(weapon) && skill % 2 === 0) return "thrust";
  return "swing";
}

function actionOf(cast: Cast, held: Held, isPlayer: boolean): ActionKind {
  if (cast.skill === DODGE || cast.skill === MIRAGE_CLOAK) return "roll";
  if (cast.skill === REVIVE) return "revive";
  if (!isPlayer) return cast.skill % 3 === 0 ? "thrust" : "swing";
  if (cast.slot < 0 || cast.slot >= Slot.Heal) return "spell";
  const usesOffHand = cast.slot >= 3 && held.offHand !== "";
  return actionOfWeapon(usesOffHand ? held.offHand : held.mainHand, cast.skill);
}

/** Reuses its objects, as it runs for every actor in every frame. */
export class PoseReader {
  readonly position: Point = { x: 0, y: 0, z: 0 };
  facing = 0;
  readonly castTimes: Int32Array;
  private readonly before: Point = { x: 0, y: 0, z: 0 };
  private readonly after: Point = { x: 0, y: 0, z: 0 };

  constructor(readonly actor: Actor) {
    this.castTimes = Int32Array.from(actor.casts, (cast) => cast.start);
  }

  /** Undefined if its position is not known */
  read(time: number): ActorPose | undefined {
    const { actor, before, after } = this;
    if (!positionAt(actor.path, time, this.position)) return undefined;
    this.facing = facingAt(actor.facing, time, 0);
    positionAt(actor.path, time - SPEED_INTERVAL, before);
    positionAt(actor.path, time + SPEED_INTERVAL, after);
    const [x, y, z] = [after.x - before.x, after.y - before.y, after.z - before.z];
    const seconds = (2 * SPEED_INTERVAL) / 1000;
    const speed = (Math.hypot(x, y) * METERS) / seconds;
    /* faster than any skill is only a teleport */
    const isTeleport = speed > 40;
    const leap = actor.leaps && leapAt(actor.leaps, time);

    const lifeIndex = indexAt(actor.life.times, time);
    const control = actor.controls?.find(({ start, end }) => time >= start && time < end);
    const life = lifeIndex < 0 ? LifeState.Alive : actor.life.values[lifeIndex];
    return {
      speed: isTeleport || leap ? 0 : speed,
      moveAngle: speed > 0.3 && !isTeleport ? angleBetween(this.facing, Math.atan2(y, x)) : 0,
      life: life === LifeState.Dead ? "dead" : life === LifeState.Down ? "down" : "alive",
      lifeTime: lifeIndex < 0 ? 0 : (time - actor.life.times[lifeIndex]) / 1000,
      control: control && life === LifeState.Alive ? { kind: control.kind, since: (time - control.start) / 1000, left: (control.end - time) / 1000 } : undefined,
      action: this.actionAt(time),
      state: actor.states && stateAt(actor.states, time),
      isFighting: this.isFighting(time),
      isFalling: !isTeleport && (Math.abs(z) * METERS) / seconds > FALL_SPEED,
      isGliding: actor.gliding !== undefined && valueAt(actor.gliding, time, 0) === 1,
      isSitting: actor.sitting !== undefined && valueAt(actor.sitting, time, 0) === 1,
      lyingFor: actor.lying && valueAt(actor.lying, time, 0) === 1 ? (time - actor.lying.times[indexAt(actor.lying.times, time)]) / 1000 : undefined,
      leap,
    };
  }

  private actionAt(time: number): ActorPose["action"] {
    const { casts } = this.actor;
    const held = heldAt(this.actor, time);
    const isPlayer = this.actor.kind === "player";
    const latest = indexAt(this.castTimes, time);
    const last = casts[latest];
    if (!last) return undefined;
    if (last.skill === DODGE && time < last.start + DODGE_DURATION) return { kind: "roll", progress: (time - last.start) / DODGE_DURATION };
    const active = casts[castIndexAt(casts, this.castTimes, time)];
    if (active) return { kind: actionOf(active, held, isPlayer), progress: (time - active.start) / Math.max(1, active.end - active.start), skill: active.skill, since: (time - active.start) / 1000 };
    if (last.isInstant && last.slot >= 0 && time < last.start + INSTANT_GESTURE) return { kind: "spell", progress: (time - last.start) / INSTANT_GESTURE };
    return undefined;
  }

  private isFighting(time: number): boolean {
    const last = this.actor.casts[indexAt(this.castTimes, time)];
    return last !== undefined && time - last.end < COMBAT_TIMEOUT;
  }
}
