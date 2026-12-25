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

interface View {
  yaw: number;
  pitch: number;
  distance: number;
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

  setMode(mode: CameraMode): void {
    this.mode = mode;
    this.pan.set(0, 0, 0);
    if (mode === "follow") this.isAutomatic = true;
    if (this.stage && mode !== "follow") this.fitStage(this.stage);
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
    const view = this.views[this.mode];
    const goal = new Vector3();
    if (this.mode === "follow" && followed) {
      goal.copy(followed.position).y += EYE_HEIGHT;
      if (this.isAutomatic) this.turnTo(view, followed, target, elapsed);
      if (this.isLeveling) this.level(view, elapsed);
    } else {
      this.movePan(elapsed, view);
      goal.copy(stage.center).add(this.pan);
    }
    const isCut = this.focus.distanceTo(goal) > CUT_DISTANCE && this.mode === "follow";
    this.focus.lerp(goal, isCut || this.mode !== "follow" ? 1 : 1 - Math.exp(-FOLLOW_SMOOTHING * elapsed));
    this.place(view, stage);
  }

  /** The yaw is the direction where the camera looks, as heading in the scene. */
  private place({ yaw, pitch, distance }: View, stage: Stage): void {
    const offset = new Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance);
    this.camera.position.copy(this.focus).add(offset);
    const { position } = this.camera;
    position.y = Math.max(position.y, stage.bottomAt(position.x, position.z) + CLEARANCE);
    this.camera.up.set(0, 1, 0);
    if (this.mode === "top") this.camera.up.set(Math.sin(yaw), 0, Math.cos(yaw));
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
  }

  private movePan(elapsed: number, view: View): void {
    const forward = Number(this.keys.has("KeyW")) - Number(this.keys.has("KeyS"));
    const sideways = Number(this.keys.has("KeyA")) - Number(this.keys.has("KeyD"));
    if (forward !== 0 || sideways !== 0) this.panBy(sideways * elapsed * view.distance * 0.6, forward * elapsed * view.distance * 0.6);
  }

  private panBy(sideways: number, forward: number): void {
    const { yaw } = this.views[this.mode];
    this.pan.x += Math.sin(yaw) * forward + Math.cos(yaw) * sideways;
    this.pan.z += Math.cos(yaw) * forward - Math.sin(yaw) * sideways;
  }

  private listen(): void {
    let pointer: { x: number; y: number; isPan: boolean } | undefined;
    this.element.addEventListener("pointerdown", (event) => {
      pointer = { x: event.clientX, y: event.clientY, isPan: event.button === 1 || event.shiftKey };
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
        view.yaw -= x * 0.0055;
        if (this.mode !== "top") view.pitch = MathUtils.clamp(view.pitch + y * 0.0045, MIN_PITCH, MAX_PITCH);
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    for (const name of ["pointerup", "pointercancel"] as const) this.element.addEventListener(name, () => (pointer = undefined));
    this.element.addEventListener("wheel", (event) => {
      event.preventDefault();
      const view = this.views[this.mode];
      view.distance = MathUtils.clamp(view.distance * Math.exp(event.deltaY * 0.0011), MIN_DISTANCE, MAX_DISTANCE);
    }, { passive: false });
    const { signal } = this.cleanup;
    window.addEventListener("keydown", (event) => {
      if (!(event.target instanceof HTMLInputElement)) this.keys.add(event.code);
    }, { signal });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
  }

  dispose(): void {
    this.cleanup.abort();
  }
}
