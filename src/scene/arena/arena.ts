import { Group, Mesh, Vector3, type Material } from "three";
import type { Replay } from "../../replay/model.ts";
import { METERS, toScene } from "../space.ts";
import { buildFixtures } from "./fixtures/index.ts";
import type { MovingGround, Parts } from "./fixtures/parts.ts";
import { createDetailTexture } from "./floor-texture.ts";
import { Floor } from "./heights.ts";
import { areaOf, planStages, type StagePlan } from "./plans.ts";
import { buildPlatform } from "./platform.ts";
import { buildProps } from "./props.ts";
import { buildScenery } from "./scenery.ts";
import { Site } from "./site.ts";
import { buildSurface, type Surface } from "./surface.ts";
import type { Theme } from "./theme.ts";

/** In meters */
const FLOOR_TOLERANCE = 1;
/** In inches */
const GROUND_TOLERANCE = 45;
/** In meters. This far away the ground around an arena does not have its hills anymore. */
const HILLS_END = 70;

type Point = [x: number, y: number, z: number];

/** A part of the arena that is far away from the others, like the demonic realm of Deimos */
export interface Stage {
  theme: Theme;
  /** On the ground, in the scene */
  center: Vector3;
  /** In meters */
  radius: number;
  floor: Floor;
  /** The lowest height of the ground, in the scene */
  bottom: number;
}

export class Arena {
  readonly group = new Group();
  readonly noise = createDetailTexture();
  readonly stages: Stage[] = [];
  private readonly surfaces: Surface[] = [];
  private readonly parts: Parts[] = [];
  private readonly grounds: MovingGround[] = [];

  static async build(replay: Replay): Promise<Arena> {
    const arena = new Arena();
    const plans = await planStages(replay);
    for (const plan of plans) arena.addStage(plan);
    plans.forEach((plan, index) => arena.addSurroundings(plan, arena.stages[index], index === 0));
    for (const parts of buildFixtures(replay.fixtures, { theme: plans[0].theme, detail: arena.noise })) arena.addParts(parts);
    arena.update(0, 0);
    return arena;
  }

  private addParts(parts: Parts | undefined): void {
    if (!parts) return;
    this.group.add(parts.object);
    this.parts.push(parts);
    this.grounds.push(...(parts.grounds ?? []));
  }

  private addStage({ blueprint, theme, samples, buildGround, further = [], lowest }: StagePlan): void {
    const { noise: detail } = this;
    const floor = new Floor(samples, blueprint, theme.platform.isFlat);
    const [minX, minY, maxX, maxY] = blueprint.rect;
    if (buildGround) this.addParts(buildGround(floor.level, { theme, detail }));
    else this.group.add(buildPlatform(blueprint, floor, theme.platform, detail));
    for (const platform of further) this.group.add(buildPlatform(platform.blueprint, new Floor(platform.samples, platform.blueprint, true), theme.platform, detail));
    /* players can fall, or start somewhere else */
    const onGround = samples.filter(([x, y]) => blueprint.isGround(x, y));
    const area = areaOf(onGround.length > 0 ? onGround : samples);
    const center = toScene([area.x, area.y, floor.level]);
    const radius = Math.min(area.radius, Math.max(maxX - minX, maxY - minY) / 2) * METERS;
    this.stages.push({ theme, center, radius, floor, bottom: lowest === undefined ? center.y : -lowest * METERS });
  }

  private addSurroundings({ surroundings, decorate }: StagePlan, { theme, floor, center }: Stage, isMain: boolean): void {
    if (!surroundings) return;
    const level = -(floor.level + theme.below.depth) * METERS;
    const top = Math.max(...this.stages.filter((stage) => stage.theme === theme).map((stage) => stage.center.y));
    const site: Site = new Site(surroundings, level, center.y, top, theme.below.kind === "ground" && !floor.isFlat ? (x, z) => this.hillAt(site, floor, theme.below.depth, x, z) : undefined);
    const surface = buildSurface(theme, site, this.noise);
    surface.object.position.set(site.center.x, level, site.center.z);
    this.group.add(surface.object, buildProps(theme.props, site, this.noise));
    this.surfaces.push(surface);
    /* the other stages are smaller parts of the same place */
    if (isMain) this.addParts(buildScenery(theme.scenery ?? [], site, this.noise));
    this.addParts(decorate?.({ theme, detail: this.noise }, level));
  }

  /** The ground around an uneven floor goes up and down together with it. */
  private hillAt({ center, surface }: Site, floor: Floor, depth: number, x: number, z: number): number {
    const away = Math.min(1, Math.max(0, Math.hypot(x - center.x, z - center.z) - HILLS_END) / HILLS_END);
    const near = -(floor.at(x / METERS, -z / METERS) + depth) * METERS;
    return near + (surface - near) * away * away * (3 - 2 * away);
  }

  /** The moving ground below something that happened there. The times are in milliseconds. */
  private movingGround([x, y, z]: Point, start: number): MovingGround | undefined {
    return this.grounds.find((ground) => (Math.abs(ground.level - z) < GROUND_TOLERANCE || Math.abs(ground.heightAt(start) - z) < GROUND_TOLERANCE) && ground.contains(x, y, start));
  }

  /** The height of the ground below something that started at this time, in the scene. It can change, as some platforms move. */
  groundAt(point: Point, start: number): (time: number) => number {
    const ground = this.movingGround(point, start);
    if (ground) return (time) => -ground.heightAt(time) * METERS;
    /* the logs round the place of effects, so they can be slightly below the floor */
    const height = -point[2] * METERS;
    const floor = -this.stageAt(height).floor.at(point[0], point[1]) * METERS;
    const fixed = Math.abs(height - floor) < FLOOR_TOLERANCE ? floor : height;
    return () => fixed;
  }

  /** How much lower than it was logged something on the ground is, in meters */
  sinkAt(point: Point, start: number, time: number): number {
    const ground = this.grounds.length > 0 ? this.movingGround(point, start) : undefined;
    return ground ? (ground.heightAt(time) - point[2]) * METERS : 0;
  }

  /** The one at this height in the scene */
  stageAt(height: number): Stage {
    return this.stages.reduce((nearest, stage) => (Math.abs(stage.center.y - height) < Math.abs(nearest.center.y - height) ? stage : nearest));
  }

  /** The time is in seconds, and the clear view is how much further away the fog starts. */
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
  }
}
