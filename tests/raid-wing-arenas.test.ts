import { Raycaster, ShaderMaterial, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { CAMP_DUST, CAMP_GROUND, CAMP_MIDDLE, CAMP_OUTLINE, CAMP_TOWERS } from "../src/scene/arena/bandit-camp.ts";
import { polygonBlueprint, roundBlueprint, type Blueprint } from "../src/scene/arena/blueprint.ts";
import { KING_GROUND, KING_MIDDLE, KING_OUTLINE } from "../src/scene/arena/broken-king-hill.ts";
import { CAIRN_DISC } from "../src/scene/arena/cairn-gorge.ts";
import { PRISON_DISC, REALM_DISC } from "../src/scene/arena/deimos-prison.ts";
import { buildCourtyard, buildDebris } from "../src/scene/arena/courtyard.ts";
import { DAIS, doorHeight, HALL_OUTLINE, PASSAGE } from "../src/scene/arena/dhuum-hall.ts";
import { MAZE_GROUND, MAZE_MIDDLE, MAZE_OUTLINE } from "../src/scene/arena/eyes-maze.ts";
import { GREER_OUTLINE } from "../src/scene/arena/greer-gorge.ts";
import { heightOf, type GroundRows } from "../src/scene/arena/ground-rows.ts";
import { landAt } from "../src/scene/arena/land.ts";
import { landingAt } from "../src/scene/arena/landing.ts";
import { ADINA_LAND } from "../src/scene/arena/lands/adina.ts";
import { DECIMA_LAND } from "../src/scene/arena/lands/decima.ts";
import { GREER_LAND } from "../src/scene/arena/lands/greer.ts";
import { PEERLESS_LAND } from "../src/scene/arena/lands/peerless.ts";
import { SABIR_LAND } from "../src/scene/arena/lands/sabir.ts";
import { URA_LAND } from "../src/scene/arena/lands/ura.ts";
import { FORT_GROUND, FORT_MIDDLE, FORT_OUTLINE, FORT_WAYS } from "../src/scene/arena/mantle-fort.ts";
import { TEMPLE_FLOOR } from "../src/scene/arena/matthias-temple.ts";
import { RAID_THEMES } from "../src/scene/arena/raid-themes.ts";
import { COURT_OUTLINE, COURT_SPEARS } from "../src/scene/arena/samarog-court.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { PEERLESS_DISC } from "../src/scene/arena/scenery/peerless-court.ts";
import { isAtPool } from "../src/scene/arena/scenery/sulfur-field.ts";
import { Site } from "../src/scene/arena/site.ts";
import { DAIS_DISC } from "../src/scene/arena/soul-dais.ts";
import { DEN_MIDDLE, DEN_OUTLINE, DEN_PATH } from "../src/scene/arena/sloth-den.ts";
import type { Theme } from "../src/scene/arena/theme.ts";
import { DEMONIC_REALM, LOCKDOWN } from "../src/scene/arena/themes.ts";
import { CASTLE_BLUEPRINT, CASTLE_LEDGES, CastleFloor } from "../src/scene/arena/twisted-castle.ts";
import { METERS } from "../src/scene/space.ts";

/* Pictures are painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));
vi.stubGlobal("OffscreenCanvas", class {
  constructor(readonly width: number, readonly height: number) {}
  getContext(): unknown {
    const paint = { getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }), createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }) };
    return new Proxy(paint as Record<string | symbol, unknown>, { get: (own, name) => own[name] ?? (name === "canvas" ? this : () => ({ addColorStop: () => undefined, setTransform: () => undefined })), set: () => true });
  }
});

const DOWN = new Vector3(0, -1, 0);
/** Players run through grass and below leaves. */
const LEAVES = new Set(["plantings", "old-trees", "chains"]);
type Middle = { x: number; y: number };

interface Arena {
  theme: Theme;
  blueprint: Blueprint;
  ground?: GroundRows;
}

/** Its floor is at 0 in the scene. */
function surroundings({ theme, blueprint, ground }: Arena): Mesh[] {
  const { depth, ground: below } = theme.below;
  const rows = ground ?? below;
  const heightAt = rows && ((x: number, z: number) => heightOf(rows, x / METERS, -z / METERS) * METERS);
  const site = new Site(blueprint, -depth * METERS, 0, 0, heightAt, ground ? heightAt : undefined, ground !== undefined);
  const { object } = buildScenery(theme.scenery!.filter(({ kind }) => !LEAVES.has(kind)), site, new Texture());
  object.updateMatrixWorld(true);
  return meshesOf(object);
}
function meshesOf(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  return meshes;
}
const areFinite = (meshes: Mesh[]) => meshes.every((mesh) => [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []].every((places) => Array.from(places).every(Number.isFinite)));
/** Those of the places in the game where something is between these heights above the ground, in meters */
const blocked = (places: [x: number, y: number][], meshes: Mesh[], [low, high]: [number, number], heightAt: (x: number, y: number) => number = () => 0) =>
  places.filter(([x, y]) => new Raycaster(new Vector3(x * METERS, heightAt(x, y) * METERS + high, -y * METERS), DOWN, 0, high - low).intersectObjects(meshes, false).length > 0);

/** Several places on a way, which is in inches to the east and the south of a middle */
const along = (line: [east: number, south: number][], { x, y }: Middle) => line.slice(1).flatMap(([east, south], index) => [0, 0.33, 0.67].map((part): [number, number] => [x + line[index][0] + (east - line[index][0]) * part, y - line[index][1] - (south - line[index][1]) * part]));
const rings = ({ x, y }: Middle, distances: number[]) => distances.flatMap((away) => Array.from({ length: 12 }, (_, turn): [number, number] => [x + Math.cos((turn * Math.PI) / 6) * away, y + Math.sin((turn * Math.PI) / 6) * away]));
function grid({ rect: [minX, minY, maxX, maxY], isGround }: Blueprint, step: number): [number, number][] {
  const places: [number, number][] = [];
  for (let x = minX + step / 2; x < maxX; x += step) for (let y = minY + step / 2; y < maxY; y += step) if (isGround(x, y)) places.push([x, y]);
  return places;
}

describe.each([
  { name: "Matthias", theme: RAID_THEMES.Matthias, disc: TEMPLE_FLOOR },
  { name: "Keep Construct", theme: RAID_THEMES.KeepConstruct, disc: { x: -3876, y: 9341, radius: 1236 } },
  { name: "Cairn", theme: RAID_THEMES.Cairn, disc: CAIRN_DISC },
  { name: "Deimos", theme: LOCKDOWN, disc: PRISON_DISC },
  { name: "Deimos in his own realm", theme: DEMONIC_REALM, disc: REALM_DISC },
  { name: "the Soulless Horror", theme: RAID_THEMES.SoullessHorror, disc: { x: -10613, y: 854, radius: 1521 } },
  /* low slabs are at its edge */
  { name: "the Eater of Souls", theme: RAID_THEMES.StatueOfDeath, disc: { ...DAIS_DISC, radius: 1400 } },
])("the platform of $name", ({ theme, disc }) => {
  const meshes = surroundings({ theme, blueprint: roundBlueprint(disc.x, disc.y, disc.radius) });

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(1);
    expect(areFinite(meshes)).toBe(true);
  });

  it("has nothing on the floor or right above it", () => {
    expect(blocked(rings(disc, [0, disc.radius * 0.35, disc.radius * 0.65, disc.radius * 0.88]), meshes, [0.05, 6])).toEqual([]);
  });
});

