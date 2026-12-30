import { Raycaster, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { roundBlueprint } from "../src/scene/arena/blueprint.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { Site } from "../src/scene/arena/site.ts";
import { STRIKE_THEMES } from "../src/scene/arena/strike-themes.ts";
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

function meshesOf(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  object.updateMatrixWorld(true);
  return meshes;
}

/** Their discs in the game, and how far from the middle nothing may stand on them. The haze of the temple is below it. */
const ARENAS: [keyof typeof STRIKE_THEMES, middle: [number, number], radius: number, reach: number][] = [
  ["CosmicObservatory", [302, 916], 1478, 1450],
  ["TempleOfFebe", [-6, -4059], 2113, 2050],
];

describe.each(ARENAS)("the arena of %s", (encounter, [x, y], radius, reach) => {
  const blueprint = roundBlueprint(x, y, radius);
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
