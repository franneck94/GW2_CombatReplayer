import { Group, type Material, Mesh, type Object3D, Vector3 } from "three";
import { encounters } from "../../data/index.ts";
import type { Replay } from "../../replay/model.ts";
import { METERS, toScene } from "../space.ts";
import { loadBakedFloor, type BakedFloor } from "./baked-floor.ts";
import { createDrape, type Drape } from "./drape.ts";
import { buildFixtures } from "./fixtures/index.ts";
import { ease, type Ledge, type MovingGround, type Parts } from "./fixtures/parts.ts";
import { createDetailTexture } from "./floor-texture.ts";
import { heightOf } from "./ground-rows.ts";
import { Floor } from "./heights.ts";
import { areaOf, planStages, type StagePlan } from "./plans.ts";
import { buildPlatform } from "./platform.ts";
import { buildProps } from "./props.ts";
import { buildScenery } from "./scenery.ts";
import { FOCUS, Site } from "./site.ts";
import { buildSurface, type Surface } from "./surface.ts";
import type { Theme } from "./theme.ts";

/** In meters */
const FLOOR_TOLERANCE = 1;
/** In inches */
const GROUND_TOLERANCE = 45;
/** How far below a ledge something can be logged that happens on it, also in inches. Above it, it falls like onto any floor. */
const LEDGE_TOLERANCE = 200;
/** Effects can be logged in the air, also in inches. On a platform that sinks this gets more over time. */
const MAX_FALL = 1200;
/** In meters. Platforms that are further above are not a part of the same floor. */
const SAME_FLOOR = 15;
/** What happens a bit next to a platform still belongs to it. Also in inches */
const EDGE = 150;
const AROUND = [[0, 0], [EDGE, 0], [-EDGE, 0], [0, EDGE], [0, -EDGE]];
/** In meters from the edge. Further away the ground around an arena does not follow its floor anymore. */
const [HILLS_START, HILLS_END] = [30, 100];
/** The same for ground that gets higher around the arena */
const [RISE_START, RISE_END] = [2, 34];
/** How much deeper the ground is below a floor, so that it never comes through */
const HIDDEN = 1.1;

/** In meters. The water and walls around a stage that is so much higher would hide a lower one from a camera far above it. */
const FAR_ABOVE = 60;

type Point = [x: number, y: number, z: number];

/** A part of the arena that is far away from the others, like the demonic realm of Deimos */
export interface Stage {
  theme: Theme;
  /** On the ground, in the scene */
  center: Vector3;
  /** In meters */
  radius: number;
  floor: Floor;
  /** It is one of several parts of a long way. */
  isOnWay?: boolean;
  isApart?: boolean;
  /** Whether there is a floor at a place in the game */
  isGround(x: number, y: number): boolean;
  /** What is around it */
  surroundings: Group;
  /** The height of the ground at a place in the scene */
  bottomAt(x: number, z: number): number;
}

export class Arena {
  readonly group = new Group();
  readonly noise = createDetailTexture();
  readonly stages: Stage[] = [];
  /** Only with an uneven floor that does not move */
  drape?: Drape;
  private readonly surfaces: Surface[] = [];
  private readonly parts: Parts[] = [];
  private readonly grounds: MovingGround[] = [];
  private readonly ledges: Ledge[] = [];
  private readonly unbuiltScenery: (() => Object3D)[] = [];
  private readonly scenery: Object3D[] = [];

  static async build(replay: Replay, onProgress: (percent: number) => void = () => {}): Promise<Arena> {
    /* the steps block the page, so it gets a moment to show how far it is */
    const reached = (percent: number) => {
      onProgress(percent);
      return new Promise((resolve) => setTimeout(resolve, 30));
    };
    const arena = new Arena();
    const [plans, baked] = await Promise.all([planStages(replay), loadBakedFloor(encounters[replay.bossId]?.key)]);
    await reached(20);
    const stages: Stage[] = [];
    for (const plan of plans) {
      stages.push(arena.addStage(plan, baked));
      await reached(20 + Math.round((40 * stages.length) / plans.length));
    }
    /* it is on the textures now */
    baked?.image.close();
    for (const [index, plan] of plans.entries()) {
      arena.addSurroundings(plan, stages[index], plans.findIndex(({ theme }) => theme === plan.theme) === index);
      await reached(60 + Math.round((30 * (index + 1)) / plans.length));
    }
    for (const parts of buildFixtures(replay.fixtures, { theme: plans[0].theme, detail: arena.noise })) arena.addParts(parts);
    if (arena.grounds.length === 0 && !plans[0].blueprint.hasIslands) arena.drape = createDrape(stages[0].floor, plans[0].blueprint);
    arena.update(0, 0);
    return arena;
  }

