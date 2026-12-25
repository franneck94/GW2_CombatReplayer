import { Group, Mesh, Vector3, type Material, type Texture } from "three";
import { encounters } from "../../data/index.ts";
import type { Replay } from "../../replay/model.ts";
import { METERS, toScene } from "../space.ts";
import { loadBlueprint, roundBlueprint, type Blueprint } from "./blueprint.ts";
import { createDetailTexture } from "./floor-texture.ts";
import { collectSamples, Floor, splitStages, type Sample } from "./heights.ts";
import { buildPlatform } from "./platform.ts";
import { buildProps } from "./props.ts";
import { buildRuinsHall } from "./ruins-hall.ts";
import { buildSurface, type Surface } from "./surface.ts";
import { DEMONIC_REALM, LOCKDOWN, themeOf, type Theme } from "./themes.ts";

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
  decorate?: (group: Group, detail: Texture, surfaceLevel: number) => void;
}

const DEIMOS_PLATFORM = { x: -8411.7, y: 3089, radius: 1138 };
const DEMONIC_PLATFORM = { x: -8092.6, y: 4177, radius: 1088 };
/** From the map in the game */
const DEIMOS_HALL = { minX: -10800, minY: 0, maxX: -5900, maxY: 7200 };

function planDeimos(stages: Sample[][]): StagePlan[] {
  return stages.map((samples): StagePlan => {
    const isRealm = samples[0][2] < -9000;
    const { x, y, radius } = isRealm ? DEMONIC_PLATFORM : DEIMOS_PLATFORM;
    return {
      blueprint: roundBlueprint(x, y, radius),
      theme: isRealm ? DEMONIC_REALM : LOCKDOWN,
      samples,
      decorate: isRealm ? undefined : (group, detail, water) => void group.add(buildRuinsHall(DEIMOS_HALL, water, detail)),
    };
  });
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
  return stages.map((samples) => {
    const isOnPicture = picture && samples.filter(([x, y]) => picture.isGround(x, y)).length > samples.length * 0.5;
    const { x, y, radius } = areaOf(samples);
    return { blueprint: isOnPicture ? picture : roundBlueprint(x, y, radius), theme, samples };
  });
}

export class Arena {
  readonly group = new Group();
  readonly noise = createDetailTexture();
  readonly stages: Stage[] = [];
  private readonly surfaces: Surface[] = [];

  static async build(replay: Replay): Promise<Arena> {
    const arena = new Arena();
    const samples = collectSamples(replay.actors);
    const stages = samples.length > 0 ? splitStages(samples) : [[[0, 0, 0] as Sample]];
    for (const plan of await planStages(replay, stages)) arena.addStage(plan);
    return arena;
  }

  private addStage({ blueprint, theme, samples, decorate }: StagePlan): void {
    const floor = new Floor(samples, blueprint.rect);
    const [minX, minY, maxX, maxY] = blueprint.rect;
    const group = new Group();
    group.add(buildPlatform(blueprint, floor, theme.platform, this.noise));

    const surface = buildSurface(theme, this.noise);
    const surfaceLevel = -((theme.below.kind === "ground" ? floor.lowest : floor.level) + theme.below.depth) * METERS;
    const area = areaOf(samples);
    const center = toScene([area.x, area.y, floor.level]);
    surface.object.position.set(((minX + maxX) / 2) * METERS, surfaceLevel, (-(minY + maxY) / 2) * METERS);
    group.add(surface.object, buildProps(theme.props, blueprint, surfaceLevel, center.y, this.noise));
    decorate?.(group, this.noise, surfaceLevel);

    this.surfaces.push(surface);
    this.group.add(group);
    this.stages.push({ theme, center, radius: Math.min(area.radius, Math.max(maxX - minX, maxY - minY) / 2) * METERS, floor });
  }

  /** The logs round the place of effects, so they can be slightly below the floor. In the game and in the scene as height. */
  floorAt([x, y, z]: [number, number, number]): number {
    const height = -z * METERS;
    const floor = -this.stageAt(height).floor.at(x, y) * METERS;
    return Math.abs(height - floor) < FLOOR_TOLERANCE ? floor : height;
  }

  /** The one at this height in the scene */
  stageAt(height: number): Stage {
    return this.stages.reduce((nearest, stage) => (Math.abs(stage.center.y - height) < Math.abs(nearest.center.y - height) ? stage : nearest));
  }

  /** In seconds */
  update(time: number): void {
    for (const surface of this.surfaces) surface.update(time);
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
