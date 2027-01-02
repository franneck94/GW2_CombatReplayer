/* Guardian's Glade: Kela, Seneschal of Waves. The sizes are those of Elite Insights. */
import type { RawEffect } from "../replay/build/events.ts";
import type { Actor, Fixture, GroundShape, Replay } from "../replay/model.ts";
import { area, timesWith, type TimeSpan } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const KELA = 27124;
const EXECUTOR = 27651;
const CROCODILES = new Set([27655, 27667]);
const TORNADO = { species: 27654, radius: 235 };
const BUFF = { burrowed: 79509, bees: 79513, artifact: 79380, crocodile: 79470, /** What dies here only gets it */ defeated: 762 };

/** While she is under the ground, a disc of sand shows where she is. */
const BURROW_RADIUS = 320;
const BEES_RADIUS = 100;
/** She stomps again and again until her defiance bar is broken, and hits everybody in the ring. `hit` is after the start of a stomp, and `pause` at most between two of them. */
const TANTRUM = { skills: [79452, 79398], radius: 1800, hit: 810, pause: 600, wave: 900 };
/** The effect is at the edge where the wave starts, and it goes a quarter turn to the left of its rotation. */
const WAVE = { effect: "GuardiansGaleScaldingWave", arrow: "80E1E6425390144EA8029D7815FFC0C5", halfWidth: 1000, speed: 1000, duration: 4666, step: 300 };
const ARROW = { ahead: 1100, size: [700, 260], duration: 4000 };
/** The log has both for the same disc, again every two seconds. */
const SAND = { ground: "GuardiansGaleSand", edge: "GuardiansGaleSandBorder", radius: 240, pulse: 2500 };
const LIGHTNING = "GuardiansGaleLightningStrikeHit";

const [PALE, EDGE, WARNING] = ["#ffe6b8", "#e80400", "#fa7800"];

/** Sand on the ground with a red edge, as it is under the crabs and where she is under the ground. The first one is drawn above the other. */
const sand = (place: Partial<GroundShape> & TimeSpan & Pick<GroundShape, "size">): GroundShape[] => [area({ ...place, color: EDGE, opacity: 0.9, isOutline: true }), area({ ...place, color: PALE, opacity: 1 })];

/** One disc for as long as it grows at the same speed, instead of a new one for each pulse */
function addSand({ shapes }: Replay, effects: RawEffect[]): void {
  const discs = new Map<string, RawEffect[]>();
  for (const effect of effects) {
    const key = `${effect.source?.address} ${effect.point}`;
    discs.set(key, [...(discs.get(key) ?? []), effect]);
  }
  for (const pulses of discs.values()) {
    const scaleOf = (index: number) => pulses[index].scale ?? 1;
    const goesOn = (index: number) => index + 1 < pulses.length && pulses[index + 1].time < pulses[index].time + SAND.pulse;
    const growth = (index: number) => (goesOn(index) ? scaleOf(index + 1) - scaleOf(index) : NaN);
    let first = 0;
    for (const [index, { time, end, point }] of pulses.entries()) {
      if (Math.abs(growth(index) - growth(index + 1)) < 0.01) continue;
      const last = goesOn(index) ? index + 1 : index;
      shapes.push(...sand({ size: [SAND.radius * scaleOf(last)], startRadius: SAND.radius * scaleOf(first), point, start: pulses[first].time, end: last > index ? pulses[last].time : Math.min(end, time + SAND.pulse) }));
      first = index + 1;
    }
  }
}

function waveOf({ time, point: [x, y], rotation }: RawEffect, floor: number): Fixture {
  const way = rotation + Math.PI / 2;
  /* as often as the log has the places of actors, since longer pauses count as standing still */
  const times = Int32Array.from({ length: Math.ceil(WAVE.duration / WAVE.step) + 1 }, (_, index) => time + index * WAVE.step);
  const reach = (at: number) => (WAVE.speed * (at - time)) / 1000;
  return {
    kind: "wave",
    radius: WAVE.halfWidth,
    path: { times, points: Float32Array.from([...times].flatMap((at) => [x + Math.cos(way) * reach(at), y + Math.sin(way) * reach(at), floor])), jumps: new Uint8Array(times.length) },
    facing: { times: Int32Array.of(0), values: Float32Array.of(way) },
    states: { times: [time, time + WAVE.duration], names: ["on", "off"] },
  };
}

