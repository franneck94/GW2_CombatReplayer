import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { angleBetween } from "../replay/tracks.ts";
import type { Stage } from "./arena/arena.ts";
import type { ActorPlace } from "./effects/skill-lights.ts";

export type CameraMode = "follow" | "free" | "top";

const FIELD_OF_VIEW = 58;
const EYE_HEIGHT = 1.55;
const FOLLOW_SMOOTHING = 11;
const TURN_SMOOTHING = 2.2;
const TILT_SMOOTHING = 5;
const FOLLOW_PITCH = 0.36;
/** A larger distance is a teleport, the camera cuts instead of flying there. */
const CUT_DISTANCE = 25;
const MIN_DISTANCE = 2;
const MAX_DISTANCE = 130;
const MIN_PITCH = -0.12;
const MAX_PITCH = 1.53;
const CLEARANCE = 0.35;
/** In meters per second. Higher up the camera flies faster, each second as far as it is above the ground. */
const MIN_SPEED = 8;
/** The keys that fly in the arena, where they do nothing else */
const FLY_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "Space", "ShiftLeft", "ShiftRight"]);

interface View {
  yaw: number;
  pitch: number;
  distance: number;
}

/** How the camera looks at something, wherever that is */
export interface Viewpoint {
  yaw: number;
  pitch: number;
  /** Above the middle of the stage, in meters */
  height: number;
}

/** The direction of the camera. The yaw is the heading in the scene. */
function lookOf({ yaw, pitch }: View): Vector3 {
  return new Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
}

