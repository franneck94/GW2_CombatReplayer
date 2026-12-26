import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const ANKKA = 2000;
const QUAGGAN = 3000;
const START = 50_000;

/** A player who hits Ankka and a quaggan next to her, in the older format with fewer events */
function fight(): LogBuilder {
  return new LogBuilder(20250101, 23957)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: ANKKA, name: "Ankka", species: 23957 })
    .agent({ address: QUAGGAN, name: "Hallucination", species: 24969 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, -3600)
    .move(START, ANKKA, 100, 0, -3600)
    .move(START, QUAGGAN, 200, 0, -3600)
    .event({ time: START, state: StateChange.MaxHealth, source: ANKKA, target: 26_000_000 })
    .event({ time: START + 10, source: PLAYER, target: ANKKA, value: 5, iff: 1, skill: 9137 }, { time: START + 20_000, source: PLAYER, target: QUAGGAN, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: ANKKA, value: 5, iff: 1, skill: 9137 });
}

describe("Ankka", () => {
  it("has a circle on the player who drops a Death's Hand", () => {
    const log = fight().event({ time: START + 2000, source: ANKKA, target: PLAYER, skill: 65661, buff: 1, value: 7000, id: 1 }, { time: START + 7000, source: PLAYER, target: PLAYER, skill: 65661, buff: 1, buffRemove: 1, value: 2000 });
    const { shapes, actors } = buildReplay(log.read());
    const player = actors.find((actor) => actor.kind === "player")!;
    expect(shapes.filter((shape) => !shape.isPlayerSkill && shape.style !== "border")).toMatchObject([{ size: [300], anchor: player.id, start: 2000, end: 7000, isGrowing: true }]);
  });

  it("shows where a quaggan bursts", () => {
    const log = fight().event(
      { time: START + 4000, source: QUAGGAN, skill: 64669, activation: 1, value: 3300, buffDamage: 3300 },
      { time: START + 7300, source: QUAGGAN, skill: 64669, activation: 3, value: 3300, buffDamage: 3300 },
    );
    const waves = buildReplay(log.read()).shapes.filter((shape) => shape.size[0] === 300);
    expect(waves.map(({ start, end, style }) => [start, end, style])).toEqual([[4000, 6900, undefined], [6900, 7350, "burst"]]);
  });
});
