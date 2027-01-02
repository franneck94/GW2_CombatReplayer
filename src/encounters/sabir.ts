/* Cardinal Sabir: stripes of lightning, shock waves, storms over whole platforms, his wisps, and the winds to the next platform */
import type { Actor, Cast, Replay } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, standing, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const SABIR = 21964;
/** Five at a time from the middle of the platform. First they are only shown, and then the lightning strikes. */
const STRIPES = { shown: "31B12E4777C5C64EA88D5C61AC675742", strike: "12E47D995C320841BE4245EDD8395C3A", size: [1000, 130] };
/** Covers all of a platform */
const STORM_RADIUS = 1200;
const [TEMPEST, FURY, CHAIN_LIGHTNING] = [56643, 56372, 56629];
const TEMPEST_DELAY = 3000;
const TEMPEST_WAVE = 2000;
/** The square platform on which he casts Fury of the Storm, see src/scene/arena/stacked-platforms.ts */
const PLATFORM_SIZE = 1640;
/** Fury of the Storm spares who stands in one of the two circles in opposite corners. This effect is in their middle. The radius is from where players stood. */
const SAFE_CIRCLE = { guid: "F131E7CF1E210E4BB410BCA55D0FA89D", radius: 240, color: "#8fffd0" };
/** How fast Fury of the Storm bursts over the platform that it has filled */
const FURY_BLAST = 400;
const BOLT_BREAK = { buff: 56394, radius: 180 };
/** They kill everybody in this distance. */
const TORNADOES: Record<number, number> = { 21961: 120, 21987: 480 };
/** The large one. In most logs it hits nobody, so only this keeps it in the replay. */
const LARGE_TORNADO = 21987;
/** Winds at the edge of a platform that carry everybody up to the next one, from when it is cleared */
const UPDRAFT = "072068C443852F4B9A49741209F5C302";
/** While his defiance bar has to be broken, a wind from him pushes everybody away. The radius is where players were first thrown back. */
const REPULSION = { buff: 56172, radius: 600, first: 1300, every: 900, ring: 800 };
const WALLOPING_WIND = { skill: 56094, hit: 1400, radius: 420 };
/** The lightning of the wisps on the way up */
const SPARK = { shown: "D2F1933F9E1EDA4E8842F6C752022FE7", strike: "7ABE54B2772ABE4684693040E8E67308", radius: 120 };
/** Challenge mode: whoever is downed gets up by themselves when this is over. */
const STASIS_CAGE = { buff: 56294, time: 6000, radius: 55 };
const VENOMOUS_VOLTAGE = 56340;
/** Storm's Edge, the blows of both hands, and their many projectiles are not shown. */
const HIDDEN_BLOWS = [56620, 56307];
const [ORANGE, YELLOW, LIGHTNING, STORM_BLUE] = ["#ff8a30", "#fff04a", "#a8dcff", "#86b8e8"];

function addBlows(replay: Replay, boss: Actor, { skill, start, end }: Cast): void {
  if (skill === WALLOPING_WIND.skill) {
    const [hit, ring] = [start + WALLOPING_WIND.hit, { size: [WALLOPING_WIND.radius], anchor: boss.id }];
    replay.shapes.push(area({ ...ring, start, end: Math.min(hit, end), color: ORANGE, opacity: 0.35, isGrowing: true }));
    if (end > hit) replay.shapes.push(area({ ...ring, start: hit, end: hit + 600, startRadius: 80, color: LIGHTNING, opacity: 0.9, style: "shockwave" }));
  }
}

function addRepulsion(replay: Replay, boss: Actor): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const { start, end } of timesWith(boss, REPULSION.buff)) {
    if (!positionAt(boss.path, start, place)) continue;
    const states = { times: [0, start, end], names: ["off", "on", "off"] };
    replay.fixtures.push({ kind: "outflow", ...standing([place.x, place.y, place.z]), radius: REPULSION.radius, states });
    for (let time = start + REPULSION.first; time < end; time += REPULSION.every) {
      replay.shapes.push(area({ size: [REPULSION.radius], startRadius: 100, start: time, end: Math.min(end, time + REPULSION.ring), color: LIGHTNING, opacity: 0.55, style: "shockwave", anchor: boss.id }));
    }
  }
}

function addStorms(replay: Replay, { skill, start, end }: Cast, anchor: number): void {
  if (skill === TEMPEST) {
    const hit = start + TEMPEST_DELAY;
    replay.shapes.push(
      area({ size: [STORM_RADIUS], start, end: hit, color: ORANGE, opacity: 0.2, isGrowing: true, anchor }),
      area({ size: [STORM_RADIUS], start: hit, end: hit + TEMPEST_WAVE, color: LIGHTNING, opacity: 0.9, isGrowing: true, isOutline: true, anchor }),
    );
  }
  if (skill === FURY) {
    /* dim on purpose: it covers the whole platform, so anything bright hides the fight */
    const platform = { kind: "rectangle" as const, size: [PLATFORM_SIZE, PLATFORM_SIZE], color: STORM_BLUE, isGrowing: true, anchor };
    const blast = { ...platform, start: end, end: end + FURY_BLAST };
    replay.shapes.push(
      area({ ...platform, start, end, opacity: 0.3 }),
      area({ ...blast, opacity: 0.45 }),
      area({ ...blast, opacity: 0.8, isOutline: true }),
    );
  }
}

