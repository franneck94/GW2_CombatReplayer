import { Group, Matrix4, Mesh, Vector3, type Material, type Texture } from "three";
import { encounters } from "../../data/index.ts";
import type { Replay } from "../../replay/model.ts";
import { METERS, toScene } from "../space.ts";
import { loadBlueprint, roundBlueprint, type Blueprint } from "./blueprint.ts";
import { createDetailTexture } from "./floor-texture.ts";
import { buildHall, rectangle, type HallLook } from "./hall.ts";
import { collectSamples, Floor, splitStages, type Sample } from "./heights.ts";
import { buildPlatform } from "./platform.ts";
import { buildProps } from "./props.ts";
import { buildScenery } from "./scenery.ts";
import { findJets, findSinkingPlatforms, WATER_LEVEL, type SinkingPlatform } from "./sinking-platforms.ts";
import { Site } from "./site.ts";
import { findStackedPlatforms, type StackedPlatform } from "./stacked-platforms.ts";
import { buildStream, type Stream } from "./streams.ts";
import { buildSurface, type Surface } from "./surface.ts";
import type { Theme } from "./theme.ts";
import { DEMONIC_REALM, LOCKDOWN, themeOf } from "./themes.ts";

/** Around the positions of the players, for arenas without a picture */
const MARGIN = 350;
/** In meters */
const FLOOR_TOLERANCE = 1;

/** A part of the arena that is far away from the others, like the demonic realm of Deimos */
export interface Stage {
  theme: Theme;
  /** On the ground, in the scene */
  center: Vector3;
  /** In meters */
  radius: number;
  floor: Floor;
}

interface StagePlan {
  blueprint: Blueprint;
  theme: Theme;
  samples: Sample[];
  /** For what is around it, which can be more than this platform. Without it there is nothing. */
  surroundings?: Blueprint;
  /** Instead of the usual platform */
  sinking?: SinkingPlatform[];
  /** Small platforms where the players only pass through, so that the overview does not go there */
  further?: StackedPlatform[];
  decorate?: (group: Group, detail: Texture, surfaceLevel: number) => Stream | void;
}

const DEIMOS_PLATFORM = { x: -8411.7, y: 3089, radius: 1138 };
const DEMONIC_PLATFORM = { x: -8092.6, y: 4177, radius: 1088 };
/** From the map in the game */
const DEIMOS_HALL = [-10800, -7200, -5900, 0].map((value) => value * METERS) as [number, number, number, number];
const JET_SIZE = new Vector3(9, 26, 1);
const DEIMOS_WALLS: HallLook = { stone: 0x59666b, dark: 0x10191c, leaf: 0x2f5a2c, storeys: [2, 4] };

function planDeimos(stages: Sample[][]): StagePlan[] {
  return stages.map((samples): StagePlan => {
    const isRealm = samples[0][2] < -9000;
    const { x, y, radius } = isRealm ? DEMONIC_PLATFORM : DEIMOS_PLATFORM;
    const blueprint = roundBlueprint(x, y, radius);
    return {
      blueprint,
      surroundings: blueprint,
      theme: isRealm ? DEMONIC_REALM : LOCKDOWN,
      samples,
      decorate: isRealm ? undefined : (group, detail, water) => void group.add(buildHall(rectangle(...DEIMOS_HALL), water - 2, DEIMOS_WALLS, detail)),
    };
  });
}

/** The players are on the sinking platforms, so the lowest place for the camera is at the water. */
function planLargos(replay: Replay, theme: Theme, samples: Sample[], picture: Blueprint): StagePlan {
  return {
    blueprint: picture,
    surroundings: picture,
    theme,
    samples: samples.map(([x, y]) => [x, y, WATER_LEVEL - theme.below.depth]),
    sinking: findSinkingPlatforms(replay.actors, picture),
    decorate: (group, detail, water) => {
      const places = findJets(picture).flatMap(([x, y]) => [0, 1].map((turn) => new Matrix4().makeRotationY((turn * Math.PI) / 2).scale(JET_SIZE).setPosition(x * METERS, water, -y * METERS)));
      const jets = buildStream("steam", 0xbfe8ff, places, detail);
      group.add(jets.mesh);
      return jets;
    },
  };
}

/** The circle where the players were almost all of the time */
function areaOf(samples: Sample[]): { x: number; y: number; radius: number } {
  const range = (values: number[]) => {
    const sorted = values.sort((a, b) => a - b);
    const last = sorted.length - 1;
    return [sorted[Math.floor(last * 0.01)], sorted[Math.ceil(last * 0.99)]];
  };
  const [left, right] = range(samples.map(([x]) => x));
  const [bottom, top] = range(samples.map(([, y]) => y));
  return { x: (left + right) / 2, y: (bottom + top) / 2, radius: Math.hypot(right - left, top - bottom) / 2 + MARGIN };
}

