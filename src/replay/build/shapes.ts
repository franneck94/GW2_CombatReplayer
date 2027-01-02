/* Turns the effects of the log into areas on the ground, if their size is known, and otherwise into a glow. */
import { effects, type EffectInfo, type EffectShape } from "../../data/index.ts";
import type { Actor, GroundShape, Missile, Sparks } from "../model.ts";
import { positionAt } from "../tracks.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { Events, RawArea, RawEffect, RawMissile } from "./events.ts";

const DEFAULT_DURATION = 1500;
/** Traps can stay for minutes, but their glow would distract. */
const MAX_SPARK_DURATION = 6000;
const MIN_SPARK_DURATION = 350;
const MAX_MISSILE_DURATION = 4000;
/** Of those that fly slowly to a place */
const MAX_FLIGHT = 15_000;
const DEFAULT_MISSILE_SPEED = 1200;
/** Until a boss looks where it attacks, as in Elite Insights */
const TURNING = 300;

const guidsByName = new Map(Object.entries(effects).map(([guid, info]) => [info!.name, guid]));

export function guidOf(name: string): string | undefined {
  return guidsByName.get(name);
}

type IdOf = (agent: Agent | undefined) => number;
type FacingOf = (agent: Agent | undefined, time: number) => number | undefined;

const REFLECTIONS = new Set(["MesmerFeedback", "GuardianWallOfReflection", "GuardianSanctuary", "GuardianShieldOfTheAvenger"].map(guidOf));

/** What is different from the usual shape of an effect, or from the first one if it has several */
export type EffectLook = Partial<GroundShape>;

/** Skills of players that would be hard to see as a plain circle */
const PLAYER_LOOKS = new Map<string, EffectLook>([[guidOf("MesmerFeedback")!, { style: "dome", color: "#c46bff", opacity: 0.4, isOutline: false }]]);

function lookOf(info: EffectInfo | undefined, encounter: string, isPlayer: boolean) {
  if (!info) return undefined;
  const own = info.encounters?.[encounter] ?? info.skill;
  if (own || isPlayer) return own;
  /* the same effect at another boss is still better than nothing, but where it points and what comes after it may only be there */
  const other = Object.values(info.encounters ?? {})[0];
  return other && other.shapes[0].heading === undefined ? { ...other, shapes: other.shapes.slice(0, 1) } : undefined;
}

function toShape(effect: RawEffect, look: EffectShape, end: number, color: string, isPlayer: boolean, idOf: IdOf, facingOf: FacingOf): GroundShape {
  const facing = look.heading === "facing" ? facingOf(effect.anchor ?? effect.source, effect.time + TURNING) : look.heading && (look.heading * Math.PI) / 180;
  const rotation = (facing ?? effect.rotation) + ((look.turn ?? 0) * Math.PI) / 180;
  const [x, y, z] = effect.point;
  const [forward, side] = look.offset ?? [0, 0];
  const size = look.scaled ? look.size.map((value, index) => (look.shape === "pie" && index === 1 ? value : value * (effect.scale || 1))) : look.size;
  const [radius, startRadius] = size;
  return {
    kind: look.shape,
    ...(look.shape === "circle" ? { size: [radius], startRadius } : { size }),
    start: effect.time - (look.before ?? 0),
    end: look.before ? effect.time : end,
    color: look.color ?? color,
    opacity: look.opacity ?? 0.5,
    isOutline: look.outline ?? false,
    isGrowing: look.grows ?? false,
    style: look.style,
    icon: look.icon,
    anchor: idOf(effect.anchor),
    ...(effect.anchor && forward ? { ahead: forward } : {}),
    point: [x + forward * Math.cos(rotation) - side * Math.sin(rotation), y + forward * Math.sin(rotation) + side * Math.cos(rotation), z],
    rotation,
    isPlayerSkill: isPlayer,
    ...(isPlayer ? { source: idOf(ownerOf(effect.source!)) } : {}),
  };
}

/** As in Elite Insights: the duration of the log, but not longer than the known one */
function endOf(effect: RawEffect, known: number | undefined): number {
  const hasEnd = effect.end > effect.time;
  if (!known) return hasEnd ? effect.end : effect.time + DEFAULT_DURATION;
  return hasEnd ? Math.min(effect.end, effect.time + known) : effect.time + known;
}

