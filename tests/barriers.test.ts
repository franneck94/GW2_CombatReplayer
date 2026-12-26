import { Matrix4, Texture, Vector3, type InstancedMesh } from "three";
import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { standing } from "../src/encounters/tools.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import type { StateTrack } from "../src/replay/model.ts";
import { buildBarriers } from "../src/scene/arena/fixtures/barriers.ts";
import type { FixtureStyle } from "../src/scene/arena/fixtures/parts.ts";
import { LogBuilder } from "./log-builder.ts";

/** How high the wall is at some times, compared to its full height */
function heights(states: StateTrack, times: number[]): number[] {
  const { object, update } = buildBarriers([{ kind: "barrier", ...standing([0, 0, 0]), states }], { detail: new Texture() } as FixtureStyle);
  return times.map((time) => {
    update(time);
    const matrix = new Matrix4();
    (object as InstancedMesh).getMatrixAt(0, matrix);
    return new Vector3().setFromMatrixScale(matrix).y / 17;
  });
}

describe("the walls of spirits around Gorseval", () => {
  it("are there from the start of the fight until somebody breaks them, and come back later", () => {
    const states = { times: [1000, 6000, 40_000, 41_000, 70_000, 75_000], names: ["unlurk", "rebuild", "hit", "demolish", "unlurk", "rebuild"] };
    const [start, unlurked, rebuilt, hit, gone, back] = heights(states, [0, 1100, 6100, 40_500, 60_000, 74_000]);
    expect([start, unlurked, rebuilt, hit, back]).toEqual([1, 1, 1, 1, 1]);
    expect(gone).toBeCloseTo(0);
  });

  it("are there in logs without their states", () => {
    expect(heights({ times: [], names: [] }, [0, 50_000])).toEqual([1, 1]);
  });

  it("are not mixed up with a skill of a player at the same place", () => {
    const [PLAYER, BOSS, ROOTS, WALL, START] = [1000, 2000, 2001, 2002, 50_000];
    const animation = (name: string) => [...name].reduce((packed, letter, index) => packed + (letter.charCodeAt(0) - 96) * 32 ** index, 0);
    const log = new LogBuilder(20261115, 15429)
      .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
      .agent({ address: BOSS, name: "Gorseval the Multifarious", species: 15429 })
      .agent({ address: ROOTS, name: "Binding Roots", species: 38003, isGadget: true })
      .agent({ address: WALL, name: "Spirit Barrier", species: 30077, isGadget: true })
      .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
      .move(START, PLAYER, 1600, -4400, -1910)
      .move(START, BOSS, 1657, -4483, -1908);
    for (const [address, health, state] of [[ROOTS, 3735, "launch"], [WALL, 522_900, "unlurk"]] as const) {
      log.move(START, address, 3039, -3274, -2000).event({ time: START, state: StateChange.MaxHealth, source: address, target: health }, { time: START + 1000, state: StateChange.GadgetAnimation, source: address, target: animation(state) });
    }
    log.event({ time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137, sourceInstance: 7 });
    const walls = buildReplay(log.read()).fixtures.filter((fixture) => fixture.kind === "barrier");
    expect(walls).toHaveLength(8);
    expect(walls.flatMap((wall) => wall.states.names)).toEqual(["unlurk"]);
  });
});
