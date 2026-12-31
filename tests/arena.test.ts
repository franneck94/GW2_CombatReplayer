import { describe, expect, it } from "vitest";
import { harvestTemple } from "../src/encounters/cantha.ts";
import type { EncounterContext } from "../src/encounters/types.ts";
import type { Actor } from "../src/replay/model.ts";
import { radiusAt } from "../src/replay/shapes.ts";
import { area } from "../src/encounters/tools.ts";
import { walkOutline, type Blueprint, type Outline } from "../src/scene/arena/blueprint.ts";
import { Floor, type Sample } from "../src/scene/arena/heights.ts";
import { Site } from "../src/scene/arena/site.ts";
import { METERS } from "../src/scene/space.ts";

const SIZE = 1000;
const outline: Outline = [[0, 0], [SIZE, 0], [SIZE, SIZE], [0, SIZE]];
const square: Blueprint = { rect: [0, 0, SIZE, SIZE], outlines: [outline], isGround: (x, y) => x >= 0 && y >= 0 && x <= SIZE && y <= SIZE };

describe("the surroundings of a platform", () => {
  const site = new Site(square, 0, 0);

  it("know how far it is to the edge", () => {
    expect(site.distanceTo({ x: 500 * METERS, z: -500 * METERS })).toBe(0);
    expect(site.distanceTo({ x: 0, z: 200 * METERS })).toBeCloseTo(200 * METERS);
  });

  it("have places on the edge with the same distance between them", () => {
    const [places] = site.edges(100 * METERS);
    expect(places).toHaveLength(Math.round(walkOutline(outline).at(-1)!.distance / 100));
    for (const { x, z } of places) expect(site.isNearGround({ x, z }, 30 * METERS)).toBe(true);
  });
});

describe("an uneven floor", () => {
  it("has the height of the nearest players where nobody was", () => {
    const crowd = (x: number, z: number): Sample[] => Array.from({ length: 200 }, (_, index) => [x + (index % 20) * 10, (index * 5) % SIZE, z]);
    const floor = new Floor([...crowd(0, -100), ...crowd(800, -500)], square);
    expect(floor.isFlat).toBe(false);
    expect(floor.at(100, 500)).toBeCloseTo(-100, -1);
    expect(floor.at(900, 500)).toBeCloseTo(-500, -1);
    expect(floor.at(350, 500)).toBeGreaterThan(floor.at(650, 500));
  });
});

describe("areas that become larger", () => {
  const puddle = area({ size: [500], startRadius: 100, start: 1000, end: 5000, color: "#fff" });

  it("have their last size at the end", () => {
    expect([0, 1000, 3000, 5000, 9000].map((time) => radiusAt(puddle, time))).toEqual([100, 100, 300, 500, 500]);
  });

  it("are the same all the time without another size at the start", () => {
    expect(radiusAt(area({ size: [500], start: 0, end: 10, color: "#fff" }), 5)).toBe(500);
  });
});

describe("the Dragonvoid", () => {
  /** Two gadgets with the same name. The first one is five dragons and Soo-Won, the second one is only there at the end. */
  function setUp() {
    const gadget = (id: number, maxHealth: number, name = "The Dragonvoid") => ({ id, kind: "gadget", name, maxHealth, path: { points: Float32Array.of(0, -20398, 0) } }) as unknown as Actor;
    const actors = [gadget(0, 4e6), gadget(1, 4e6), gadget(2, 100), gadget(3, 100, "Something else")];
    const open = (...times: number[]) => ({ targetable: { build: () => ({ times: Int32Array.from(times), values: Float32Array.from(times, (_, index) => (index + 1) % 2) }) } });
    const [first, last] = [{}, {}];
    const histories = new Map<unknown, unknown>([[first, open(10_000, 20_000, 30_000, 40_000)], [last, open(50_000, 60_000)]]);
    const replay = { actors, bosses: [0, 1], end: 70_000, phases: [] };
    const context = { replay, events: { attackTargets: new Map([[first, 0], [last, 1]]), histories, effects: [] }, actorOf: (owner: number) => actors[owner], guidOf: () => undefined };
    harvestTemple.adjust!(context as unknown as EncounterContext);
    return replay;
  }

  it("lifts its orb out of the floor, with the heart and the rift to go to of each shell", () => {
    const orb = { id: 0, kind: "npc", speciesId: 24375, start: 1000, end: 40_000, targetable: { values: Float32Array.of(0, 1) }, buffs: [{ buff: 65563, times: Int32Array.of(2000, 10_000, 20_000, 30_000), stacks: Uint16Array.of(3, 2, 1, 0) }], path: { points: Float32Array.of(0, 0, -15_189, 5, 5, -15_189) } } as unknown as Actor;
    const rift = (time: number, end: number) => ({ guid: "rift", time, end, point: [1, 2, -15_420] });
    const replay = { actors: [orb], bosses: [], end: 70_000, phases: [], shapes: [] as ReturnType<typeof area>[] };
    /* the second one has no known end, and the third one only marks that the last shell is gone */
    const effects = [rift(3000, 10_000), rift(10_000, 10_000), rift(30_000, 30_000)];
    harvestTemple.adjust!({ replay, events: { attackTargets: new Map(), histories: new Map(), effects }, actorOf: () => undefined, guidOf: (name: string) => (name === "HarvestTemplePurificationZones" ? "rift" : undefined) } as unknown as EncounterContext);

    expect([orb.path.points[2], orb.path.points[5]]).toEqual([-15_422, -15_422]);
    expect(orb.look).toBe("void-heart");
    expect(orb.states?.names).toEqual(["jormag", "jormag", "primordus", "kralkatorrik", "prismatic"]);
    expect(replay.shapes.filter((shape) => !shape.isOutline).map(({ start, end }) => [start, end])).toEqual([[3000, 10_000], [10_000, 20_000]]);
  });

  it("has a phase for each dragon", () => {
    expect(setUp().phases).toEqual([
      { name: "Jormag", start: 10_000, end: 20_000 },
      { name: "Primordus", start: 30_000, end: 40_000 },
      { name: "Soo-Won", start: 50_000, end: 60_000 },
    ]);
  });

  it("changes its shape and hides what only has the same name", () => {
    const { actors } = setUp();
    expect(actors.map((actor) => actor.look)).toEqual(["dragon", "dragon", "hidden", undefined]);
    expect(actors[0].states?.names).toEqual(["gone", "jormag", "gone", "primordus", "gone"]);
    expect(actors[0].facing.values[0]).toBeCloseTo(0);
  });
});
