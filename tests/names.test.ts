import { describe, expect, it } from "vitest";
import { aliasesOf, buyersOf } from "../src/hud/names.ts";
import type { Actor } from "../src/replay/model.ts";

const actor = (id: number, subgroup: number, spec: string, extra: Partial<Actor> = {}) => ({ id, kind: "player", subgroup, spec, name: `Name ${id}`, isRecorder: false, ...extra }) as Actor;

describe("hidden names", () => {
  it("numbers the other players of each group in the order of the squad panel", () => {
    const aliases = aliasesOf([actor(0, 2, "Reaper"), actor(1, 1, "Tempest"), actor(2, 1, "Firebrand"), actor(3, 2, "Chronomancer")]);
    expect([0, 1, 2, 3].map((id) => aliases.get(id))).toEqual(["Player 2 (group 2)", "Player 2 (group 1)", "Player 1 (group 1)", "Player 1 (group 2)"]);
  });

  it("keeps the name of the one who recorded the log, and of everything that is not a player", () => {
    const aliases = aliasesOf([actor(0, 1, "Reaper", { isRecorder: true }), actor(1, 1, "Tempest"), actor(2, 0, "", { kind: "npc" })]);
    expect([...aliases]).toEqual([[1, "Player 1 (group 1)"]]);
  });

  it("finds those who are alone in their subgroup, only if there are others", () => {
    expect([...buyersOf([actor(0, 1, "Reaper"), actor(1, 1, "Tempest"), actor(2, 2, "Firebrand")])]).toEqual([2]);
    expect([...buyersOf([actor(0, 1, "Reaper")])]).toEqual([]);
    expect([...buyersOf([actor(0, 1, "Reaper"), actor(1, 1, "Tempest"), actor(2, 2, "Firebrand", { isRecorder: true })])]).toEqual([]);
  });
});
