import { expect, it } from "vitest";
import { numberHeight } from "../src/hud/combat-text.ts";

it("shows the numbers where the players look at", () => {
  expect(numberHeight(2, 0)).toBeCloseTo(1.24);
  expect(numberHeight(20, 0)).toBe(5);
  /* Deimos in the last phase, who stands 19.7 meters below the platform */
  expect(numberHeight(39.4, 19.7) - 19.7).toBeCloseTo(1.5);
  /* a player that glides above somebody small */
  expect(numberHeight(2, 30)).toBeCloseTo(1.24);
});
