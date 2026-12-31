import { expect, test } from "vitest";
import type { RawCast } from "../src/replay/build/events.ts";
import { buildSkillBar } from "../src/replay/build/skill-bar.ts";

const [MANTRA, SPIKE] = [10211, 10212];
const cast = (skill: number, start: number) => ({ skill, start, end: start + 500, isCancelled: false, isInstant: false }) as RawCast;

test("counts the charges of a mantra, also those from before the fight", () => {
  const casts = [cast(SPIKE, 1000), cast(SPIKE, 3000), cast(MANTRA, 9000), cast(SPIKE, 11_000)];
  buildSkillBar({ profession: "Mesmer", spec: "Mesmer", start: 0 }, casts, { times: new Int32Array(), values: new Float32Array() }, [], () => "");
  expect(casts.map((entry) => entry.charges)).toEqual([1, 0, 2, 1]);
});
