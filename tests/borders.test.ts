import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import type { GroundShape } from "../src/replay/model.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const ARM = 3000;
const START = 50_000;
const DETERMINED = 895;

/** A player who hits the boss for half a minute */
function fight(boss: { hitbox?: number; isGadget?: boolean }, hit = BOSS): LogBuilder {
  return new LogBuilder(20250101, 16199)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species: 16199, ...boss })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0)
    .move(START, BOSS, 100, 0)
    .move(START + 30_000, BOSS, 100, 0)
    .event({ time: START + 10, source: PLAYER, target: hit, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: hit, value: 5, iff: 1, skill: 9137 });
}

const targetable = (source: number, time: number, isTargetable: boolean) => ({ time: START + time, state: StateChange.Targetable, source, target: isTargetable ? 1 : 0 });
const bordersOf = (log: LogBuilder) => buildReplay(log.read()).shapes.filter((shape) => shape.style === "border");
const times = (shapes: GroundShape[]) => shapes.map(({ start, end }) => [start, end]);

describe("border of a boss", () => {
  it("has the size of its hitbox and follows it", () => {
    const [border] = bordersOf(fight({ hitbox: 100 }));
    expect(border).toMatchObject({ kind: "circle", size: [100], isOutline: true });
    expect(border.anchor).toBeGreaterThanOrEqual(0);
  });

  it("is only there while the boss can be attacked", () => {
    const log = fight({ hitbox: 100 }).event(
      targetable(BOSS, 5000, false), targetable(BOSS, 8000, true),
      { time: START + 10_000, source: BOSS, target: BOSS, skill: DETERMINED, buff: 1, value: 60_000, id: 1 },
      { time: START + 14_000, source: BOSS, target: BOSS, skill: DETERMINED, buff: 1, buffRemove: 1, value: 1000, id: 1 },
      { time: START + 20_000, state: StateChange.ChangeDead, source: BOSS },
    );
    expect(times(bordersOf(log))).toEqual([[0, 5000], [8000, 10_000], [14_000, 20_000]]);
  });

  it("is not there for a hitbox that only stands in for none", () => {
    expect(bordersOf(fight({ hitbox: 8 }))).toEqual([]);
  });

  it("of a gadget is that of its attack target, while that can be targeted", () => {
    const log = fight({ hitbox: 8, isGadget: true })
      .agent({ address: ARM, name: "Arm", species: 1, isGadget: true, hitbox: 250 })
      .event({ time: START, state: StateChange.AttackTarget, source: ARM, target: BOSS })
      .move(START, ARM, 400, 200, -300)
      .event(targetable(ARM, 3000, true), targetable(ARM, 9000, false));
    const borders = bordersOf(log);
    expect(times(borders)).toEqual([[3000, 9000]]);
    expect(borders[0]).toMatchObject({ size: [250], anchor: -1, point: [400, 200, 0] });
  });
});