  /** What stands around is only built once it is wanted, so that slower computers can do without it. */
  setScenery(isShown: boolean): void {
    if (isShown) {
      for (const build of this.unbuiltScenery.splice(0)) {
        const object = build();
        /* the minimap has set its layer on everything that was there before */
        object.traverse((part) => (part.layers.mask = this.group.layers.mask));
        this.scenery.push(object);
      }
    }
    for (const object of this.scenery) object.visible = isShown;
  }

  private addParts(parts: Parts | undefined): void {
    if (!parts) return;
    this.group.add(parts.object);
    this.parts.push(parts);
    this.grounds.push(...(parts.grounds ?? []));
    this.ledges.push(...(parts.ledges ?? []));
  }

  /** Returns the first part of the platform. */
  private addStage({ blueprint, theme, samples, buildGround, further = [], lowest, rooms, isWay, isApart, floor: known }: StagePlan, baked?: BakedFloor): Stage {
    const floor = known ?? new Floor(samples, blueprint, theme.platform.isFlat);
    const [minX, minY, maxX, maxY] = blueprint.rect;
    const around = new Group();
    this.group.add(around);
    if (buildGround) this.addParts(buildGround(floor.level, { theme, detail: this.noise }));
    else (isApart ? around : this.group).add(buildPlatform(blueprint, floor, theme.platform, baked));
    for (const platform of further) this.group.add(buildPlatform(platform.blueprint, new Floor(platform.samples, platform.blueprint, true), theme.platform, baked));
    /* players can fall, or start somewhere else */
    const onGround = samples.filter(([x, y]) => blueprint.isGround(x, y));
    const areas = rooms ?? [areaOf(onGround.length > 0 ? onGround : samples)];
    const stages = areas.map(({ x, y, radius }): Stage => ({
      theme, floor, surroundings: around, isOnWay: isWay, isApart, isGround: blueprint.isGround, center: toScene([x, y, rooms ? floor.at(x, y) : floor.level]), radius: Math.min(radius, Math.max(maxX - minX, maxY - minY) / 2) * METERS,
      bottomAt: (sceneX, sceneZ) => -(lowest ?? floor.at(sceneX / METERS, -sceneZ / METERS)) * METERS,
    }));
    this.stages.push(...stages);
    return stages[0];
  }

  private addSurroundings({ surroundings, decorate, isWide, isApart }: StagePlan, { theme, floor, center, surroundings: around }: Stage, isMain: boolean): void {
    if (!surroundings) return;
    const level = -(floor.level + theme.below.depth) * METERS;
    const top = Math.max(...this.stages.filter((stage) => stage.theme === theme).map((stage) => stage.center.y));
    const { ground } = theme.below;
    const hasHills = theme.below.kind === "ground" && (!floor.isFlat || theme.below.rise !== undefined);
    const site: Site = new Site(surroundings, level, center.y, top, ground ? (x, z) => center.y + heightOf(ground, x / METERS, -z / METERS) * METERS : hasHills ? (x, z) => this.hillAt(site, floor, theme.below, x, z) : undefined, (x, z) => -floor.at(x / METERS, -z / METERS) * METERS, isWide);
    const surface = buildSurface(theme, site, this.noise);
    surface.object.position.set(site.center.x, level, site.center.z);
    around.add(surface.object);
    this.unbuiltScenery.push(() => {
      const props = buildProps(theme.props, site);
      around.add(props);
      return props;
    });
    this.surfaces.push(surface);
    /* the other stages with this theme are smaller parts of the same place */
    if (isMain) {
      this.unbuiltScenery.push(() => {
        const parts = buildScenery(theme.scenery ?? [], site, this.noise);
        this.addParts(parts);
        if (isApart) around.add(parts.object);
        return parts.object;
      });
    }
    this.addParts(decorate?.({ theme, detail: this.noise }, level));
  }

  /** The ground around an uneven floor goes up and down together with it. */
  private hillAt(site: Site, floor: Floor, { depth, rise }: Theme["below"], x: number, z: number): number {
    const near = -(floor.at(x / METERS, -z / METERS) + depth) * METERS;
    if (site.isGround({ x, z })) return near - HIDDEN;
    const away = Math.hypot(x - site.center.x, z - site.center.z) - site.radius;
    const height = near + (site.surface - near) * ease((away - HILLS_START) / (HILLS_END - HILLS_START));
    return rise === undefined ? height : height + rise * ease((site.distanceTo({ x, z }) - RISE_START) / (RISE_END - RISE_START));
  }

  /** The moving ground below something that happened there. The times are in milliseconds. */
  private movingGround([x, y, z]: Point, start: number): MovingGround | undefined {
    return this.grounds.find((ground) => (Math.abs(ground.level - z) < GROUND_TOLERANCE || Math.abs(ground.heightAt(start) - z) < GROUND_TOLERANCE) && ground.contains(x, y, start));
  }

