/*
 * The platforms of the Twin Largos sink into the water as soon as somebody fights on them.
 * The log does not say so, but everybody on a platform sinks with it.
 */
import type { Actor } from "../../replay/model.ts";
import { areaOf, cutOut, outlineBlueprint, type Blueprint } from "./blueprint.ts";
import { median } from "./heights.ts";

/** Heights in the game get smaller higher up. */
export const WATER_LEVEL = -330;
const START_LEVEL = -1321;
/** Below the water nobody sees it anymore. */
const MAX_DEPTH = 1150;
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

export function findSinkingPlatforms(actors: Actor[], picture: Blueprint): SinkingPlatform[] {
  const players = actors.filter((actor) => actor.kind === "player");
  return picture.outlines
    .filter((outline) => areaOf(outline) > MIN_AREA)
    .map((outline) => {
      const { rect } = outlineBlueprint(outline);
      const blueprint = outlineBlueprint(outline, cutOut(picture, rect));
      return { blueprint, level: START_LEVEL, depthAt: depthFrom(heightsOn(blueprint, players)) };
    });
}

/** The middle of each water jet */
export function findJets(picture: Blueprint): [x: number, y: number][] {
  return picture.outlines
    .filter((outline) => areaOf(outline) > 0 && areaOf(outline) <= MIN_AREA)
    .map((outline) => outlineBlueprint(outline).rect)
    .map(([minX, minY, maxX, maxY]) => [(minX + maxX) / 2, (minY + maxY) / 2]);
}
