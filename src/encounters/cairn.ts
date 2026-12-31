/* Cairn: green circles at places that are the same in every fight, his dashes between them, the sweep of his arm and his rings of crystals */
import type { Actor } from "../replay/model.ts";
import { buffAt, facingAt } from "../replay/tracks.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const CAIRN = 17194;
const FLOOR = -1330;

type Green = [x: number, y: number, radius: number];
const [SMALL, MEDIUM, LARGE] = [80, 120, 180];
/**
 * Spatial Manipulation. The places are those of the gadgets that end together with the skill, and the sizes come from how many players
 * stood there and how far from the middle. The places of the first one in the list are the only ones that none of the others use.
 */
const GREENS: Record<number, { trigger: number; places: Green[] }> = {
  37611: { trigger: 6300, places: [[14018, 1461, SMALL], [13806, 2201, SMALL], [14512, 2306, MEDIUM], [14140, 2325, SMALL], [14390, 1683, SMALL]] },
  37629: { trigger: 3300, places: [[14585, 2380, MEDIUM]] },
  37642: { trigger: 6300, places: [[14929, 2264, MEDIUM], [15375, 2090, SMALL], [14582, 886, SMALL], [15268, 2797, SMALL], [13837, 3048, SMALL]] },
  37673: { trigger: 6300, places: [[13931, 2586, MEDIUM], [13511, 1706, SMALL], [14880, 2783, SMALL], [15402, 1986, SMALL], [14177, 1149, SMALL]] },
  38074: { trigger: 6300, places: [[14193, 2330, MEDIUM], [14631, 1700, LARGE], [14202, 1363, SMALL], [13718, 1847, SMALL], [15051, 2409, SMALL]] },
};
/** The green circles of his dashes end with it. */
const LAST_MANIPULATION = { skill: 38302, trigger: 3300 };
const DASH_GREEN = "CairnDashGreenNoCount";
/** He comes there after the green circle appeared. */
const DASH_WARNING = 1500;
const DASH_WIDTH = 110;
const DASH_CRYSTAL = "BC98ABB2";
const DASH_CRYSTAL_RADIUS = 60;

const SHARED_AGONY = 38049;
const AGONY_RADIUS = 200;

const ORBITAL_SWEEP = { skill: 37631, warning: 1400, turn: 1100, length: 1400, width: 80 };
const GRAVITY_WAVE = { skill: 37910, warning: 1200, duration: 600, rings: [{ after: 0, from: 400 }, { after: 1200, from: 700 }, { after: 3000, from: 1000 }], width: 300 };

const METEOR_SWARM = 38313;

/** Challenge mode: it loses a stack each second, and with the last one the player has to dash. The dash of the special action key ends it earlier. */
const COUNTDOWN = 38098;

function addGreen({ replay }: EncounterContext, [x, y, radius]: Green, start: number, end: number): void {
  const circle = { start, end, point: [x, y, FLOOR] as [number, number, number] };
  replay.shapes.push(area({ ...circle, size: [radius], color: "#32148c", opacity: 1, isGrowing: true }), area({ ...circle, kind: "doughnut", size: [radius - 6, radius + 8], color: "#22e838", opacity: 1 }));
}

interface GreenCircle {
  x: number;
  y: number;
  radius: number;
  start: number;
  /** When it triggers */
  end: number;
}

function bossOf({ replay }: EncounterContext): Actor | undefined {
  return replay.actors.find((actor) => actor.kind === "npc" && actor.speciesId === CAIRN);
}