  /** The first moving ground on the way down from a place in the air */
  private movingGroundBelow([x, y, z]: Point, start: number): MovingGround | undefined {
    const below = this.grounds
      .map((ground) => ({ ground, fall: ground.heightAt(start) - z }))
      .filter(({ ground, fall }) => fall > 0 && fall < MAX_FALL && AROUND.some(([right, up]) => ground.contains(x + right, y + up, start)));
    return below.sort((a, b) => a.fall - b.fall)[0]?.ground;
  }

  /** The height of the ground below something that started at this time, in the scene. It can change, as some platforms move. */
  groundAt(point: Point, start: number): (time: number) => number {
    const ground = this.movingGround(point, start) ?? this.movingGroundBelow(point, start);
    if (ground) return (time) => -ground.heightAt(time) * METERS;
    const ledge = this.ledges.find(({ level, contains }) => point[2] - level < LEDGE_TOLERANCE && level - point[2] < MAX_FALL && contains(point[0], point[1]));
    if (ledge) {
      const level = ledge.levelAt?.(point[0], point[1]) ?? ledge.level;
      return () => -level * METERS;
    }
    const height = -point[2] * METERS;
    const { floor, isGround } = this.stageAt(height);
    const level = -floor.at(point[0], point[1]) * METERS;
    /* the logs round the place of effects, so they can also be slightly below the floor */
    const isAbove = height > level && height - level < MAX_FALL * METERS && isGround(point[0], point[1]);
    const fixed = isAbove || Math.abs(height - level) < FLOOR_TOLERANCE ? level : height;
    return () => fixed;
  }

  /**
   * The height in the scene of what lies on the ground below somebody. The log can have them a few inches below the floor,
   * like Ura in the middle of her arena, and the areas around them would be hidden under it.
   */
  standingAt(position: { x: number; y: number; z: number }): number {
    if (this.grounds.length > 0) return position.y;
    const below = -this.stageAt(position.y, position).floor.at(position.x / METERS, -position.z / METERS) * METERS - position.y;
    return below > 0 && below < FLOOR_TOLERANCE ? position.y + below : position.y;
  }

  /** How much the ground rises to the east and to the south at a place in the scene. All arenas but a long way are almost flat. */
  slopeAt(x: number, z: number): [east: number, south: number] {
    const { isOnWay, bottomAt } = this.stages[0];
    return isOnWay ? [(bottomAt(x + 1, z) - bottomAt(x - 1, z)) / 2, (bottomAt(x, z + 1) - bottomAt(x, z - 1)) / 2] : [0, 0];
  }

  /** How much lower than it was logged something on the ground is, in meters */
  sinkAt(point: Point, start: number, time: number): number {
    const ground = this.grounds.length > 0 ? this.movingGround(point, start) : undefined;
    return ground ? (ground.heightAt(time) - point[2]) * METERS : 0;
  }

  /** The highest ground around somebody who is at this height in the scene. The time is in milliseconds. */
  topAt(height: number, time: number): number {
    const grounds = this.grounds.map((ground) => -ground.heightAt(time) * METERS).filter((level) => level - height < SAME_FLOOR);
    return Math.max(height, this.stageAt(height).center.y, ...grounds);
  }

  /** Hides what is around the stages high above this one. */
  show({ center, surroundings: shown }: Stage): void {
    /* the parts of a long way have the same surroundings */
    for (const { surroundings } of this.stages) surroundings.visible = this.stages.some((stage) => stage.surroundings === surroundings && (stage.isApart ? surroundings === shown : stage.center.y - center.y < FAR_ABOVE));
  }

  /** The one at this height in the scene. On a long way the nearest part to a place counts. */
  stageAt(height: number, place?: { x: number; z: number }): Stage {
    const distanceTo = ({ center, isOnWay }: Stage) => Math.abs(center.y - height) + (isOnWay && place ? Math.hypot(center.x - place.x, center.z - place.z) : 0);
    return this.stages.reduce((nearest, stage) => (distanceTo(stage) < distanceTo(nearest) ? stage : nearest));
  }

  /** The time is in seconds, and the clear view is how much further away the fog starts. */
  /** Tells what the camera looks at, so that nothing is in front of it. */
  lookAt(place: Vector3): void {
    FOCUS.copy(place);
  }

  update(time: number, clearView: number): void {
    for (const surface of this.surfaces) surface.update(time, clearView);
    for (const parts of this.parts) parts.update(time * 1000);
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as Material[]) material.dispose();
    });
    this.noise.dispose();
    this.drape?.heights.dispose();
  }
}
