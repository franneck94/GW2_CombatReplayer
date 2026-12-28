import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { encounters } from "../src/data/index.ts";
import { introOpacity } from "../src/hud/boss-intro.ts";

describe("picture of the boss at the start", () => {
  it("is there for three seconds and fades away", () => {
    expect([-1, 1000, 3000, 60_000].map(introOpacity)).toEqual([0, 1, 0, 0]);
    expect(introOpacity(2800)).toBeLessThan(introOpacity(2200));
  });

  it("belongs to a known encounter", () => {
    const keys = new Set(Object.values(encounters).map((info) => info!.key));
    expect(existsSync("public/bosses/Gorseval.webp")).toBe(true);
    for (const file of readdirSync("public/bosses")) expect(keys).toContain(file.replace(".webp", ""));
  });
});
