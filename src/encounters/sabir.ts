/* Cardinal Sabir: stripes of lightning, shock waves, and storms over whole platforms */
import type { Cast, Replay } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, timesWith } from "./tools.ts";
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
const [ORANGE, YELLOW, LIGHTNING] = ["#ff8a30", "#fff04a", "#a8dcff"];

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
      if (guid !== STRIPES.shown && guid !== STRIPES.strike) continue;
      /* without a rotation it leads to the north */
      const angle = rotation + Math.PI / 2;
      const stripe = { kind: "rectangle", size: [length, width], start: time, end, point: [x + (Math.cos(angle) * length) / 2, y + (Math.sin(angle) * length) / 2, z], rotation: angle } satisfies Partial<Parameters<typeof area>[0]>;
      if (guid === STRIPES.strike) replay.shapes.push(area({ ...stripe, color: LIGHTNING, opacity: 0.95, style: "energy" }));
      else replay.shapes.push(area({ ...stripe, color: ORANGE, opacity: 0.5 }), area({ ...stripe, color: YELLOW, opacity: 0.95, isOutline: true }));
    }
    const boss = replay.actors.find((actor) => actor.speciesId === SABIR);
    for (const cast of boss?.casts ?? []) addStorms(replay, cast, boss!.id);
    for (const actor of replay.actors) {
      for (const span of timesWith(actor, BOLT_BREAK.buff)) replay.shapes.push(area({ ...span, size: [BOLT_BREAK.radius], color: ORANGE, isGrowing: true, anchor: actor.id }));
      const radius = TORNADOES[actor.speciesId];
      if (radius) replay.shapes.push(area({ size: [radius], start: actor.start, end: actor.end, color: "#ffd0ea", opacity: 0.16, anchor: actor.id }));
    }

    /* the lightning jumps from him to everybody that it hits */
    const { times, sources, targets, skills } = replay.hits;
    const place = { x: 0, y: 0, z: 0 };
    skills.forEach((skill, index) => {
      if (skill !== CHAIN_LIGHTNING || !boss || sources[index] !== boss.id || !positionAt(boss.path, times[index], place)) return;
      replay.links.push({ kind: "lightning", from: boss.id, to: targets[index], start: times[index] - 60, end: times[index] + 320, color: LIGHTNING, width: 24 });
    });
    replay.links.sort((a, b) => a.start - b.start);
  },
};
