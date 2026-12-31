import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

/** A fight of a minute in which the health of the boss falls as given, in percent by milliseconds after the start */
function fight(species: number, health: [time: number, percent: number][]): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, 0)
    .move(START, BOSS, 100, 0, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event(...health.map(([time, percent]) => ({ time: START + time, state: StateChange.HealthPercent, source: BOSS, target: percent * 100 })))
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 60_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const phasesOf = (log: LogBuilder) => buildReplay(log.read()).phases.map(({ name, start, end }) => [name, start, end]);

describe("phases of Ura", () => {
  it("are split at 70 and 40 percent of its health", () => {
    expect(phasesOf(fight(26712, [[0, 100], [10_000, 69], [30_000, 39]]))).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 30_000], ["40% - 0%", 30_000, 60_000]]);
  });

  it("leaves out those that the fight did not reach", () => {
    expect(phasesOf(fight(26712, [[0, 100], [10_000, 55]]))).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 60_000]]);
  });

  it("has one more phase after it healed in the challenge mode", () => {
    const determined = { source: BOSS, target: BOSS, skill: 895, buff: 1, id: 1 };
    const log = fight(26712, [[0, 100], [10_000, 69], [20_000, 39], [30_000, 1], [40_000, 100]]).event(
      { ...determined, time: START + 30_000, value: 60_000 },
      { ...determined, time: START + 40_000, buffRemove: 1, value: 20_000 },
    );
    expect(phasesOf(log)).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 20_000], ["40% - 1%", 20_000, 30_000], ["Healed", 40_000, 60_000]]);
  });
});

describe("phases of Sabir", () => {
  it("leave out the way from a Walloping Wind to where it fights again", () => {
    const log = fight(21964, [[0, 100]])
      .cast(START + 20_000, START + 22_000, BOSS, 56094)
      .event(...([[0, 1], [20_000, 0], [31_000, 1]] as const).map(([time, value]) => ({ time: START + time, state: StateChange.Targetable, source: BOSS, target: value })));
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Phase 2", 31_000, 60_000]]);
  });
});

describe("phases of Dagda", () => {
  it("has one for each group of Tormented", () => {
    const tormented = { source: BOSS, target: BOSS, skill: 70516, buff: 1, id: 1 };
    const log = fight(25705, [[0, 100]]).event({ ...tormented, time: START + 20_000, value: 60_000 }, { ...tormented, time: START + 30_000, buffRemove: 1, value: 50_000 });
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Tormented 1", 20_000, 30_000], ["Phase 2", 30_000, 60_000]]);
  });
});

/** Another enemy of a fight, who is there from the given time on */
function addEnemy(log: LogBuilder, address: number, species: number, time = 0, x = 200): LogBuilder {
  return log
    .agent({ address, name: `Enemy ${species}`, species })
    .move(START + time, address, x, 0, 0)
    .move(START + 60_000, address, x, 0, 0)
    .event({ time: START + time + 20, source: PLAYER, target: address, value: 5, iff: 1, skill: 9137 }, { time: START + 60_000, source: PLAYER, target: address, value: 5, iff: 1, skill: 9137 });
}

/** Somebody has a buff from one time to another one */
function buff(skill: number, from: number, to: number, who = BOSS) {
  const event = { source: who, target: who, skill, buff: 1, id: skill };
  return [
    { ...event, time: START + from, value: 600_000 },
    { ...event, time: START + to, buffRemove: 1, value: 500_000 },
  ];
}