describe("the hall of the Mursaat Overseer", () => {
  const [x, y, half] = [2722, 4067, 1100];
  const meshes = surroundings({ theme: RAID_THEMES.MursaatOverseer, blueprint: polygonBlueprint([[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]]) });

  it("has a free floor below the hole", () => {
    expect(areFinite(meshes)).toBe(true);
    expect(blocked(rings({ x, y }, [0, 400, 800, 1050]), meshes, [0.05, 6])).toEqual([]);
  });
});

describe("the court of Samarog", () => {
  const meshes = surroundings({ theme: RAID_THEMES.Samarog, blueprint: polygonBlueprint(COURT_OUTLINE) });

  it("has spears only around the place of the fight", () => {
    expect(areFinite(meshes)).toBe(true);
    const inside = grid(polygonBlueprint(COURT_SPEARS), 400);
    expect(inside.length).toBeGreaterThan(30);
    expect(blocked(inside, meshes, [0.6, 9])).toEqual([]);
  });
});

describe("the den of Slothasor", () => {
  const meshes = surroundings({ theme: RAID_THEMES.Slothasor, blueprint: polygonBlueprint(DEN_OUTLINE) });

  it("has a free way through it", () => {
    expect(areFinite(meshes)).toBe(true);
    expect(blocked(along(DEN_PATH.line, DEN_MIDDLE), meshes, [0.6, 6])).toEqual([]);
  });
});

