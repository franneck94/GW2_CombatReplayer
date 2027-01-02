import { Raycaster, Texture, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { gorseval } from "../src/scene/actors/bosses/gorseval.ts";
import { roundBlueprint } from "../src/scene/arena/blueprint.ts";
import { BONES, FLOOR, STONES } from "../src/scene/arena/gorseval-tower.ts";
import { bowlHeight, buildBasin, RIM } from "../src/scene/arena/moat.ts";
import { RAID_THEMES } from "../src/scene/arena/raid-themes.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { Site } from "../src/scene/arena/site.ts";
import { METERS } from "../src/scene/space.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const MIDDLE = { x: 1624, y: -4462 };
/** Of the winds that carry players back up, see spirit-vale.ts */
const UPDRAFTS = [[3190, -2636], [-333, -2887], [-169, -6347], [3383, -6442]];
const DOWN = new Vector3(0, -1, 0);

function meshesOf(object: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  object.updateMatrixWorld(true);
  return meshes;
}
const areFinite = (meshes: Mesh[]) => meshes.every((mesh) => [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []].every((places) => Array.from(places).every(Number.isFinite)));

describe("Gorseval", () => {
  it("has a body with nothing at an impossible place, that stands on the ground", () => {
    const body = gorseval(1);
    const meshes = meshesOf(body.root);
    expect(areFinite(meshes)).toBe(true);
    const lowest = Math.min(...meshes.map((mesh) => {
      mesh.geometry.computeBoundingBox();
      return mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).min.y;
    }));
    expect(lowest).toBeGreaterThan(-0.05);
    expect(lowest).toBeLessThan(0.05);
  });
});

it("Gorseval sweeps one arm across in front of him with Wicked Swipe, without reaching through the floor", () => {
  const body = gorseval(1);
  const pose = { speed: 0, moveAngle: 0, life: "alive", lifeTime: 0, isFighting: true, isFalling: false, isGliding: false } as const;
  const corner = new Vector3();
  const lowest = [0, 0.5, 0.9, 1, 1.2, 1.6].map((since) => {
    body.update({ ...pose, action: { kind: "swing", skill: 31396, since, progress: since / 2 } }, 0);
    body.root.updateMatrixWorld(true);
    /* each corner, as the box around a turned limb is far too large */
    return Math.min(...meshesOf(body.root).map((mesh) => {
      const { position } = mesh.geometry.attributes;
      let low = Infinity;
      for (let index = 0; index < position.count; index++) low = Math.min(low, corner.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld).y);
      return low;
    }));
  });
  for (const height of lowest) expect(height).toBeGreaterThan(-0.15);
});

describe("the perch of Gorseval", () => {
  const theme = RAID_THEMES.Gorseval;
  const floor = -bowlHeight(0) * METERS;
  const surface = floor - theme.below.depth * METERS;
  const center = new Vector3(MIDDLE.x * METERS, surface, -MIDDLE.y * METERS);
  const site = new Site(roundBlueprint(MIDDLE.x, MIDDLE.y, RIM), surface, floor);
  const around = buildScenery(theme.scenery!.filter(({ kind }) => kind !== "streams"), site, new Texture()).object;
  const wall = buildBasin(center, new Texture()).object.children[0];

  it("has its spots and stones on the floor", () => {
    expect(BONES.every((end) => end < RIM)).toBe(true);
    const places = [...FLOOR.moss, ...FLOOR.earth, ...FLOOR.leaves, ...STONES];
    expect(places.filter(([east, south]) => Math.hypot(east, south) > RIM)).toEqual([]);
    /* those stand at the rim, outside of the bones */
    expect(STONES.filter(([east, south]) => Math.hypot(east, south) < Math.max(...BONES))).toEqual([]);
  });

  it("is a bowl that rises to its rim", () => {
    const heights = [0, 300, 800, 1200, 1600, RIM].map((radius) => -bowlHeight(radius));
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it("has nothing at an impossible place around it", () => {
    expect(areFinite([...meshesOf(around), ...meshesOf(wall)])).toBe(true);
  });

  it("has nothing above the floor that hides the fight from above", () => {
    const meshes = meshesOf(around);
    const covered = [0, 500, 1000, 1500, 1750].flatMap((away) => [0, 1, 2, 3, 4, 5, 6, 7].map((turn) => [away, (turn * Math.PI) / 4])).filter(([away, angle]) => {
      const from = new Vector3(center.x + Math.cos(angle) * away * METERS, floor + 150, center.z + Math.sin(angle) * away * METERS);
      return new Raycaster(from, DOWN, 0, 150).intersectObjects(meshes, false).length > 0;
    });
    expect(covered).toEqual([]);
  });

  it("leaves room for the updrafts, from the water to the floor", () => {
    const meshes = [...meshesOf(around), ...meshesOf(wall)];
    const blocked = UPDRAFTS.filter(([x, y]) => [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([east, south]) => {
      const from = new Vector3(x * METERS + east, floor, -y * METERS + south);
      return new Raycaster(from, DOWN, 0, floor - surface - 0.5).intersectObjects(meshes, false).length > 0;
    }));
    expect(blocked).toEqual([]);
  });
});
