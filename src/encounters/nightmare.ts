/* The Nightmare fractal. Sizes and cast times are those of Elite Insights. */
import type { Actor, Cast, GroundShape, OrbLook, Replay } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { areaAt, castsOf, npcsOf } from "./casts.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const STUN = 872;
const COLOR = "#ff8c1a";
const HIT_COLOR = "#ff3c28";

const MAMA = 17021;
const KNIGHTS: [species: number, name: string][] = [[16974, "Red Knight"], [16906, "Green Knight"], [16899, "Blue Knight"]];
/** Her ring of knockback, which comes in two sizes */
const BLASTWAVE = { casts: new Map([[37408, 530], [37103, 480]]), hit: 2750 };
const LEAP = { skill: 37577, hit: 2400, radius: 350, waveRadius: 1300, waveTime: 2680, waves: 3, between: 120 };
const LAUNCH = { skill: 37121, hit: 1714, radius: 600 };
const LANDING = { skill: 37185, hit: 533, radius: 600 };
const EXTRACTION = { skill: 36903, hit: 3835, inner: 300, outer: 2000 };
const GRENADES = [37180, 37172];
const RED_ORB: OrbLook = { style: "ball", color: "#ff3c28", radius: 30 };
const GREEN_ORB: OrbLook = { style: "ball", color: "#3fae3f", radius: 30 };
const ORBS = new Map<number, OrbLook>([...[37173, 37450, ...GRENADES].map((skill) => [skill, RED_ORB] as const), [37437, GREEN_ORB]]);

/** When the attack of a cast hits, or when a stun stops it before that */
function hitOf(actor: Actor, cast: Cast, after: number): { end: number; isHit: boolean } {
  const hit = cast.start + after;
  const stun = timesWith(actor, STUN).find(({ start }) => start >= cast.start && start < hit);
  return { end: stun?.start ?? hit, isHit: !stun };
}

/** A circle around the caster that fills up until the attack, with a red edge */
function warning(actor: Actor, cast: Cast, after: number, radius: number): GroundShape[] {
  const span = { start: cast.start, end: hitOf(actor, cast, after).end };
  return [
    areaAt(actor, span, { size: [radius], color: COLOR, opacity: 0.25, isGrowing: true }),
    areaAt(actor, span, { size: [radius], color: HIT_COLOR, opacity: 0.8, isOutline: true }),
  ];
}

function leap(replay: Replay, actor: Actor, cast: Cast): void {
  const { end, isHit } = hitOf(actor, cast, LEAP.hit);
  const place = { x: 0, y: 0, z: 0 };
  /* she is in the air until a moment after the warning */
  if (!positionAt(actor.path, cast.start + LEAP.hit + 1000, place)) return;
  const point: [number, number, number] = [place.x, place.y, place.z];
  replay.shapes.push(area({ point, start: cast.start, end, size: [LEAP.radius], color: COLOR, isGrowing: true }));
  if (!isHit) return;
  for (let wave = 0; wave < LEAP.waves; wave++) {
    const start = end + wave * LEAP.between;
    replay.shapes.push(area({ point, start, end: start + LEAP.waveTime, size: [LEAP.waveRadius], startRadius: 60, color: "#ffe14a", opacity: 0.6, style: "shockwave" }));
  }
}

/** Each split phase has the name of the knight that is fought in it. */
function namePhases({ replay }: EncounterContext): void {
  const knights = KNIGHTS.flatMap(([species, name]) => npcsOf(replay, species).map(({ start }) => ({ start, name }))).sort((a, b) => a.start - b.start);
  for (const phase of replay.phases) {
    const knight = phase.name.startsWith("Split") && knights.find(({ start }) => start >= phase.start - 1000 && start < phase.end);
    if (knight) phase.name = knight.name;
  }
}

export const mama: EncounterModule = {
  adjust(context) {
    const { replay } = context;
    const bosses = npcsOf(replay, MAMA);
    const knights = npcsOf(replay, ...KNIGHTS.map(([species]) => species));
    for (const { actor, cast } of castsOf(bosses, ...BLASTWAVE.casts.keys())) replay.shapes.push(...warning(actor, cast, BLASTWAVE.hit, BLASTWAVE.casts.get(cast.skill)!));
    for (const { actor, cast } of castsOf(bosses, LEAP.skill)) leap(replay, actor, cast);
    for (const { skill, hit, radius } of [LAUNCH, LANDING]) {
      for (const { actor, cast } of castsOf(knights, skill)) replay.shapes.push(...warning(actor, cast, hit, radius));
    }
    for (const { actor, cast } of castsOf(knights, EXTRACTION.skill)) {
      const span = { start: cast.start, end: hitOf(actor, cast, EXTRACTION.hit).end };
      replay.shapes.push(areaAt(actor, span, { kind: "doughnut", size: [EXTRACTION.inner, EXTRACTION.outer], color: COLOR, opacity: 0.2 }));
    }
    for (const missile of replay.missiles) {
      const look = ORBS.get(missile.skill);
      if (look) missile.look = look;
    }
    namePhases(context);
  },
};