/* The ways of these arenas are measured, and nothing may stand on them. */
describe.each([
  { name: "the camp of the bandits", theme: RAID_THEMES.BanditTrio, outline: CAMP_OUTLINE, ground: CAMP_GROUND, middle: CAMP_MIDDLE, ways: CAMP_DUST },
  { name: "the fort of the White Mantle", theme: RAID_THEMES.Escort, outline: FORT_OUTLINE, ground: FORT_GROUND, middle: FORT_MIDDLE, ways: FORT_WAYS },
])("$name", ({ theme, outline, ground, middle, ways }) => {
  const meshes = surroundings({ theme, blueprint: polygonBlueprint(outline), ground });

  it("has nothing at an impossible place", () => {
    expect(areFinite(meshes)).toBe(true);
  });

  it("has free ways", () => {
    /* they go between the poles of some towers, and over low decks */
    const places = ways.flatMap(({ line }) => along(line, middle)).filter(([x, y]) => CAMP_TOWERS.every(({ place, width }) => Math.hypot(place[0] - x, place[1] - y) > width * 0.7));
    expect(places.length).toBeGreaterThan(30);
    expect(blocked(places, meshes, [2, 4], (x, y) => heightOf(ground, x, y))).toEqual([]);
  });
});

/* In inches to the east and the south of the middle, from where the players walk in the game */
describe.each([
  { name: "the hill of the Broken King", theme: RAID_THEMES.StatueOfIce, outline: KING_OUTLINE, ground: KING_GROUND, middle: KING_MIDDLE, line: [[-1300, -300], [-560, -800], [500, -600], [1300, 200], [800, 800], [0, 1200], [-900, 900], [-1700, 200], [0, 0]] },
  { name: "the maze of the Eyes", theme: RAID_THEMES.StatueOfDarkness, outline: MAZE_OUTLINE, ground: MAZE_GROUND, middle: MAZE_MIDDLE, line: [[-1000, -700], [-200, -500], [600, -300], [1300, 0], [900, 400], [300, 300]] },
] as const)("$name", ({ theme, outline, ground, middle, line }) => {
  const meshes = surroundings({ theme, blueprint: polygonBlueprint(outline), ground });

  it("has nothing at an impossible place, and room for the fight", () => {
    expect(areFinite(meshes)).toBe(true);
    const places = along(line.map(([east, south]): [number, number] => [east, south]), middle);
    expect(places.filter(([x, y]) => !polygonBlueprint(outline).isGround(x, y))).toEqual([]);
    expect(blocked(places, meshes, [0.5, 5], (x, y) => heightOf(ground, x, y))).toEqual([]);
  });
});

describe("Death's Landing", () => {
  it("is even, and rises to the door of the tower", () => {
    expect(landingAt(9160, 1004)).toBe(-5773);
    expect(landingAt(9160 + 4300, 1004)).toBe(-5773 - 487);
    expect(landingAt(5516, 1141)).toBeUndefined();
  });
});

describe("the twisted castle", () => {
  const floor = new CastleFloor();
  const meshes = surroundings({ theme: RAID_THEMES.TwistedCastle, blueprint: CASTLE_BLUEPRINT });

  it("has a floor wherever players can stand", () => {
    expect(areFinite(meshes)).toBe(true);
    const places = grid(CASTLE_BLUEPRINT, 450);
    expect(places.length).toBeGreaterThan(60);
    const missing = places.filter(([x, y]) => {
      const height = (floor.level - floor.at(x, y)) * METERS;
      return new Raycaster(new Vector3(x * METERS, height + 0.4, -y * METERS), DOWN, 0, 0.8).intersectObjects(meshes, false).length === 0;
    });
    expect(missing).toEqual([]);
    // Casts a ray at every mesh of the castle, which takes most of the usual five seconds
  }, 20_000);

  it("has its ledges in order, so that the highest one counts", () => {
    const levels = CASTLE_LEDGES.map(({ level }) => level);
    expect(levels).toEqual(levels.toSorted((a, b) => a - b));
  });
});

