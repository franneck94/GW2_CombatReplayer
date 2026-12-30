import { expect, test } from "vitest";
import { nextFrameDue } from "../src/app/player.ts";

test("keeps to the limit on screens that are faster or slower", () => {
  const drawn = (screen: number, limit: number) => {
    let due = 0;
    let count = 0;
    for (let frame = 0; frame < screen * 10; frame++) {
      const next = nextFrameDue(due, (frame * 1000) / screen, limit);
      if (next === undefined) continue;
      due = next;
      count++;
    }
    return count / 10;
  };
  expect(drawn(144, 60)).toBeCloseTo(60, 0);
  expect(drawn(60, 60)).toBeCloseTo(60, 0);
  expect(drawn(60, 144)).toBeCloseTo(60, 0);
  expect(drawn(144, 30)).toBeCloseTo(30, 0);
});
