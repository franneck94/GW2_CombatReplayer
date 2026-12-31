import { describe, expect, it } from "vitest";
import { viewFrom, zoomAt } from "../src/hud/timeline.ts";

describe("zoom of the timeline", () => {
  it("keeps what is under the pointer where it is", () => {
    const view = zoomAt({ zoom: 2, offset: 0.25 }, 0.8, 2, 100);
    expect(view.zoom).toBe(4);
    expect(view.offset + 0.8 / view.zoom).toBeCloseTo(0.25 + 0.8 / 2);
  });

  it("stays within the fight and the limits", () => {
    expect(zoomAt({ zoom: 4, offset: 0.75 }, 0, 0.01, 100)).toEqual({ zoom: 1, offset: 0 });
    expect(zoomAt({ zoom: 4, offset: 0 }, 0, 100, 30).zoom).toBe(30);
    expect(viewFrom(4, 0.9).offset).toBe(0.75);
    expect(viewFrom(4, -0.1).offset).toBe(0);
  });
});
