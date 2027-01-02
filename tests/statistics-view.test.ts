import { describe, expect, it } from "vitest";
import { bossPortraitUrl, playerBoonColumnLabels } from "../src/app/statistics-view.ts";

describe("encounter portraits in statistics", () => {
  it("uses the Boneskinner and Whisper of Jormag portraits", () => {
    expect(bossPortraitUrl(22521)).toBe("bosses/Boneskinner.webp");
    expect(bossPortraitUrl(22711)).toBe("bosses/WhisperOfJormag.webp");
  });

  it("leaves encounters without a portrait text-only", () => {
    expect(bossPortraitUrl(15415)).toBeUndefined();
    expect(bossPortraitUrl(0)).toBeUndefined();
  });
});

describe("player boon statistics columns", () => {
  it("uses short boon and role labels", () => {
    expect(playerBoonColumnLabels("DPS").map(({ label }) => label)).toEqual([
      "qDPS logs",
      "qDPS uptime",
      "aDPS logs",
      "aDPS uptime",
    ]);
    expect(playerBoonColumnLabels("heal").map(({ label }) => label)).toEqual([
      "qHeal logs",
      "qHeal uptime",
      "aHeal logs",
      "aHeal uptime",
    ]);
  });
});