export function buildShapes(events: Events, encounter: string, idOf: IdOf, colorOf: (agent: Agent | undefined) => string, ignored: Set<string>, looks: Map<string, EffectLook>, facingOf: FacingOf): { shapes: GroundShape[]; sparks: Sparks } {
  const shapes: GroundShape[] = [];
  const glowing: RawEffect[] = [];
  for (const effect of events.effects) {
    const isAroundNobody = effect.anchor !== undefined && idOf(effect.anchor) < 0;
    if (ignored.has(effect.guid) || isAroundNobody) continue;
    const isPlayer = effect.source !== undefined && ownerOf(effect.source).kind === "player";
    const look = lookOf(effects[effect.guid], encounter, isPlayer);
    if (!look || (effect.anchor && !look.shapes.some((shape) => shape.onAgent))) {
      glowing.push(effect);
      continue;
    }
    const own = looks.get(effect.guid) ?? PLAYER_LOOKS.get(effect.guid) ?? {};
    for (const [index, known] of look.shapes.entries()) {
      const shape = toShape(effect, known, endOf(effect, look.duration), colorOf(effect.source), isPlayer, idOf, facingOf);
      if (REFLECTIONS.has(effect.guid)) shape.isReflection = true;
      shapes.push(index === 0 ? { ...shape, ...own } : shape);
    }
  }

  const sparks: Sparks = {
    times: Int32Array.from(glowing, (effect) => effect.time),
    ends: Int32Array.from(glowing, (effect) => effect.time + Math.min(MAX_SPARK_DURATION, Math.max(MIN_SPARK_DURATION, effect.end - effect.time))),
    sources: Int16Array.from(glowing, (effect) => idOf(effect.source)),
    anchors: Int16Array.from(glowing, (effect) => idOf(effect.anchor)),
    points: Float32Array.from(glowing.flatMap((effect) => effect.point)),
  };
  return { shapes, sparks };
}

/** The areas of a page, without those that the replay draws already from casts and buffs */
export function areasBeside(areas: RawArea[], shapes: GroundShape[], actors: Actor[], idOf: IdOf): GroundShape[] {
  const placeOf = ({ anchor, point, start }: GroundShape): Missile["from"] => {
    const place = { x: point[0], y: point[1], z: point[2] };
    if (anchor >= 0) positionAt(actors[anchor].path, start, place);
    return [place.x, place.y, 0];
  };
  const isSame = (a: GroundShape, b: GroundShape) => {
    const shared = Math.min(a.end, b.end) - Math.max(a.start, b.start);
    if (a.kind !== b.kind || shared < Math.min(a.end - a.start, b.end - b.start) / 2) return false;
    if (Math.abs(a.size[0] - b.size[0]) > a.size[0] * 0.3 || distance(placeOf(a), placeOf(b)) > 60) return false;
    const turn = typeof a.rotation === "number" && typeof b.rotation === "number" ? a.rotation - b.rotation : 0;
    return a.kind === "circle" || a.kind === "doughnut" || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.3;
  };
  return areas
    .map(({ anchor, source, ...area }): GroundShape => ({ ...area, anchor: idOf(anchor), ...(source ? { source: idOf(ownerOf(source)) } : {}) }))
    .filter((area) => !shapes.some((shape) => isSame(area, shape)));
}

function distance(from: number[], to: number[]): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
}

/** A missile to a place keeps its speed, so when it hits something on its way, it ends there. */
function flightTo({ start, end, from, to, speed }: RawMissile): Pick<Missile, "end" | "to"> {
  const flight = Math.max(1, (distance(from, to) / speed) * 1000);
  const duration = Math.min(MAX_FLIGHT, end === Infinity ? flight : Math.min(end - start, Math.max(flight, MAX_MISSILE_DURATION)));
  const part = Math.min(1, duration / flight);
  return { end: start + duration, to: from.map((value, axis) => value + (to[axis] - value) * part) as Missile["to"] };
}

export function buildMissiles(missiles: RawMissile[], idOf: IdOf): Missile[] {
  return missiles
    .map((missile) => {
      const speed = missile.speed > 0 ? missile.speed : DEFAULT_MISSILE_SPEED;
      const flight = Math.min(MAX_MISSILE_DURATION, (distance(missile.from, missile.to) / speed) * 1000);
      return {
        source: idOf(missile.source),
        skill: missile.skill,
        start: missile.start,
        /* some are never removed, for example when they leave the arena */
        end: Math.min(missile.end, missile.start + Math.max(flight, missile.end === Infinity ? 0 : MAX_FLIGHT)),
        from: missile.from,
        to: missile.to,
        target: idOf(missile.target),
        /* a redirected one does not get to its target, which would else fly it through the reflect */
        ...((!missile.target || missile.isRedirected) && missile.speed > 0 ? { target: -1, ...flightTo(missile) } : {}),
      };
    })
    .filter((missile) => missile.end > missile.start);
}
