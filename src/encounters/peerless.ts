/* Qadim the Peerless: the pylons and who holds them, magma, and lightning that breaks the ground */
import type { Events } from "../replay/build/events.ts";
import type { Actor, Cast, Replay } from "../replay/model.ts";
import { facingAt, positionAt, valueAt } from "../replay/tracks.ts";
import { markTank } from "./casts.ts";
import { area, findGadgets, isNear, standing, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const PYLON = 21996;
/** An invisible helper at the same place */
const PYLON_HELPER = 21962;
const PYLON_HEALTH = 14_940;

const PEERLESS = 22000;
/** Fixated: he holds it for most of the fight, and Qadim looks at him. */
const FIXATED = 56510;
/** He looks onto the arena from outside. */
const GIANT = 21953;
const DOME_RADIUS = 650;
/** Lightning that breaks the ground open in front of him, further and further */
const ROAD = { length: 2400, width: 360, gap: 200, pieces: 16, delay: 1500, spread: 3250, duration: 22_500 };
/** Five rings after each other */
const RINGS = { delay: 3200, step: 433, count: 5, time: 200 };
const MAGMA = { delay: 3000, radius: 850, duration: 600_000 };
/** Whoever is thrown into the air leaves magma where they land. */
const MAGMA_DROP = { buff: 56475, radius: 420, delay: 4000 };
/** The wave that he sends over the whole platform while he changes to the next pylon */
const SHOCKWAVE = { delay: 1400, lasts: 2300, from: 100, to: 2600 };
/** A wide sweep of lightning over the platform */
const ETHER_STRIKES = { length: 2600, angle: 60, delay: 300, duration: 700 };
/** Up to three after each other, each one larger than the one before */
const RAIN = { sizes: [210, 420, 680], within: 7000, duration: 3000 };
const DISTORTION = 21973;
/** An orb of a pylon falls for as long as its circle is there, and whoever stands in it catches it. They have Critical Mass while they carry it. */
const SHOWER = { effect: "845D252D05631740B3B2309457FB4338", height: 650, above: 70, look: { style: "ball", color: "#eadcff", radius: 55 } } as const;
const CRITICAL_MASS = 56424;
/**
 * How far from a pylon whoever holds it can walk. The effect is on each pylon from when it can be held until it is gone.
 * It has no size in the log: those who hold one walk up to 690 from it, and hardly ever farther but to fetch an orb.
 */
const PYLON_RANGE = { effect: "A91E6639D2CC3749884EBDD5EFC1A596", radius: 700, color: "#3dffbe" };
const ENERGY_ORB = { species: 21946, radius: 200 };
const TWISTER = { species: 21987, radius: 450 };
/** This module shows them itself. The cone of Ether Strikes is much too short for him. */
const EFFECTS = { rain: "D8259BFD4E6B8348AF15D862F7DBC8FA", magma: "E269977C2FC9474EAAD1051CDAFAD653", strikes: "ECD550A176BD9249A6925E8C2DD0CA30" };
/** Challenge mode: the one place that is safe from Force of Retaliation. The effect is at a helper that is no actor. */
const SAFE_PLACE = { effect: "1BB84634DF17ED45A29EF440DACF5EFD", radius: 150, color: "#3be04a" };
/** Challenge mode: the golden orbs that players collect, and the meteor in the sky that they destroy with Unleash */
const GOLDEN_ORB = { effect: "ED04DA4F2B31D74CBEF501CAFFDAFAAD", radius: 38, above: 60, color: "#ffb400", veins: "#fff0a0" };
const METEOR = { effect: "30E3BE75DBB76D4882B51EC64838E5A7", radius: 700, lasts: 1600 };
const LIGHTNING = "#ffb4dc";
const FIRE = "#ff6a0a";

/** What he does at a place, by the number of the skill */
const ATTACKS: Record<number, (cast: Cast, point: [number, number, number], rotation: number) => ReturnType<typeof area>[]> = {
  /* Force of Havoc */
  56017: ({ start }, point, rotation) => {
    const { length, width, gap, pieces, delay, spread, duration } = ROAD;
    const at = (away: number): [number, number, number] => [point[0] + Math.cos(rotation) * away, point[1] + Math.sin(rotation) * away, point[2]];
    const size = length / pieces;
    return [
      area({ kind: "rectangle", size: [length, width], start, end: start + delay, color: LIGHTNING, opacity: 0.25, isGrowing: true, point: at(gap + length / 2), rotation }),
      ...Array.from({ length: pieces }, (_, piece) => {
        const from = start + delay + (piece / pieces) * spread;
        return area({ kind: "rectangle", size: [size + 1, width], start: from, end: from + duration, color: LIGHTNING, style: "rift", point: at(gap + (piece + 0.5) * size), rotation });
      }),
    ];
  },
  /* Force of Retaliation */
  56405: ({ start }, point) => [
    area({ size: [DOME_RADIUS], start: start + 1400, end: start + RINGS.delay, color: "#ffd84a", opacity: 0.3, isGrowing: true, point }),
    ...Array.from({ length: RINGS.count }, (_, ring) => {
      const from = start + RINGS.delay + ring * RINGS.time;
      return area({ kind: "doughnut", size: [DOME_RADIUS + ring * RINGS.step, DOME_RADIUS + (ring + 1) * RINGS.step], start: from, end: from + RINGS.time * 2.5, color: LIGHTNING, style: "rift", point });
    }),
  ],
  56616: ({ start }, point) => [
    area({ size: [SHOCKWAVE.to], startRadius: SHOCKWAVE.from, start: start + SHOCKWAVE.delay, end: start + SHOCKWAVE.delay + SHOCKWAVE.lasts, color: LIGHTNING, opacity: 0.95, style: "shockwave", point }),
  ],
  /* Big Magma Drop, after he ate a pylon */
  56329: ({ start }, point) => [
    area({ size: [MAGMA.radius], start, end: start + MAGMA.delay, color: FIRE, opacity: 0.3, isGrowing: true, point }),
    area({ size: [MAGMA.radius], start: start + MAGMA.delay, end: start + MAGMA.delay + MAGMA.duration, color: FIRE, opacity: 0.95, style: "fire", point }),
  ],
};
/** Domes around him and all pylons that throw everybody back */
const REPERCUSSION = 56223;
const REPERCUSSION_TIME = 2600;
/** He aims at a player, and then something flies there. */
const CAUSTIC_CHAOS = 56332;
const CHAOS_LENGTH = 2600;

function addEffects({ effects }: Events, { shapes }: Replay): void {
  const rains = effects.filter(({ guid }) => guid === EFFECTS.rain);
  for (const { time, point } of rains) {
    const before = rains.filter((other) => other.time < time && time - other.time < RAIN.within).length;
    shapes.push(area({ size: [RAIN.sizes[Math.min(before, 2)]], start: time, end: time + RAIN.duration, color: "#b46cff", style: "energy", isGrowing: true, point }));
  }
  for (const { guid, time, point, rotation } of effects) {
    if (guid === EFFECTS.magma) shapes.push(area({ size: [MAGMA_DROP.radius], start: time, end: time + MAGMA_DROP.delay, color: FIRE, opacity: 0.95, style: "fire", point }));
    /* without a rotation it leads to the north */
    if (guid === EFFECTS.strikes) {
      const cone = { kind: "pie" as const, size: [ETHER_STRIKES.length, ETHER_STRIKES.angle], point, rotation: rotation + Math.PI / 2 };
      const hit = time + ETHER_STRIKES.delay;
      shapes.push(area({ ...cone, start: time, end: hit, color: "#ff8a30", isGrowing: true }), area({ ...cone, start: hit, end: time + ETHER_STRIKES.duration, color: "#d79aff", opacity: 0.6, style: "energy" }));
    }
  }
}

function addMeteors({ effects, histories }: Events, { shapes, fixtures }: Replay): void {
  for (const { guid, time: start, end, point, anchor } of effects) {
    const at = guid === SAFE_PLACE.effect && anchor ? histories.get(anchor)?.pathPoints : undefined;
    if (at && at.length >= 3) {
      const place = { start, end, point: [at[0], at[1], at[2]] as [number, number, number], color: SAFE_PLACE.color, size: [SAFE_PLACE.radius] };
      shapes.push(area({ ...place, opacity: 0.35, isGrowing: true }), area({ ...place, opacity: 0.95, isOutline: true }));
    }
    if (guid === GOLDEN_ORB.effect) {
      const states = { times: [start, end], names: ["on", "off"] };
      fixtures.push({ kind: "orb", ...standing([point[0], point[1], point[2] - GOLDEN_ORB.above]), states, radius: GOLDEN_ORB.radius, color: GOLDEN_ORB.color, secondColor: GOLDEN_ORB.veins });
      shapes.push(area({ start, end, size: [GOLDEN_ORB.radius * 1.6], color: GOLDEN_ORB.color, opacity: 0.9, isOutline: true, point }));
    }
    if (guid === METEOR.effect) shapes.push(area({ start, end: start + METEOR.lasts, size: [METEOR.radius], startRadius: 120, growsFor: 500, color: "#ffb03c", opacity: 0.8, style: "sphere", point }));
  }
}

function addPylonRanges({ effects }: Events, { shapes }: Replay): void {
  for (const { guid, time: start, end, point } of effects) {
    if (guid === PYLON_RANGE.effect) shapes.push(area({ size: [PYLON_RANGE.radius], start, end, color: PYLON_RANGE.color, opacity: 0.55, isOutline: true, point }));
  }
}

/** The orbs that the pylons give off: on their way down, and over who has caught one. Up is where the height gets smaller. */
function addPylonOrbs({ effects }: Events, { actors, missiles }: Replay, boss: Actor): void {
  for (const { guid, time, end, point: [x, y, z] } of effects) {
    if (guid === SHOWER.effect) missiles.push({ source: boss.id, skill: 0, start: time, end, from: [x, y, z - SHOWER.height], to: [x, y, z - SHOWER.above], target: -1, look: SHOWER.look });
  }
  missiles.sort((a, b) => a.start - b.start);
  for (const actor of actors) {
    for (const { start, end } of timesWith(actor, CRITICAL_MASS)) (actor.marks ??= []).push({ start, end, color: SHOWER.look.color, symbol: "orb" });
  }
}

/** Circles around whoever carries or is something */
function addCircles({ actors, shapes }: Replay): void {
  for (const actor of actors) {
    for (const span of timesWith(actor, MAGMA_DROP.buff)) shapes.push(area({ ...span, size: [MAGMA_DROP.radius], color: FIRE, opacity: 0.25, isGrowing: true, anchor: actor.id }));
    const span = { start: actor.start, end: actor.end, anchor: actor.id };
    if (actor.speciesId === ENERGY_ORB.species) shapes.push(area({ ...span, size: [ENERGY_ORB.radius], color: "#5cff8a", style: "energy" }));
    if (actor.speciesId === TWISTER.species) shapes.push(area({ ...span, size: [TWISTER.radius], color: "#ffd0ea", opacity: 0.16 }));
    if (actor.speciesId === DISTORTION) shapes.push(area({ size: [actor.hitboxWidth / 2], start: actor.start - 5000, end: actor.start, color: "#ff3a2a", isGrowing: true, point: [actor.path.points[0], actor.path.points[1], actor.path.points[2]] }));
  }
}

function addPeerlessAttacks(replay: Replay, boss: Actor, pylons: Actor[]): void {
  const place = { x: 0, y: 0, z: 0 };
  const addDome = (start: number, end: number) => {
    for (const anchor of [boss, ...pylons.filter((pylon) => (pylon.presence.values.at(-1) ?? 1) > 0 || pylon.end > start)]) {
      replay.shapes.push(area({ size: [DOME_RADIUS], start, end, color: "#7fe4ff", opacity: 0.25, style: "dome", anchor: anchor.id }));
    }
  };
  const untilCC = (start: number): number | undefined => {
    let shielded = valueAt(boss.targetable, start, 1) === 0;
    for (let index = 0; index < boss.targetable.times.length; index++) {
      if (boss.targetable.times[index] < start) continue;
      if (boss.targetable.values[index] === 0) shielded = true;
      else if (shielded) return boss.targetable.times[index];
    }
  };
  for (const cast of boss.casts) {
    if (!positionAt(boss.path, cast.start + 1000, place)) continue;
    const point: [number, number, number] = [place.x, place.y, place.z];
    replay.shapes.push(...(ATTACKS[cast.skill]?.(cast, point, facingAt(boss.facing, cast.start + 1000, 0)) ?? []));
    if (cast.skill === REPERCUSSION) {
      /* At 20%, logs can report slightly over the threshold; Qadim no longer re-shields. */
      const end = valueAt(boss.health, cast.start, 100) > 21 ? untilCC(cast.start) : undefined;
      addDome(cast.start, Math.max(cast.start + REPERCUSSION_TIME, end ?? cast.start));
    }
    if (cast.skill === CAUSTIC_CHAOS) replay.shapes.push(area({ kind: "rectangle", size: [CHAOS_LENGTH, 100], start: cast.start, end: cast.end, color: "#ff9a3a", opacity: 0.3, isGrowing: true, anchor: boss.id, ahead: CHAOS_LENGTH / 2, rotation: "facing" }));
  }
}

export const qadimThePeerless: EncounterModule = {
  looks: {
    QadimPeerlessMagmaDamagingAoE: { style: "fire", color: FIRE },
    QadimPeerlessResidualImpactFireAoE: { style: "fire", color: FIRE },
    QadimPeerlessBrandstormLightning2: { style: "energy", color: "#b46cff", opacity: 0.2 },
    QadimPeerlessEtherStrikesAoEs: { style: "energy", color: "#e8b4ff", opacity: 0.3 },
  },
  links: [
    /* from a pylon to who holds it, from who should not be hit, and from him to the pylon that he eats */
    { buffs: [56609], kind: "lightning", color: "#3dffbe", width: 40 },
    { buffs: [56118], kind: "lightning", color: "#ff4f7c", width: 46 },
    { buffs: [56245], kind: "lightning", color: "#ff5a50", width: 60 },
  ],

  bosses: [GIANT],
  effects: [...Object.values(EFFECTS), SAFE_PLACE.effect, GOLDEN_ORB.effect, METEOR.effect],

  adjust({ events, replay }) {
    const gadgets = findGadgets(events, ({ history }) => history.maxHealth === PYLON_HEALTH && history.states.times.length > 0);
    for (const actor of replay.actors) {
      if (actor.speciesId === PYLON_HELPER) actor.look = "hidden";
      if (actor.speciesId !== PYLON) continue;
      actor.look = "pylon";
      actor.role = "friend";
      actor.states = gadgets.find(({ point }) => isNear(point, [...actor.path.points], 40))?.history.states;
    }
    addEffects(events, replay);
    addPylonRanges(events, replay);
    addMeteors(events, replay);
    addCircles(replay);
    markTank(replay, FIXATED);
    const boss = replay.actors.find((actor) => actor.speciesId === PEERLESS);
    if (boss) addPylonOrbs(events, replay, boss);
    if (boss) addPeerlessAttacks(replay, boss, replay.actors.filter((actor) => actor.speciesId === PYLON));
  },
};