/** All green circles of the fight, those of Spatial Manipulation and those of his dashes */
export function greensOf(context: EncounterContext): GreenCircle[] {
  const { events, guidOf } = context;
  const boss = bossOf(context);
  if (!boss || events.isSummary) return [];
  const greens: GreenCircle[] = boss.casts.flatMap(({ skill, start, end }) =>
    (GREENS[skill]?.places ?? []).map(([x, y, radius]) => ({ x, y, radius, start, end: Math.min(end, start + GREENS[skill].trigger) })),
  );
  const guid = guidOf(DASH_GREEN);
  for (const { time, point: [x, y] } of events.effects.filter((effect) => effect.guid === guid)) {
    const last = boss.casts.find(({ skill, end }) => skill === LAST_MANIPULATION.skill && end >= time);
    greens.push({ x, y, radius: MEDIUM, start: time, end: last ? last.start + LAST_MANIPULATION.trigger : boss.end });
  }
  return greens;
}

/** The way of each dash, and the crystals that it leaves */
function addDashes({ events, replay, guidOf }: EncounterContext, boss: Actor): void {
  const guid = guidOf(DASH_GREEN);
  let from = boss.path.points.slice(0, 2);
  for (const { time, point: [x, y] } of events.effects.filter((effect) => effect.guid === guid)) {
    const length = Math.hypot(x - from[0], y - from[1]);
    if (length > MEDIUM) {
      const middle: [number, number, number] = [(x + from[0]) / 2, (y + from[1]) / 2, FLOOR];
      replay.shapes.push(area({ kind: "rectangle", size: [length, DASH_WIDTH], start: time - DASH_WARNING, end: time, color: "#ff5a2a", isGrowing: true, point: middle, rotation: Math.atan2(y - from[1], x - from[0]) }));
    }
    from = Float32Array.of(x, y);
  }
  for (const { guid: id, time, point } of events.effects) if (id.startsWith(DASH_CRYSTAL)) replay.shapes.push(area({ size: [DASH_CRYSTAL_RADIUS], start: time, end: time + 700, color: "#ff1c3c", opacity: 0.5, point }));
}

/** These two only come when the fight takes long enough. */
function addArmAttacks({ replay }: EncounterContext, boss: Actor): void {
  for (const { skill, start } of boss.casts) {
    if (skill === ORBITAL_SWEEP.skill) {
      const { warning, turn, length, width } = ORBITAL_SWEEP;
      const facing = facingAt(boss.facing, start, 0);
      const arm = { kind: "rectangle" as const, size: [length, width], anchor: boss.id, ahead: length / 2 };
      replay.shapes.push(area({ ...arm, start, end: start + warning, color: "#c04cff", rotation: facing, isGrowing: true }));
      replay.shapes.push(area({ ...arm, start: start + warning, end: start + warning + turn, color: "#8a1cff", opacity: 0.8, rotation: facing, spin: (Math.PI * 2) / (turn / 1000) }));
    } else if (skill === GRAVITY_WAVE.skill) {
      const { warning, duration, rings, width } = GRAVITY_WAVE;
      for (const { after, from } of rings) replay.shapes.push(area({ kind: "doughnut", size: [from, from + width], start: start + warning + after, end: start + warning + after + duration, color: "#a03cff", opacity: 0.6, anchor: boss.id }));
    }
  }
}

export const cairn: EncounterModule = {
  adjust(context) {
    const { replay } = context;
    const boss = bossOf(context);
    if (!boss) return;
    for (const { x, y, radius, start, end } of greensOf(context)) addGreen(context, [x, y, radius], start, end);
    addDashes(context, boss);
    addArmAttacks(context, boss);
    for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
      for (const span of timesWith(player, SHARED_AGONY)) replay.shapes.push(area({ ...span, size: [AGONY_RADIUS], color: "#ff2a2a", opacity: 0.5, isOutline: true, anchor: player.id }));
      const countdowns = timesWith(player, COUNTDOWN).map(({ start, end }) => {
        const { stacks = 0 } = buffAt(player.buffs.find(({ buff }) => buff === COUNTDOWN)!, start) ?? {};
        return { start, end, zero: start + stacks * 1000, title: "Dash", isPersonal: true };
      });
      if (countdowns.length > 0) player.countdowns = countdowns;
    }
    for (const missile of replay.missiles) if (missile.skill === METEOR_SWARM) missile.color = "#ffb03c";
  },
};
