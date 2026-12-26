/*
 * The platforms of the Twin Largos sink into the water as soon as somebody fights on them.
 * Logs before November 2026 do not say so, but everybody on a platform sinks with it.
 */
import { Group } from "three";
import type { Actor, Fixture, Replay } from "../../replay/model.ts";
import { METERS } from "../space.ts";
import { areaOf, cutOut, outlineBlueprint, type Blueprint } from "./blueprint.ts";
import { heightOf, type FixtureStyle, type Parts } from "./fixtures/parts.ts";
import { Floor, median } from "./heights.ts";
import { buildPlatform } from "./platform.ts";
import { buildCarriers } from "./water-jets.ts";

/** Heights in the game get smaller higher up. */
export const WATER_LEVEL = 0;
const START_LEVEL = -1321;
/** Below the water nobody sees it anymore. */
const MAX_DEPTH = 1350;
/** Smaller outlines are the water jets that lead to the next platform. */
const MIN_AREA = 500_000;
/** In milliseconds */
const STEP = 5000;
const MIN_SAMPLES = 6;
const MIN_STEPS = 4;

export interface SinkingPlatform {
  blueprint: Blueprint;
  /** At the start */
  level: number;
  /** How far it has sunk after this time in milliseconds */
  depthAt(time: number): number;
}

/** The usual height of the players on a platform, every few seconds */
function heightsOn(blueprint: Blueprint, players: Actor[]): { time: number; height: number }[] {
  const steps = new Map<number, number[]>();
  for (const { path } of players) {
    path.times.forEach((time, index) => {
      const [x, y, z] = path.points.subarray(index * 3, index * 3 + 3);
      if (!blueprint.isGround(x, y)) return;
      const step = Math.floor(time / STEP);
      steps.set(step, [...(steps.get(step) ?? []), z]);
    });
  }
  return [...steps]
    .filter(([, heights]) => heights.length >= MIN_SAMPLES)
    .map(([step, heights]) => ({ time: (step + 0.5) * STEP, height: median(heights) }))
    .sort((a, b) => a.time - b.time);
}

function depthFrom(heights: { time: number; height: number }[]): SinkingPlatform["depthAt"] {
  if (heights.length < MIN_STEPS) return () => 0;
  /* always the same speed, so a few players in the air do not matter */
  const half = heights.length >> 1;
  const speed = median(heights.slice(half).map(({ time, height }, index) => (height - heights[index].height) / (time - heights[index].time)));
  const start = median(heights.map(({ time, height }) => time - (height - START_LEVEL) / speed));
  return (time) => Math.min(MAX_DEPTH, Math.max(0, (time - start) * speed));
}

/** From the recorded way of the platform */
function depthOf(fixture: Fixture): SinkingPlatform["depthAt"] {
  const start = heightOf(fixture, 0);
  return (time) => Math.min(MAX_DEPTH, Math.max(0, heightOf(fixture, time) - start));
}

export function findSinkingPlatforms({ actors, fixtures }: Pick<Replay, "actors" | "fixtures">, picture: Blueprint): SinkingPlatform[] {
  const players = actors.filter((actor) => actor.kind === "player");
  return picture.outlines
    .filter((outline) => areaOf(outline) > MIN_AREA)
    .map((outline) => {
      const { rect } = outlineBlueprint(outline);
      const blueprint = outlineBlueprint(outline, cutOut(picture, rect));
      const fixture = fixtures.find(({ kind, path }) => kind === "sinking" && blueprint.isGround(path.points[0], path.points[1]));
      return { blueprint, level: START_LEVEL, depthAt: fixture ? depthOf(fixture) : depthFrom(heightsOn(blueprint, players)) };
    });
}

export function buildSinkingPlatforms(platforms: SinkingPlatform[], { theme, detail }: FixtureStyle): Parts {
  const object = new Group();
  const thickness = theme.platform.depth + (theme.platform.band?.height ?? 0);
  const groups = platforms.map(({ blueprint, level, depthAt }) => {
    const group = buildPlatform(blueprint, new Floor([[0, 0, level]], blueprint, true), theme.platform);
    /* they sink into the water together with the platform */
    const [minX, minY, maxX, maxY] = blueprint.rect;
    const carriers = buildCarriers(((maxX - minX) / 2) * METERS, (WATER_LEVEL - level - thickness) * METERS, detail);
    carriers.object.position.set(((minX + maxX) / 2) * METERS, -(level + thickness) * METERS, (-(minY + maxY) / 2) * METERS);
    object.add(group.add(carriers.object));
    return { group, carriers, depthAt };
  });
  return {
    object,
    grounds: platforms.map(({ blueprint, level, depthAt }) => ({ level, contains: blueprint.isGround, heightAt: (time) => level + depthAt(time) })),
    update: (time) => {
      for (const { group, carriers, depthAt } of groups) {
        group.position.y = -depthAt(time) * METERS;
        carriers.update(time / 1000);
      }
    },
  };
}

/** The middle of each water jet */
export function findJets(picture: Blueprint): [x: number, y: number][] {
  return picture.outlines
    .filter((outline) => areaOf(outline) > 0 && areaOf(outline) <= MIN_AREA)
    .map((outline) => outlineBlueprint(outline).rect)
    .map(([minX, minY, maxX, maxY]) => [(minX + maxX) / 2, (minY + maxY) / 2]);
}
