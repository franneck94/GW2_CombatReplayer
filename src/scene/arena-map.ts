/* The picture for the minimap: the same arena that is on the screen, seen straight from above */
import { Color, OrthographicCamera, type Scene, type WebGLRenderer } from "three";
import type { Arena, Stage } from "./arena/arena.ts";
import type { Environment } from "./arena/environment.ts";
import { METERS } from "./space.ts";

/** Only the arena and its light are on this one, so the picture is without players and enemies. */
const LAYER = 1;
/** In meters above the ground. What is higher would cover it, like roofs and trees. */
const CUT = 9;
const FAR = 500;
/** In milliseconds. Between two pictures only gates, platforms and the like can move. */
const INTERVAL = 400;
/** The picture shows more than it has to, so that it still fits when the map moves. */
const RESERVE = 1.35;

/** A square in the game, given by its middle */
export interface MapArea {
  x: number;
  y: number;
  length: number;
}

export class ArenaMap {
  readonly picture = document.createElement("canvas");
  /** What is on the picture, as soon as there is one */
  shown: MapArea | undefined;
  /** What has to be on the picture */
  wanted: MapArea | undefined;
  private readonly context = this.picture.getContext("2d")!;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, FAR);
  private readonly background = new Color();
  private stage: Stage | undefined;
  private lastTaken = 0;

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly arena: Arena,
    private readonly environment: Environment,
    /** Of the picture, in pixels of the page */
    private readonly pixels = 400,
  ) {
    for (const part of [arena.group, ...environment.lights]) part.traverse((object) => object.layers.enable(LAYER));
    this.camera.layers.set(LAYER);
    /* north is up */
    this.camera.up.set(0, 0, -1);
  }

  /**
   * Has to happen before the usual picture, as this one is drawn on the same canvas.
   * The time is in milliseconds, and the height is that of the players in the scene.
   */
  update(time: number, stage: Stage, height: number): void {
    const { wanted } = this;
    if (!wanted) return;
    const now = performance.now();
    if (this.stage === stage && this.isShown(wanted) && now - this.lastTaken < INTERVAL) return;
    this.lastTaken = now;
    this.stage = stage;
    this.take(time, this.arena.topAt(height, time) + CUT, { ...wanted, length: wanted.length * RESERVE });
  }

  /** Also not if the picture shows so much more that it would be blurred */
  private isShown({ x, y, length }: MapArea): boolean {
    const { shown } = this;
    if (!shown || shown.length > length * RESERVE * 1.3) return false;
    return Math.max(Math.abs(shown.x - x), Math.abs(shown.y - y)) + length / 2 <= shown.length / 2;
  }

  private take(time: number, top: number, area: MapArea): void {
    const { renderer, camera, environment, arena } = this;
    const canvas = renderer.domElement;
    const ratio = renderer.getPixelRatio();
    const size = Math.floor(Math.min(this.pixels * window.devicePixelRatio, canvas.width, canvas.height));
    if (size < 1) return;
    const reach = (area.length / 2) * METERS;
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    camera.updateProjectionMatrix();
    camera.position.set(area.x * METERS, top, -area.y * METERS);
    camera.lookAt(camera.position.x, camera.position.y - 1, camera.position.z);

    const { autoUpdate } = renderer.shadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, size / ratio, size / ratio);
    /* where nothing is left, as the ground there is higher */
    renderer.setClearColor(this.background.set(this.stage?.theme.below.color ?? 0).multiplyScalar(0.12));
    arena.update(time / 1000, FAR);
    environment.withClearAir(() => renderer.render(this.scene, camera));
    arena.update(time / 1000, environment.clearView);
    renderer.setClearColor(0x000000);
    renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
    renderer.shadowMap.autoUpdate = autoUpdate;

    if (this.picture.width !== size) this.picture.width = this.picture.height = size;
    this.context.drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, size, size);
    this.shown = area;
  }
}
