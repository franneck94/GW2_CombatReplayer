import { Group, MeshStandardMaterial, Texture } from "three";
import { describe, expect, it, vi } from "vitest";
import encounters from "../src/data/encounters.json";
import { FRACTALS } from "../src/scene/actors/bosses/fractals.ts";
import { MAGI } from "../src/scene/actors/bosses/magi.ts";
import type { FigureModel } from "../src/scene/figure/figure.ts";
import { areaOf, polygonBlueprint } from "../src/scene/arena/blueprint.ts";
import type { FixtureStyle } from "../src/scene/arena/fixtures/parts.ts";
import { planFractal } from "../src/scene/arena/fractal-plans.ts";
import { FRACTAL_THEMES } from "../src/scene/arena/fractal-themes.ts";
import type { Sample } from "../src/scene/arena/heights.ts";
import { JADE_ISLAND, JADE_ISLETS, JADE_LEVEL } from "../src/scene/arena/jade-sea.ts";
import { BOSS_START, CaveFloor, coverAt, LEVEL, PILLARS } from "../src/scene/arena/kinfall-hall.ts";
import { MAMA_ROOM, SIAX_ROOM } from "../src/scene/arena/nightmare-rooms.ts";
import { ARKK_PLATE, ARTSARIIV_PLATE, SKERRIES, SKORVALD_LEVEL, SKORVALD_ROCK } from "../src/scene/arena/observatory-platforms.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { Site } from "../src/scene/arena/site.ts";
import { THRONE } from "../src/scene/arena/solitary-throne.ts";
import { SUNQUA_OUTLINE } from "../src/scene/arena/sunqua-terrace.ts";
import type { Theme } from "../src/scene/arena/theme.ts";
import { BARRIER, COURT, HALL } from "../src/scene/arena/wizards-tower.ts";

