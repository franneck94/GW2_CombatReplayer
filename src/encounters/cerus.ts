/* Temple of Febe: Cerus and his embodiments, who all use the same attacks */
import type { Events, RawEffect } from "../replay/build/events.ts";
import type { Actor, Cast, GroundShape, Link, StateTrack } from "../replay/model.ts";
import { facingAt } from "../replay/tracks.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const ENVIOUS_GAZE = [69814, 70790];
const ENVIOUS_GAZE_EMPOWERED = [69601, 70538];
const CRY_OF_RAGE = [70235, 70261];
const CRY_OF_RAGE_EMPOWERED = [70668, 71005];
const INSATIABLE_HUNGER = [70385, 71224, 69728, 69538, 72261, 72321];
const ENRAGED_SMASH = [71124, 70681];
const PETRIFY = [70575];
/** He chose this player, and a Malicious Shadow appears where they are when it ends. Normal and challenge mode */
const MALICIOUS_INTENT = [70245, 70675];

/** How the body looks while it uses these skills */
const STATES: [name: string, skills: number[]][] = [
  ["gaze", [...ENVIOUS_GAZE, ...ENVIOUS_GAZE_EMPOWERED]],
  ["rage", [...CRY_OF_RAGE, ...CRY_OF_RAGE_EMPOWERED]],
  ["hunger", INSATIABLE_HUNGER],
  ["smash", ENRAGED_SMASH],
  ["petrify", PETRIFY],
];

const CERUS = 25989;
/** He has this while the embodiments are there instead of him (Invulnerability). */
const SPLIT = 69722;
/** He and his embodiments */
const EMBODIMENTS = new Set([CERUS, 25967, 26049, 26034, 25677, 25700, 25686]);

/** The wall starts to turn shortly after it appears and needs this long for a full circle. The second one is faster. */
const WALL = { length: 2030, height: 330, width: 100, delay: 150, turn: 9800, secondTurn: 4900, warning: 1500, puddle: 140, puddleTime: 11_000 };
const RAGE = { hit: 5520, radius: 1000, empoweredRadius: 1250, burst: 650, waves: 3 };
const SMASH = { hit: 765, radius: 2050, burst: 700 };

const isOneOf = (cast: Cast, ...lists: number[][]) => lists.some((list) => list.includes(cast.skill));

function statesOf(casts: Cast[]): StateTrack {
  const states: StateTrack = { times: [], names: [] };
  for (const cast of casts) {
    const name = STATES.find(([, skills]) => skills.includes(cast.skill))?.[0];
    if (!name) continue;
    if (states.times.at(-1) === cast.start) states.names[states.names.length - 1] = name;
    else {
      states.times.push(cast.start);
      states.names.push(name);
    }
    states.times.push(cast.end);
    states.names.push("");
  }
  return states;
}

/** A wall from him to the edge that turns around him, and at first a warning where it will be */
function addWalls(actor: Actor, indicators: RawEffect[], walls: RawEffect[], shapes: GroundShape[], links: Link[]): void {
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, ENVIOUS_GAZE, ENVIOUS_GAZE_EMPOWERED))) {
    const isDuring = ({ time }: RawEffect) => time >= cast.start && time <= cast.start + WALL.warning + 2000;
    const [indicator, wall] = [indicators.find(isDuring), walls.find(isDuring)];
    const look = { anchor: actor.id, ahead: WALL.length / 2, size: [WALL.length, WALL.width], kind: "rectangle" as const };
    const directions = isOneOf(cast, ENVIOUS_GAZE_EMPOWERED) ? [{ turned: 0, turn: WALL.turn }, { turned: Math.PI, turn: WALL.secondTurn }] : [{ turned: 0, turn: WALL.turn }];
    for (const { turned, turn } of directions) {
      const rotation = facingAt(actor.facing, wall?.time ?? cast.start + WALL.warning, 0) + turned;
      if (indicator) shapes.push(area({ ...look, start: indicator.time, end: Math.max(indicator.time + 200, Math.min(wall?.time ?? cast.end, indicator.time + WALL.warning + 400)), color: "#ff9a3c", opacity: 0.4, isGrowing: true, rotation }));
      if (!wall) continue;
      const start = wall.time + WALL.delay;
      const end = Math.min(start + turn, wall.end, cast.end);
      if (end <= start) continue;
      const spin = (Math.PI * 2) / (turn / 1000);
      shapes.push(area({ ...look, start, end, color: "#c4121c", opacity: 0.5, rotation, spin }));
      links.push({ kind: "thorns", from: actor.id, to: actor.id, start, end, color: "#f0182c", width: WALL.height, sweep: { length: WALL.length, rotation, spin } });
    }
    if (wall) shapes.push(area({ start: wall.time, end: Math.min(wall.end, wall.time + WALL.puddleTime), size: [WALL.puddle], color: "#d01420", opacity: 0.4, style: "energy", anchor: actor.id }));
  }
}

