import { Color } from "three";
import { describe, expect, it } from "vitest";
import { loft, type Station } from "../src/scene/figure/geometry.ts";

const DOWN: Station[] = [[0, 2, 0, 1, 0.5], [0, 1, 0, 1, 0.5], [0, 0, 0, 1, 0.5]];
const boundsOf = (geometry: ReturnType<typeof loft>) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};

describe("loft", () => {
  it("is as wide and deep as its stations, with flat ends", () => {
    const { min, max } = boundsOf(loft(DOWN, { sides: 16 }));
    expect([max.x, max.y, max.z, min.y].map((value) => Math.round(value * 100) / 100)).toEqual([1, 2, 0.5, 0]);
  });

  it("has round ends that reach beyond the stations", () => {
    const { min, max } = boundsOf(loft(DOWN, { sides: 16, round: 1 }));
    expect(max.y).toBeCloseTo(2.5);
    expect(min.y).toBeCloseTo(-0.5);
  });

  it("has its front at a quarter of the way around when it goes down", () => {
    const geometry = loft(DOWN, { sides: 16, skin: (angle) => [new Color(0xffffff), Math.abs(angle - Math.PI / 2) < 0.01 ? 3 : 1] });
    expect(boundsOf(geometry).max.z).toBeCloseTo(1.5);
    expect(boundsOf(geometry).min.z).toBeCloseTo(-0.5);
  });
});