/* They are painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));
vi.mock("../src/scene/arena/platform.ts", async (load) => ({ ...await load<object>(), buildPlatform: () => new Group() }));
vi.mock("../src/scene/arena/scenery/bricks.ts", async (load) => ({ ...await load<object>(), brickMaterial: () => new MeshStandardMaterial() }));
vi.mock("../src/scene/arena/scenery/knotwork.ts", async (load) => ({ ...await load<object>(), carvedMaterial: () => new MeshStandardMaterial() }));

const fractals = Object.entries(encounters as unknown as Record<string, { key: string; folder: string }>).filter(([, { folder }]) => folder.startsWith("Fractals/"));

describe("the fractals", () => {
  it("each have an arena of their own", () => {
    expect(fractals.length).toBeGreaterThan(0);
    expect(fractals.map(([, { key }]) => key).filter((key) => !(key in FRACTAL_THEMES))).toEqual([]);
  });

  it("share no floor and no surroundings with each other", () => {
    const themes = Object.values(FRACTAL_THEMES);
    expect(new Set(themes.map(({ platform }) => JSON.stringify(platform.floor))).size).toBe(themes.length);
    expect(new Set(themes.map(({ scenery }) => JSON.stringify(scenery))).size).toBe(themes.length);
    expect(new Set(themes.map(({ sky }) => String(sky))).size).toBe(themes.length);
  });

  it("have flat floors, as too few players walk near the edge to know the ground there", () => {
    expect(Object.entries(FRACTAL_THEMES).filter(([, theme]) => !theme.platform.isFlat).map(([key]) => key)).toEqual([]);
  });

  it("each have a boss with a look of its own", () => {
    const known = new Set([...FRACTALS, ...MAGI].flatMap(([ids]) => ids));
    expect(fractals.map(([id]) => Number(id)).filter((id) => !known.has(id))).toEqual([]);
  });

  it("have bodies that can be built, with nothing at an impossible place", () => {
    for (const [[id], { build, scale = 1 }] of FRACTALS) {
      if (!build) continue;
      const { root, height } = build(scale, {} as FigureModel);
      expect(height, `height of ${id}`).toBeGreaterThan(0);
      root.traverse((part) => {
        const places = (part as { geometry?: { attributes: { position: { array: ArrayLike<number> } } } }).geometry?.attributes.position.array;
        if (places) expect(Array.from(places).every(Number.isFinite), `places of ${id}`).toBe(true);
      });
    }
  });
});

describe("rooms that were measured in the game", () => {
  const plan = (key: keyof typeof FRACTAL_THEMES, samples: Sample[], start?: [number, number]) => planFractal(key, FRACTAL_THEMES[key], samples, start)![0];
  const outlines = {
    MAMA_ROOM: MAMA_ROOM.outline, SIAX_ROOM: SIAX_ROOM.outline, SKORVALD_ROCK, ARTSARIIV_PLATE, ARKK_PLATE, SUNQUA_OUTLINE, JADE_ISLAND, COURT: COURT.outline, HALL: HALL.outline,
    ...Object.fromEntries(SKERRIES.map(({ outline }, index) => [`skerry ${index}`, outline])),
  };

  it("have outlines that are counterclockwise, as their walls look to the wrong side otherwise", () => {
    expect(Object.entries(outlines).filter(([, outline]) => areaOf(outline) <= 0).map(([name]) => name)).toEqual([]);
  });

  it("are where the players are in a log", () => {
    const places: [keyof typeof FRACTAL_THEMES, Sample][] = [
      ["MAMA", [3693, 5875, 0]], ["Kanaxai", [-2945, 2694, JADE_LEVEL]], ["Skorvald", [(SKORVALD_ROCK[0][0] + SKORVALD_ROCK[Math.floor(SKORVALD_ROCK.length / 2)][0]) / 2, (SKORVALD_ROCK[0][1] + SKORVALD_ROCK[Math.floor(SKORVALD_ROCK.length / 2)][1]) / 2, SKORVALD_LEVEL]],
      ["Eparch", [BARRIER.x, BARRIER.y, 0]], ["CerusAndDeimos", [...HALL.middle, 0]], ["EternalTyrant", [THRONE.x + 1000, THRONE.y, 0]],
    ];
    for (const [key, [x, y, z]] of places) expect(plan(key, [[x, y, z]]).blueprint!.isGround(x, y), key).toBe(true);
    expect(plan("CerusAndDeimos", [[...HALL.middle, 0]]).blueprint!.rect).toEqual(polygonBlueprint(HALL.outline).rect);
    expect(plan("EternalTyrant", [[THRONE.x + 1000, THRONE.y, 0]]).blueprint!.circle).toMatchObject(THRONE);
  });

  it("go to the players in a report, which only knows where they are compared to each other", () => {
    const samples = Array.from({ length: 400 }, (_, index): Sample => [9000 + (index % 20) * 60, -5000 + Math.floor(index / 20) * 60, 0]);
    const hall = plan("CerusAndDeimos", [...samples, [90000, 90000, 0]]).blueprint!;
    expect(samples.every(([x, y]) => hall.isGround(x, y))).toBe(true);
    expect(hall.isGround(90000, 90000)).toBe(false);
    expect(plan("EternalTyrant", samples, [9500, -4500]).blueprint!.circle).toMatchObject({ x: 9500, y: -4500, radius: THRONE.radius });
  });

  it("have room for the whole fight", () => {
    const court = polygonBlueprint(COURT.outline);
    const around = Array.from({ length: 36 }, (_, index) => [BARRIER.x + Math.cos(index / 5.73) * BARRIER.radius, BARRIER.y + Math.sin(index / 5.73) * BARRIER.radius]);
    expect(around.filter(([x, y]) => !court.isGround(x, y))).toEqual([]);
    const hall = polygonBlueprint(HALL.outline);
    expect([...HALL.pillars, ...HALL.rosettes].filter(([x, y]) => !hall.isGround(x, y))).toEqual([]);
  });

  it("have islands around them, whose heights only logs know", () => {
    for (const [key, islands, level, place] of [["Kanaxai", JADE_ISLETS, JADE_LEVEL, [-2945, 2694]], ["Skorvald", SKERRIES, SKORVALD_LEVEL, undefined]] as const) {
      const [minX, minY, maxX, maxY] = polygonBlueprint(key === "Kanaxai" ? JADE_ISLAND : SKORVALD_ROCK).rect;
      const [x, y] = place ?? [(minX + maxX) / 2, (minY + maxY) / 2];
      const levels = (z: number) => plan(key, [[x, y, z]]).decorate!({ detail: new Texture() } as FixtureStyle, 0).ledges!.map((ledge) => ledge.level);
      expect(levels(level)).toEqual(islands.map(({ up }) => level - up));
      expect(levels(0)).toEqual(islands.map(() => 0));
    }
  });
});

describe("the surroundings of the fractals", () => {
  const drawn = ["comets", "corals"];

  it("can be built, with nothing at an impossible place", () => {
    for (const [key, theme] of Object.entries(FRACTAL_THEMES) as [keyof typeof FRACTAL_THEMES, Theme][]) {
      const { surroundings, blueprint } = planFractal(key, theme, [[0, 0, 0]], [0, 0])![0];
      const site = new Site(surroundings ?? blueprint!, -5, 0);
      for (const scenery of theme.scenery ?? []) {
        if (drawn.includes(scenery.kind)) continue;
        const { object } = buildScenery([scenery], site, new Texture());
        let count = 0;
        object.traverse((part) => {
          const { geometry, instanceMatrix } = part as { geometry?: { attributes: Record<string, { array: ArrayLike<number> }> }; instanceMatrix?: { array: ArrayLike<number> } };
          for (const places of [geometry?.attributes.position.array, instanceMatrix?.array]) if (places) expect(Array.from(places).every(Number.isFinite), `${key} ${scenery.kind}`).toBe(true);
          if (geometry) count++;
        });
        expect(count, `${key} ${scenery.kind}`).toBeGreaterThan(0);
      }
    }
  });
});

describe("the cave of the Whispering Shadow", () => {
  const plan = (samples: Sample[], start: [number, number]) => planFractal("WhisperingShadow", FRACTAL_THEMES.WhisperingShadow, samples, start)![0];
  const { x, y } = BOSS_START;

  it("has the ground of the game, which is even in the middle and rises to the walls", () => {
    const { floor, blueprint } = plan([[x, y, LEVEL], [1500, -7700, LEVEL - 90]], [x, y]);
    expect(floor).toBeInstanceOf(CaveFloor);
    expect(Math.abs(floor!.at(x, y) - LEVEL)).toBeLessThan(10);
    expect(LEVEL - floor!.at(1200, -7700)).toBeGreaterThan(100);
    expect(blueprint.isGround(x, y)).toBe(true);
    expect(blueprint.isGround(814, -7829)).toBe(false);
  });

  it("has snow in its middle and bare rock along its walls", () => {
    expect(coverAt(x, y).snow).toBeGreaterThan(0.6);
    const { snow, ice } = coverAt(1100, -7000);
    expect(snow + ice).toBeLessThan(0.5);
    /* far away from it, too */
    for (const place of [[-5000, 3000], [9000, -20000]]) expect(Object.values(coverAt(place[0], place[1])).every((part) => part >= 0 && part <= 1)).toBe(true);
  });

  it("goes to where the boss starts in a report, and is flat there", () => {
    const { floor, blueprint } = plan([[2600, 1500, 0], [2700, 1700, 0]], [2675, 1610]);
    expect([floor!.isFlat, floor!.at(1000, 1610)]).toEqual([true, 0]);
    expect(blueprint.isGround(2675, 1610)).toBe(true);
    expect(blueprint.isGround(x, y)).toBe(false);
  });

  it("has its pillars around the place of the boss, with nothing at an impossible place", () => {
    expect(PILLARS.every((pillar) => Math.hypot(pillar.x - x, pillar.y - y) > 1500)).toBe(true);
    const { object } = plan([[x, y, LEVEL]], [x, y]).decorate!({ detail: new Texture() } as FixtureStyle, 0);
    let count = 0;
    object.traverse((part) => {
      const { geometry, instanceMatrix } = part as { geometry?: { attributes: Record<string, { array: ArrayLike<number> }> }; instanceMatrix?: { array: ArrayLike<number> } };
      for (const places of [geometry?.attributes.position.array, geometry?.attributes.uv?.array, instanceMatrix?.array]) if (places) expect(Array.from(places).every(Number.isFinite)).toBe(true);
      if (geometry) count++;
    });
    expect(count).toBeGreaterThan(8);
  });
});

describe("the hall of MAMA", () => {
  const [stage] = planFractal("MAMA", FRACTAL_THEMES.MAMA, [])!;

  it("has ground in its middle but not in the corners around it", () => {
    expect(stage.blueprint!.isGround(3693, 5875)).toBe(true);
    expect([[1700, 4600], [5700, 4600], [1700, 7150], [5700, 7150]].map(([x, y]) => stage.blueprint!.isGround(x, y))).toEqual([false, false, false, false]);
  });
});