/** Follows a player like in the game, or looks at the whole arena. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 900);
  readonly focus = new Vector3();
  /** Turns by itself so that the target of the player is in front. It ends when somebody moves the camera. */
  isAutomatic = true;
  /** On the way back to the normal tilt */
  private isLeveling = false;
  private mode: CameraMode = "follow";
  private stage: Stage | undefined;
  private readonly pan = new Vector3();
  /** Where to go with the next picture, as only then it is known which stage is shown */
  private destination: { x: number; z: number; from: Viewpoint } | undefined;
  private readonly views: Record<CameraMode, View> = {
    follow: { yaw: 0, pitch: FOLLOW_PITCH, distance: 9 },
    free: { yaw: 0.6, pitch: 0.62, distance: 60 },
    top: { yaw: 0, pitch: MAX_PITCH, distance: 70 },
  };
  private readonly keys = new Set<string>();
  private readonly cleanup = new AbortController();

  constructor(private readonly element: HTMLElement) {
    this.listen();
  }

  get currentMode(): CameraMode {
    return this.mode;
  }

  /** Whether lookFromBehind would change nothing */
  get isBehind(): boolean {
    return this.isAutomatic && (this.isLeveling || this.views.follow.pitch === FOLLOW_PITCH);
  }

  /** Goes back behind the player after somebody turned or tilted the camera. The zoom stays. */
  lookFromBehind(): void {
    this.isAutomatic = true;
    this.isLeveling = true;
  }

  /** The map shows the whole arena, but the free camera starts where the camera is. */
  setMode(mode: CameraMode): void {
    const before = this.mode;
    this.mode = mode;
    this.destination = undefined;
    if (mode === "free" && this.stage) {
      if (before !== "free") this.takeOver(this.stage);
      return;
    }
    this.pan.set(0, 0, 0);
    if (mode === "follow") this.isAutomatic = true;
    if (this.stage && mode !== "follow") this.fitStage(this.stage);
  }

  /** The free camera gets the place and the direction that the camera has in another view. */
  private takeOver(stage: Stage): void {
    const { x, y, z } = this.camera.getWorldDirection(new Vector3());
    this.views.free.yaw = Math.atan2(x, z);
    this.views.free.pitch = MathUtils.clamp(-Math.asin(MathUtils.clamp(y, -1, 1)), -MAX_PITCH, MAX_PITCH);
    this.moveBy(new Vector3(), stage);
    this.cutToPan(stage);
  }

  get viewpoint(): Viewpoint {
    const { yaw, pitch } = this.views[this.mode];
    return { yaw, pitch, height: this.camera.position.y - (this.stage?.center.y ?? 0) };
  }

  /** Goes to a place in the scene. Behind a player it does nothing, and the map always looks down from the same height. */
  goTo(x: number, z: number, from: Viewpoint): void {
    if (this.mode !== "follow") this.destination = { x, z, from };
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** The place that the player fights against is where the camera looks. The time is in seconds and also goes on during a pause. */
  update(elapsed: number, followed: ActorPlace | undefined, target: ActorPlace | undefined, stage: Stage): void {
    if (stage !== this.stage) {
      this.stage = stage;
      if (this.mode !== "follow") this.fitStage(stage);
    }
    if (this.destination) this.visit(this.destination, stage);
    const view = this.views[this.mode];
    const goal = new Vector3();
    if (this.mode === "follow" && followed) {
      goal.copy(followed.position).y += EYE_HEIGHT;
      if (this.isAutomatic) this.turnTo(view, followed, target, elapsed);
      if (this.isLeveling) this.level(view, elapsed);
    } else {
      if (this.mode === "free") this.fly(elapsed, view, stage);
      else this.movePan(elapsed, view);
      goal.copy(stage.center).add(this.pan);
    }
    const isCut = this.focus.distanceTo(goal) > CUT_DISTANCE && this.mode === "follow";
    this.focus.lerp(goal, isCut || this.mode !== "follow" ? 1 : 1 - Math.exp(-FOLLOW_SMOOTHING * elapsed));
    this.place(view, stage);
  }

  private place(view: View, stage: Stage): void {
    const { position } = this.camera;
    position.copy(this.focus).addScaledVector(lookOf(view), -view.distance);
    const lift = Math.max(0, stage.bottomAt(position.x, position.z) + CLEARANCE - position.y);
    position.y += lift;
    /* so that it still looks in the direction where it flies */
    if (this.mode === "free") this.focus.y += lift;
    this.camera.up.set(0, 1, 0);
    if (this.mode === "top") this.camera.up.set(Math.sin(view.yaw), 0, Math.cos(view.yaw));
    this.camera.lookAt(this.focus);
  }

  private turnTo(view: View, followed: ActorPlace, target: ActorPlace | undefined, elapsed: number): void {
    const x = target ? target.position.x - followed.position.x : 0;
    const z = target ? target.position.z - followed.position.z : 0;
    const isFar = Math.hypot(x, z) > 1.6;
    const heading = isFar ? Math.atan2(x, z) : followed.facing + Math.PI / 2;
    view.yaw += angleBetween(view.yaw, heading) * (1 - Math.exp(-TURN_SMOOTHING * elapsed));
  }

  private level(view: View, elapsed: number): void {
    view.pitch += (FOLLOW_PITCH - view.pitch) * (1 - Math.exp(-TILT_SMOOTHING * elapsed));
    if (Math.abs(view.pitch - FOLLOW_PITCH) > 0.002) return;
    view.pitch = FOLLOW_PITCH;
    this.isLeveling = false;
  }

  private fitStage(stage: Stage): void {
    this.pan.set(0, 0, 0);
    this.views.free.distance = stage.radius * 1.75;
    this.views.top.distance = stage.radius * 2.15;
    this.cutToPan(stage);
  }

  /** The place is then in the middle of the picture, or ahead if the view is too flat for that. */
  private visit({ x, z, from }: NonNullable<CameraRig["destination"]>, stage: Stage): void {
    this.destination = undefined;
    if (this.mode === "free") {
      this.views.free.yaw = from.yaw;
      this.views.free.pitch = from.pitch;
      this.camera.position.set(x, stage.center.y + from.height, z);
      this.moveBy(new Vector3(), stage);
    }
    this.pan.x = x - stage.center.x;
    this.pan.z = z - stage.center.z;
    this.cutToPan(stage);
  }

  /** Flying goes on from where the camera is, so it has to be there right away. */
  private cutToPan(stage: Stage): void {
    this.focus.copy(stage.center).add(this.pan);
    this.place(this.views[this.mode], stage);
  }

  /** 1, -1, or 0 for none or both of them */
  private pressed(positive: string, negative: string): number {
    return Number(this.keys.has(positive)) - Number(this.keys.has(negative));
  }

  /** Forward is where the camera looks, also up and down. */
  private fly(elapsed: number, view: View, stage: Stage): void {
    const [forward, left] = [this.pressed("KeyW", "KeyS"), this.pressed("KeyA", "KeyD")];
    const up = Number(this.keys.has("Space")) - Number(this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"));
    if (forward === 0 && left === 0 && up === 0) return;
    const { position } = this.camera;
    const step = new Vector3(Math.cos(view.yaw) * left, up, -Math.sin(view.yaw) * left).addScaledVector(lookOf(view), forward).clampLength(0, 1);
    const speed = Math.max(MIN_SPEED, position.y - stage.bottomAt(position.x, position.z));
    this.moveBy(step.multiplyScalar(speed * elapsed), stage);
  }

  /** In the arena the camera has a place of its own, and the focus goes along with it. Without a step it only turns. */
  private moveBy(step: Vector3, stage: Stage): void {
    const view = this.views.free;
    const { position } = this.camera;
    const highest = Math.max(position.y, stage.bottomAt(position.x, position.z) + MAX_DISTANCE);
    position.add(step);
    const bottom = stage.bottomAt(position.x, position.z);
    position.y = Math.max(Math.min(position.y, highest), bottom + CLEARANCE);
    /* The focus is on the ground in the middle of the picture. With a flat view it is nearer. */
    view.distance = MathUtils.clamp((position.y - bottom) / Math.max(0.5, Math.sin(view.pitch)), MIN_DISTANCE, MAX_DISTANCE);
    this.pan.copy(position).addScaledVector(lookOf(view), view.distance).sub(stage.center);
  }

  private movePan(elapsed: number, view: View): void {
    const [forward, sideways] = [this.pressed("KeyW", "KeyS"), this.pressed("KeyA", "KeyD")];
    if (forward !== 0 || sideways !== 0) this.panBy(sideways * elapsed * view.distance * 0.6, forward * elapsed * view.distance * 0.6);
  }

  private panBy(sideways: number, forward: number): void {
    const { yaw } = this.views[this.mode];
    const step = new Vector3(Math.sin(yaw) * forward + Math.cos(yaw) * sideways, 0, Math.cos(yaw) * forward - Math.sin(yaw) * sideways);
    if (this.mode !== "free") this.pan.add(step);
    else if (this.stage) this.moveBy(step, this.stage);
  }

  /** In the arena it turns on the spot, otherwise around the focus. */
  private turnBy(yaw: number, pitch: number): void {
    const view = this.views[this.mode];
    view.yaw += yaw;
    if (this.mode !== "top") view.pitch = MathUtils.clamp(view.pitch + pitch, this.mode === "free" ? -MAX_PITCH : MIN_PITCH, MAX_PITCH);
    if (this.mode === "free" && this.stage) this.moveBy(new Vector3(), this.stage);
  }

  private listen(): void {
    let pointer: { x: number; y: number; isPan: boolean } | undefined;
    this.element.addEventListener("pointerdown", (event) => {
      pointer = { x: event.clientX, y: event.clientY, isPan: event.button === 1 || (event.shiftKey && this.mode !== "free") };
      this.element.setPointerCapture(event.pointerId);
    });
    this.element.addEventListener("pointermove", (event) => {
      if (!pointer) return;
      const [x, y] = [event.clientX - pointer.x, event.clientY - pointer.y];
      if (x === 0 && y === 0) return;
      const view = this.views[this.mode];
      if (pointer.isPan && this.mode !== "follow") this.panBy(x * view.distance * 0.0013, y * view.distance * 0.0013);
      else {
        this.isAutomatic = false;
        this.isLeveling = false;
        this.turnBy(-x * 0.0055, y * 0.0045);
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    for (const name of ["pointerup", "pointercancel"] as const) this.element.addEventListener(name, () => (pointer = undefined));
    this.element.addEventListener("wheel", (event) => {
      event.preventDefault();
      const view = this.views[this.mode];
      const factor = Math.exp(event.deltaY * 0.0011);
      if (this.mode !== "free") view.distance = MathUtils.clamp(view.distance * factor, MIN_DISTANCE, MAX_DISTANCE);
      else if (this.stage) this.moveBy(lookOf(view).multiplyScalar(Math.max(MIN_SPEED, view.distance) * (1 - factor)), this.stage);
    }, { passive: false });
    const { signal } = this.cleanup;
    window.addEventListener("keydown", (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.ctrlKey || event.altKey || event.metaKey) return;
      this.keys.add(event.code);
      /* Space would also play or pause */
      if (this.mode === "free" && FLY_KEYS.has(event.code)) event.preventDefault();
    }, { signal });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
  }

  dispose(): void {
    this.cleanup.abort();
  }
}
