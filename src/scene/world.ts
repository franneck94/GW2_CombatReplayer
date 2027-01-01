import {
  ACESFilmicToneMapping, HalfFloatType, InstancedBufferGeometry, InstancedMesh, Light, Mesh, MeshBasicMaterial, PMREMGenerator, Raycaster, RingGeometry, Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Object3D,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { hitboxBorder, MIN_RADIUS } from "../replay/build/borders.ts";
import type { ActorRole, GroundShape, Replay } from "../replay/model.ts";
import { ActorView } from "./actors/actor-view.ts";
import { idleActorsOf } from "./actors/presence.ts";
import { ArenaMap } from "./arena-map.ts";
import { Arena } from "./arena/arena.ts";
import { Environment } from "./arena/environment.ts";
import { CameraRig } from "./camera-rig.ts";
import { Domes } from "./effects/domes.ts";
import { Orbs } from "./effects/orbs.ts";
import { Outline } from "./effects/outline.ts";
import { Lights } from "./effects/glow.ts";
import { GroundShapes } from "./effects/ground-shapes.ts";
import { HeadMarks } from "./effects/head-marks.ts";
import { Links } from "./effects/links.ts";
import { Portals } from "./effects/portals.ts";
import { ThrownThings } from "./effects/thrown.ts";
import { SkillLights, type ActorPlace } from "./effects/skill-lights.ts";
import { SquadMarkers } from "./effects/squad-markers.ts";
import { FigureModel } from "./figure/figure.ts";

const MODEL_URL = "models/mannequin.glb";
/** A larger step in time is a jump, so nothing moves in between. */
const JUMP = 1500;

export interface Quality {
  /** Shining lights */
  bloom: boolean;
  shadows: boolean;
  /** Pixels of the picture for each one of the screen */
  resolution: number;
}

function createRing(color: number): Mesh {
  const ring = new Mesh(new RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.renderOrder = 2;
  return ring;
}

export class World {
  readonly canvas: HTMLCanvasElement;
  readonly camera: CameraRig;
  readonly views: ActorView[];
  readonly map: ArenaMap;
  showsPlayerSkills = true;
  /** Also the attacks and effects of the players who are not selected */
  showsOthersEffects = true;
  private selected = -1;
  /** A red line around the body of the target */
  outlinesTarget = true;
  private readonly outline = new Outline();
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly scene = new Scene();
  private readonly environment: Environment;
  private readonly shapes: GroundShapes;
  private readonly links: Links;
  private readonly thrown: ThrownThings;
  private readonly headMarks: HeadMarks;
  private readonly lights = new Lights();
  private readonly orbs = new Orbs();
  private readonly skillLights: SkillLights;
  private readonly markers: SquadMarkers;
  private readonly domes: Domes;
  private readonly portals: Portals;
  private readonly selection = createRing(0xffd884);
  private readonly targetRing = createRing(0xff4a34);
  private readonly observer: ResizeObserver;
  private quality: Quality = { bloom: true, shadows: true, resolution: 1 };
  private lastTime = Number.NaN;
  /** Those with their hitbox on the ground, which shows where they are better than the ring of the target */
  private readonly bordered: Set<number>;
  /** Of the canvas on the page, as asking for it is slow */
  readonly size = new Vector2(1, 1);

  static async create(container: HTMLElement, replay: Replay, onProgress?: (percent: number) => void): Promise<World> {
    const [arena, model] = await Promise.all([Arena.build(replay, onProgress), FigureModel.load(MODEL_URL)]);
    return new World(container, replay, arena, model);
  }

  private constructor(
    private readonly container: HTMLElement,
    replay: Replay,
    readonly arena: Arena,
    model: FigureModel,
  ) {
    this.renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.canvas = this.renderer.domElement;
    container.append(this.canvas);

    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    generator.dispose();

    this.bordered = new Set(replay.shapes.filter((shape) => shape.style === "border").map((shape) => shape.anchor));
    this.environment = new Environment(this.scene, arena.noise);
    this.map = new ArenaMap(this.renderer, this.scene, arena, this.environment);
    this.shapes = new GroundShapes(replay.shapes, arena.noise, (point, start) => arena.groundAt(point, start), (x, z) => arena.slopeAt(x, z), (position) => arena.standingAt(position), arena.drape);
    this.links = new Links(replay.links, arena.noise);
    this.thrown = new ThrownThings(replay.thrown ?? []);
    this.scene.add(this.thrown.group);
    this.domes = new Domes(arena.noise);
    this.portals = new Portals((point, start) => arena.groundAt(point, start));
    this.headMarks = new HeadMarks(replay.actors);
    this.markers = new SquadMarkers(replay.squadMarkers);
    this.scene.add(arena.group, this.environment.group, this.markers.group, this.shapes.mesh, this.shapes.vines.group, this.links.mesh, this.lights.mesh, this.orbs.mesh, this.selection, this.targetRing, this.domes.group, this.portals.mesh, this.headMarks.group);

    const idle = idleActorsOf(replay);
    this.views = replay.actors.map((actor) => {
      return new ActorView(actor, model, this.scene, replay.bosses.includes(actor.id), idle.has(actor.id));
    });
    for (const view of this.views) view.prepare();
    this.skillLights = new SkillLights(replay, this.lights, this.orbs, (actor) => this.views[actor]?.place, (actor) => this.showsEffectsOf(actor), (...effect) => arena.sinkAt(...effect));
    this.camera = new CameraRig(this.canvas);

    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.55, 0.82);
    this.composer.addPass(new RenderPass(this.scene, this.camera.camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.resize();
  }

  /** Leaves out everybody with one of these roles, the players and their minions, and also what they all do. */
  hide(roles: ActorRole[], players: ReadonlySet<number>): void {
    for (const view of this.views) {
      view.isWanted = !roles.includes(view.actor.role);
      view.isConcealed = players.has(view.actor.id) || players.has(view.actor.master);
    }
    /* like after a jump nobody fades, as nothing changes while the replay is paused */
    this.lastTime = Number.NaN;
  }

  isWanted(actor: number): boolean {
    const view = this.views[actor];
    return !view || (view.isWanted && !view.isConcealed);
  }

  private showsEffectsOf(actor: number): boolean {
    return this.isWanted(actor) && (this.showsOthersEffects || !this.isOfAnotherPlayer(actor));
  }

  /** Another player than the selected one, or one of their minions */
  private isOfAnotherPlayer(actor: number): boolean {
    const own = this.views[actor]?.actor;
    const owner = own && own.master >= 0 ? this.views[own.master]?.actor : own;
    return owner?.kind === "player" && owner.id !== this.selected;
  }

  isConcealed(actor: number): boolean {
    return this.views[actor]?.isConcealed ?? false;
  }

  setQuality(quality: Quality): void {
    this.quality = quality;
    this.bloom.enabled = quality.bloom;
    this.renderer.shadowMap.enabled = quality.shadows;
    /* also those who are not there at the moment */
    for (const root of [this.scene, ...this.views.flatMap(({ body }) => (body ? [body.root, body.loose ?? []].flat() : []))]) {
      root.traverse((object) => {
        if (object instanceof Mesh) for (const material of [object.material].flat()) material.needsUpdate = true;
      });
    }
    this.resize();
  }

  /**
   * Draws everything once into a tiny picture while the fight loads. Shaders, shapes and textures only get to the graphics card when they
   * are first drawn, which would stop the replay whenever something new appears.
   */
  warmUp(): void {
    this.environment.apply(this.arena.stageAt(0).theme);
    /* another number of lights would need other shaders */
    const lit = new Set<Object3D>();
    this.scene.traverseVisible((object) => void (object instanceof Light && lit.add(object)));
    /* one of each kind is enough, as there can be hundreds of illusions */
    const samples = [...new Map(this.views.map((view) => [view.actor.kind === "player" ? view : view.actor.speciesId, view])).values()];
    const picture = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    this.renderer.setRenderTarget(picture);
    /* whoever fades has another shader */
    for (const opacity of [0.5, 1]) {
      for (const view of samples) view.exhibit(opacity);
      const undo: (() => void)[] = [];
      this.scene.traverse((object) => {
        const { visible, frustumCulled } = object;
        undo.push(() => void Object.assign(object, { visible, frustumCulled }));
        object.visible = !(object instanceof Light) || lit.has(object);
        object.frustumCulled = false;
        /* effects that are not there yet have no pieces, and nothing would be drawn */
        if (object instanceof InstancedMesh && object.count === 0) {
          object.count = 1;
          undo.push(() => void (object.count = 0));
        } else if (object instanceof Mesh && object.geometry instanceof InstancedBufferGeometry && object.geometry.instanceCount === 0) {
          const { geometry } = object;
          geometry.instanceCount = 1;
          undo.push(() => void (geometry.instanceCount = 0));
        }
      });
      /* first all at once, as the graphics driver does that on several threads */
      this.renderer.compile(this.scene, this.camera.camera);
      this.renderer.render(this.scene, this.camera.camera);
      for (const back of undo) back();
    }
    this.renderer.setRenderTarget(null);
    picture.dispose();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.size.set(width, height);
    const ratio = Math.min(2, window.devicePixelRatio) * this.quality.resolution;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.camera.resize(width, height);
  }

  /**
   * The time is that of the replay in milliseconds, the elapsed time is the real one in seconds.
   * `chosen` is a target that was clicked, or -1.
   */
  render(time: number, elapsed: number, selected: number, target: number, chosen: number): void {
    const step = Math.abs(time - this.lastTime);
    const isJump = !(step < JUMP);
    this.lastTime = time;
    this.selected = selected;
    for (const view of this.views) view.update(time, isJump ? 0 : step / 1000, isJump);

    const followed = this.views[selected];
    const place = this.stagePlace(followed);
    const height = place?.y ?? 0;
    const stage = this.arena.stageAt(height, place);
    this.environment.apply(stage.theme);
    this.arena.show(stage);
    const targetPlace = this.views[target]?.place;
    this.camera.update(elapsed, followed?.place, targetPlace?.isVisible ? targetPlace : undefined, stage);
    for (const view of this.views) view.keepViewClear(this.camera.camera.position, elapsed);

    this.environment.update(time / 1000, this.camera.camera, this.camera.focus);
    this.arena.lookAt(this.camera.focus);
    this.arena.update(time / 1000, this.environment.clearView);
    const hitbox = this.hitboxOf(chosen);
    const standing = this.shapes.update(time, (actor) => this.groundAnchorOf(actor), this.showsPlayerSkills, (shape) => this.isHiddenShape(shape), hitbox);
    this.domes.update(standing.filter((shape) => shape.style === "dome" || shape.style === "sphere"), time, (actor) => this.groundAnchorOf(actor));
    this.portals.update(standing.filter((shape) => shape.style === "portal"), time);
    this.links.update(time, (actor) => this.views[actor]?.place);
    this.thrown.update(time, (actor) => this.showsEffectsOf(actor));
    this.skillLights.update(time);
    this.headMarks.update(time, (actor) => this.anchorOf(actor), this.camera.camera);
    this.markers.update(time);
    this.placeRing(this.selection, followed?.place, 0.75);
    this.placeRing(this.targetRing, target >= 0 && !this.bordered.has(target) && hitbox?.anchor !== target ? targetPlace : undefined, Math.min(6, (targetPlace?.height ?? 1) * 0.34));
    this.map.update(time, stage, height);
    this.composer.render();
    const body = this.outlinesTarget && targetPlace?.isVisible ? this.views[target].body : undefined;
    if (body) this.outline.draw(this.renderer, this.camera.camera, body.root);
  }

  /** The hitbox of a clicked target on the ground. Bosses have their own for as long as they can be attacked. */
  private hitboxOf(chosen: number): GroundShape | undefined {
    const actor = this.views[chosen]?.actor;
    if (!actor || this.bordered.has(chosen) || actor.role === "boss" || actor.hitboxWidth < MIN_RADIUS) return undefined;
    return hitboxBorder(actor.hitboxWidth, [-1e9, 1e9], chosen, [0, 0, 0]);
  }

  /** The place of the followed player, and in the overview that of one in the middle of them */
  private stagePlace(followed: ActorView | undefined): Vector3 | undefined {
    if (this.camera.currentMode === "follow" && (followed?.place.isVisible || followed?.isConcealed)) return followed.place.position;
    const places = this.views.filter((view) => view.actor.kind === "player" && view.pose?.life !== "dead").map((view) => view.place.position);
    return places.sort((a, b) => a.y - b.y)[Math.floor(places.length / 2)];
  }

  private anchorOf(actor: number): ActorPlace | undefined {
    const place = this.views[actor]?.place;
    return place?.isVisible ? place : undefined;
  }

  /** An area of the fight on a hidden player stays, as it is also dangerous for the others. */
  private groundAnchorOf(actor: number): ActorPlace | undefined {
    const view = this.views[actor];
    return view?.place.isVisible || (view?.isConcealed && view.pose) ? view.place : undefined;
  }

  /** What the skills of a hidden player put on the ground */
  private isHiddenShape({ source, anchor, isPlayerSkill, isReflection, onlyFor }: GroundShape): boolean {
    if (onlyFor !== undefined && onlyFor !== this.selected) return true;
    /* portals are not skills in this sense, so they stay */
    if (!this.showsOthersEffects && isPlayerSkill && !isReflection && source !== undefined && this.isOfAnotherPlayer(source)) return true;
    return (source !== undefined && this.isConcealed(source)) || (isPlayerSkill && this.isConcealed(anchor));
  }

  private placeRing(ring: Mesh, place: ActorPlace | undefined, radius: number): void {
    ring.visible = place?.isVisible ?? false;
    if (!place) return;
    ring.position.copy(place.position).y = this.arena.standingAt(place.position) + 0.06;
    ring.scale.setScalar(radius);
  }

  /** The actor at a place on the screen, in pixels of the canvas. Returns -1 if there is none. */
  pick(x: number, y: number): number {
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2((x / this.size.x) * 2 - 1, 1 - (y / this.size.y) * 2), this.camera.camera);
    let nearest = { actor: -1, score: Infinity };
    for (const view of this.views) {
      if (!view.place.isVisible) continue;
      /* players are more interesting than what stands around them */
      const score = view.distanceAlong(raycaster) * (view.actor.kind === "player" ? 0.6 : 1);
      if (score < nearest.score) nearest = { actor: view.actor.id, score };
    }
    return nearest.actor;
  }

  /** Writes the pixels for a point above an actor. Returns false if it is not in the picture. */
  project(point: Vector3, result: Vector2): boolean {
    const projected = point.clone().project(this.camera.camera);
    result.set(((projected.x + 1) / 2) * this.size.x, ((1 - projected.y) / 2) * this.size.y);
    return projected.z < 1 && Math.abs(projected.x) < 1.15 && Math.abs(projected.y) < 1.15;
  }

  dispose(): void {
    this.observer.disconnect();
    this.camera.dispose();
    this.arena.dispose();
    this.composer.dispose();
    this.outline.dispose();
    this.renderer.dispose();
    /* otherwise the memory of the graphics card is only free much later */
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
