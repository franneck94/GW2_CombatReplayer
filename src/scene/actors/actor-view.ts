import { Vector3, type Raycaster, type Scene } from "three";
import { smoothValueAt, valueAt } from "../../replay/tracks.ts";
import type { Actor } from "../../replay/model.ts";
import type { ActorPlace } from "../effects/skill-lights.ts";
import type { FigureModel } from "../figure/figure.ts";
import { METERS, toHeading, toScene } from "../space.ts";
import type { ActorPose } from "./body.ts";
import { throwAround } from "./knocked.ts";
import { Humanoid } from "./humanoid.ts";
import { buildBody, buildPlayer, type BuiltBody } from "./looks.ts";
import { heldAt, PoseReader } from "./pose.ts";

const FADE_SPEED = 5;
/** Dead enemies stay for a moment. */
const CORPSE_SECONDS = 3.5;
/** For bosses that the recording player could not see */
const LOST_OPACITY = 0.35;
const PLAYER_HEIGHT = 1.94;
const LARGE_BODY = 3;
/** How long somebody takes to grow, in milliseconds */
const GROWING = 2000;
const EMPTY_HANDS = { mainHand: "", offHand: "" };

/** One actor in the scene. Its body is only built when it is needed. */
export class ActorView {
  readonly place: ActorPlace = { position: new Vector3(), facing: 0, height: PLAYER_HEIGHT, isVisible: false };
  pose: ActorPose | undefined;
  /** False if it is only at the last known place, as the recording player was too far away */
  isPresent = false;
  /** Whether the user wants to see it */
  isWanted = true;
  /** Hidden with its player in the squad panel. Its place is still known, as the camera can follow it. */
  isConcealed = false;
  private readonly reader: PoseReader;
  private built: BuiltBody | undefined;
  private isBuilt = false;
  private opacity = 0;
  /** Of its body before it grows */
  private usualScale = 1;
  /** Large bodies fade when the camera is inside of them. */
  private clearness = 1;

  constructor(
    readonly actor: Actor,
    private readonly model: FigureModel,
    private readonly scene: Scene,
    private readonly isBoss: boolean,
    /** Those who do nothing are only helpers of the game that nobody can see. */
    private readonly isHidden: boolean,
  ) {
    this.reader = new PoseReader(actor);
  }

  get body(): BuiltBody["body"] | undefined {
    return this.built?.body;
  }

  /** How far away a ray hits it, in meters. Infinity if it does not. */
  distanceAlong(raycaster: Raycaster): number {
    const clickable = this.body?.clickable;
    /* a raycaster also finds what is not visible */
    if (clickable) return clickable.visible ? (raycaster.intersectObject(clickable)[0]?.distance ?? Infinity) : Infinity;
    const { position, height } = this.place;
    const middle = position.clone();
    middle.y += height / 2;
    const distance = middle.distanceTo(raycaster.ray.origin);
    const reach = Math.max(height * 0.32, 0.55) + distance * 0.012;
    const miss = raycaster.ray.distanceToPoint(middle) / (this.actor.kind === "player" ? 1.25 : 1);
    return miss < reach + height * 0.15 ? distance : Infinity;
  }

  /** The time is in milliseconds, the elapsed time in seconds. After a jump in time nothing fades. */
  update(time: number, elapsed: number, isJump: boolean): void {
    const target = this.isHidden || !this.isWanted ? 0 : this.targetOpacity(time);
    this.pose = target > 0 ? this.reader.read(time) : undefined;
    const goal = this.pose && !this.isConcealed ? target : 0;
    this.opacity = isJump ? goal : this.opacity + Math.sign(goal - this.opacity) * Math.min(Math.abs(goal - this.opacity), elapsed * FADE_SPEED);
    this.place.isVisible = this.pose !== undefined && !this.isConcealed;
    if (!this.pose) {
      this.hide();
      return;
    }

    toScene(this.reader.position, this.place.position);
    this.place.facing = this.reader.facing;
    if (this.isConcealed) {
      this.hide();
      return;
    }
    const body = this.build();
    if (!body) return;
    body.root.visible = true;
    body.root.position.copy(this.place.position);
    /* only the body, as its place on the ground is what others have to avoid */
    body.root.position.y += (this.pose.leap?.height ?? 0) * METERS;
    body.root.rotation.y = toHeading(this.reader.facing);
    throwAround(body.root, this.pose.control);
    if (body instanceof Humanoid && this.actor.kind === "player") {
      const { mainHand, offHand } = this.pose.isGliding || this.pose.life === "down" ? EMPTY_HANDS : heldAt(this.actor, time);
      body.hold(mainHand, offHand);
    }
    if (this.actor.size) {
      this.pose.size = smoothValueAt(this.actor.size, time, 1, GROWING);
      this.resize(body, this.pose.size);
    }
    body.update(this.pose, elapsed);
    body.setOpacity(this.opacity * this.clearness * this.built!.opacity);
  }

  /** Builds the body while the fight loads. The clothes of some bosses take a second to paint, which would stop the replay when they appear. */
  prepare(): void {
    if (this.isHidden) return;
    this.build();
    this.hide();
  }

  keepViewClear(camera: Vector3, elapsed: number): void {
    const { position, height, isVisible } = this.place;
    if (!isVisible || height < LARGE_BODY) return;
    const isInside = Math.hypot(camera.x - position.x, camera.z - position.z) < height * 0.45 && camera.y < position.y + height * 1.1;
    const goal = isInside ? 0.18 : 1;
    this.clearness += (goal - this.clearness) * Math.min(1, elapsed * FADE_SPEED);
  }

  private resize(body: BuiltBody["body"], factor: number): void {
    body.root.scale.setScalar(this.usualScale * factor);
    this.place.height = body.height * factor;
  }

  private hide(): void {
    if (this.body?.root.visible) this.body.setOpacity(0);
    if (this.body) this.body.root.visible = false;
    if (this.body?.loose) this.body.loose.visible = false;
  }

  private build(): BuiltBody["body"] | undefined {
    if (!this.isBuilt) {
      this.isBuilt = true;
      this.built = this.actor.kind === "player" ? { body: buildPlayer(this.actor, this.model), opacity: 1 } : buildBody(this.actor, this.model);
      if (this.built) {
        this.scene.add(this.built.body.root);
        if (this.built.body.loose) this.scene.add(this.built.body.loose);
        this.place.height = this.built.body.height;
        this.usualScale = this.built.body.root.scale.x;
      }
    }
    if (this.body?.loose) this.body.loose.visible = true;
    return this.built?.body;
  }

  private targetOpacity(time: number): number {
    const { actor } = this;
    this.isPresent = valueAt(actor.presence, time, 0) === 1;
    if (actor.kind === "player") return 1;
    if (time < actor.start || time > actor.end + 300) return 0;
    if (actor.absent && valueAt(actor.absent, time, 0) === 1) return 0;
    const isDead = valueAt(actor.life, time, 0) === 2;
    if (isDead && time - actor.life.times[actor.life.times.length - 1] > CORPSE_SECONDS * 1000) return 0;
    if (this.isPresent) return 1;
    const comesBack = time < (actor.presence.times.at(-1) ?? 0);
    return this.isBoss && comesBack ? LOST_OPACITY : 0;
  }
}
