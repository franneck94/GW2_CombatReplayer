/* One of the two compared logs: its arena from above, without the 3D scene */
import { PerspectiveCamera, PMREMGenerator, Scene, Vector3, ACESFilmicToneMapping, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Minimap, type Dot } from "../hud/minimap.ts";
import type { Replay } from "../replay/model.ts";
import { idleActorsOf, presenceOf } from "../scene/actors/presence.ts";
import { PoseReader } from "../scene/actors/pose.ts";
import { ArenaMap } from "../scene/arena-map.ts";
import { Arena } from "../scene/arena/arena.ts";
import { Environment } from "../scene/arena/environment.ts";
import { toScene } from "../scene/space.ts";

/** Of the map, in pixels. It is scaled to the size of its half. */
export const MAP_SIZE = 800;

/** One for both maps, as the browser only gives a few of them */
export function createMapRenderer(): WebGLRenderer {
  const renderer = new WebGLRenderer({ powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setSize(MAP_SIZE, MAP_SIZE, false);
  return renderer;
}

export class CompareMap {
  readonly minimap: Minimap;
  private readonly map: ArenaMap;
  private readonly environment: Environment;
  private readonly dots: Dot[];
  private readonly updates: ((time: number) => void)[];

  /** The one who was clicked, or -1 */
  selected = -1;

  static async create(renderer: WebGLRenderer, replay: Replay, onSelect: (actor: number) => void, onProgress: (percent: number) => void): Promise<CompareMap> {
    return new CompareMap(renderer, replay, await Arena.build(replay, onProgress), onSelect);
  }

  private constructor(
    renderer: WebGLRenderer,
    private readonly replay: Replay,
    private readonly arena: Arena,
    onSelect: (actor: number) => void,
  ) {
    const scene = new Scene();
    const generator = new PMREMGenerator(renderer);
    scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    generator.dispose();
    this.environment = new Environment(scene, arena.noise);
    this.map = new ArenaMap(renderer, scene, arena, this.environment, MAP_SIZE);
    scene.add(arena.group, this.environment.group);

    const idle = idleActorsOf(replay);
    const bosses = new Set(replay.bosses);
    this.updates = [];
    this.dots = replay.actors.map((actor) => {
      const reader = new PoseReader(actor);
      const dot: Dot = { actor, isPresent: false, place: { position: new Vector3(), facing: 0, isVisible: false } };
      this.updates.push((time) => {
        const { opacity, isPresent } = idle.has(actor.id) ? { opacity: 0, isPresent: false } : presenceOf(actor, time, bosses.has(actor.id));
        dot.isPresent = isPresent;
        dot.place.isVisible = opacity > 0 && reader.read(time) !== undefined;
        if (!dot.place.isVisible) return;
        toScene(reader.position, dot.place.position);
        dot.place.facing = reader.facing;
      });
      return dot;
    });
    this.minimap = new Minimap(replay, arena, this.map, (_x, _z, actor) => onSelect(actor), MAP_SIZE, true);
  }

  /** The boss whose health is shown: one that is there, otherwise one at its last known place */
  get target(): Dot | undefined {
    const bosses = this.replay.bosses.map((id) => this.dots[id]).filter((dot) => dot?.place.isVisible);
    return bosses.find((dot) => dot.isPresent) ?? bosses[0];
  }

  draw(time: number): void {
    for (const update of this.updates) update(time);
    this.minimap.update(time, this.dots, this.selected, this.replay.bosses);
    /* the arena is where most of the players are */
    const places = this.dots.filter((dot) => dot.actor.kind === "player" && dot.place.isVisible).map((dot) => dot.place.position).sort((a, b) => a.y - b.y);
    const place = places[Math.floor(places.length / 2)];
    const stage = this.arena.stageAt(place?.y ?? 0, place);
    this.environment.apply(stage.theme);
    this.arena.show(stage);
    this.arena.lookAt(stage.center);
    /* only for the direction of the sun */
    this.environment.update(time / 1000, new PerspectiveCamera(), stage.center);
    this.map.update(time, stage, place?.y ?? 0);
  }

  dispose(): void {
    this.arena.dispose();
  }
}
