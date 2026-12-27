/* How a body moves while it is thrown around */
import type { Object3D } from "three";
import type { ActorPose } from "./body.ts";

/** In seconds: how long it takes to fall, and to get up again */
const FALL = 0.22;
/** In meters: how high the back of somebody who lies is above the ground, how high a launch goes, and how high somebody floats */
const LYING = 0.2;
const LAUNCH = 1.6;
const FLOATING = 1.2;

/** Turns and lifts the root of a body, whose heading and place are already set. Fear does not move it. */
export function throwAround(root: Object3D, control: ActorPose["control"]): void {
  root.rotation.order = "YXZ";
  root.rotation.x = 0;
  if (!control || control.kind === "fear") return;
  const { kind, since, left } = control;
  const share = Math.max(0, Math.min(1, since / FALL, left / FALL));
  if (kind === "float") {
    root.position.y += (FLOATING + 0.12 * Math.sin(since * 4)) * share;
    return;
  }
  /* on its back, with the feet where it stands */
  root.rotation.x = (-Math.PI / 2) * share;
  root.position.y += LYING * share;
  if (kind === "launch") root.position.y += LAUNCH * Math.sin(Math.PI * Math.min(1, since / Math.max(0.1, since + left)));
}
