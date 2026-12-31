import { expect, test } from "vitest";
import type { Actor } from "../src/replay/model.ts";
import { bossHealthAt } from "../src/replay/tracks.ts";

const actor = (name: string, start: number, health: number) => ({ name, start, health: { times: Int32Array.of(start), values: Float32Array.of(health) } }) as Actor;

test("takes the health of the boss who is there at that time", () => {
  const actors = [actor("Deimos", 0, 80), actor("Deimos", 100, 9), actor("Add", 100, 50)];
  expect(bossHealthAt({ actors, bosses: [0, 1, 2] }, 50)).toBe(80);
  expect(bossHealthAt({ actors, bosses: [0, 1, 2] }, 200)).toBe(9);
  expect(bossHealthAt({ actors, bosses: [] }, 200)).toBeUndefined();
});