describe("phases of the raids", () => {
  it("are split by the shield of Gorseval", () => {
    const log = fight(15429, [[0, 100]]).event(...buff(31877, 20_000, 30_000));
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Split 1", 20_000, 30_000], ["Phase 2", 30_000, 60_000]]);
  });

  it("name the splits of Sabetha after who comes", () => {
    const log = addEnemy(fight(15375, [[0, 100]]), 3000, 15372, 20_000).event(...buff(757, 20_000, 30_000));
    expect(phasesOf(log).map(([name]) => name)).toEqual(["Phase 1", "Kernan", "Phase 2"]);
  });

  it("name those of Matthias after the weather, without his change", () => {
    const log = fight(16115, [[0, 100]]).event(...buff(34458, 10_000, 11_000), ...buff(34568, 20_000, 21_000), ...buff(34548, 30_000, 31_000), ...buff(757, 30_000, 35_000));
    expect(phasesOf(log)).toEqual([["Ice Phase", 0, 10_000], ["Fire Phase", 10_000, 20_000], ["Storm Phase", 20_000, 30_000], ["Abomination Phase", 35_000, 60_000]]);
  });

  it("have the gliding of Xera between her two bodies", () => {
    const log = addEnemy(fight(16246, [[0, 100]]), 3000, 16286, 40_000).event(...buff(762, 20_000, 59_000));
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Gliding", 20_000, 40_000], ["Phase 2", 40_000, 60_000]]);
  });

  it("have each Howling Death of the Soulless Horror", () => {
    const log = fight(19767, [[0, 100]]).cast(START + 20_000, START + 25_000, BOSS, 48662);
    expect(phasesOf(log)).toEqual([["Pre-Breakbar 1", 0, 20_000], ["Howling Death 1", 20_000, 25_000], ["Final", 25_000, 60_000]]);
  });

  it("have the soul splits of Dhuum until the last player has their soul back, but not those who collect souls", () => {
    const other = 1001;
    const lost = (player: number, skill: number, from: number, to: number) => [
      { time: START + from, source: player, target: player, skill, buff: 1, id: from, value: 10_000 },
      { time: START + to, source: player, target: player, skill, buff: 1, id: from, buffRemove: 1, value: 10_000 },
    ];
    const log = fight(19450, [[0, 100]])
      .agent({ address: other, name: "Other", profession: 1, elite: 0 })
      .event(...lost(PLAYER, 48281, 5000, 9000), ...lost(PLAYER, 48773, 20_000, 24_000), ...lost(other, 48773, 20_000, 28_500))
      .cast(START + 30_000, START + 31_000, BOSS, 47396)
      .cast(START + 40_000, START + 41_000, BOSS, 47304);
    expect(phasesOf(log)).toEqual([["Dhuum Fight", 0, 30_000], ["Shielded Dhuum", 30_000, 40_000], ["Ritual", 40_000, 60_000], ["Soul Split 1", 20_000, 28_500]]);
  });

  it("name the arm phases of the Amalgamate after the arm that can be damaged", () => {
    const log = fight(43974, [[0, 100]])
      .agent({ address: 3000, name: "Attack target", species: 0, isGadget: true })
      .agent({ address: 3001, name: "Left Arm", species: 37464, isGadget: true })
      .move(START, 3000, -4240, -13354, 0)
      .event({ time: START, state: StateChange.AttackTarget, source: 3000, target: 3001 }, { time: START + 5000, state: StateChange.Targetable, source: 3000, target: 1 })
      .event(...buff(52255, 0, 30_000));
    expect(phasesOf(log)).toEqual([["Left Arm Phase 1", 0, 30_000], ["Burn Phase 1", 30_000, 60_000]]);
  });

  it("have the burns of Keep Construct inside of its phases", () => {
    const log = fight(16235, [[0, 100]]).event(...buff(762, 10_000, 15_000), ...buff(35096, 15_000, 20_000), ...buff(35025, 30_000, 40_000));
    expect(phasesOf(log)).toEqual([
      ["Phase 1", 0, 30_000],
      ["Phase 2", 40_000, 60_000],
      ["Pre-Burn 1", 0, 10_000],
      ["Burn 1", 15_000, 20_000],
      ["Leftover 1", 20_000, 30_000],
    ]);
  });

  it("have the defiance bar of Greer inside of the phases, and a Phase 3 below 10 %", () => {
    const bar = ([[10_000, 0], [15_000, 3]] as const).map(([time, value]) => ({ time: START + time, state: StateChange.DefianceState, source: BOSS, value }));
    const log = fight(26725, [[0, 100]])
      .cast(START + 20_000, START + 30_000, BOSS, 75042)
      .event(...bar, ...buff(75754, 50_000, 55_000));
    expect(phasesOf(log)).toEqual([
      ["Phase 1", 0, 20_000],
      ["Split 1", 20_000, 30_000],
      ["Phase 2", 30_000, 50_000],
      ["Phase 3", 50_000, 60_000],
      ["CC", 10_000, 15_000],
    ]);
  });

  it("go on with a split of Decima until her armor is whole again", () => {
    const log = fight(26867, [[0, 100]]).event(...buff(75690, 20_000, 30_000), ...buff(75616, 30_000, 35_000));
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Split 1", 20_000, 35_000], ["Phase 2", 35_000, 60_000]]);
  });
});

