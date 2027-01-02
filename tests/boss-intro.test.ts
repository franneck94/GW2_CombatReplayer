import { existsSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encounters } from "../src/data/index.ts";
import { introOpacity, loadBossPicture } from "../src/hud/boss-intro.ts";

afterEach(() => vi.unstubAllGlobals());

describe("picture of the boss at the start", () => {
  it("is there for two seconds and fades away", () => {
    expect([-1, 1000, 2000, 60_000].map(introOpacity)).toEqual([0, 1, 0, 0]);
    expect(introOpacity(1800)).toBeLessThan(introOpacity(1400));
  });

  it("belongs to a known encounter", () => {
    const keys = new Set(Object.values(encounters).map((info) => info!.key));
    expect(existsSync("public/bosses/Gorseval.webp")).toBe(true);
    for (const file of readdirSync("public/bosses")) expect(keys).toContain(file.replace(".webp", ""));
  });

  it.each(["Boneskinner", "WhisperOfJormag"])("loads the %s picture", async (encounter) => {
    const decode = vi.fn().mockResolvedValue(undefined);
    class TestImage {
      src = "";
      decode = decode;
    }
    vi.stubGlobal("Image", TestImage);

    const picture = await loadBossPicture(encounter);

    expect(picture).toBeInstanceOf(TestImage);
    expect(picture?.src).toBe(`bosses/${encounter}.webp`);
    expect(decode).toHaveBeenCalledOnce();
  });
});
