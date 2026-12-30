import { Raycaster, Texture, Vector3, type InstancedMesh, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { polygonBlueprint, roundBlueprint, type Blueprint } from "../src/scene/arena/blueprint.ts";
import { heightOf } from "../src/scene/arena/ground-rows.ts";
import { GLADE_OUTLINE, gladeAt } from "../src/scene/arena/guardians-glade.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { Site } from "../src/scene/arena/site.ts";
import { LAIR } from "../src/scene/arena/snowmen-lair.ts";
import { STRIKE_THEMES } from "../src/scene/arena/strike-themes.ts";
import { along, middleOf } from "../src/scene/arena/theme.ts";
import { FRONT_GROUND, FRONT_OUTLINE, frontAt } from "../src/scene/arena/war-front.ts";
import { METERS } from "../src/scene/space.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const DOWN = new Vector3(0, -1, 0);

function meshesOf(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  object.updateMatrixWorld(true);
  return meshes;
}

/** In meters above the middle of the floor */
const frontHeight = (x: number, z: number) => heightOf(FRONT_GROUND, x / METERS, -z / METERS) * METERS;
const ARENAS: [keyof typeof STRIKE_THEMES, Blueprint, middle: [number, number], reach: number, height?: (x: number, z: number) => number][] = [
  ["Freezie", roundBlueprint(LAIR.x, LAIR.y, LAIR.radius), [LAIR.x, LAIR.y], 880],
  ["GuardiansGlade", polygonBlueprint(GLADE_OUTLINE), gladeAt([200, -100]), 1300],
  ["ColdWar", polygonBlueprint(FRONT_OUTLINE), frontAt([1100, 200]), 1650, frontHeight],
];

describe.each(ARENAS)("the arena of %s", (encounter, blueprint, [x, y], reach, height = () => 0) => {
  const { below, scenery } = STRIKE_THEMES[encounter];
  const surface = -below.depth * METERS;
  const meshes = meshesOf(buildScenery(scenery!, new Site(blueprint, surface, 0, 0, () => surface, height, true), new Texture()).object);

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(3);
    for (const mesh of meshes) for (const places of [mesh.geometry.attributes.position.array, (mesh as InstancedMesh).instanceMatrix?.array ?? []]) expect(Array.from(places).every(Number.isFinite)).toBe(true);
  });

  it("has nothing on the floor where they fight", () => {
    const places = [0, 0.4, 0.7, 1].flatMap((share) => Array.from({ length: 16 }, (_, turn): [number, number] => [x + Math.cos((turn * Math.PI) / 8 + 0.1) * reach * share, y + Math.sin((turn * Math.PI) / 8 + 0.1) * reach * share]));
    expect(places.every(([east, north]) => blueprint.isGround(east, north))).toBe(true);
    const covered = places.filter(([east, north]) => {
      const floor = height(east * METERS, -north * METERS);
      return new Raycaster(new Vector3(east * METERS, floor + 6, -north * METERS), DOWN, 0, 5.95).intersectObjects(meshes, false).length > 0;
    });
    expect(covered).toEqual([]);
  });
});

describe("a line on a floor", () => {
  it("is found at its place in meters from the middle", () => {
    const road = along(middleOf([[0, 0], [2000, 1000]]), [[0, 500], [1000, 500], [1000, 1000]], 100);
    expect(road(-500 * METERS, 0)).toBe(1);
    expect(road(0, 400 * METERS)).toBe(1);
    expect(road(500 * METERS, 0)).toBe(0);
  });
});
