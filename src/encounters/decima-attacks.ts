/* Where the ground breaks open in the attacks of Decima. The times and sizes are those of Elite Insights. */
import type { RawEffect } from "../replay/build/events.ts";
import type { Actor, GroundShape } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area, standing, timesWith } from "./tools.ts";
import type { EncounterContext } from "./types.ts";

/** The middle and the radius of the arena */
const ARENA: [x: number, y: number, radius: number] = [-10282, 13276, 2630];
const [WARNING, DEADLY] = ["#fa7800", "#ff2222"];
const HALF = Math.PI / 2;

/** All three are in the log at the same time, but they show up one after the other. In milliseconds after that */
/** Its spikes are much smaller than those of the other blows. Of their height and of their thickness */
const FORESHOCK_SPIKES = [0.25, 0.5];
const FORESHOCK: { effects: string[]; from: number; shape: Pick<GroundShape, "kind" | "size"> }[] = [
  { effects: ["DecimaForeshockLeft", "DecimaForeshockLeftCM"], from: 0, shape: { kind: "pie", size: [1185, 180] } },
  { effects: ["DecimaForeshockRight", "DecimaForeshockRightCM"], from: 1300, shape: { kind: "pie", size: [1185, 180] } },
  { effects: ["DecimaForeshockFrontal", "DecimaForeshockFrontalCM"], from: 3000, shape: { kind: "circle", size: [600] } },
];
const MAINSHOCK = { effects: ["DecimaMainshockIndicator", "DecimaMainshockIndicatorCM"], lasts: 2300, size: [1200, 32] };
/** The rings that show where she lands. They would stay for a while after that. */
const CRASH = { rings: "DecimaSeismicCrashRings", hit: "DecimaSeismicCrashHit", first: 300, step: 140, count: 6, longest: 4000 };
const UNDERNEATH = { effect: "DecimaJumpAoEUnderneath", hits: ["DecimaSeismicCrashHit", "DecimaEarthrendHit1"], radius: 300 };
/** Circles that run away from her and come back. The log does not have their size, but it goes with the distance from her. */
const AFTERSHOCK = { effects: ["DecimaAftershockAoE", "DecimaAftershockAoECM"], lasts: 1500, pause: 12_000, sizes: [[200, 1075, 1760], [240, 1325, 1529], [280, 1575, 1298], [320, 1825, 1067]] };
/** A cone of the Transcendent Boulders */
const SPARKWAVE = { skill: 75484, lasts: 1800, size: [6000, 120] };
/** Protects her while she charges Flux Nova */
const SHIELD = { buffs: [74791, 75690], radius: 330 };
/** How long the ground stays black */
const BLACK = 1600;

export const DECIMA_EFFECTS = [...FORESHOCK.flatMap(({ effects }) => effects), ...MAINSHOCK.effects, CRASH.rings, UNDERNEATH.effect, ...AFTERSHOCK.effects];

type Place = Pick<GroundShape, "kind" | "size" | "point"> & { rotation: number };

export function addAttacks({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const made = (names: string[]): RawEffect[] => {
    const guids = names.map(guidOf);
    return events.effects.filter(({ guid }) => guids.includes(guid));
  };
  const warn = (place: Place, start: number, end: number, look: Partial<GroundShape> = {}) => void replay.shapes.push(area({ ...place, start, end, color: WARNING, opacity: 0.4, limit: ARENA, ...look }));

  for (const { effects, from, shape } of FORESHOCK) {
    for (const { time, end, point, rotation } of made(effects)) {
      const place = { ...shape, point, rotation: rotation + HALF };
      warn(place, time + from, end);
      breakOpen(replay, place, end, FORESHOCK_SPIKES);
    }
  }
  for (const { time, point, rotation } of made(MAINSHOCK.effects)) {
    const place: Place = { kind: "pie", size: MAINSHOCK.size, point, rotation: rotation + HALF };
    warn(place, time, time + MAINSHOCK.lasts);
    breakOpen(replay, place, time + MAINSHOCK.lasts);
  }

  const hitAfter = (hits: RawEffect[], time: number, otherwise: number) => hits.find((hit) => hit.time >= time && hit.time < time + CRASH.longest)?.time ?? otherwise;
  const crashes = made([CRASH.hit]);
  for (const { time, end, point } of made([CRASH.rings])) {
    for (let ring = 0; ring <= CRASH.count; ring++) warn({ kind: "circle", size: [CRASH.first + ring * CRASH.step], point, rotation: 0 }, time, hitAfter(crashes, time, end), { isOutline: true });
  }
  for (const { time, point, rotation } of crashes) breakOpen(replay, { kind: "circle", size: [CRASH.first + CRASH.count * CRASH.step], point, rotation }, time);
  const landings = made(UNDERNEATH.hits);
  for (const { time, end, point } of made([UNDERNEATH.effect])) warn({ kind: "circle", size: [UNDERNEATH.radius], point, rotation: 0 }, time, hitAfter(landings, time, end), { color: DEADLY, isGrowing: true });

  let [middle, last, radius]: [RawEffect["point"] | undefined, number, number] = [undefined, -Infinity, AFTERSHOCK.sizes[0][0]];
  for (const { time, point, source } of made(AFTERSHOCK.effects)) {
    if (time - last > AFTERSHOCK.pause) [middle, radius] = [placeOf(actorOf(source), time), AFTERSHOCK.sizes[0][0]];
    last = time;
    const away = middle ? Math.hypot(point[0] - middle[0], point[1] - middle[1]) : 0;
    radius = AFTERSHOCK.sizes.find(([, ...distances]) => distances.some((distance) => Math.abs(distance - away) < 8))?.[0] ?? radius;
    warn({ kind: "circle", size: [radius], point, rotation: 0 }, time, time + AFTERSHOCK.lasts, { color: DEADLY, isOutline: true });
  }

  for (const actor of replay.actors) {
    for (const { skill, start, end } of actor.casts) {
      if (skill !== SPARKWAVE.skill) continue;
      const hit = start + SPARKWAVE.lasts;
      replay.shapes.push(area({ kind: "pie", size: SPARKWAVE.size, start, end: Math.min(end, hit), color: WARNING, isGrowing: true, anchor: actor.id, rotation: facingAt(actor.facing, hit, 0), limit: ARENA }));
    }
  }
  for (const id of replay.bosses) {
    for (const buff of SHIELD.buffs) for (const span of timesWith(replay.actors[id], buff)) replay.shapes.push(area({ ...span, size: [SHIELD.radius], color: "#ffd02a", opacity: 0.4, style: "sphere", anchor: id }));
  }
}

/** Golden spikes come out of the area, and the ground stays black for a moment. */
export function breakOpen(replay: EncounterContext["replay"], { kind, size, point, rotation }: Place, time: number, heights?: number[]): void {
  const [outer, second] = kind === "doughnut" ? [size[1], size[0]] : size;
  replay.fixtures.push({
    kind: "stone-burst", ...standing(point, (rotation * 180) / Math.PI), states: { times: [time], names: ["open"] }, radius: outer,
    sector: { ...(kind === "doughnut" ? { inner: second } : kind === "pie" ? { angle: second } : {}), limit: ARENA },
    heights,
  });
  replay.shapes.push(area({ kind, size, point, rotation, start: time, end: time + BLACK, color: "#2a1f10", opacity: 0.9, style: "cracks", limit: ARENA }));
}

function placeOf(actor: Actor | undefined, time: number): [number, number, number] | undefined {
  const place = { x: 0, y: 0, z: 0 };
  return actor && positionAt(actor.path, time, place) ? [place.x, place.y, place.z] : undefined;
}
