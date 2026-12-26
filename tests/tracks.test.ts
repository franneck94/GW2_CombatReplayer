import { describe, expect, it } from "vitest";
import { doughnutAt } from "../src/replay/shapes.ts";
import type { GroundShape, PathTrack } from "../src/replay/model.ts";
import { angleBetween, facingAt, indexAt, leapAt, positionAt, smoothValueAt, valueAt } from "../src/replay/tracks.ts";

const path = (points: [time: number, x: number, y: number, z: number, jump?: 1][]): PathTrack => ({
  times: Int32Array.from(points, (point) => point[0]),
  points: Float32Array.from(points.flatMap((point) => point.slice(1, 4) as number[])),
  jumps: Uint8Array.from(points, (point) => point[4] ?? 0),
});
const at = (track: PathTrack, time: number) => {
  const point = { x: 0, y: 0, z: 0 };
  positionAt(track, time, point);
  return point;
};

describe("indexAt", () => {
  it("finds the last entry that is not later", () => {
    expect([-1, 0, 4, 5, 99].map((time) => indexAt([0, 5, 9], time))).toEqual([-1, 0, 0, 1, 2]);
  });
});

describe("valueAt", () => {
  const track = { times: Int32Array.of(100, 200), values: Float32Array.of(80, 40) };

  it("stays the same until the next entry", () => {
    expect([valueAt(track, 50, 100), valueAt(track, 199, 100), valueAt(track, 200, 100)]).toEqual([100, 80, 40]);
  });

  it("can change slowly", () => {
    expect(smoothValueAt(track, 250, 100, 100)).toBe(60);
    expect(smoothValueAt(track, 400, 100, 100)).toBe(40);
  });
});

describe("positionAt", () => {
  it("moves evenly on a straight way", () => {
    const track = path([[0, 0, 0, 0], [300, 90, 0, 0], [600, 180, 0, 0], [900, 270, 0, 0]]);
    expect(at(track, 450).x).toBeCloseTo(135);
  });

  it("stands still until shortly before the next position", () => {
    const track = path([[0, 0, 0, 0], [5000, 90, 0, 0]]);
    expect(at(track, 4000).x).toBe(0);
    expect(at(track, 4850).x).toBeCloseTo(45);
  });

  it("does not walk to the place of a teleport", () => {
    const track = path([[0, 0, 0, -4000], [300, 500, 0, -14000, 1]]);
    expect(at(track, 299)).toEqual({ x: 0, y: 0, z: -4000 });
    expect(at(track, 300).z).toBe(-14000);
  });

  it("knows nothing without any position", () => {
    expect(positionAt(path([]), 0, { x: 0, y: 0, z: 0 })).toBe(false);
  });
});

describe("facingAt", () => {
  it("turns the short way", () => {
    const track = { times: Int32Array.of(0, 300), values: Float32Array.of(3, -3) };
    expect(Math.abs(facingAt(track, 150, 0))).toBeCloseTo(Math.PI);
    expect(angleBetween(3, -3)).toBeCloseTo(Math.PI * 2 - 6);
  });
});

describe("leapAt", () => {
  const leaps = [{ start: 1000, end: 3000, height: 400 }];

  it("is highest in the middle of a jump", () => {
    expect([1500, 2000, 2500].map((time) => leapAt(leaps, time)?.height)).toEqual([300, 400, 300]);
  });

  it("stays on the ground before and after it", () => {
    expect(leapAt(leaps, 900)).toMatchObject({ height: 0 });
    expect(leapAt(leaps, 900)!.progress).toBeLessThan(0);
    expect(leapAt(leaps, 3100)!.progress).toBeGreaterThan(1);
    expect(leapAt(leaps, 8000)).toBeUndefined();
  });
});

describe("doughnutAt", () => {
  it("keeps its width while it becomes larger", () => {
    const wave = { size: [900, 1000], startRadius: 100, start: 0, end: 1000 } as GroundShape;
    expect([0, 500, 1000].map((time) => doughnutAt(wave, time))).toEqual([[0, 100], [450, 550], [900, 1000]]);
  });
});
