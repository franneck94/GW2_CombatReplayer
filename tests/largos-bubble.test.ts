import { describe, expect, it } from "vitest";
import { liftInBubble } from "../src/encounters/mythwright.ts";
import { positionAt } from "../src/replay/tracks.ts";

/** Somebody who stands still, and then walks */
const path = { times: Int32Array.of(0, 8000, 8300), points: Float32Array.of(10, 20, -1000, 10, 20, -1000, 40, 20, -1000), jumps: new Uint8Array(3) };

describe("the bubble of Nikare", () => {
  const lifted = liftInBubble(path, 1000, 5500);
  const at = (time: number) => {
    const place = { x: 0, y: 0, z: 0 };
    positionAt(lifted, time, place);
    return place;
  };

  it("carries its player up", () => {
    expect(at(900).z).toBe(-1000);
    expect(at(1600).z).toBeCloseTo(-1100);
    expect(at(5500).z).toBeCloseTo(-1250);
    expect(at(3000)).toMatchObject({ x: 10, y: 20 });
  });

  it("lets them down when it bursts", () => {
    expect(at(5900).z).toBeCloseTo(-1000);
    expect(at(8300)).toMatchObject({ x: 40, z: -1000 });
  });
});