export const sabir: EncounterModule = {
  isRelevant: (agent, events) => agent.speciesId === LARGE_TORNADO && Boolean(events.histories.get(agent)?.pathTimes.length),
  adjust({ events, replay }) {
    const [length, width] = STRIPES.size;
    const warnings = events.effects.filter(({ guid }) => guid === STRIPES.shown).map(({ time }) => time);
    for (const { guid, time, end: logged, point: [x, y, z], rotation } of events.effects) {
      /* a stripe goes when the next ones are shown, though its effect lasts longer */
      const end = guid === STRIPES.shown || guid === STRIPES.strike ? Math.min(logged, ...warnings.filter((next) => next > time + 500)) : logged;
      if (guid === UPDRAFT) replay.fixtures.push({ kind: "updraft", ...standing([x, y, z]), states: { times: [0, time, end], names: ["off", "on", "off"] } });
      if (guid === SPARK.shown) replay.shapes.push(area({ size: [SPARK.radius], start: time, end, color: ORANGE, opacity: 0.4, isGrowing: true, point: [x, y, z] }));
      if (guid === SPARK.strike) replay.shapes.push(area({ size: [SPARK.radius], start: time, end, color: LIGHTNING, opacity: 0.9, style: "energy", point: [x, y, z] }));
      if (guid !== STRIPES.shown && guid !== STRIPES.strike) continue;
      /* without a rotation it leads to the north */
      const angle = rotation + Math.PI / 2;
      const stripe = { kind: "rectangle", size: [length, width], start: time, end, point: [x + (Math.cos(angle) * length) / 2, y + (Math.sin(angle) * length) / 2, z], rotation: angle } satisfies Partial<Parameters<typeof area>[0]>;
      if (guid === STRIPES.strike) replay.shapes.push(area({ ...stripe, color: LIGHTNING, opacity: 0.95, style: "energy" }));
      else replay.shapes.push(area({ ...stripe, color: ORANGE, opacity: 0.5 }), area({ ...stripe, color: YELLOW, opacity: 0.95, isOutline: true }));
    }
    const boss = replay.actors.find((actor) => actor.speciesId === SABIR);
    for (const cast of boss?.casts.filter(({ skill }) => skill === FURY) ?? []) {
      for (const { guid, time, point } of events.effects) {
        if (guid !== SAFE_CIRCLE.guid || time < cast.start || time > cast.end) continue;
        const circle = { size: [SAFE_CIRCLE.radius], start: time, end: cast.end + FURY_BLAST, color: SAFE_CIRCLE.color, point };
        replay.shapes.push(area({ ...circle, opacity: 0.35 }), area({ ...circle, opacity: 0.9, isOutline: true }));
      }
    }
    for (const cast of boss?.casts ?? []) {
      addStorms(replay, cast, boss!.id);
      addBlows(replay, boss!, cast);
    }
    if (boss) addRepulsion(replay, boss);
    for (const actor of replay.actors) {
      for (const span of timesWith(actor, BOLT_BREAK.buff)) replay.shapes.push(area({ ...span, size: [BOLT_BREAK.radius], color: ORANGE, isGrowing: true, anchor: actor.id }));
      for (const span of timesWith(actor, STASIS_CAGE.buff)) {
        replay.shapes.push(area({ ...span, size: [STASIS_CAGE.radius], color: LIGHTNING, opacity: 0.45, style: "sphere", anchor: actor.id }));
        (actor.countdowns ??= []).push({ ...span, zero: span.start + STASIS_CAGE.time, title: "Revive" });
      }
      const radius = TORNADOES[actor.speciesId];
      if (radius) replay.shapes.push(area({ size: [radius], start: actor.start, end: actor.end, color: actor.speciesId === LARGE_TORNADO ? ORANGE : "#ffd0ea", opacity: 0.16, anchor: actor.id }));
    }

    /* the lightning jumps from him to everybody that it hits, and from a wisp to whom it paralyzes */
    const { times, sources, targets, skills } = replay.hits;
    const place = { x: 0, y: 0, z: 0 };
    skills.forEach((skill, index) => {
      if (skill === VENOMOUS_VOLTAGE && sources[index] >= 0) replay.links.push({ kind: "lightning", from: sources[index], to: targets[index], start: times[index] - 60, end: times[index] + 260, color: "#c98aff", width: 14 });
      if (skill !== CHAIN_LIGHTNING || !boss || sources[index] !== boss.id || !positionAt(boss.path, times[index], place)) return;
      replay.links.push({ kind: "lightning", from: boss.id, to: targets[index], start: times[index] - 60, end: times[index] + 320, color: LIGHTNING, width: 24 });
    });
    replay.links.sort((a, b) => a.start - b.start);
    replay.missiles = replay.missiles.filter((missile) => !HIDDEN_BLOWS.includes(missile.skill));
  },
};
