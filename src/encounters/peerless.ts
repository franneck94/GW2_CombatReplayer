/* Qadim the Peerless: the pylons and who holds them, magma, and lightning that breaks the ground */
import type { Actor, Cast, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area, findGadgets, isNear } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const PYLON = 21996;
/** An invisible helper at the same place */
const PYLON_HELPER = 21962;
const PYLON_HEALTH = 14_940;

const PEERLESS = 22000;
/** He looks onto the arena from outside. */
const GIANT = 21953;
const DOME_RADIUS = 650;
/** Lightning that breaks the ground open in front of him, further and further */
const ROAD = { length: 2400, width: 360, gap: 200, pieces: 16, delay: 1500, spread: 3250, duration: 22_500 };
/** Five rings after each other */
const RINGS = { delay: 3200, step: 433, count: 5, time: 200 };
const MAGMA = { delay: 3000, radius: 850, duration: 600_000 };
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

function addPeerlessAttacks(replay: Replay, boss: Actor, pylons: Actor[]): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const cast of boss.casts) {
    if (!positionAt(boss.path, cast.start + 1000, place)) continue;
    const point: [number, number, number] = [place.x, place.y, place.z];
    replay.shapes.push(...(ATTACKS[cast.skill]?.(cast, point, facingAt(boss.facing, cast.start + 1000, 0)) ?? []));
    if (cast.skill === REPERCUSSION) {
      for (const anchor of [boss, ...pylons.filter((pylon) => (pylon.presence.values.at(-1) ?? 1) > 0 || pylon.end > cast.start)]) {
        replay.shapes.push(area({ size: [DOME_RADIUS], start: cast.start, end: cast.start + REPERCUSSION_TIME, color: "#7fe4ff", opacity: 0.25, style: "dome", anchor: anchor.id }));
      }
    }
    if (cast.skill === CAUSTIC_CHAOS) replay.shapes.push(area({ kind: "rectangle", size: [CHAOS_LENGTH, 100], start: cast.start, end: cast.end, color: "#ff9a3a", opacity: 0.3, isGrowing: true, anchor: boss.id, ahead: CHAOS_LENGTH / 2, rotation: "facing" }));
  }
}

export const qadimThePeerless: EncounterModule = {
  looks: {
    QadimPeerlessMagmaDamagingAoE: { style: "fire", color: FIRE },
    QadimPeerlessResidualImpactFireAoE: { style: "fire", color: FIRE },
    QadimPeerlessRainOfChaos: { style: "energy", color: "#b46cff", opacity: 0.3 },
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

  adjust({ events, replay }) {
    const gadgets = findGadgets(events, ({ history }) => history.maxHealth === PYLON_HEALTH && history.states.times.length > 0);
    for (const actor of replay.actors) {
      if (actor.speciesId === PYLON_HELPER) actor.look = "hidden";
      if (actor.speciesId !== PYLON) continue;
      actor.look = "pylon";
      actor.role = "friend";
      actor.states = gadgets.find(({ point }) => isNear(point, [...actor.path.points], 40))?.history.states;
    }
    const boss = replay.actors.find((actor) => actor.speciesId === PEERLESS);
    if (boss) addPeerlessAttacks(replay, boss, replay.actors.filter((actor) => actor.speciesId === PYLON));
  },
};
