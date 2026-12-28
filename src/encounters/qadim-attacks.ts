/* What Qadim and his creatures do: fire on the ground from the effects of the log, and blows, waves and breaths from their skills */
import type { Events, RawEffect } from "../replay/build/events.ts";
import type { Actor, Cast, GroundShape, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area } from "./tools.ts";

const QADIM = 20934;
const HYDRA = 21285;
const APOCALYPSE_BRINGER = 21073;
const WYVERNS = [20997, 21183];

const FLAME_SLASHES = [52333, 52528];
const WIDE_SLASHES = [52334, 51718];
const BIG_HIT = 52310;
const RIPOSTE = 52265;
const ELEMENTAL_BREATH = 52520;
const SHATTERED_EARTH = 51923;
const SEISMIC_STOMP = 52330;
const FIRE_BREATH = 52726;
const WING_BUFFET = 52734;

/**
 * The large Incineration Orb that floats from platform to platform in challenge mode. Three small ones fly along with it,
 * and the pyres throw some too, but those would only distract.
 */
const FIREBALL = 51802;
const FIREBALL_RADIUS = 150;

const ORANGE = "#fa7800";
const FLAME = "#ff6a1e";

/** In inches and milliseconds. The size can depend on the scale of the effect. */
interface EffectArea {
  size(scale: number): number[];
  look: Partial<GroundShape> & Pick<GroundShape, "color">;
  /** Not longer than this */
  duration: number;
}

const patch = (radius: number, duration: number): EffectArea => ({ size: () => [radius], look: { color: FLAME, opacity: 0.75, style: "fire" }, duration });
const cone = (length: number): EffectArea => ({ size: (scale) => [scale * length, 44], look: { kind: "pie", color: ORANGE, isGrowing: true }, duration: 1600 });
const warning = (radius: number, duration: number, color = ORANGE): EffectArea => ({ size: () => [radius], look: { color, isGrowing: true }, duration });

const EFFECTS: Record<string, EffectArea> = {
  /* Inferno: rows of pools over all platforms */
  "37DF91103EC45240AA7910575F1FC55F": warning(150, 3000, "#ff2a00"),
  /* orbs that explode, a large one between small ones */
  F0EC05F2019BD3429E7F8349BEB5A1DF: { size: (scale) => [scale * 100], look: { color: "#ff2a00", isGrowing: true }, duration: 2600 },
  /* fireballs that hit the ground one after the other in a line */
  "4214206BF9205643BF61FB881F6DF16F": warning(110, 1000),
  /* the blows of his sword, which leave nothing behind */
  "52D6A89C6222724EB38B92EEB46C039A": { size: (scale) => [scale * 100], look: { color: FLAME, opacity: 0.7, style: "burst", startRadius: 30 }, duration: 500 },
  /* Flame Wave: a beam in front of him */
  "8B072A72C8540D42BD2F0B7558A32FEC": warning(150, 2100),
  A108503329C8D744AB7FE9243EA716B3: patch(150, 900),
  /* Fire Dance: three flames that run away from him in spirals */
  "817CC1F6AE041C4D9B0ECDED4531A5B1": patch(85, 450),
  /* where the wyverns breathed, it burns for a while */
  AB5030F662A7E04F96FE1E24A3BECD38: patch(130, 10_000),
  D4ED089B88519443B6ADB15CF756AC6F: patch(130, 10_000),
  /* Volcanic Geyser of the elementals */
  "70B162FB6C43FB40AECB0C49201822DA": { size: () => [150], look: { color: "#ff8a2a", opacity: 0.8, style: "burst", startRadius: 40 }, duration: 700 },
  /* Wave of Force: three cones, each one shorter than the last one */
  "8A1D085CA69E8A42A52196C99AE86CAF": cone(111),
  /* Tail Swipe of the wyverns: four cones around them */
  ECD550A176BD9249A6925E8C2DD0CA30: { ...cone(110), size: (scale) => [scale * 110, 59] },
};
export const ATTACK_EFFECTS = Object.keys(EFFECTS);

function areasOf(effects: RawEffect[]): GroundShape[] {
  return effects.flatMap((effect) => {
    const known = EFFECTS[effect.guid];
    if (!known) return [];
    const end = Math.min(effect.end > effect.time ? effect.end : Infinity, effect.time + known.duration);
    /* effects without a rotation look to the north */
    return [area({ opacity: 0.45, ...known.look, size: known.size(effect.scale ?? 1), start: effect.time, end, point: effect.point, rotation: effect.rotation + Math.PI / 2 })];
  });
}

/** Where somebody stands and looks during a skill, and a place in front of them */
function poseAt(actor: Actor, time: number, ahead = 0): { point: [number, number, number]; rotation: number } | undefined {
  const place = { x: 0, y: 0, z: 0 };
  if (!positionAt(actor.path, time, place)) return undefined;
  const rotation = facingAt(actor.facing, time, 0);
  return { point: [place.x + Math.cos(rotation) * ahead, place.y + Math.sin(rotation) * ahead, place.z], rotation };
}

