import { describe, expect, it } from "vitest";
import { generationAt } from "../src/replay/boons.ts";
import { buildBoons } from "../src/replay/build/boons.ts";
import type { Agent } from "../src/replay/build/agents.ts";
import type { RawBoonChange } from "../src/replay/build/events.ts";
import type { Actor } from "../src/replay/model.ts";

const agents = [0, 1, 2].map((id) => ({ id }) as unknown as Agent);
const actors = agents.map((_, id) => ({ id, kind: "player", subgroup: 1 }) as Actor);
const change = (time: number, target: number, source: number, kind: RawBoonChange["kind"], id: number, duration = 0, total = 0): RawBoonChange => ({
  time,
  buff: 1187,
  target: agents[target],
  source: agents[source],
  kind,
  id,
  duration,
  total,
});

function quicknessOf(changes: RawBoonChange[], end: number): number[] {
  const sums = buildBoons({ boonChanges: changes, histories: new Map(), end }, actors, (agent) => (agent ? agents.indexOf(agent) : -1));
  return sums.filter((sum) => sum.buff === 1187).map((sum) => generationAt(sum, end));
}

describe("generation of boons for the subgroup", () => {
  it("counts the time that a stack runs, as an average over the others", () => {
    /* both of the others have it from player 0 for half of the time */
    expect(quicknessOf([change(0, 1, 0, "apply", 1, 5000), change(0, 2, 0, "apply", 2, 5000)], 10000)).toEqual([0.5, 0, 0]);
  });

  it("lets a stack wait for the one before it, and does not count who gave it to themselves", () => {
    expect(quicknessOf([change(0, 1, 1, "apply", 1, 4000), change(0, 1, 2, "apply", 2, 4000)], 10000)).toEqual([0, 0, 0.2]);
  });

  it("counts what was removed only until then, and what was added for who added it", () => {
    const changes = [change(0, 1, 0, "apply", 1, 4000), change(1000, 1, 2, "extend", 1, 2000, 5000), change(5000, 1, 0, "remove", 1)];
    expect(quicknessOf(changes, 10000)).toEqual([0.2, 0, 0.05]);
  });
});
