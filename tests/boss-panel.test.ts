import { describe, expect, it } from "vitest";
import { bossTooltip, fractalTitle } from "../src/app/boss-panel.ts";

describe("boss picker labels", () => {
  it("uses the visible wing label as the accessible name", () => {
    expect(bossTooltip("Gorseval", "Spirit Vale (W1)")).toBe("Gorseval · W1");
  });

  it("omits encounter categories without a wing number", () => {
    expect(bossTooltip("Cerus", "Strikes")).toBe("Cerus");
    expect(bossTooltip("Nightmare", "Fractals")).toBe("Nightmare");
  });

  it("labels fractal groups with only their level number", () => {
    expect(fractalTitle("Fractals/Nightmare")).toBe("94");
    expect(fractalTitle("Fractals/Kinfall")).toBe("95");
  });

  it("uses one subsection for fractals at the same level", () => {
    expect(fractalTitle("Fractals/Nightmare")).toBe(fractalTitle("Fractals/SolitaryThrone"));
  });

  it("labels other multi-boss fractals separately", () => {
    expect(fractalTitle("Fractals/ShatteredObservatory")).toBe("97");
    expect(fractalTitle("Fractals/TheLonelyTower")).toBe("100");
  });
});
