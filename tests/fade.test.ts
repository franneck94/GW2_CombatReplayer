import { DoubleSide, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { smooth } from "../src/scene/actors/creature.ts";
import { setSeeThrough } from "../src/scene/fade.ts";
import { materialsOf } from "../src/scene/figure/armor.ts";

describe("bodies that become see-through", () => {
  it("are drawn once, although their surfaces have two sides", () => {
    for (const surface of [smooth(0xffffff), ...Object.values(materialsOf({ body: 1, joints: 2, armor: 3, cloth: 4, accent: 5 }))]) {
      expect(surface.side).toBe(DoubleSide);
      expect(surface.forceSinglePass).toBe(true);
    }
  });

  it("ask for another shader when they start or stop to be see-through", () => {
    const surface = new MeshStandardMaterial();
    const { version } = surface;
    setSeeThrough(surface, 1);
    expect(surface.version).toBe(version);
    setSeeThrough(surface, 0.5);
    expect([surface.transparent, surface.opacity, surface.version]).toEqual([true, 0.5, version + 1]);
    /* only the strength changes, so the shader stays */
    setSeeThrough(surface, 0.2);
    expect(surface.version).toBe(version + 1);
    setSeeThrough(surface, 1);
    expect([surface.transparent, surface.version]).toEqual([false, version + 2]);
  });
});
