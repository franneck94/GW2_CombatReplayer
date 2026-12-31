/* Phases of the bosses of The Icebrood Saga and festival fights. Those of Boneskinner are not from Elite Insights, which has none. */
import { invulnerablePhases, phasesFrom, splitPhases } from "../../replay/build/phases.ts";
import { npcsOf } from "../casts.ts";
import { timesWith } from "../tools.ts";
import { castsBy, isExtra, mergeSpans } from "./tools.ts";
import type { PhaseRule, PhaseRules } from "./types.ts";

const DETERMINED = 762;
const INVULNERABILITY = 757;
/** The construct that comes while Fraenir is away */
const CONSTRUCT = 22436;

const fraenir: PhaseRule = ({ replay }, boss) => {
  const [away] = timesWith(boss, DETERMINED);
  if (!away) return undefined;
  const mains = phasesFrom(
    [
      { name: "Fraenir", start: Math.max(0, boss.start) },
      { name: "Icebrood Construct", start: away.start },
      { name: "Fraenir 2", start: away.end < replay.end ? away.end : undefined },
    ],
    replay.end,
  );
  /* the construct has a split of its own */
  const splits = npcsOf(replay, CONSTRUCT).flatMap((construct) => timesWith(construct, INVULNERABILITY).slice(0, 1));
  return [...mains, ...isExtra(splits.map(({ start, end }) => ({ name: "Invulnerable", start, end: Math.min(end, replay.end) })))];
};

/** The strike itself: as without a rule, but the time in which it cannot be hurt is called as such */
const icebroodConstruct: PhaseRule = ({ replay }, boss) => invulnerablePhases(boss, replay.end).map((phase) => (phase.name === "Split" ? { ...phase, name: "Invulnerable" } : phase));

const [VOICE, VOICE_AND_CLAW] = [22343, 22315];
const KODAN_TELEPORT = 58382;
const ENRAGE = 58619;

/** Where the two Kodan stand is one position after the other. Between them, they also fight as one. */
const voiceAndClaw: PhaseRule = ({ events, replay }) => {
  const [voice] = npcsOf(replay, VOICE);
  if (!voice) return undefined;
  const enrage = events.buffApplies.find((apply) => apply.buff === ENRAGE)?.time;
  const merged = npcsOf(replay, VOICE_AND_CLAW).map(({ start, end }) => ({ start, end }));
  const teleports = castsBy(voice, KODAN_TELEPORT).filter((cast) => !merged.some((span) => cast.start < span.end && cast.end > span.start));
  const positions = splitPhases(0, enrage ?? replay.end, mergeSpans([...teleports, ...merged]), () => "Position");
  const together = merged.sort((a, b) => a.start - b.start).map((span, index) => ({ name: `Voice and Claw ${index + 1}`, start: span.start, end: Math.min(span.end, replay.end) })).filter((phase) => phase.end > phase.start);
  return [
    ...positions.map((phase, index) => ({ ...phase, name: `Position ${index + 1}` })),
    ...together,
    ...(enrage === undefined ? [] : [{ name: "Enrage", start: enrage, end: replay.end }]),
  ].sort((a, b) => a.start - b.start);
};

/** Whisper of Jormag takes the players away, and lets them back later */
const [TELEPORT_BACK, TELEPORT_OUT] = [59054, 59223];
const WHISPER_PARTS = ["100% - 75%", "75% - 25%", "25% - 0%"];

const whisperOfJormag: PhaseRule = ({ events, replay }, boss) => {
  const lossesOf = (buff: number) => events.buffLosses.filter((loss) => loss.buff === buff).map((loss) => loss.time);
  const [out, back] = [TELEPORT_OUT, TELEPORT_BACK].map(lossesOf);
  const away: { start: number; end: number }[] = [];
  let from = 0;
  while (away.length < WHISPER_PARTS.length - 1) {
    const start = out.find((time) => time > from);
    if (start === undefined) break;
    const end = back.find((time) => time > start) ?? replay.end;
    away.push({ start, end });
    /* not all players are taken at the same moment */
    from = end + 1000;
  }
  return splitPhases(Math.max(0, boss.start), replay.end, away, (index) => WHISPER_PARTS[index]);
};

const DOUSE_IN_DARKNESS = 58809;

/** Each time it puts out the torches, the fight starts over in the dark. */
const boneskinner: PhaseRule = ({ replay }, boss) => {
  const douses = castsBy(boss, DOUSE_IN_DARKNESS).map(({ start, end }) => ({ start, end }));
  if (douses.length === 0) return undefined;
  return splitPhases(Math.max(0, boss.start), replay.end, douses, (index) => `Phase ${index + 1}`);
};

export const icebrood: PhaseRules = {
  Boneskinner: boneskinner,
  FraenirOfJormag: fraenir,
  IcebroodConstruct: icebroodConstruct,
  SuperKodanBrothers: voiceAndClaw,
  WhisperOfJormag: whisperOfJormag,
};