/** A blow with a warning, and the wave that runs over the ground from there. Whoever is hit by it is thrown back. */
function blow(actor: Actor, { start, end }: Cast, { hit, radius, ahead = 0, wave, reach = 2000 }: { hit: number; radius: number; ahead?: number; wave: number; reach?: number }): GroundShape[] {
  const pose = poseAt(actor, start + 1000, ahead);
  if (!pose) return [];
  const impact = start + hit;
  const warned = area({ ...pose, start, end: Math.min(impact, end), size: [radius], color: ORANGE, opacity: 0.4, isGrowing: true });
  if (end < impact) return [warned];
  return [
    warned,
    area({ ...pose, start: impact, end: impact + 500, startRadius: radius * 0.4, size: [radius * 1.2], color: FLAME, opacity: 0.8, style: "burst" }),
    area({ ...pose, start: impact, end: impact + wave, startRadius: 30, size: [reach], color: "#ffb02a", opacity: 0.9, style: "shockwave" }),
  ];
}

/** A cone in front of somebody: first a warning, and then for a moment the attack itself */
function sweepOf(actor: Actor, { start, end }: Cast, { hit, length, angle, lasts = 250, style = "fire" }: { hit: number; length: number; angle: number; lasts?: number; style?: GroundShape["style"] }): GroundShape[] {
  const pose = poseAt(actor, start + Math.min(1000, hit));
  if (!pose) return [];
  const look = { ...pose, kind: "pie" as const, size: [length, angle] };
  const warned = area({ ...look, start, end: Math.min(start + hit, end), color: ORANGE, opacity: 0.4, isGrowing: true });
  return end < start + hit ? [warned] : [warned, area({ ...look, start: start + hit, end: Math.min(start + hit + lasts, Math.max(end, start + hit + 200)), color: FLAME, opacity: 0.8, style })];
}

function attacksOf(actor: Actor, cast: Cast): GroundShape[] {
  const { skill, start, end } = cast;
  if (actor.speciesId === QADIM) {
    if (skill === BIG_HIT) return blow(actor, cast, { hit: 2280, radius: 220, ahead: 300, wave: 2680 });
    if (skill === RIPOSTE) return [area({ start, end, size: [2200], color: "#ff1e00", opacity: 0.5, anchor: actor.id })];
    if (WIDE_SLASHES.includes(skill)) return sweepOf(actor, cast, { hit: 1400, length: 400, angle: 80, style: "energy" });
    if (FLAME_SLASHES.includes(skill)) return sweepOf(actor, cast, { hit: 1080, length: 440, angle: 60, style: "energy" });
  }
  /* a blast that is over at once: it leaves no fire behind, unlike the breath of the wyverns */
  if (actor.speciesId === HYDRA && skill === ELEMENTAL_BREATH) return sweepOf(actor, cast, { hit: 2600, length: 1300, angle: 70, lasts: 400, style: "energy" });
  if (actor.speciesId === APOCALYPSE_BRINGER) {
    if (skill === SHATTERED_EARTH) return blow(actor, cast, { hit: 1840, radius: 240, wave: 3000 });
    if (skill === SEISMIC_STOMP) return blow(actor, cast, { hit: 1600, radius: 500, ahead: 270, wave: 3500 });
  }
  if (WYVERNS.includes(actor.speciesId)) {
    if (skill === FIRE_BREATH) return sweepOf(actor, cast, { hit: 1320, length: 1000, angle: 70, lasts: 3000 });
    /* the storm pushes everybody away, on the whole length of two platforms */
    if (skill === WING_BUFFET) {
      const pose = poseAt(actor, start + 1000);
      const look = { ...pose, kind: "rectangle" as const, size: [2800, 2400], anchor: actor.id, ahead: 1400, color: "#a8d8ff" };
      const blows = Math.min(end, start + 3500);
      return pose ? [area({ ...look, start, end: blows, opacity: 0.2, isGrowing: true }), area({ ...look, start: blows, end: Math.min(end, start + 6500), opacity: 0.45, style: "storm" })].filter((shape) => shape.end > shape.start) : [];
    }
  }
  return [];
}

export function addAttacks(events: Events, replay: Replay): void {
  const { shapes } = replay;
  shapes.push(...areasOf(events.effects));
  for (const missile of replay.missiles) if (missile.skill === FIREBALL) missile.look = { style: "ball", color: "#ff5a10", radius: FIREBALL_RADIUS };
  for (const actor of replay.actors) if (actor.kind === "npc") for (const cast of actor.casts) shapes.push(...attacksOf(actor, cast));
}
