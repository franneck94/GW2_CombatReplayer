/* Phases of the bosses of End of Dragons, Secrets of the Obscure and Visions of Eternity */
import { phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import type { Phase } from "../../replay/model.ts";
import { valueAt } from "../../replay/tracks.ts";
import { npcsOf } from "../casts.ts";
import { timesWith } from "../tools.ts";
import { defianceBars, goneAt, isExtra, timesWithAny, untargetableGaps } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

/** Dagda has this while the Tormented are there. */
const TORMENTED = 70516;

const cosmicObservatory: PhaseRule = ({ replay }, boss) => {
  const groups = timesWith(boss, TORMENTED);
  const starts = [{ name: "Phase 1", start: Math.max(0, boss.start) }, ...groups.flatMap(({ start, end }, index) => [{ name: `Tormented ${index + 1}`, start }, { name: `Phase ${index + 2}`, start: end }])];
  return [...phasesFrom(starts, replay.end), ...defianceBars(boss, replay.end)];
};

const WEAPONS = ["Staff", "Spear", "Sword", "Final Form"];

/** Vloxx changes his weapon at 70, 40 and 10 %. Each time he cannot be targeted for a moment, and casts his Visions of Eternity. */
const nexusOfEternity: PhaseRule = ({ replay }, boss) => {
  const splits = untargetableGaps(boss)
    .filter((gap) => gap.end < replay.end)
    .slice(0, WEAPONS.length - 1)
    .map(({ start }) => ({ start, end: boss.casts.find((cast) => cast.start > start)?.end ?? start }));
  const phases: Phase[] = [];
  let from = Math.max(0, boss.start);
  splits.forEach((split, index) => {
    phases.push({ name: `${WEAPONS[index]} Phase`, start: from, end: split.start }, { name: `Split ${index + 1}`, ...split });
    from = split.end;
  });
  phases.push({ name: `${WEAPONS[splits.length]} Phase`, start: from, end: replay.end });
  return phases;
};

const DETERMINED = 762;
/** Mai Trin has this until she fights. */
const WAITING = 895;
/** The echo of Scarlet has it in her splits. */
const UNTARGETABLE = 38793;
const ECHO = 24768;
/** The phantoms that have to die in a split, and those that aim at the group in the puzzle */
const ELITE_PHANTOMS = [23656, 24431, 25262];
const PUZZLE_PHANTOMS = [24396, 25284, 25287];

/** Mai Trin and then the echo of Scarlet, each with splits against phantoms */
const aetherbladeHideout: PhaseRule = ({ replay }, boss) => {
  const elites = npcsOf(replay, ...ELITE_PHANTOMS);
  const [echo] = npcsOf(replay, ECHO);
  const start = timesWith(boss, WAITING).find((span) => span.start < 1000)?.end ?? Math.max(0, boss.start);
  const defeated = timesWith(boss, DETERMINED)[0]?.start ?? replay.end;
  /* she also cannot be targeted for a moment without a split */
  const splits = untargetableGaps(boss).filter((gap) => elites.some((elite) => elite.start >= gap.start - 1000 && elite.start < gap.end));
  const phases = splitPhases(start, defeated, splits, (index) => `Mai Trin Phase ${index + 1}`, (index) => `Mai Trin Split Phase ${index + 1}`);
  const echoStart = echo?.targetable.times.find((_, index) => echo.targetable.values[index] === 1);
  if (!echo || echoStart === undefined) return phases;

  const echoes = splitPhases(echoStart, replay.end, timesWith(echo, UNTARGETABLE), (index) => `Echo of Scarlet Phase ${index + 1}`, (index) => `Echo Split Phase ${index + 1}`);
  const beams = npcsOf(replay, ...PUZZLE_PHANTOMS);
  const puzzles = timesWith(echo, DETERMINED).filter((span) => beams.some((beam) => Math.abs(beam.start - span.start) < 3000));
  const inside = puzzles.flatMap((puzzle, number) => {
    const phase = echoes.find((entry) => entry.start <= puzzle.start && puzzle.start < entry.end);
    return phase ? splitPhases(phase.start, phase.end, [puzzle], (index) => `${index === 0 ? "Pre" : "Post"}-Puzzle ${number + 1}`, () => `Puzzle ${number + 1}`) : [];
  });
  return [...phases, ...echoes, ...isExtra(inside)];
};

/** Minister Li leaves twice, and others fight instead */
const KAINENG_SPLITS = ["Split 1: Enforcer, Mindblade, Ritualist", "Split 2: Mech Rider, Sniper"];

const kainengOverlook: PhaseRule = ({ replay }, boss) => {
  /* at the end he gets invulnerable too */
  const away = timesWith(boss, DETERMINED).slice(0, KAINENG_SPLITS.length);
  return splitPhases(Math.max(0, boss.start), replay.end, away, (index) => `Phase ${index + 1}`, (index) => KAINENG_SPLITS[index]);
};

/** The shields of the prototypes, the second one while it is broken */
const [SHIELD, BROKEN_SHIELD] = [68508, 68303];
const PROTOTYPES: [name: string, ...species: number[]][] = [["Vermilion", 25413, 25414], ["Indigo", 25419, 25423], ["Arsenite", 25415, 25416]];
/** Where their shields come back, in percent */
const NORMAL_SHIELDS = [100, 80, 40, 10, 0];
const CHALLENGE_SHIELDS = [100, 60, 20, 0];
/** Prototypes whose shields fall this close together are fought together */
const TOGETHER = 5000;

/** One phase for each time that one of the three prototypes can be hurt */
const oldLionsCourt: PhaseRule = ({ replay }) => {
  const open = PROTOTYPES.flatMap(([name, ...species]) =>
    npcsOf(replay, ...species).map((actor) => ({
      name,
      actor,
      spans: splitPhases(Math.max(0, actor.start), Math.min(goneAt(actor), replay.end), timesWithAny(actor, SHIELD, BROKEN_SHIELD), () => "").filter(({ start, end }) => end - start > 1000),
    })),
  );
  const [first] = open;
  if (!first?.spans.length) return undefined;
  /* the first shield comes back earlier in the challenge mode */
  const limits = valueAt(first.actor.health, first.spans[0].end + 500, 100) > 70 || first.actor.health.values.length === 0 ? NORMAL_SHIELDS : CHALLENGE_SHIELDS;
  const windows = open
    .flatMap(({ name, spans }) => spans.slice(0, limits.length - 1).map(({ start, end }, index) => ({ names: [name], part: `${limits[index]}% - ${limits[index + 1]}%`, start, end })))
    .sort((a, b) => a.start - b.start);
  /* at the end of the challenge mode all three are there at once */
  const joined: typeof windows = [];
  for (const window of windows) {
    const last = joined.at(-1);
    if (last && last.part === window.part && window.start - last.start < TOGETHER) {
      last.names.push(...window.names);
      last.end = Math.max(last.end, window.end);
    } else joined.push(window);
  }
  /* where the windows of different ones overlap, each one lasts until the next one starts */
  return joined
    .map(({ names, part, start, end }, index) => ({ name: `${names.join(", ")} ${part}`, start, end: Math.min(end, joined[index + 1]?.start ?? end) }))
    .filter((phase) => phase.end > phase.start);
};

export const laterStrikes: PhaseRules = {
  AetherbladeHideout: aetherbladeHideout,
  KainengOverlook: kainengOverlook,
  OldLionsCourt: oldLionsCourt,
  CosmicObservatory: cosmicObservatory,
  NexusOfEternity: nexusOfEternity,
};
