/* Cardinal Sabir: stripes of lightning, shock waves, storms over whole platforms, his wisps, and the winds to the next platform */
import type { Actor, Cast, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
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
const BOLT_BREAK = { buff: 56394, radius: 180 };
/** They kill everybody in this distance. */
const TORNADOES: Record<number, number> = { 21961: 120, 21987: 480 };
/** Winds at the edge of a platform that carry everybody up to the next one, from when it is cleared */
const UPDRAFT = "072068C443852F4B9A49741209F5C302";
/** A blow in front of him, and from there a wave runs over the platform. In milliseconds, and inches in a second. */
const EDGE = { skills: [56620, 56307], hit: 920, angle: 60, near: 220, reach: 1000, speed: 900 };
/** A field around him that throws everybody back again and again until his bar is broken */
const REPULSION = { skill: 56403, radius: 450, delay: 1000, step: 1000 };
const WALLOPING_WIND = { skill: 56094, hit: 1400, radius: 420 };
/** The lightning of the wisps on the way up */
const SPARK = { shown: "D2F1933F9E1EDA4E8842F6C752022FE7", strike: "7ABE54B2772ABE4684693040E8E67308", radius: 120 };
const VENOMOUS_VOLTAGE = 56340;
const [ORANGE, YELLOW, LIGHTNING] = ["#ff8a30", "#fff04a", "#a8dcff"];

function addBlows(replay: Replay, boss: Actor, { skill, start, end }: Cast): void {
  if (EDGE.skills.includes(skill)) {
    const [hit, place] = [start + EDGE.hit, { x: 0, y: 0, z: 0 }];
    if (!positionAt(boss.path, hit, place)) return;
    const front = { kind: "pie", point: [place.x, place.y, place.z], rotation: facingAt(boss.facing, hit, 0) } satisfies Partial<Parameters<typeof area>[0]>;
    replay.shapes.push(area({ ...front, size: [EDGE.near, EDGE.angle], start, end: Math.min(hit, end), color: ORANGE, opacity: 0.4, isGrowing: true }));
    if (end > hit) replay.shapes.push(area({ ...front, startRadius: EDGE.near / 2, size: [EDGE.reach, EDGE.angle], start: hit, end: hit + ((EDGE.reach - EDGE.near / 2) / EDGE.speed) * 1000, color: LIGHTNING, opacity: 0.9, style: "shockwave" }));
  }
  if (skill === REPULSION.skill) {
    const field = { size: [REPULSION.radius], color: LIGHTNING, anchor: boss.id };
    replay.shapes.push(area({ ...field, start, end, opacity: 0.3, style: "energy" }));
    for (let time = start + REPULSION.delay; time < end; time += REPULSION.step) replay.shapes.push(area({ ...field, start: time, end: Math.min(end, time + 600), opacity: 0.9, isOutline: true, isGrowing: true }));
  }
  if (skill === WALLOPING_WIND.skill) {
    const [hit, ring] = [start + WALLOPING_WIND.hit, { size: [WALLOPING_WIND.radius], anchor: boss.id }];
    replay.shapes.push(area({ ...ring, start, end: Math.min(hit, end), color: ORANGE, opacity: 0.35, isGrowing: true }));
    if (end > hit) replay.shapes.push(area({ ...ring, start: hit, end: hit + 600, startRadius: 80, color: LIGHTNING, opacity: 0.9, style: "shockwave" }));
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
    replay.shapes.push(
      area({ size: [STORM_RADIUS], start, end, color: LIGHTNING, opacity: 0.35, isGrowing: true, style: "storm", anchor }),
      area({ size: [STORM_RADIUS], start: end - 700, end: end + 500, color: LIGHTNING, opacity: 0.9, style: "energy", anchor }),
    );
  }
}

export const sabir: EncounterModule = {
  adjust({ events, replay }) {
    const [length, width] = STRIPES.size;
    for (const { guid, time, end, point: [x, y, z], rotation } of events.effects) {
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
    for (const cast of boss?.casts ?? []) {
      addStorms(replay, cast, boss!.id);
      addBlows(replay, boss!, cast);
    }
    for (const actor of replay.actors) {
      for (const span of timesWith(actor, BOLT_BREAK.buff)) replay.shapes.push(area({ ...span, size: [BOLT_BREAK.radius], color: ORANGE, isGrowing: true, anchor: actor.id }));
      const radius = TORNADOES[actor.speciesId];
      if (radius) replay.shapes.push(area({ size: [radius], start: actor.start, end: actor.end, color: "#ffd0ea", opacity: 0.16, anchor: actor.id }));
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
  },
};
