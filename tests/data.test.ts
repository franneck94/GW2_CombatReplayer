import { describe, expect, it } from "vitest";
import { buffs, effects, encounters, iconUrl, instantCasts, minions, professions, skills, specs } from "../src/data/index.ts";
import { encounterModules } from "../src/encounters/index.ts";

describe("generated data", () => {
  it("has all professions with their weapons", () => {
    expect(Object.keys(professions)).toHaveLength(9);
    expect(professions.Guardian.weapons.Greatsword.skills).toHaveLength(5);
    expect(Object.keys(specs).length).toBeGreaterThanOrEqual(36);
  });

  it("knows the arena and the enemies of Deimos", () => {
    expect(encounters[17154]).toMatchObject({ key: "Deimos", arena: { rect: [-9542, 1932, -7004, 5250] } });
    expect(encounters[17154]!.targets).toContain(17206);
  });

  it("has icons for boons and skills", () => {
    expect(buffs[740]).toMatchObject({ name: "Might", class: "Boon", stacking: true });
    expect(iconUrl(buffs[740]!.icon)).toMatch(/^https:\/\/render\.guildwars2\.com\/file\/.+\.png$/);
    expect(iconUrl(skills[9137]!.icon)).toMatch(/^https:/);
  });

  it("knows the size of effects and how to find instant skills", () => {
    expect(Object.values(effects).filter((effect) => effect?.encounters || effect?.skill).length).toBeGreaterThan(350);
    expect(instantCasts.length).toBeGreaterThan(300);
  });

  it("knows the minions of players", () => {
    expect([minions[8111], minions[6369], minions[23549]]).toEqual(["illusion", "spirit", "pet"]);
  });

  it("knows the fights with more than one boss", () => {
    expect(encounters[21105]!.bosses).toEqual(expect.arrayContaining([21105, 21089]));
    expect(encounters[17194]!.bosses).toBeUndefined();
  });

  it("only has modules for encounters that exist", () => {
    const keys = new Set(Object.values(encounters).map((encounter) => encounter?.key));
    for (const key of Object.keys(encounterModules)) expect(keys).toContain(key);
  });
});
