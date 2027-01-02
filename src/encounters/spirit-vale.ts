/* Spirit Vale: Vale Guardian, Gorseval and Sabetha */
import type { Actor, Fixture, GroundShape, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { addExplosion, areaAhead, areaAt, castsOf, npcsOf, playersOf } from "./casts.ts";
import { area, findGadgets, isNear, placeFixtures, standing, timesIn, timesWith, type Place } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const GUARDIAN_CENTER: [number, number, number] = [-4757, -20606, -2400];
const GUARDIAN_RADIUS = 1600;
const GUARDIAN = 15438;
/** In the order in which the thirds of the floor around them become dangerous */
const GUARDIAN_PYLONS: Place[] = [
  { point: [-6189, -19830, -2421], degrees: -31, color: "#1fd84a" },
  { point: [-3354, -19795, -2419], degrees: -148, color: "#22b4ff" },
  { point: [-4776, -22273, -2406], degrees: 90, color: "#ff2416" },
];
const MIN_SECTOR_SIZE = 1900;
const SEEKER = 15426;
/** Everybody in there gets hurt and pushed away. */
const SEEKER_RADIUS = 180;
const GREEN_EFFECT = "ValeGuardianDistributedMagic";
const GREEN_RADIUS = 180;
/** The light above a green circle, in inches */
const LANTERN = { height: 150, radius: 15 };
/** The orbs that cross the arena during the split. Without a look they are tiny lights. */
const BULLET_STORM = { skill: 31793, look: { style: "ball", color: "#bfe0ff", radius: 40 } as const };
/** Lightning hits the ground while his defiance bar is there. */
const STRIKE_EFFECT = "4E547E3AAD823B4187989810D14D834B";
const STRIKE = { height: 1100, duration: 320 };

const SPIRIT_BARRIERS: Place[] = [
  { point: [1681, -2633, -1998], degrees: 88 },
  { point: [3039, -3274, -2000], degrees: 44 },
  { point: [3513, -4599, -2000], degrees: -2 },
  { point: [2826, -5933, -2000], degrees: -51 },
  { point: [1332, -6357, -2000], degrees: -96 },
  { point: [149, -5689, -2024], degrees: -139 },
  { point: [-296, -4411, -2000], degrees: 179 },
  { point: [310, -3109, -2000], degrees: 131 },
];
const SPIRIT_BARRIER_HEALTH = 522_900;
/** Winds at the diagonals that carry those who fell off back up. They stand on the water and are on until the boss is dead. */
const UPDRAFTS: Place[] = [{ point: [3190, -2636, -1219] }, { point: [-333, -2887, -1219] }, { point: [-169, -6347, -1219] }, { point: [3383, -6442, -1219] }];
/** In inches, so that they reach above the floor */
const UPDRAFT_HEIGHT = 1100;
const GORSEVAL = 15429;
const CHARGED_SOUL = 15434;
const SOUL_RADIUS = 220;
/** The gadget of the egg has no number that stays the same, so this only works with the English game. */
export const PRISON = "Spectral Prison";
const PRISON_REACH = 60;
const SPECTRAL_IMPACT = 31875;
const WORLD_EATER = 31616;
const PROTECTIVE_SHADOW = 31877;
/** The ground around him explodes in rings. Each layer has its own effect, from the inside to the outside. */
const RAMPAGE = { name: "GorsevalGhastlyRampageLayer", layers: 5, width: 360, center: [1657, -4483.6, -1908.5] as [number, number, number], duration: 3500 };
/** Black balls that appear since his second phase. The circle around them grows until somebody destroys them. */
const DARKNESS_HEALTH = 29_880;
const DARKNESS = { growth: 9.6, radius: 42, height: 60 };

const SABETHA = 15375;
const [KERNAN, KNUCKLES, KARDE, ARSONIST] = [15372, 15404, 15430, 15421];
const CANNON_HEALTH = 74_700;
const TURRET_HEALTH = 67_230;
/** A wall of flames that starts where she looks and turns once around her. The numbers follow from the hits in many logs. */
export const FLAME_WALL = { skill: 31332, warning: 2780, duration: 9520, length: 1300, width: 60, spin: (Math.PI * 2) / 9.52 };
/** The timed bomb goes off when its buff ends. The sapper bomb does not: its player carries it until they throw it with the special action key. */
const BOMBS = [
  { buff: 31485, radius: 210, color: "#ff4a2a", isExploding: true },
  { buff: 31473, radius: 90, color: "#b4ff4a", isExploding: false },
];
const BULLET_HAIL = 31721;
const BULLET_CONES = [28, 54, 81];
const PLATFORM_QUAKE = 31763;
const FLAME_BLASTS = [31761, 31664];
/** Where a shot of the turrets hits, the planks burn in the middle of a black spot. */
const FLAK = { name: "SabethaFlakShot", radius: 100, fire: 78, duration: 25_000 };
const CANNON_SHIELD = "SabethaCannonBarrier";
const CANNON_SHIELD_RADIUS = 170;
/** The shells that she shoots ahead of her, which set the planks on fire where they land */
const FLAK_SHOT = { skill: 31544, look: { style: "ball", color: "#ffb04a", radius: 26 } } as const;

/** Where and when one of the green circles explodes */
export function greensOfGuardian({ events, guidOf }: EncounterContext): { x: number; y: number; radius: number; end: number }[] {
  const green = guidOf(GREEN_EFFECT);
  return events.effects.filter((effect) => effect.guid === green).map(({ point: [x, y], end }) => ({ x, y, radius: GREEN_RADIUS, end }));
}

export const valeGuardian: EncounterModule = {
  looks: {
    [GREEN_EFFECT]: { color: "#46e23c", opacity: 1, isGrowing: false },
    ValeGuardianMagicSpike: { color: "#a9c8ff", opacity: 0.35 },
  },

  adjust({ events, replay, guidOf }) {
    replay.fixtures.push(...placeFixtures(events, "beacon", GUARDIAN_PYLONS));
    /* a low red wall closes the arena from the start of the fight until he is dead */
    for (const missile of replay.missiles) if (missile.skill === BULLET_STORM.skill) missile.look = BULLET_STORM.look;
    const [guardian] = npcsOf(replay, GUARDIAN);
    if (guardian) replay.fixtures.push({ kind: "ring-wall", ...standing(GUARDIAN_CENTER), states: { times: [Math.max(0, guardian.start), guardian.end], names: ["on", "off"] }, radius: GUARDIAN_RADIUS, color: "#ff2a1a" });
    const sectors = findGadgets(events, ({ agent, history, point }) => agent.hitboxWidth > MIN_SECTOR_SIZE && history.states.times.length > 0 && isNear(point, GUARDIAN_CENTER, 100));
    sectors.sort((a, b) => a.history.states.times[0] - b.history.states.times[0]);
    sectors.slice(0, GUARDIAN_PYLONS.length).forEach(({ history }, index) => {
      const { point, color = "" } = GUARDIAN_PYLONS[index];
      const rotation = Math.atan2(point[1] - GUARDIAN_CENTER[1], point[0] - GUARDIAN_CENTER[0]);
      replay.fixtures.push({ kind: "maze", ...standing(GUARDIAN_CENTER, (rotation * 180) / Math.PI), states: history.states, radius: GUARDIAN_RADIUS, color });
      for (const span of timesIn(history.states, (name) => name === "on", replay.end)) {
        replay.shapes.push(area({ ...span, kind: "pie", size: [GUARDIAN_RADIUS, 120], color, opacity: 0.45, style: "energy", point: GUARDIAN_CENTER, rotation, isOnlyOnMap: true }));
      }
    });
    for (const seeker of npcsOf(replay, SEEKER)) replay.shapes.push(areaAt(seeker, seeker, { size: [SEEKER_RADIUS], color: "#ff2430", opacity: 0.12 }));
    const green = guidOf(GREEN_EFFECT);
    /* it explodes when the inner circle has filled the outer one */
    for (const { guid, time: start, end, point } of events.effects) {
      if (guid === green) replay.shapes.push(area({ size: [GREEN_RADIUS], start, end, color: "#c8ffb8", opacity: 0.45, isGrowing: true, point }));
    }
    for (const { guid, time: start, end, point: [x, y, z] } of events.effects) {
      if (guid === green) {
        const light: [number, number, number] = [x, y, z - LANTERN.height];
        replay.fixtures.push({ kind: "orb", ...standing(light), states: { times: [start, end], names: ["on", "off"] }, radius: LANTERN.radius, color: "#6fd0ff", secondColor: "#e8fbff" });
        replay.links.push({ kind: "lightning", from: [x, y, z - LANTERN.height + 45], to: [x, y, z + 45], start, end, color: "#7fd8ff", width: 34 });
      } else if (guid === STRIKE_EFFECT) replay.links.push({ kind: "lightning", from: [x, y, z - STRIKE.height], to: [x, y, z + 45], start, end: start + STRIKE.duration, color: "#dfe8ff", width: 60 });
    }
  },
};

/** The log has each egg twice at the same place. The one that is left goes with whom it holds, as they can be a step away from where it appeared. */
function holdInEggs(replay: Replay): void {
  const [egg, player] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  const held = new Set<Actor>();
  for (const actor of replay.actors) {
    if (actor.name !== PRISON || !positionAt(actor.path, actor.start, egg)) continue;
    const distanceTo = (other: Actor) => (positionAt(other.path, actor.start, player) ? Math.hypot(player.x - egg.x, player.y - egg.y) : Infinity);
    const [nearest] = playersOf(replay).map((other) => ({ other, distance: distanceTo(other) })).sort((a, b) => a.distance - b.distance);
    if (!nearest || nearest.distance > PRISON_REACH) continue;
    if (held.has(nearest.other)) actor.look = "hidden";
    else actor.path = nearest.other.path;
    held.add(nearest.other);
  }
}

/** Without a state that ends it, it stays until the boss is dead. */
function darknessSpan(states: Fixture["states"], end: number) {
  const destroyed = states.names.indexOf("destroy");
  return { start: states.times[0], end: destroyed >= 0 ? states.times[destroyed] : end };
}

export const gorseval: EncounterModule = {
  effects: Array.from({ length: RAMPAGE.layers }, (_, layer) => RAMPAGE.name + layer),

  adjust({ events, replay, guidOf }) {
    replay.fixtures.push(...placeFixtures(events, "barrier", SPIRIT_BARRIERS, ({ history }) => history.maxHealth === SPIRIT_BARRIER_HEALTH));
    for (const fixture of placeFixtures(events, "updraft", UPDRAFTS)) {
      const off = fixture.states.times[fixture.states.names.indexOf("off")];
      const states = off === undefined ? { times: [0], names: ["on"] } : { times: [0, off], names: ["on", "off"] };
      replay.fixtures.push({ ...fixture, states, radius: UPDRAFT_HEIGHT });
    }
    holdInEggs(replay);
    const boss = npcsOf(replay, GORSEVAL);
    const end = boss[0]?.end ?? replay.end;
    for (const actor of replay.actors) if (actor.kind === "gadget" && (actor.maxHealth === SPIRIT_BARRIER_HEALTH || actor.maxHealth === DARKNESS_HEALTH)) actor.look = "hidden";
    for (const { history: { states }, point } of findGadgets(events, ({ history }) => history.maxHealth === DARKNESS_HEALTH && history.states.names[0] === "launch")) {
      const span = darknessSpan(states, end);
      replay.fixtures.push({ kind: "orb", ...standing([point[0], point[1], point[2] - DARKNESS.height]), states: { times: [span.start, span.end], names: ["on", "off"] }, radius: DARKNESS.radius, color: "#35e6f0", secondColor: "#02161a" });
      replay.shapes.push(area({ ...span, size: [((span.end - span.start) / 1000) * DARKNESS.growth], startRadius: 0, color: "#38d8e6", opacity: 0.22, style: "energy", point }));
    }
    for (let layer = 0; layer < RAMPAGE.layers; layer++) {
      const guid = guidOf(RAMPAGE.name + layer);
      const look = { color: "#28f0d8", opacity: 0.9, style: "cracks", isGrowing: true, point: RAMPAGE.center } satisfies Partial<GroundShape>;
      const [inner, outer] = [layer * RAMPAGE.width, (layer + 1) * RAMPAGE.width];
      for (const { time } of events.effects.filter((effect) => effect.guid === guid)) replay.shapes.push(area({ ...look, ...(layer === 0 ? { size: [outer] } : { kind: "doughnut", size: [inner, outer] }), start: time, end: time + RAMPAGE.duration }));
    }
    for (const { actor, cast } of castsOf(boss, SPECTRAL_IMPACT)) replay.shapes.push(areaAhead(actor, cast, 0, 1200, { size: [320], color: "#ff3a20", opacity: 0.35, isGrowing: true }));
    for (const { actor, cast } of castsOf(boss, WORLD_EATER)) replay.shapes.push(areaAhead(actor, cast, 0, 10_000, { size: [600], color: "#ff7a1e", opacity: 0.45, isGrowing: true }));
    for (const actor of boss) for (const span of timesWith(actor, PROTECTIVE_SHADOW)) replay.shapes.push(areaAt(actor, span, { size: [300], color: "#58c8ff", opacity: 0.25, style: "dome" }));
    for (const soul of npcsOf(replay, CHARGED_SOUL)) replay.shapes.push(areaAt(soul, soul, { size: [SOUL_RADIUS], color: "#ff9a3c", opacity: 0.1 }));
  },
};

/** The log does not say that she turns with the flames, so her facing is written over while they burn. */
function turnWith(actor: Actor, from: number, start: number, end: number, rotation: number, spin: number): void {
  const { times, values } = actor.facing;
  const after = facingAt(actor.facing, end, rotation);
  const samples = Array.from(times, (time, index): [number, number] => [time, values[index]]).filter(([time]) => time < from || time > end);
  samples.push([from, rotation]);
  for (let time = start; time < end; time += 100) samples.push([time, rotation + (spin * (time - start)) / 1000]);
  samples.push([end, after]);
  samples.sort(([a], [b]) => a - b);
  actor.facing = { times: Int32Array.from(samples, ([time]) => time), values: Float32Array.from(samples, ([, value]) => value) };
}

export const sabetha: EncounterModule = {
  effects: [FLAK.name],
  looks: {
    SabethaCannonBarrage: { color: "#ffb84a", opacity: 0.12 },
    SabethaPlatformCrush: { color: "#ff7a2a", opacity: 0.75 },
  },

  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === CANNON_HEALTH,

  adjust({ events, replay, guidOf, actorOf }) {
    for (const actor of replay.actors) {
      if (actor.kind !== "gadget" || ![CANNON_HEALTH, TURRET_HEALTH].includes(actor.maxHealth)) continue;
      actor.look = "cannon";
      if (actor.maxHealth === CANNON_HEALTH) actor.role = "friend";
    }
    const place = { x: 0, y: 0, z: 0 };
    const { skill, warning, duration, length, width, spin } = FLAME_WALL;
    for (const { actor, cast } of castsOf(npcsOf(replay, SABETHA), skill)) {
      const [start, end] = [cast.start + warning, Math.min(cast.start + warning + duration, replay.end)];
      if (!positionAt(actor.path, cast.start, place)) continue;
      const rotation = facingAt(actor.facing, cast.start, 0);
      turnWith(actor, cast.start, start, end, rotation, spin);
      const point: [number, number, number] = [place.x, place.y, place.z];
      const ahead = (distance: number): [number, number, number] => [place.x + Math.cos(rotation) * distance, place.y + Math.sin(rotation) * distance, place.z + 45];
      replay.links.push({ kind: "arrow", from: ahead(60), to: ahead(640), start: cast.start, end: start, color: "#ff9a2a", width: 130 });
      replay.shapes.push(area({ start, end, kind: "rectangle", size: [length, width], ahead: length / 2, color: "#ff5a14", opacity: 0.5, point, rotation, spin }));
      replay.fixtures.push({ kind: "flames", path: { times: Int32Array.of(0), points: Float32Array.of(...point), jumps: Uint8Array.of(0) }, facing: { times: Int32Array.of(start), values: Float32Array.of(rotation) }, states: { times: [start, end], names: ["on", "off"] }, radius: length, spin });
    }
    for (const player of playersOf(replay)) {
      for (const { buff, radius, color, isExploding } of BOMBS) {
        for (const { start, end } of timesWith(player, buff)) {
          replay.shapes.push(areaAt(player, { start, end }, { size: [radius], color, opacity: 0.4, isGrowing: isExploding }));
          /* no arrow for the sapper bomb, its circle is enough */
          if (!isExploding) continue;
          (player.marks ??= []).push({ start, end, color });
          /* the blast starts when the circle is 90 % full */
          addExplosion(replay, player, start + (end - start) * 0.9, radius, 2);
        }
      }
    }
    for (const { actor, cast } of castsOf(npcsOf(replay, KERNAN), BULLET_HAIL)) {
      BULLET_CONES.forEach((angle, index) => replay.shapes.push(areaAhead(actor, cast, index * 800, index * 800 + 700, { kind: "pie", size: [1500, angle], color: "#ffb04a", opacity: 0.35 })));
    }
    for (const { actor, cast } of castsOf(npcsOf(replay, KNUCKLES), PLATFORM_QUAKE)) replay.shapes.push(areaAhead(actor, cast, 0, cast.end - cast.start, { size: [180], color: "#6fd0ff", opacity: 0.4 }));
    for (const { actor, cast } of castsOf(npcsOf(replay, KARDE, ARSONIST), ...FLAME_BLASTS)) {
      replay.shapes.push(areaAhead(actor, cast, 0, Math.min(5000, cast.end - cast.start), { kind: "pie", size: [600, 60], color: "#ff8a1e", opacity: 0.6, style: "fire" }));
    }
    for (const missile of replay.missiles) if (missile.skill === FLAK_SHOT.skill) missile.look = FLAK_SHOT.look;
    const [shield, flak] = [guidOf(CANNON_SHIELD), guidOf(FLAK.name)];
    for (const effect of events.effects) {
      if (effect.guid === flak) {
        const spot = { start: effect.time, end: effect.time + FLAK.duration, point: effect.point, color: "#ff6a14" };
        replay.shapes.push(area({ ...spot, size: [FLAK.radius], opacity: 0.9, style: "cracks" }), area({ ...spot, start: spot.start + 1, size: [FLAK.fire], opacity: 0.9, style: "fire" }));
      }
      const cannon = effect.guid === shield ? actorOf(effect.anchor) : undefined;
      if (cannon) replay.shapes.push(areaAt(cannon, { start: effect.time, end: effect.end }, { size: [CANNON_SHIELD_RADIUS], color: "#6fb8ff", opacity: 0.2, style: "dome" }));
    }
  },
};
