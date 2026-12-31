import { describe, expect, it } from "vitest";
import { activeWrit, gearBuffs, Uptime } from "../src/replay/gear.ts";
import { LifeState, type Actor, type BuffTrack } from "../src/replay/model.ts";

const [CLAW, BLOODLUST, MIGHT] = [73955, 9286, 740];
const track = (buff: number, steps: [time: number, stacks: number][]): BuffTrack => ({
  buff,
  times: Int32Array.from(steps, ([time]) => time),
  stacks: Uint16Array.from(steps, ([, stacks]) => stacks),
  ends: Int32Array.from(steps, () => 0),
});
const life = (steps: [time: number, state: number][] = []) => ({ life: { times: Int32Array.from(steps, ([time]) => time), values: Float32Array.from(steps, ([, state]) => state) } });

describe("the buffs of the gear", () => {
  it("only has those that a player had, the most common one first", () => {
    const players = [[track(BLOODLUST, [[0, 1]]), track(CLAW, [[0, 1]]), track(MIGHT, [[0, 1]])], [track(CLAW, [[0, 1]])], [track(69855, [[0, 0]])]].map((buffs) => ({ buffs }) as Actor);
    expect(gearBuffs(players).map(({ buff }) => buff)).toEqual([CLAW, BLOODLUST]);
  });

  it("counts the time with the buff up to the moment", () => {
    const uptime = new Uptime(life(), track(CLAW, [[1000, 1], [3000, 0], [6000, 1]]));
    expect([500, 2000, 4000, 8000].map((time) => uptime.at(time).part)).toEqual([0, 0.5, 0.5, 0.5]);
  });

  it("does not count what was before the fight, and averages the stacks", () => {
    const uptime = new Uptime(life(), track(BLOODLUST, [[-5000, 10], [5000, 20]]));
    expect(uptime.at(10000)).toEqual({ part: 1, stacks: 15 });
  });

  it("leaves out the time that the player was dead", () => {
    const uptime = new Uptime(life([[4000, LifeState.Dead], [8000, LifeState.Alive]]), track(CLAW, [[0, 1], [4000, 0]]));
    expect(uptime.at(8000).part).toBe(1);
    expect(uptime.at(12000).part).toBe(0.5);
  });

  it("counts a writ only above 90% health", () => {
    const health = { times: Int32Array.from([0, 2000, 6000]), values: Float32Array.from([100, 50, 95]) };
    const uptime = new Uptime(life(), activeWrit(health, track(32044, [[0, 1]])));
    expect(uptime.at(8000).part).toBe(0.5);
  });
});