async function planStages(replay: Replay, stages: Sample[][]): Promise<StagePlan[]> {
  if (replay.encounter === "Deimos") return planDeimos(stages);
  const info = encounters[replay.bossId];
  const theme = themeOf(info);
  const picture = info?.arena && (await loadBlueprint(info.arena, stages[0].filter((_, index) => index % 20 === 0).map(([x, y]) => [x, y])));
  if (picture && replay.encounter === "Sabir") {
    const { large, small } = findStackedPlatforms(stages.flat(), picture);
    if (large.length > 0) return large.map((platform, index) => ({ ...platform, theme, ...(index === 0 && { surroundings: picture, further: small }) }));
  }
  if (picture && replay.encounter === "TwinLargos") return [planLargos(replay, theme, stages.flat(), picture)];
  return stages.map((samples) => {
    const isOnPicture = picture && samples.filter(([x, y]) => picture.isGround(x, y)).length > samples.length * 0.5;
    const { x, y, radius } = areaOf(samples);
    const blueprint = isOnPicture ? picture : roundBlueprint(x, y, radius);
    return { blueprint, surroundings: blueprint, theme, samples };
  });
}

export class Arena {
  readonly group = new Group();
  readonly noise = createDetailTexture();
  readonly stages: Stage[] = [];
  private readonly surfaces: Surface[] = [];
  private readonly streams: Stream[] = [];
  private readonly sinking: { platform: SinkingPlatform; group: Group }[] = [];

  static async build(replay: Replay): Promise<Arena> {
    const arena = new Arena();
    const samples = collectSamples(replay.actors);
    const stages = samples.length > 0 ? splitStages(samples) : [[[0, 0, 0] as Sample]];
    const plans = await planStages(replay, stages);
    for (const plan of plans) arena.addStage(plan);
    plans.forEach((plan, index) => arena.addSurroundings(plan, arena.stages[index], index === 0));
    return arena;
  }

  private addStage({ blueprint, theme, samples, sinking, further = [] }: StagePlan): void {
    const floor = new Floor(samples, blueprint);
    const [minX, minY, maxX, maxY] = blueprint.rect;
    if (!sinking) this.group.add(buildPlatform(blueprint, floor, theme.platform, this.noise));
    for (const platform of further) this.group.add(buildPlatform(platform.blueprint, new Floor(platform.samples, platform.blueprint), theme.platform, this.noise));
    for (const platform of sinking ?? []) {
      const group = buildPlatform(platform.blueprint, new Floor([[0, 0, platform.level]], platform.blueprint), theme.platform, this.noise);
      this.group.add(group);
      this.sinking.push({ platform, group });
    }
    const area = areaOf(samples);
    this.stages.push({ theme, center: toScene([area.x, area.y, floor.level]), radius: Math.min(area.radius, Math.max(maxX - minX, maxY - minY) / 2) * METERS, floor });
  }

  private addSurroundings({ surroundings, decorate }: StagePlan, { theme, floor, center }: Stage, isMain: boolean): void {
    if (!surroundings) return;
    const surface = buildSurface(theme, this.noise);
    const level = -((theme.below.kind === "ground" ? floor.lowest : floor.level) + theme.below.depth) * METERS;
    const site = new Site(surroundings, level, center.y, Math.max(...this.stages.filter((stage) => stage.theme === theme).map((stage) => stage.center.y)));
    surface.object.position.set(site.center.x, level, site.center.z);
    this.group.add(surface.object, buildProps(theme.props, site, this.noise));
    /* the other stages are smaller parts of the same place */
    if (isMain) {
      const scenery = buildScenery(theme.scenery ?? [], site, this.noise);
      this.group.add(scenery.group);
      this.streams.push(...scenery.streams);
    }
    const stream = decorate?.(this.group, this.noise, level);
    if (stream) this.streams.push(stream);
    this.surfaces.push(surface);
  }

  /** The logs round the place of effects, so they can be slightly below the floor. In the game and in the scene as height. */
  floorAt([x, y, z]: [number, number, number]): number {
    const height = -z * METERS;
    const floor = -this.stageAt(height).floor.at(x, y) * METERS;
    return Math.abs(height - floor) < FLOOR_TOLERANCE ? floor : height;
  }

  /** How far the ground at a place in the game sinks between two times in milliseconds, in meters */
  sinksBetween(x: number, y: number, from: number, to: number): number {
    const platform = this.sinking.find((sinking) => sinking.platform.blueprint.isGround(x, y))?.platform;
    return platform ? (platform.depthAt(to) - platform.depthAt(from)) * METERS : 0;
  }

  /** The one at this height in the scene */
  stageAt(height: number): Stage {
    return this.stages.reduce((nearest, stage) => (Math.abs(stage.center.y - height) < Math.abs(nearest.center.y - height) ? stage : nearest));
  }

  /** The time is in seconds, and the clear view is how much further away the fog starts. */
  update(time: number, clearView: number): void {
    for (const surface of this.surfaces) surface.update(time, clearView);
    for (const stream of this.streams) stream.update(time);
    for (const { platform, group } of this.sinking) group.position.y = -platform.depthAt(time * 1000) * METERS;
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
