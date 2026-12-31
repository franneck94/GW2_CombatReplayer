import type { Phase, Replay } from "../replay/model.ts";
import { assembleReplay } from "../replay/build/build.ts";
import { collectReportEvents } from "./events.ts";
import type { Report } from "./format.ts";

const PHASE_TOLERANCE = 1000;

/** The parts of the fight itself, without those for the defiance bar */
function phasesOf({ phases }: Report): Phase[] {
  const parts = (phases[0]?.subPhases ?? []).map((index) => phases[index]).filter((phase) => phase && !phase.breakbarPhase);
  let end = -Infinity;
  return parts
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map((phase) => {
      const isExtra = phase.start < end - PHASE_TOLERANCE;
      if (!isExtra) end = phase.end;
      return { name: phase.name, start: phase.start, end: phase.end, ...(isExtra ? { isExtra } : {}) };
    });
}

/** The negative ids are what Elite Insights adds itself. */
function namesOf({ skillMap = {}, buffMap = {} }: Report): Map<number, string> {
  return new Map([...Object.entries(buffMap), ...Object.entries(skillMap)].map(([key, info]) => [Number(key.slice(1)), info?.name ?? ""]));
}

export function buildReportReplay(report: Report): Replay {
  const replay = assembleReplay(collectReportEvents(report), {
    bossId: report.triggerID,
    build: Number(/\d{8}/.exec(report.arcVersion ?? "")?.[0] ?? 0),
    mode: report.isLegendaryCM ? "LCM" : report.isCM ? "CM" : undefined,
    name: report.fightName ?? report.name ?? "",
    skillNames: namesOf(report),
  });
  replay.isSuccess = report.success;
  const phases = phasesOf(report);
  if (phases.length > 0) replay.phases = phases;
  return replay;
}
