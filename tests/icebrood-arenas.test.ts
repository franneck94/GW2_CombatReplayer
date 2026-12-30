import { Raycaster, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { polygonBlueprint, roundBlueprint, type Blueprint } from "../src/scene/arena/blueprint.ts";
import type { Sample } from "../src/scene/arena/heights.ts";
import { HALL, HALL_OUTLINE } from "../src/scene/arena/raven-hall.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { PASS_OUTLINE, passAt } from "../src/scene/arena/shiverpeaks-pass.ts";
import { Site } from "../src/scene/arena/site.ts";
import { STRIKE_THEMES, WHISPER_ALONE } from "../src/scene/arena/strike-themes.ts";
import { CAVE, planWhisper } from "../src/scene/arena/whisper-cave.ts";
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

const CAVE_ROCK = roundBlueprint(CAVE.x, CAVE.y, CAVE.radius);
const ARENAS: [keyof typeof STRIKE_THEMES, Blueprint, middle: [number, number], reach: number][] = [
  ["IcebroodConstruct", polygonBlueprint(PASS_OUTLINE), passAt([0, 0]), 900],
  ["SuperKodanBrothers", polygonBlueprint(HALL_OUTLINE), [HALL.x, HALL.y], 1100],
  ["FraenirOfJormag", polygonBlueprint(HALL_OUTLINE), [HALL.x, HALL.y], 1100],
  ["Boneskinner", polygonBlueprint(HALL_OUTLINE), [HALL.x, HALL.y], 1100],
  ["WhisperOfJormag", CAVE_ROCK, [CAVE.x, CAVE.y], 950],
];

describe.each(ARENAS)("the arena of %s", (encounter, blueprint, [x, y], reach) => {
  const { below, scenery } = STRIKE_THEMES[encounter];
  const meshes = meshesOf(buildScenery(scenery!, new Site(blueprint, -below.depth * METERS, 0), new Texture()).object);

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(3);
    for (const mesh of meshes) for (const places of [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []]) expect(Array.from(places).every(Number.isFinite)).toBe(true);
  });

  it("has nothing on the floor where they fight", () => {
    const places = [0, 0.4, 0.7, 1].flatMap((share) => Array.from({ length: 16 }, (_, turn): [number, number] => [x + Math.cos((turn * Math.PI) / 8 + 0.1) * reach * share, y + Math.sin((turn * Math.PI) / 8 + 0.1) * reach * share]));
    expect(places.every(([east, north]) => blueprint.isGround(east, north))).toBe(true);
    const covered = places.filter(([east, north]) => new Raycaster(new Vector3(east * METERS, 6, -north * METERS), DOWN, 0, 5.9).intersectObjects(meshes, false).length > 0);
    expect(covered).toEqual([]);
  });
});

describe("the stages of the Whisper of Jormag", () => {
  const plan = (samples: Sample[]) => planWhisper(samples, STRIKE_THEMES.WhisperOfJormag, WHISPER_ALONE);
  const onRock: Sample = [CAVE.x + 300, CAVE.y, CAVE.level];

  it("has the discs only for those who were there", () => {
    expect(plan([onRock])).toHaveLength(1);
    /* somebody jumps on a disc, which is hardly further away than a gap between two stages */
    const [rock, discs] = plan([onRock, [-1421, 3660, -640]]);
    expect(rock.samples).toEqual([onRock]);
    expect(discs.samples).toEqual([[-1421, 3660, -640]]);
  });

  it("does not take somebody in the water for a player on a disc", () => {
    expect(plan([onRock, [CAVE.x + 1300, CAVE.y, -1286]])).toHaveLength(1);
  });
});