describe("measured ground", () => {
  const ground: GroundRows = { middle: { x: 0, y: 0, level: 0 }, west: -100, north: -100, step: 100, rows: [[0, 0, 0], [0, 100, 0], [0, 0, 0]] };

  it("never gets higher or lower than the values around a place", () => {
    const heights = grid({ rect: [-100, -100, 100, 100], outlines: [], isGround: () => true }, 10).map(([x, y]) => heightOf(ground, x, y));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...heights)).toBeLessThanOrEqual(100);
    expect(heightOf(ground, 0, 0)).toBeCloseTo(100);
  });

  it("is even on courts and rises steadily on ramps", () => {
    const built: GroundRows = { ...ground, flats: [{ west: -100, north: -100, east: 0, south: 100, height: 40 }], ramps: [{ from: [0, 0, 40], to: [100, 0, 80], width: 50 }] };
    expect(heightOf(built, -50, 60)).toBe(40);
    expect(heightOf(built, 50, 10)).toBeCloseTo(60);
  });
});

describe("the hall of Dhuum", () => {
  /* without flames and mist */
  const meshes = surroundings({ theme: RAID_THEMES.Dhuum, blueprint: polygonBlueprint(HALL_OUTLINE) }).filter(({ material }) => !(material instanceof ShaderMaterial));
  /** The first thing below a place of the game that is not higher than somebody there, in inches */
  const below = (x: number, y: number) => {
    const hits = new Raycaster(new Vector3(x * METERS, 270 * METERS, -y * METERS), DOWN).intersectObjects(meshes);
    return hits.length > 0 ? hits[0].point.y / METERS : 0;
  };

  it("has nothing broken in it", () => {
    expect(areFinite(meshes)).toBe(true);
  });

  it("has low steps up to the gate, and a passage that goes down behind it", () => {
    expect(doorHeight(14450, 805)).toBeUndefined();
    expect(doorHeight(14390, 805)).toBeCloseTo(6.9);
    expect(doorHeight(13800, 805)).toBeCloseTo(69);
    expect(doorHeight(PASSAGE.to[0] - 10, PASSAGE.to[1])).toBeUndefined();
    /* where the replay puts what lies on the stairs is where they are */
    for (const [x, y] of [[14345, 1000], [14290, 900], [14150, 700], [13800, 805], [13700, 1000], [13300, 860], [12500, 880]]) expect(Math.abs(below(x, y) - doorHeight(x, y)!), `${x}, ${y}`).toBeLessThan(4);
  });

  it("has two high steps to the throne, with no part of them outside of the walls", () => {
    expect(below(DAIS.x - 560, DAIS.y)).toBeCloseTo(233, 0);
    expect(below(DAIS.x - 837, DAIS.y)).toBeGreaterThan(178);
    expect(below(DAIS.x - 1060, DAIS.y)).toBeLessThan(5);
    const hall = polygonBlueprint(HALL_OUTLINE);
    for (let angle = -2.2; angle <= 2.2; angle += 0.1) expect(hall.isGround(DAIS.x + Math.cos(angle) * 1023, DAIS.y + Math.sin(angle) * 1023 * DAIS.narrow)).toBe(true);
  });
});

describe("the balcony of the Conjured Amalgamate", () => {
  /* half a ring around the place of the boss, which is east of it */
  const boss = { x: -3177, y: -12926 };
  const balcony = Array.from({ length: 15 }, (_, index) => ((100 + index * 11.4) * Math.PI) / 180).flatMap((angle) => [950, 1200, 1450, 1650].map((away): [number, number] => [boss.x + Math.cos(angle) * away, boss.y + Math.sin(angle) * away]));
  const meshes = surroundings({ theme: RAID_THEMES.ConjuredAmalgamate, blueprint: roundBlueprint(-4264, -12766, 1100) });

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(20);
    expect(areFinite(meshes)).toBe(true);
  });

  it("has no rocks or pillars on it", () => {
    expect(blocked(balcony, meshes, [0.05, 12])).toEqual([]);
  });
});

