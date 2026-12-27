/*
 * Whether a fight was in its normal or challenge mode. arcdps does not write it down, so it follows from what only one
 * of them has, mostly the health of the boss. The rules are those of Elite Insights (GetLogMode of each fight).
 */
import type { RawLog } from "../evtc/reader.ts";
import { encounters } from "../data/index.ts";
import { collectEvents, type AgentHistory, type Events } from "./build/events.ts";

/** The second one is the legendary challenge mode */
export type Mode = "NM" | "CM" | "LCM";

interface Fight {
  events: Events;
  /** Is there somebody of one of these species? */
  has(...species: number[]): boolean;
  /** The most health that one of these species has had */
  health(...species: number[]): number;
  /** Has anybody had this buff? */
  buff(id: number): boolean;
  of(species: number): AgentHistory[];
}

const cmAbove = (threshold: number, ...species: number[]) => (fight: Fight): Mode => (fight.health(...species) > threshold ? "CM" : "NM");
const legendaryAbove = (cm: number, legendary: number, species: number) => (fight: Fight): Mode =>
  fight.health(species) > legendary ? "LCM" : fight.health(species) > cm ? "CM" : "NM";
const normal = (): Mode => "NM";

/** The shortest time between two stacks of Necrosis is that of the tank who has most of them. */
function hasFastNecrosis({ events }: Fight): boolean {
  let most: number[] = [];
  for (const history of events.histories.values()) {
    const track = history.buffs.get(47414)?.build();
    if (!track) continue;
    const applied = Array.from(track.times).filter((_, index) => track.stacks[index] > (track.stacks[index - 1] ?? 0));
    if (applied.length > most.length) most = applied;
  }
  return most.some((time, index) => index > 0 && time - most[index - 1] > 1000 && time - most[index - 1] < 11_000);
}

/** Only the challenge mode has Aquatic Domain. A fight that ended before it has the health to tell. */
function isLargosChallenge(fight: Fight): boolean {
  return ([[21105, 18e6], [21089, 16e6]] as const).some(([species, threshold]) =>
    fight.of(species).some((history) => {
      if (history.casts.some((cast) => cast.skill === 52374)) return true;
      return !history.health.build().values.some((percent) => percent < 70) && history.maxHealth > threshold;
    }),
  );
}

/** By the keys of src/data/encounters.json. Fights without a challenge mode are always normal. */
const RULES: Record<string, (fight: Fight) => Mode> = {
  ValeGuardian: normal, Gorseval: normal, Sabetha: normal,
  Slothasor: normal, BanditTrio: normal, Matthias: normal,
  Escort: normal, TwistedCastle: normal, Xera: normal,
  /* an achievement that only counts in the challenge mode */
  KeepConstruct: (fight) => (fight.buff(34958) ? "CM" : "NM"),
  /* the countdown */
  Cairn: (fight) => (fight.buff(38098) ? "CM" : "NM"),
  MursaatOverseer: cmAbove(25e6, 17172),
  Samarog: cmAbove(30e6, 17188),
  Deimos: cmAbove(40e6, 17154),
  SoullessHorror: (fight) => (hasFastNecrosis(fight) ? "CM" : "NM"),
  River: normal, StatueOfDeath: normal, StatueOfIce: normal, StatueOfDarkness: normal,
  Dhuum: cmAbove(35e6, 19450),
  /* Locked On */
  ConjuredAmalgamate: (fight) => (fight.buff(53075) ? "CM" : "NM"),
  TwinLargos: (fight) => (isLargosChallenge(fight) ? "CM" : "NM"),
  Qadim: cmAbove(21e6, 20934),
  Adina: cmAbove(23e6, 22006),
  Sabir: cmAbove(32e6, 21964),
  QadimThePeerless: cmAbove(48e6, 22000),
  DecimaTheStormsinger: (fight) => (fight.has(26867) ? "CM" : "NM"),
  /* Ereg is only there in the challenge mode */
  GreerTheBlightbringer: (fight) => (fight.has(26859) ? "CM" : "NM"),
  UraTheSteamshrieker: legendaryAbove(70e6, 90e6, 26712),
  IcebroodConstruct: normal, SuperKodanBrothers: normal, FraenirOfJormag: normal, Boneskinner: normal, WhisperOfJormag: normal,
  ColdWar: normal, Freezie: normal,
  AetherbladeHideout: cmAbove(8e6, 24033),
  XunlaiJadeJunkyard: cmAbove(40e6, 23957),
  /* the minister of the challenge mode is another species */
  KainengOverlook: (fight) => (fight.has(24266) ? "CM" : "NM"),
  /* the dragons of the challenge mode have more health, and it has goliaths */
  HarvestTemple: (fight) => (fight.has(24761) || fight.health(23846, 23995, 25025, 23956, 24450) > 10e6 ? "CM" : "NM"),
  OldLionsCourt: cmAbove(18e6, 25413, 25414, 25415, 25416, 25419, 25423),
  CosmicObservatory: cmAbove(50e6, 25705),
  TempleOfFebe: legendaryAbove(80e6, 115e6, 25989),
  GuardiansGlade: cmAbove(55e6, 27124),
  NexusOfEternity: legendaryAbove(70e6, 85e6, 28106),
};

/** Undefined for what is no raid or strike, like fractals or the golem */
export function modeOf(log: RawLog): Mode | undefined {
  const rule = RULES[encounters[log.bossId]?.key ?? ""];
  if (!rule) return undefined;
  const events = collectEvents(log);
  const histories = [...events.histories];
  const of = (species: number) => histories.filter(([agent]) => agent.kind !== "player" && agent.speciesId === species).map(([, history]) => history);
  return rule({
    events,
    of,
    has: (...species) => events.agents.agents.some((agent) => agent.kind !== "player" && species.includes(agent.speciesId)),
    health: (...species) => Math.max(0, ...species.flatMap((id) => of(id).map((history) => history.maxHealth))),
    buff: (id) => histories.some(([, history]) => history.buffs.has(id)),
  });
}
