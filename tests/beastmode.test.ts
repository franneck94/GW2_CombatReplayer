import { expect, test } from "vitest";
import type { RawCast } from "../src/replay/build/events.ts";
import { buildSkillBar } from "../src/replay/build/skill-bar.ts";
import { Slot, type BuffTrack } from "../src/replay/model.ts";
import { valueAt } from "../src/replay/tracks.ts";

const [BEASTMODE, LEAVE, BITE, MAUL, IMPACT, POISON_CLOUD, FEROCIOUS] = [42944, 43014, 40625, 44514, 40729, 12675, 41720];
const cast = (skill: number, start: number) => ({ skill, start, end: start, isCancelled: false, isInstant: true }) as RawCast;

test("has other skills on F1 to F5 while a soulbeast is merged with its pet", () => {
  const merge = { buff: FEROCIOUS, times: Int32Array.from([0, 10_000, 30_000]), stacks: Int32Array.from([1, 0, 1]), ends: Int32Array.from([99_000, 10_000, 99_000]) } as unknown as BuffTrack;
  const casts = [cast(BITE, 1000), cast(MAUL, 2000), cast(LEAVE, 10_000), cast(BEASTMODE, 30_000)];
  const player = { profession: "Ranger", spec: "Soulbeast", start: 0 };
  const bar = buildSkillBar(player, casts, { times: new Int32Array(), values: new Float32Array() }, [merge], () => "", [cast(POISON_CLOUD, 15_000)]);
  const at = (time: number) => bar.beast!.sets[valueAt(bar.beast!.set, time, 0)].slice(0, 5);

  expect(at(5000)).toEqual([BITE, MAUL, IMPACT, undefined, LEAVE]);
  expect(at(20_000)).toEqual([undefined, POISON_CLOUD, undefined, undefined, BEASTMODE]);
  /* the skills of the pet stay known without being used again */
  expect(at(31_000)).toEqual(at(5000));
  expect(casts.map((entry) => entry.slot - Slot.Profession)).toEqual([0, 1, 4, 4]);
  /* Beastmode recharges from when it is left */
  expect(casts[2].ready).toBe(20_000);
  expect(casts[3].ready).toBe(30_000);
});
