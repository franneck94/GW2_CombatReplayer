import { Raycaster, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { roundBlueprint } from "../src/scene/arena/blueprint.ts";
import type { Floor } from "../src/scene/arena/heights.ts";
import { HIDEOUT, HIDEOUT_BLUEPRINT, HIDEOUT_RING } from "../src/scene/arena/hideout-cave.ts";
import { JUNKYARD_ROOMS, JUNKYARD_WALLS } from "../src/scene/arena/junkyard-walls.ts";
import { planKaineng } from "../src/scene/arena/kaineng.ts";
import { COURT } from "../src/scene/arena/lions-court.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { blockOf, buildJunkyard, isInside } from "../src/scene/arena/scenery/junkyard.ts";
import { Site } from "../src/scene/arena/site.ts";
import { STRIKE_THEMES } from "../src/scene/arena/strike-themes.ts";
import { METERS } from "../src/scene/space.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));
vi.stubGlobal("OffscreenCanvas", class {
  constructor(readonly width: number, readonly height: number) {}
  getContext(): unknown {
    const paint = { getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }), createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }) };
    return new Proxy(paint as Record<string | symbol, unknown>, { get: (own, name) => own[name] ?? (name === "canvas" ? this : () => ({ addColorStop: () => undefined, setTransform: () => undefined })), set: () => true });
  }
});

const DOWN = new Vector3(0, -1, 0);
/** In the game, and how far around it the players fight. A height gets smaller higher up. */
type Fight = [x: number, y: number, z: number, reach: number];

const TEMPLE = roundBlueprint(709, -20756, 1200);
const sceneryOf = (encounter: keyof typeof STRIKE_THEMES, blueprint = TEMPLE) => {
  const { below, scenery } = STRIKE_THEMES[encounter];
  return buildScenery(scenery!, new Site(blueprint, -below.depth * METERS, 0), new Texture()).object;
};
const ROOM_LEVELS = [-3613, -4639, -6239];
const junkyardFloor = { at: (x: number) => ROOM_LEVELS[JUNKYARD_ROOMS.findIndex((room) => room.x === x)] } as unknown as Floor;

/** Where players ran from the second to the third room, close to the wall */
const WAY: Fight[] = [[855, 3348, -5040, 0], [806, 3573, -5106, 0], [757, 3640, -5172, 0], [732, 3714, -5213, 0]];

const ARENAS: [string, () => Object3D, Fight[]][] = [
  ["AetherbladeHideout", () => sceneryOf("AetherbladeHideout", HIDEOUT_BLUEPRINT), [[HIDEOUT.x + HIDEOUT_RING.east, HIDEOUT.y - HIDEOUT_RING.south, 0, 700]]],
  ["XunlaiJadeJunkyard", () => buildJunkyard(JUNKYARD_WALLS, junkyardFloor, JUNKYARD_ROOMS).object, [...JUNKYARD_ROOMS.map(({ x, y }, index): Fight => [x, y, ROOM_LEVELS[index], index === 2 ? 600 : 800]), ...WAY]],
  ["KainengOverlook", () => planKaineng(STRIKE_THEMES.KainengOverlook, [], undefined).decorate!({ detail: new Texture() } as never, 0).object, [[-21480, -14637, -10480, 700], [-23143, -15877, -10810, 440]]],
  ["HarvestTemple", () => sceneryOf("HarvestTemple"), [[709, -20756, 0, 1100]]],
  ["OldLionsCourt", () => sceneryOf("OldLionsCourt", roundBlueprint(COURT.x, COURT.y, COURT.radius)), [[COURT.x, COURT.y, 0, 1400]]],
];

describe.each(ARENAS)("the arena of %s", (_, build, fights) => {
  const meshes: Mesh[] = [];
  const object = build();
  object.updateMatrixWorld(true);
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(3);
    for (const mesh of meshes) for (const places of [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []]) expect(Array.from(places).every(Number.isFinite)).toBe(true);
  });

  it("has nothing on the floor where they fight", () => {
    const covered = fights.flatMap(([x, y, z, reach]) => [0, 0.4, 0.7, 1].flatMap((share) => Array.from({ length: 16 }, (_, turn) => {
      const angle = (turn * Math.PI) / 8 + 0.1;
      return [Math.round(x + Math.cos(angle) * reach * share), Math.round(y + Math.sin(angle) * reach * share), z];
    }))).filter(([east, north, height]) => new Raycaster(new Vector3(east * METERS, 6 - height * METERS, -north * METERS), DOWN, 0, 5.9).intersectObjects(meshes, false).length > 0);
    expect(covered).toEqual([]);
  });
});

/* A ray from above does not notice a wall that it starts in. */
it("has no wall that reaches into a room of the junkyard", () => {
  const blocks = JUNKYARD_WALLS.map(blockOf);
  const places = JUNKYARD_ROOMS.flatMap(({ x, y }, index) => [0, 0.4, 0.7, 1].flatMap((share) => Array.from({ length: 16 }, (_, turn) => {
    const [angle, reach] = [(turn * Math.PI) / 8, share * (index === 2 ? 600 : 800)];
    return new Vector3((x + Math.cos(angle) * reach) * METERS, 1 - ROOM_LEVELS[index] * METERS, -(y + Math.sin(angle) * reach) * METERS);
  })));
  expect(places.filter((place) => blocks.some((block) => isInside(block, place)))).toEqual([]);
});
