import { describe, expect, it } from "vitest";
import type { Actor } from "../src/replay/model.ts";
import type { Blueprint, Outline } from "../src/scene/arena/blueprint.ts";
import { Floor, type Sample } from "../src/scene/arena/heights.ts";
import { findJets, findSinkingPlatforms } from "../src/scene/arena/sinking-platforms.ts";
import { findStackedPlatforms, splitLayers } from "../src/scene/arena/stacked-platforms.ts";

const square = (x: number, y: number, size: number): Outline => [[x, y], [x + size, y], [x + size, y + size], [x, y + size]];
const pictureOf = (...outlines: Outline[]): Blueprint => ({ rect: [0, 0, 5000, 5000], isGround: () => true, outlines });
const crowd = (x: number, y: number, z: number, count: number): Sample[] => Array.from({ length: count }, (_, index) => [x + (index % 5) * 10, y + (index % 7) * 10, z]);

describe("platforms above each other", () => {
  it("are found by the height of the players", () => {
    const samples = [...crowd(-12089, 2396, -6544, 300), ...crowd(-13280, 2492, -4002, 200), ...crowd(-11587, 3797, -2273, 100)];
    const { large, small } = findStackedPlatforms(samples, pictureOf([]));
    /* heights in the game get smaller higher up */
    expect(large.map((platform) => platform.samples[0][2])).toEqual([-2273, -4002, -6544]);
    expect(small).toEqual([]);
  });

  it("have small ones between them, with the shape from the picture if there is one", () => {
    const outline = square(-10000, 1500, 600);
    const samples = [...crowd(-12089, 2396, -6544, 300), ...crowd(-9700, 1800, -5900, 30), ...crowd(-13000, 3750, -4200, 30)];
    const { small } = findStackedPlatforms(samples, pictureOf([], outline));
    expect(small.map((platform) => platform.blueprint.outlines[0] === outline)).toEqual([true, false]);
    expect(small[1].blueprint.circle).toBeDefined();
  });

  it("are under every wind, also where nobody stood for long", () => {
    const { small } = findStackedPlatforms(crowd(-12089, 2396, -6544, 300), pictureOf([]), [[-11030, 1530, -940]]);
    expect(small).toHaveLength(1);
  });

  it("are not where somebody only flew past", () => {
    expect(splitLayers([...crowd(0, 0, -5000, 30), ...crowd(0, 0, -4500, 5)])).toHaveLength(1);
  });
});

describe("sinking platforms", () => {
  const [large, jet] = [square(0, 0, 1500), square(3000, 3000, 400)];

  /** Somebody who stands on the large platform while it sinks by 11 units per second */
  function player(from: number, to: number): Actor {
    const times = Int32Array.from({ length: (to - from) / 500 }, (_, index) => from + index * 500);
    const points = Float32Array.from([...times].flatMap((time) => [700, 700, -1321 + ((time - from) / 1000) * 11]));
    return { kind: "player", path: { times, points } } as unknown as Actor;
  }

  it("start with the first player and go on at the same speed", () => {
    const [platform, ...others] = findSinkingPlatforms({ actors: [player(60_000, 100_000)], fixtures: [] }, pictureOf(large, jet));
    expect(others).toEqual([]);
    expect(platform.depthAt(0)).toBe(0);
    expect(platform.depthAt(80_000)).toBeCloseTo(220, -1);
    expect(platform.depthAt(120_000)).toBeCloseTo(660, -1);
    expect(platform.depthAt(10_000_000)).toBeLessThan(2000);
  });

  it("stay at the top if nobody was there", () => {
    expect(findSinkingPlatforms({ actors: [], fixtures: [] }, pictureOf(large))[0].depthAt(100_000)).toBe(0);
  });

  it("have water jets between them", () => {
    expect(findJets(pictureOf(large, jet))).toEqual([[3200, 3200]]);
  });
});

describe("the floor", () => {
  it("is flat on each island, even if many players glide away from it", () => {
    const outlines = [square(0, 0, 1000), square(2000, 0, 1000), square(4000, 0, 1000)];
    const samples = [...crowd(500, 500, -100, 60), ...crowd(2500, 500, -300, 60), ...crowd(2500, 500, -700, 60), ...crowd(4500, 500, -100, 60)];
    const floor = new Floor(samples, { rect: [0, 0, 5000, 1000], outlines });
    expect(floor.at(100, 100)).toBe(-100);
    expect(floor.at(2900, 900)).toBe(-300);
  });
});