/** One ring for the whole tantrum, and a wave for each of its stomps */
function addTantrums({ shapes }: Replay, kela: Actor): void {
  const casts = kela.casts.filter(({ skill }) => TANTRUM.skills.includes(skill));
  const runs: TimeSpan[] = [];
  for (const { start, end } of casts) {
    const last = runs.at(-1);
    if (last && start < last.end + TANTRUM.pause) last.end = end;
    else runs.push({ start, end });
    const hit = start + TANTRUM.hit;
    if (hit <= end) shapes.push(area({ size: [TANTRUM.radius], startRadius: 100, start: hit, end: hit + TANTRUM.wave, color: EDGE, opacity: 0.8, dim: 0.6, style: "shockwave", anchor: kela.id }));
  }
  for (const run of runs) shapes.push(area({ ...run, size: [TANTRUM.radius], color: EDGE, opacity: 0.8, isOutline: true, anchor: kela.id }));
}

export const guardiansGlade: EncounterModule = {
  effects: [WAVE.effect, WAVE.arrow, SAND.ground, SAND.edge],
  looks: { [LIGHTNING]: { color: "#a9d4ff", style: "energy", opacity: 0.9 } },
  /* they hunt one player */
  links: [{ buffs: [BUFF.crocodile], kind: "beam", color: "#ff3020", width: 14 }],
  adjust({ events, replay, guidOf }) {
    const kela = replay.actors.find(({ speciesId }) => speciesId === KELA);
    if (!kela) return;
    const burrows = timesWith(kela, BUFF.burrowed);
    /* her name stays above the sand, so only her body is hidden, by the name of this state */
    kela.states = { times: burrows.flatMap(({ start, end }) => [start, end]), names: burrows.flatMap(() => ["underground", ""]) };
    for (const span of burrows) replay.shapes.push(...sand({ ...span, size: [BURROW_RADIUS], anchor: kela.id }));
    addTantrums(replay, kela);

    for (const actor of replay.actors) {
      if (actor.speciesId === TORNADO.species) {
        const around = { start: actor.start, end: actor.end, size: [TORNADO.radius], anchor: actor.id };
        replay.shapes.push(area({ ...around, color: WARNING, opacity: 0.7, isOutline: true }), area({ ...around, color: "#c9dde4", opacity: 0.35 }));
      }
      if (actor.speciesId === EXECUTOR) {
        const defeat = timesWith(actor, BUFF.defeated).at(0);
        if (defeat) actor.life = { times: Int32Array.of(defeat.start), values: Float32Array.of(2) };
      }
      if (actor.kind !== "player") continue;
      for (const span of timesWith(actor, BUFF.bees)) replay.shapes.push(area({ ...span, size: [BEES_RADIUS], color: "#c25a00", opacity: 0.6, anchor: actor.id }));
      for (const { start, end } of timesWith(actor, BUFF.artifact)) {
        /* not while she is under the ground */
        const gaps = burrows.filter((burrow) => burrow.end > start && burrow.start < end);
        [start, ...gaps.map((gap) => gap.end)].forEach((from, index) => {
          const to = gaps[index]?.start ?? end;
          if (from < to) replay.links.push({ kind: "beam", from: kela.id, to: actor.id, start: from, end: to, color: "#b23cff", width: 22 });
        });
      }
    }
    /* the buff outlives the crocodile */
    for (const link of replay.links) {
      const hunter = replay.actors[Number(link.from)];
      if (CROCODILES.has(hunter?.speciesId)) link.end = Math.min(link.end, hunter.life.times.at(-1) ?? hunter.end);
    }
    replay.links.sort((a, b) => a.start - b.start);

    const effectsOf = (id: string) => { const guid = guidOf(id) ?? id; return events.effects.filter((effect) => effect.guid === guid); };
    const edges = effectsOf(SAND.edge);
    addSand(replay, edges.length > 0 ? edges : effectsOf(SAND.ground));
    const floor = kela.path.points[2];
    replay.fixtures.push(...effectsOf(WAVE.effect).map((effect) => waveOf(effect, floor)));
    for (const { time, point: [x, y], rotation } of effectsOf(WAVE.arrow)) {
      const way = rotation + Math.PI / 2;
      replay.shapes.push(area({ kind: "arrow", size: ARROW.size, rotation: way, point: [x + Math.cos(way) * ARROW.ahead, y + Math.sin(way) * ARROW.ahead, floor], start: time, end: time + ARROW.duration, color: EDGE, opacity: 0.9 }));
    }
  },
};
