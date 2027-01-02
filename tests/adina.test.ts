import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const PILLAR_TILE = 3000;
const FLOOR_TILE = 4000;
const START = 50_000;

function packedAnimation(name: string): number {
  return [...name].reverse().reduce((packed, letter) => packed * 32 + letter.charCodeAt(0) - 96, 0);
}

/** A player who hits Adina, and one of her casts from 5 s on */
function quake(skill: number) {
  const log = new LogBuilder(20250101, 22006)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species: 22006 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, -305)
    .move(START, BOSS, 100, 0, -305)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 })
    .event(
      { time: START + 5000, source: BOSS, skill, activation: 1, value: 13_400, buffDamage: 13_400 },
      { time: START + 18_400, source: BOSS, skill, activation: 3, value: 13_400, buffDamage: 13_400 },
    );
  return buildReplay(log.read());
}

function tileReplay() {
  const log = new LogBuilder(20250101, 22006)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species: 22006 })
    .agent({ address: PILLAR_TILE, name: "Pillar tile", isGadget: true, hitbox: 85 })
    .agent({ address: FLOOR_TILE, name: "Floor tile", isGadget: true, hitbox: 85 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, -305)
    .move(START, BOSS, 100, 0, -305)
    .move(START, PILLAR_TILE, 200, 0, -305)
    .move(START, FLOOR_TILE, 300, 0, -305)
    .event(
      { time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 },
      { time: START, state: StateChange.MaxHealth, source: PILLAR_TILE, target: 14_940 },
      { time: START, state: StateChange.MaxHealth, source: FLOOR_TILE, target: 14_940 },
      { time: START + 1441, state: StateChange.GadgetAnimation, source: PILLAR_TILE, target: packedAnimation("damagea") },
      { time: START + 5000, state: StateChange.GadgetAnimation, source: PILLAR_TILE, target: packedAnimation("offngone") },
      { time: START + 10_000, state: StateChange.GadgetAnimation, source: PILLAR_TILE, target: packedAnimation("up") },
      { time: START + 1799, state: StateChange.GadgetAnimation, source: FLOOR_TILE, target: packedAnimation("autoattack") },
      { time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 },
      { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 },
    );
  return buildReplay(log.read());
}

const degreesOf = (radians: number) => Math.round((radians * 180) / Math.PI);

describe("Adina", () => {
  it("starts default pillars standing without raising the other tiles", () => {
    const tiles = tileReplay().fixtures.filter((fixture) => fixture.kind === "tile");
    const pillar = tiles.find(({ path }) => path.points[0] === 200);
    const floor = tiles.find(({ path }) => path.points[0] === 300);
    if (!pillar || !floor) throw new Error("Expected both Adina tiles");
    expect(pillar.states).toEqual({ times: [0, 1441, 5000, 10_000], names: ["standing", "damagea", "offngone", "up"] });
    expect(floor.states).toEqual({ times: [1799], names: ["autoattack"] });
  });

  it.each([[56035, [90, 270]], [56381, [30, 150, 270]]])("has a wall of sand on every ray of skill %i", (skill, directions) => {
    const { fixtures, shapes } = quake(skill);
    const walls = fixtures.filter((fixture) => fixture.kind === "sand-wall");
    expect(walls.map((wall) => degreesOf(wall.facing.values[0]))).toEqual(directions);
    expect(walls.map(({ states, radius }) => [states.times, radius])).toEqual(directions.map(() => [[7000, 7990, 18_400], 1100]));
    /* the wall turns with the ray on the ground */
    const rays = shapes.filter((shape) => shape.kind === "rectangle" && !shape.isGrowing);
    expect(rays.map(({ start, end, spin }) => [start, end, spin])).toEqual(walls.map(({ states, spin }) => [states.times[1], states.times[2], spin]));
  });
});
