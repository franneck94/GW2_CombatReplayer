/* Turns the effects of the log into areas on the ground, if their size is known, and otherwise into a glow. */
import { effects, type EffectInfo, type EffectShape } from "../../data/index.ts";
import type { GroundShape, Missile, Sparks } from "../model.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { Events, RawEffect, RawMissile } from "./events.ts";

const DEFAULT_DURATION = 1500;
/** Traps can stay for minutes, but their glow would distract. */
const MAX_SPARK_DURATION = 6000;
const MIN_SPARK_DURATION = 350;
const MAX_MISSILE_DURATION = 4000;
/** Of those that fly slowly to a place */
const MAX_FLIGHT = 15_000;
const DEFAULT_MISSILE_SPEED = 1200;

const guidsByName = new Map(Object.entries(effects).map(([guid, info]) => [info!.name, guid]));

export function guidOf(name: string): string | undefined {
  return guidsByName.get(name);
}

type IdOf = (agent: Agent | undefined) => number;

const REFLECTIONS = new Set(["MesmerFeedback", "GuardianWallOfReflection", "GuardianSanctuary", "GuardianShieldOfTheAvenger"].map(guidOf));

/** What is different from the usual shape of an effect, or from the first one if it has several */
export interface EffectLook extends Partial<GroundShape> {
  /** The known size is that of an effect with the scale 1. */
  isScaled?: boolean;
}

/** Skills of players that would be hard to see as a plain circle */
const PLAYER_LOOKS = new Map<string, EffectLook>([[guidOf("MesmerFeedback")!, { style: "dome", color: "#c46bff", opacity: 0.4, isOutline: false }]]);

function lookOf(info: EffectInfo | undefined, encounter: string, isPlayer: boolean) {
  if (!info) return undefined;
  const own = info.encounters?.[encounter] ?? info.skill;
  /* the same effect at another boss is still better than nothing */
  return own ?? (isPlayer ? undefined : Object.values(info.encounters ?? {})[0]);
}

function toShape(effect: RawEffect, look: EffectShape, end: number, color: string, isPlayer: boolean, idOf: IdOf): GroundShape {
  const rotation = effect.rotation + ((look.turn ?? 0) * Math.PI) / 180;
  const [x, y, z] = effect.point;
  const [forward, side] = look.offset ?? [0, 0];
  const [radius, startRadius] = look.size;
  return {
    kind: look.shape,
    ...(look.shape === "circle" ? { size: [radius], startRadius } : { size: look.size }),
    start: effect.time,
    end,
    color: look.color ?? color,
    opacity: look.opacity ?? 0.5,
    isOutline: look.outline ?? false,
    isGrowing: look.grows ?? false,
    style: look.style,
    icon: look.icon,
    anchor: idOf(effect.anchor),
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

export function buildShapes(events: Events, encounter: string, idOf: IdOf, colorOf: (agent: Agent | undefined) => string, ignored: Set<string>, looks: Map<string, EffectLook> = new Map()): { shapes: GroundShape[]; sparks: Sparks } {
  const shapes: GroundShape[] = [];
  const glowing: RawEffect[] = [];
  for (const effect of events.effects) {
    const isAroundNobody = effect.anchor !== undefined && idOf(effect.anchor) < 0;
    if (ignored.has(effect.guid) || isAroundNobody) continue;
    const isPlayer = effect.source !== undefined && (effect.source.kind === "player" || effect.source.master !== undefined);
    const look = lookOf(effects[effect.guid], encounter, isPlayer);
    if (!look || (effect.anchor && !look.shapes.some((shape) => shape.onAgent))) {
      glowing.push(effect);
      continue;
    }
    const { isScaled, ...own } = looks.get(effect.guid) ?? PLAYER_LOOKS.get(effect.guid) ?? {};
    for (const [index, known] of look.shapes.entries()) {
      const shape = toShape(effect, known, endOf(effect, look.duration), colorOf(effect.source), isPlayer, idOf);
      if (isScaled && effect.scale) shape.size = shape.size.map((size) => size * effect.scale!);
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
        ...(!missile.target && missile.speed > 0 ? flightTo(missile) : {}),
      };
    })
    .filter((missile) => missile.end > missile.start);
}