/** Yellow rings that run to the edge of the area, and then a burst that has to be dodged */
function addRage(actor: Actor, shapes: GroundShape[]): void {
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, CRY_OF_RAGE, CRY_OF_RAGE_EMPOWERED))) {
    const radius = isOneOf(cast, CRY_OF_RAGE_EMPOWERED) ? RAGE.empoweredRadius : RAGE.radius;
    const hit = cast.start + RAGE.hit;
    const isHit = cast.end >= hit;
    const end = Math.min(hit, cast.end);
    const look = { anchor: actor.id, end, color: "#ffc02e", opacity: 0.12 };
    shapes.push(area({ ...look, start: cast.start, size: [radius], isGrowing: isHit }));
    for (let wave = 0; wave < RAGE.waves; wave++) {
      const start = cast.start + (RAGE.hit * wave) / RAGE.waves / 1.6;
      const share = Math.min(1, (end - start) / (hit - start));
      if (share > 0) shapes.push(area({ ...look, start, startRadius: 0, size: [radius * share], isOutline: true }));
    }
    if (isHit) shapes.push(area({ anchor: actor.id, start: hit, end: hit + RAGE.burst, startRadius: radius * 0.35, size: [radius], color: "#ff5a6a", opacity: 0.8, style: "burst" }));
  }
}

/** At the end he smashes again and again, and each one reaches everybody. */
function addSmashes(actor: Actor, shapes: GroundShape[]): void {
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, ENRAGED_SMASH))) {
    const hit = cast.start + SMASH.hit;
    if (cast.end < hit) continue;
    shapes.push(area({ anchor: actor.id, start: cast.start, end: hit, startRadius: 0, size: [SMASH.radius], color: "#ff7a1e", opacity: 0.1 }));
    shapes.push(area({ anchor: actor.id, start: hit, end: hit + SMASH.burst, startRadius: SMASH.radius * 0.5, size: [SMASH.radius], color: "#ff4a4a", opacity: 0.3, isOutline: true }));
  }
}

function effectsOf(events: Events, guid: string | undefined): (species: number, start: number, end: number) => RawEffect[] {
  const effects = guid === undefined ? [] : events.effects.filter((effect) => effect.guid === guid);
  return (species, start, end) => effects.filter(({ source, time }) => source?.speciesId === species && time >= start && time <= end);
}

export const cerus: EncounterModule = {
  effects: ["EparchRedCircle"],
  /* from him to whoever leaves a shadow behind */
  links: [{ buffs: MALICIOUS_INTENT, kind: "lightning", color: "#ff4a78", width: 30 }],
  looks: {
    TempleOfFebeCerusGreen: { style: "energy", color: "#35e86a", opacity: 0.55 },
    TempleOfFebeWailOfDespair: { color: "#ff7a2a", opacity: 0.45 },
    TempleOfFebePoolOfDespair: { style: "petals", color: "#d8543c", opacity: 0.9 },
    TempleOfFebePoolOfDespairEmpowered: { style: "petals", color: "#ff5a30", opacity: 0.9 },
  },

  adjust({ events, replay, guidOf }) {
    const indicators = effectsOf(events, guidOf("TempleOfFebeEnviousGazeIndicator"));
    const walls = effectsOf(events, guidOf("TempleOfFebeEnviousGazeWall1"));
    for (const actor of replay.actors.filter(({ speciesId }) => EMBODIMENTS.has(speciesId))) {
      actor.states = statesOf(actor.casts);
      addWalls(actor, indicators(actor.speciesId, actor.start, actor.end), walls(actor.speciesId, actor.start, actor.end), replay.shapes, replay.links);
      addRage(actor, replay.shapes);
      if (actor.speciesId !== CERUS) continue;
      addSmashes(actor, replay.shapes);
      const splits = timesWith(actor, SPLIT);
      actor.absent = { times: Int32Array.from(splits.flatMap(({ start, end }) => [start, end])), values: Float32Array.from(splits.flatMap(() => [1, 0])) };
    }
    for (const player of replay.actors.filter(({ kind }) => kind === "player")) {
      const spans = MALICIOUS_INTENT.flatMap((buff) => timesWith(player, buff));
      if (spans.length > 0) (player.marks ??= []).push(...spans.map(({ start, end }) => ({ start, end, color: "#ff4a78" })));
    }
    replay.links.sort((a, b) => a.start - b.start);
  },
};
