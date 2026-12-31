import { Texture, Vector3, type SkinnedMesh } from "three";
import { expect, it, vi } from "vitest";
import { slothasor } from "../src/scene/actors/bosses/slothasor.ts";

/* It is painted on a canvas, which is only there in a browser. */
vi.mock("../src/scene/arena/floor-texture.ts", async (load) => ({ ...await load<object>(), createDetailTexture: () => new Texture() }));

it("Slothasor stands on the ground in one skin that all of his joints hold", () => {
  const { root } = slothasor(1);
  root.updateMatrixWorld(true);
  const skins: SkinnedMesh[] = [];
  root.traverse((part) => void ((part as SkinnedMesh).isSkinnedMesh && skins.push(part as SkinnedMesh)));
  expect(skins.length).toBe(2);
  const used = new Set<number>();
  let [lowest, loose] = [Infinity, 0];
  const place = new Vector3();
  for (const skin of skins) {
    const { position, skinIndex, skinWeight } = skin.geometry.attributes;
    for (let corner = 0; corner < position.count; corner++) {
      const weights = [0, 1, 2, 3].map((part) => skinWeight.getComponent(corner, part));
      if (!(Math.abs(weights.reduce((sum, weight) => sum + weight) - 1) < 1e-3)) loose++;
      used.add(skinIndex.getX(corner));
      lowest = Math.min(lowest, skin.getVertexPosition(corner, place).applyMatrix4(skin.matrixWorld).y);
    }
    expect(skin.skeleton.bones.length).toBe(16);
  }
  expect(loose).toBe(0);
  expect(used.size).toBe(16);
  expect(Math.abs(lowest)).toBeLessThan(0.05);
});