describe("the cave of the Twin Largos", () => {
  const platforms: Middle[] = [[14460, 75], [14460, -2630], [11820, 1510], [17100, 1510], [11820, 4650], [17100, 4650]].map(([x, y]) => ({ x, y }));
  const meshes = surroundings({ theme: RAID_THEMES.TwinLargos, blueprint: roundBlueprint(14463, 1023, 3000) });

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(20);
    expect(areFinite(meshes)).toBe(true);
  });

  it("has nothing on or above the platforms", () => {
    expect(blocked(platforms.flatMap((platform) => rings(platform, [0, 300, 500])), meshes, [0.05, 10])).toEqual([]);
  });
});

describe("the hall of Qadim", () => {
  const middle = { x: -7418, y: 12078 };
  const meshes = surroundings({ theme: RAID_THEMES.Qadim, blueprint: roundBlueprint(middle.x, middle.y, 2600) });

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(20);
    expect(areFinite(meshes)).toBe(true);
  });

  it("leaves the place of the platforms free", () => {
    expect(blocked(rings(middle, [0, 700, 1400, 2100, 2500]), meshes, [-1, 20])).toEqual([]);
  });
});

/* In the seventh and the eighth wing the land around the arenas is measured. */
describe.each([
  { name: "Cardinal Adina", theme: RAID_THEMES.Adina, disc: { ...ADINA_LAND.middle, radius: 1150 } },
  { name: "Qadim the Peerless", theme: RAID_THEMES.QadimThePeerless, disc: PEERLESS_DISC },
  { name: "Decima", theme: RAID_THEMES.DecimaTheStormsinger, disc: { x: DECIMA_LAND.middle.x + 76, y: DECIMA_LAND.middle.y + 493, radius: 2630 } },
  { name: "Ura", theme: RAID_THEMES.UraTheSteamshrieker, disc: { x: URA_LAND.middle.x + 11, y: URA_LAND.middle.y + 105, radius: 1940 } },
])("the arena of $name", ({ theme, disc }) => {
  const meshes = surroundings({ theme, blueprint: roundBlueprint(disc.x, disc.y, disc.radius) });

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(5);
    expect(areFinite(meshes)).toBe(true);
  });

  it("has nothing where players fight", () => {
    const places = rings(disc, [0, 0.3, 0.6, 0.85].map((part) => part * disc.radius)).filter(([x, y]) => theme !== RAID_THEMES.UraTheSteamshrieker || !isAtPool(x, y));
    expect(places.length).toBeGreaterThan(30);
    expect(blocked(places, meshes, [0.3, 6])).toEqual([]);
  });
});

describe("the gorge of Greer", () => {
  const meshes = surroundings({ theme: RAID_THEMES.GreerTheBlightbringer, blueprint: polygonBlueprint(GREER_OUTLINE) });

  it("has nothing at an impossible place, and a free middle", () => {
    expect(areFinite(meshes)).toBe(true);
    const { x, y } = GREER_LAND.middle;
    expect(blocked(along([[0, 0], [900, 300], [1700, 900], [2400, 1900], [1500, 2900], [300, 2600], [-300, 1500], [0, 0]], { x, y }), meshes, [0.3, 6])).toEqual([]);
  });
});

describe("the platforms of Sabir", () => {
  const { x, y } = SABIR_LAND.middle;
  const middle = new Vector3(x * METERS, 0, -y * METERS);
  const court = [buildCourtyard(middle), buildDebris(middle)];
  court.forEach((part) => part.updateMatrixWorld(true));

  it("are free, and the palace is far below them", () => {
    const meshes = [...surroundings({ theme: RAID_THEMES.Sabir, blueprint: roundBlueprint(x, y, 820) }), ...court.flatMap(meshesOf)];
    expect(areFinite(meshes)).toBe(true);
    expect(blocked(rings({ x, y }, [0, 300, 600, 780]), meshes, [0.05, 8])).toEqual([]);
  });
});

describe("measured land", () => {
  it.each(Object.entries({ ADINA_LAND, SABIR_LAND, PEERLESS_LAND, GREER_LAND, DECIMA_LAND, URA_LAND }))("%s has a height everywhere", (_, land) => {
    expect(new Set(land.rows.map((row) => row.length)).size).toBe(1);
    /* also outside of what was measured */
    for (const [east, south] of [[0, 0], [land.west, land.north], [-20_000, 0], [20_000, 20_000]]) expect(landAt(land, east, south)).not.toBeNaN();
  });
});
