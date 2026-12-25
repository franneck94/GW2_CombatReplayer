/*
 * The platforms of Cardinal Sabir are above each other, but the picture shows all of them from above.
 * This finds out which of them are used and how high they are.
 */
import { cutOut, outlineBlueprint, roundBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import { median, type Sample } from "./heights.ts";

const LAYER = 60;
/** With less, somebody only flew past. */
const MIN_SAMPLES = 20;

/** The three large ones overlap, so their outlines cannot be found in the picture. Only the last one is completely visible. */
const LARGE: [x: number, y: number][] = [[-13280, 2492], [-12089, 2396], [-11587, 3797]];
const LARGE_SIZE = 1640;
const SMALL_RADIUS = 330;
/** The outline from the picture is the right one if it has this share of the players around it. */
const MIN_SHARE = 0.7;

export interface StackedPlatform {
  blueprint: Blueprint;
  samples: Sample[];
}

function square(x: number, y: number): Outline {
  const half = LARGE_SIZE / 2;
  const corners: Outline = [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]];
  /* the walls need more points than the corners */
  return corners.flatMap(([fromX, fromY], index) => {
    const [toX, toY] = corners[(index + 1) % 4];
    return Array.from({ length: 12 }, (_, step): [number, number] => [fromX + ((toX - fromX) * step) / 12, fromY + ((toY - fromY) * step) / 12]);
  });
}

/** Groups of samples at about the same height */
export function splitLayers(samples: Sample[]): Sample[][] {
  const layers: Sample[][] = [];
  for (const sample of samples.toSorted((a, b) => a[2] - b[2])) {
    const layer = layers.at(-1);
    if (layer && sample[2] - layer.at(-1)![2] < LAYER / 2 && sample[2] - layer[0][2] < LAYER * 3) layer.push(sample);
    else layers.push([sample]);
  }
  return layers.filter((layer) => layer.length >= MIN_SAMPLES);
}

/** The lowest of the large platforms is the first one. The small ones are on the way between them. */
export function findStackedPlatforms(samples: Sample[], picture: Blueprint): { large: StackedPlatform[]; small: StackedPlatform[] } {
  const layers = splitLayers(samples);
  const [large, small]: StackedPlatform[][] = [[], []];
  const inside = (blueprint: Blueprint, layer: number) => layers[layer].filter(([x, y]) => blueprint.isGround(x, y));
  /** Takes the samples out of their layer, also those of players who are just leaving the platform. */
  const add = (platforms: StackedPlatform[], blueprint: Blueprint, layer: number) => {
    const { rect } = blueprint;
    platforms.push({ blueprint, samples: inside(blueprint, layer) });
    layers[layer] = layers[layer].filter(([x, y]) => x < rect[0] - SMALL_RADIUS || y < rect[1] - SMALL_RADIUS || x > rect[2] + SMALL_RADIUS || y > rect[3] + SMALL_RADIUS);
  };

  const detail = cutOut(picture, outlineBlueprint(square(...LARGE.at(-1)!)).rect);
  for (const [x, y] of LARGE) {
    const blueprint = outlineBlueprint(square(x, y), detail);
    const counts = layers.map((_, layer) => inside(blueprint, layer).length);
    const most = Math.max(0, ...counts);
    if (most >= MIN_SAMPLES) add(large, blueprint, counts.indexOf(most));
  }
  /* the first outline is that of the large ones together */
  const known = picture.outlines.slice(1).map((outline) => outlineBlueprint(outline));
  for (const layer of layers.keys()) {
    while (layers[layer].length >= MIN_SAMPLES) {
      /* some are hidden in the picture, so they are only round */
      const hidden = roundBlueprint(median(layers[layer].map(([x]) => x)), median(layers[layer].map(([, y]) => y)), SMALL_RADIUS);
      const count = (blueprint: Blueprint) => inside(blueprint, layer).length;
      const [nearest] = known.toSorted((a, b) => count(b) - count(a));
      const best = nearest && count(nearest) >= count(hidden) * MIN_SHARE ? nearest : hidden;
      if (count(best) < MIN_SAMPLES) break;
      add(small, best, layer);
    }
  }
  return { large: large.sort((a, b) => b.samples[0][2] - a.samples[0][2]), small };
}
