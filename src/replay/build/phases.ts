/* How a fight is split into phases. The rules of each boss are in src/encounters/phases. */
import type { Actor, Phase } from "../model.ts";
import { INVULNERABLE_BUFFS } from "./borders.ts";

const MIN_PHASE = 3000;
/** Shorter ones are only an artifact of the log */
const MIN_PART = 100;

/** Without a rule of its own: bosses are invulnerable between their phases. */
export function invulnerablePhases(boss: Actor | undefined, end: number): Phase[] {
  if (!boss) return [];
  const breaks: { start: number; end: number }[] = [];
  for (const track of boss.buffs.filter((buff) => INVULNERABLE_BUFFS.has(buff.buff))) {
    track.times.forEach((time, index) => {
      if (track.stacks[index] === 0 || (index > 0 && track.stacks[index - 1] > 0)) return;
      const breakEnd = track.times[index + 1] ?? end;
      if (breakEnd - time > MIN_PHASE) breaks.push({ start: time, end: breakEnd });
    });
  }
  const phases: Phase[] = [];
  let count = 0;
  const addPhase = (phaseStart: number, phaseEnd: number) => {
    if (phaseEnd - phaseStart > MIN_PHASE) phases.push({ name: `Phase ${++count}`, start: phaseStart, end: phaseEnd });
  };
  let start = Math.max(0, boss.start);
  for (const pause of breaks.sort((a, b) => a.start - b.start)) {
    addPhase(start, pause.start);
    if (pause.end < end - MIN_PHASE && pause.start > start) phases.push({ name: "Split", start: pause.start, end: pause.end });
    start = Math.max(start, pause.end);
  }
  if (phases.length > 0) addPhase(start, end);
  return phases;
}

/** When the health of somebody was at or below this many percent for the first time */
export function timeAtHealth({ health }: Actor, percent: number): number | undefined {
  /* 0 is also what the log says before it knows the health */
  const index = health.values.findIndex((value) => value <= percent && value > 0);
  return index < 0 ? undefined : health.times[index];
}

/** Phases that follow each other, from the start of each one to the start of the next one. Those that never started are left out. */
export function phasesFrom(starts: { name: string; start: number | undefined }[], end: number): Phase[] {
  const reached = starts.filter((entry): entry is { name: string; start: number } => entry.start !== undefined && entry.start < end);
  return reached.map(({ name, start }, index) => ({ name, start, end: reached[index + 1]?.start ?? end })).filter((phase) => phase.end - phase.start > MIN_PART);
}

/**
 * The time from start to end, interrupted by the breaks, which come in their order. The parts in between and the breaks
 * get their names by their number, from 0 on. Without a name for them, the breaks belong to no phase.
 */
export function splitPhases(
  start: number,
  end: number,
  breaks: { start: number; end: number }[],
  partName: (index: number) => string,
  breakName?: (index: number) => string,
): Phase[] {
  const phases: Phase[] = [];
  const add = (name: string, from: number, to: number) => {
    if (to - from > MIN_PART) phases.push({ name, start: from, end: to });
  };
  const inside = breaks.filter((entry) => entry.start < end && entry.end > start);
  let from = start;
  inside.forEach((entry, index) => {
    add(partName(index), from, entry.start);
    if (breakName) add(breakName(index), Math.max(from, entry.start), Math.min(entry.end, end));
    from = Math.max(from, entry.end);
  });
  add(partName(inside.length), from, end);
  return phases;
}

/** Split where the health falls to the thresholds, named like "100% - 70%" */
export function healthPhases(boss: Actor, thresholds: number[], end: number, { start = Math.max(0, boss.start), lowest = 0 } = {}): Phase[] {
  const limits = [100, ...thresholds, lowest];
  return phasesFrom(
    limits.slice(0, -1).map((from, index) => ({ name: `${from}% - ${limits[index + 1]}%`, start: index === 0 ? start : timeAtHealth(boss, from) })),
    end,
  );
}
