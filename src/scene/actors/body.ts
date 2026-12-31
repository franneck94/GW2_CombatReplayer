import type { Object3D } from "three";
import type { Control } from "../../replay/model.ts";
import type { LeapState } from "../../replay/tracks.ts";

export type ActionKind = "swing" | "thrust" | "shoot" | "spell" | "roll" | "revive";

/** What an actor does at the moment */
export interface ActorPose {
  /** In meters per second */
  speed: number;
  /** Where it moves to, relative to where it looks, in radians */
  moveAngle: number;
  life: "alive" | "down" | "dead";
  /** While it is thrown around or feared: the seconds since it started and until it ends */
  control?: { kind: Control["kind"]; since: number; left: number };
  /** The seconds since it is so */
  lifeTime: number;
  /** `since` is the seconds since the cast started, for a blow that lands at the same time even if the cast ends early */
  action?: { kind: ActionKind; progress: number; skill?: number; since?: number };
  /** The recorded animation of a gadget, and since how many seconds it is played */
  state?: { name: string; since: number };
  /** In combat they hold their weapon ready. */
  isFighting: boolean;
  /** Faster up or down than somebody walks */
  isFalling: boolean;
  isGliding: boolean;
  /** On a chair or a throne */
  isSitting?: boolean;
  /** For how many seconds it has been lying on the ground, although it is not dead */
  lyingFor?: number;
  /** How much larger than usual it is now, for those that grow */
  size?: number;
  /** While it jumps, see leapAt in src/replay/tracks.ts */
  leap?: LeapState;
}

/** The visible part of an actor, standing on the origin of its root and looking along +z */
export interface Body {
  readonly root: Object3D;
  /** Parts that move on their own, so they are not in the root */
  readonly loose?: Object3D;
  /** What can be clicked, if it reaches so far away from the root that the place of the actor does not tell where it is */
  readonly clickable?: Object3D;
  /** In meters */
  readonly height: number;
  /** The seconds that passed in the replay */
  update(pose: ActorPose, elapsed: number): void;
  setOpacity(opacity: number): void;
}