describe("phases of the strikes", () => {
  it("have the construct in the middle of Fraenir, with its split", () => {
    const log = addEnemy(fight(22492, [[0, 100]]), 3000, 22436, 20_000).event(...buff(762, 20_000, 50_000), ...buff(757, 30_000, 35_000, 3000));
    expect(phasesOf(log)).toEqual([["Fraenir", 0, 20_000], ["Icebrood Construct", 20_000, 50_000], ["Fraenir 2", 50_000, 60_000], ["Invulnerable", 30_000, 35_000]]);
  });

  it("have the positions of the Kodan and the times in which they fight as one", () => {
    const log = addEnemy(fight(22343, [[0, 100]]), 3000, 22315, 30_000).cast(START + 20_000, START + 22_000, BOSS, 58382);
    expect(phasesOf(log)).toEqual([["Position 1", 0, 20_000], ["Position 2", 22_000, 30_000], ["Voice and Claw 1", 30_000, 60_000]]);
  });

  it("leave out the times in which the Whisper of Jormag takes the players away", () => {
    const lost = (skill: number, time: number) => ({ time: START + time, source: PLAYER, target: PLAYER, skill, buff: 1, id: skill, buffRemove: 1, value: 1000 });
    const log = fight(22711, [[0, 100]]).event(lost(59223, 20_000), lost(59054, 30_000), lost(59223, 40_000), lost(59054, 50_000));
    expect(phasesOf(log)).toEqual([["100% - 75%", 0, 20_000], ["75% - 25%", 30_000, 40_000], ["25% - 0%", 50_000, 60_000]]);
  });

  it("name who fights instead of Minister Li", () => {
    const log = fight(24485, [[0, 100]]).event(...buff(762, 20_000, 30_000));
    expect(phasesOf(log).map(([name]) => name)).toEqual(["Phase 1", "Split 1: Enforcer, Mindblade, Ritualist", "Phase 2"]);
  });

  it("name the times in which a prototype can be damaged after its health", () => {
    const log = fight(25413, [[0, 100], [10_000, 80]]).move(START + 60_000, BOSS, 100, 0, 0).event(...buff(68508, 0, 5000), ...buff(68508, 10_000, 30_000));
    expect(phasesOf(log)).toEqual([["Vermilion 100% - 80%", 5000, 10_000], ["Vermilion 80% - 40%", 30_000, 60_000]]);
  });

  it("take the prototypes that can be damaged at the same time together", () => {
    const log = fight(25413, [[0, 100], [10_000, 60]]).move(START + 60_000, BOSS, 100, 0, 0);
    addEnemy(log, 3000, 25419).event(...buff(68508, 0, 5000), ...buff(68508, 0, 6000, 3000));
    expect(phasesOf(log)).toEqual([["Vermilion, Indigo 100% - 60%", 5000, 60_000]]);
  });
});

describe("phases of the Twin Largos", () => {
  it("are Nikare alone, then Kenut alone, then both together", () => {
    const log = addEnemy(fight(21105, [[0, 100]]), 3000, 21089).move(START + 60_000, BOSS, 100, 0, 0);
    log.event(
      ...buff(762, 10_000, 12_000),
      ...buff(762, 40_000, 43_000),
      ...buff(762, 0, 15_000, 3000),
      ...buff(762, 25_000, 28_000, 3000),
      ...buff(762, 38_000, 45_000, 3000),
    );
    expect(phasesOf(log)).toEqual([["Nikare P1", 0, 10_000], ["Kenut P1", 15_000, 25_000], ["Nikare P2 + Kenut P2", 28_000, 40_000], ["Nikare P3 + Kenut P3", 45_000, 60_000]]);
  });
});

describe("the Icebrood Construct", () => {
  const determined = { source: BOSS, target: BOSS, skill: 757, buff: 1, id: 1 };
  const log = fight(22154, [[0, 100], [30_000, 40], [50_000, 1], [55_100, 100]]).event(
    { ...determined, time: START + 20_000, value: 60_000 },
    { ...determined, time: START + 30_000, buffRemove: 1, value: 50_000 },
    { time: START + 55_000, state: StateChange.ChangeDead, source: BOSS },
  );

  it("calls the time in which it cannot be hurt as such", () => {
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Invulnerable", 20_000, 30_000], ["Phase 2", 30_000, 60_000]]);
  });

  it("does not take the health that the log has after its death", () => {
    const replay = buildReplay(log.read());
    expect([...replay.actors[replay.bosses[0]].health.values]).toEqual([100, 40, 1]);
  });
});
