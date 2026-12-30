import { Box3, Raycaster, Texture, Vector3, type Mesh } from "three";
import { describe, expect, it, vi } from "vitest";
import { kittyGolem, TRAINING_GOLEMS } from "../src/scene/actors/bosses/kitty-golem.ts";
import { polygonBlueprint } from "../src/scene/arena/blueprint.ts";
import { heightOf } from "../src/scene/arena/ground-rows.ts";
import { RAID_THEMES } from "../src/scene/arena/raid-themes.ts";
import { buildScenery } from "../src/scene/arena/scenery.ts";
import { terraceAt } from "../src/scene/arena/scenery/training-terrace.ts";
import { Site } from "../src/scene/arena/site.ts";
import { TRAINING_GROUND, TRAINING_LEDGES, TRAINING_OUTLINE, trainingAt } from "../src/scene/arena/training-grounds.ts";
import { METERS } from "../src/scene/space.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

const { middle } = TRAINING_GROUND;
const FLOOR = -middle.level * METERS;

describe("the training area", () => {
  const theme = RAID_THEMES.Golem;
  const groundAt = (x: number, z: number) => FLOOR + heightOf(TRAINING_GROUND, x / METERS, -z / METERS) * METERS;
  const site = new Site(polygonBlueprint(TRAINING_OUTLINE), FLOOR - theme.below.depth * METERS, FLOOR, FLOOR, undefined, groundAt, true);
  const scenery = buildScenery(theme.scenery!, site, new Texture());
  scenery.update(1234);
  scenery.object.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  scenery.object.traverse((part) => void ((part as Mesh).isMesh && meshes.push(part as Mesh)));
  /** The height of what is at a place in inches, seen from so far above the floor */
  const topAt = (east: number, south: number, from: number) => {
    const [x, y] = trainingAt([east, south]);
    const [hit] = new Raycaster(new Vector3(x * METERS, FLOOR + from * METERS, -y * METERS), new Vector3(0, -1, 0), 0, from * METERS + 0.2).intersectObjects(meshes, false);
    return hit && (hit.point.y - FLOOR) / METERS;
  };

  it("has nothing at an impossible place", () => {
    expect(meshes.length).toBeGreaterThan(20);
    for (const mesh of meshes) for (const places of [mesh.geometry.attributes.position.array, (mesh as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix?.array ?? []]) expect(Array.from(places).every(Number.isFinite)).toBe(true);
  });

  it("leaves the place of the golem free", () => {
    const places = [0, 150, 300].flatMap((away) => Array.from({ length: 12 }, (_, turn) => [-659 + Math.cos(turn / 1.91) * away, -409 + Math.sin(turn / 1.91) * away]));
    expect(places.filter(([east, south]) => (topAt(east, south, 420) ?? 0) > 12)).toEqual([]);
  });

  it("has a terrace on which one can stand", () => {
    for (const [east, south, top] of [[611, -1080, 17], [1600, -640, 107], [1750, -1420, 240], [2250, -850, 330]]) {
      expect(terraceAt(east, south)).toBe(top);
      expect(Math.abs(topAt(east, south, top + 60)! - top)).toBeLessThan(8);
      expect(TRAINING_LEDGES.filter(({ contains }) => contains(...trainingAt([east, south])))).toHaveLength(1);
    }
    expect(terraceAt(-659, -409)).toBeUndefined();
  });
});

describe("the training golems", () => {
  it("have the sizes of the game", () => {
    const heightFor = (id: number) => {
      const { scale } = TRAINING_GOLEMS.find(([ids]) => ids.includes(id))![1];
      return new Box3().setFromObject(kittyGolem(scale!).root).getSize(new Vector3()).y;
    };
    expect(heightFor(16199)).toBeCloseTo(3.7, 0);
    expect(heightFor(16202) / heightFor(16199)).toBeCloseTo(3, 1);
  });
});
