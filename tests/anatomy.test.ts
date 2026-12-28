import { describe, expect, it } from "vitest";
import { arm, BONES, flipped, hand, leg, MAN, ofSkirt, onTorso, shoe, torso, WOMAN } from "../src/scene/figure/anatomy.ts";
import { headOf } from "../src/scene/figure/face.ts";
import { solid, strap } from "../src/scene/figure/garments.ts";
import { ball } from "../src/scene/figure/geometry.ts";
import { SABETHA } from "../src/scene/actors/bosses/sabetha.ts";
import { XERA } from "../src/scene/actors/bosses/xera-human.ts";
import type { BufferGeometry } from "three";

/** What is wrong with a surface: places that are no numbers, unknown bones, or weights that are not one together */
function faults(geometry: BufferGeometry): string[] {
  const { position, normal, skinIndex, skinWeight } = geometry.attributes;
  const found = new Set<string>();
  for (let index = 0; index < position.count; index++) {
    if (![position, normal].every((values) => [values.getX(index), values.getY(index), values.getZ(index)].every(Number.isFinite))) found.add("place");
    const slots = [0, 1, 2, 3];
    if (slots.some((slot) => skinIndex.getComponent(index, slot) >= BONES.length)) found.add("bone");
    if (Math.abs(slots.reduce((sum, slot) => sum + skinWeight.getComponent(index, slot), 0) - 1) > 1e-4) found.add("weight");
  }
  return [...found];
}

describe("the bodies of humans", () => {
  it("binds every corner to its bones", () => {
    for (const shape of [WOMAN, MAN]) {
      const parts = [torso(shape, { from: 0.8, to: 1.66 }), arm(shape, { from: 0.17, to: 0.745 }), leg(shape, { from: 0.08, to: 0.99 }), ...hand(shape), ...shoe()];
      for (const part of parts) expect(faults(part)).toEqual([]);
    }
  });

  it("makes the right side from the left one", () => {
    const right = flipped(arm(MAN, { from: 0.17, to: 0.745 }));
    expect(right.attributes.position.getX(0)).toBeLessThan(0);
    expect(faults(right)).toEqual([]);
    const { skinIndex, skinWeight } = right.attributes;
    for (let index = 0; index < skinIndex.count; index++) if (skinWeight.getX(index) > 0) expect(BONES[skinIndex.getX(index)]).toMatch(/R$/);
  });

  it("puts straps and hard pieces above the skin", () => {
    const band = strap(WOMAN, { path: [[-1, 1.3], [0, 1.25], [1, 1.3]], width: 0.05, lift: 0.01 });
    expect(faults(band)).toEqual([]);
    expect(onTorso(WOMAN, 0, 1.25, 0.01)[2]).toBeGreaterThan(onTorso(WOMAN, 0, 1.25)[2]);
    expect(faults(solid([[ball(0.1), 0xff0000]], ofSkirt()))).toEqual([]);
  });

  it("gives Xera and Sabetha whole clothes", () => {
    for (const skin of [...XERA.skins!, ...SABETHA.skins!, ...headOf({ skin: 0, lips: 0, iris: 0, irisLight: 0, brows: 0, male: 1, ears: true })]) expect(faults(skin.build())).toEqual([]);
  });
});
