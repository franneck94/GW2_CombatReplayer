import { Raycaster, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { roundBlueprint } from "../src/scene/arena/blueprint.ts";
import { labyrinth, PANEL } from "../src/scene/arena/floors/labyrinth.ts";
import { OUTER } from "../src/scene/arena/floors/sabetha.ts";
import { buildGangway } from "../src/scene/arena/gangway.ts";
import { RAID_THEMES } from "../src/scene/arena/raid-themes.ts";
import { BRIDGE_CLIFF, SABETHA_MIDDLE } from "../src/scene/arena/sabetha-camp.ts";
import { buildCannonDecks, DECK_LEDGES } from "../src/scene/arena/sabetha-decks.ts";
import { buildRig } from "../src/scene/arena/sabetha-rig.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { Site } from "../src/scene/arena/site.ts";
import { VALE_FLOOR } from "../src/scene/arena/vale-spire.ts";
import { METERS } from "../src/scene/space.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const DOWN = new Vector3(0, -1, 0);
const TURNS = Array.from({ length: 16 }, (_, turn) => (turn * Math.PI) / 8);

function meshesOf(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  object.updateMatrixWorld(true);
  return meshes;
}
const areFinite = (meshes: Mesh[]) => meshes.every((mesh) => [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []].every((places) => Array.from(places).every(Number.isFinite)));

/** Places in the scene around a middle, at these distances in meters */
const around = (center: Vector3, distances: number[]) => distances.flatMap((away) => TURNS.map((angle) => new Vector3(center.x + Math.cos(angle) * away, center.y, center.z + Math.sin(angle) * away)));
/** Which places have something less than so many meters above them */
const covered = (places: Vector3[], height: number, meshes: Mesh[]) => places.filter((place) => new Raycaster(place.clone().setY(place.y + height), DOWN, 0, height - 0.05).intersectObjects(meshes, false).length > 0);

function surroundings(encounter: "ValeGuardian" | "Sabetha", { x, y, radius }: { x: number; y: number; radius: number }, floor: number) {
  const theme = RAID_THEMES[encounter];
  const surface = floor - theme.below.depth * METERS;
  const site = new Site(roundBlueprint(x, y, radius), surface, floor);
  return { center: new Vector3(x * METERS, floor, -y * METERS), meshes: meshesOf(buildScenery(theme.scenery!, site, new Texture()).object) };
}

describe("the spire of the Vale Guardian", () => {
  const { center, meshes } = surroundings("ValeGuardian", VALE_FLOOR, 0);
  const radius = VALE_FLOOR.radius * METERS;

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(5);
    expect(areFinite(meshes)).toBe(true);
  });

  it("has nothing on the floor or right above it", () => {
    expect(covered([center, ...around(center, [10, 20, 30, radius - 1])], 12, meshes)).toEqual([]);
  });

  it("has a labyrinth that stays on the floor and leaves the signs free", () => {
    const lines = labyrinth(radius);
    expect(lines.flat().every(([x, y]) => Math.hypot(x, y) <= radius)).toBe(true);
    const inPanel = lines.flat().filter(([x, y]) => {
      const [angle, away] = [(Math.atan2(y, x) * 180) / Math.PI, Math.hypot(x, y) / radius];
      return angle > PANEL.from && angle < PANEL.to && away > PANEL.inner + 0.001 && away < PANEL.outer - 0.001;
    });
    expect(inPanel).toEqual([]);
  });
});

describe("the camp of Sabetha", () => {
  const { center, meshes } = surroundings("Sabetha", { ...SABETHA_MIDDLE, radius: OUTER / METERS }, 0);
  const rig = meshesOf(buildRig(center, new Texture()).object);
  const bridge = meshesOf(buildGangway(center));

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(5);
    expect(areFinite([...meshes, ...rig, ...bridge, ...meshesOf(buildCannonDecks())])).toBe(true);
  });

  it("has nothing on the platform or right above it", () => {
    expect(covered([center, ...around(center, [8, 16, 24])], 12, [...meshes, ...rig, ...bridge])).toEqual([]);
  });

  it("leaves the decks of the cannons free", () => {
    const middles = [[-1969, 2992], [-5404, 166], [-4799, 6425], [-8258, 3644]];
    /* the platform is at -2457 in the game, but at 0 here */
    const decks = middles.map(([x, y], index) => new Vector3(x * METERS, (-2457 - DECK_LEDGES[index].level) * METERS, -y * METERS));
    expect(DECK_LEDGES.every(({ contains }, index) => contains(middles[index][0], middles[index][1]))).toBe(true);
    expect(decks.map((deck) => covered([deck, ...around(deck, [3, 6])], 4, meshes).length)).toEqual([0, 0, 0, 0]);
  });

  it("has a bridge that ends on the cliff", () => {
    const [east, south] = BRIDGE_CLIFF.map((inches) => inches * METERS);
    const out = 1.5 / Math.hypot(east, south);
    const heightOf = (parts: Mesh[], share: number) => 60 - new Raycaster(new Vector3(center.x + east * share, 60, center.z + south * share), DOWN, 0, 100).intersectObjects(parts, false).filter(({ point }) => point.y < 12)[0]?.distance;
    expect(Math.abs(heightOf(bridge, 1 - out) - heightOf(meshes, 1 + out))).toBeLessThan(1);
  });
});
