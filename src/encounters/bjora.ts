/* The strike missions in the Bjora Marches */
import { facingAt } from "../replay/tracks.ts";
import { areaAt, areaAhead, castsOf, npcsOf } from "./casts.ts";
import { area, findGadgets } from "./tools.ts";
import type { GroundShape } from "../replay/model.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** Of Shiverpeaks Pass, and the one that comes while Fraenir is away. Both attack with the same effects. */
const [SHIVERPEAKS_CONSTRUCT, ICEBROOD_CONSTRUCT] = [22154, 22436];
/** Where its leg comes down, a ring of ice runs out from there */
const STOMP = "6294A148220A6A4EB83CE19A63F716E7";
/** The same stomp, for those that have their circle already */
const STOMP_CIRCLE = "0D594F550B0BF043B0B299FC26A8463B";
/** One after the other, each a part of the way an arm sweeps over the ground */
const ARM_SWEEP = "ADFC4CDDB96A3E44851F75091C0AA2D8";
/** The warnings along the line of Spinning Ice */
const ICE_LINE = ["42919B025FB6044393077569331E134B", "826CD8C2ECB37243BC86C7556C977FA7"];
/** Ice that falls around it after a stomp */
const FALLING_ICE = "C93F0B74904DCB4B8D882D824EF35C4F";
const DEADLY_ICE_SHOCK_WAVE = 57832;
/** Both constructs fight on snow and ice, where a light color is hard to see */
const ON_SNOW = "#f0500a";
/** Attacks all around: the spin of an arm and Shatter Arm, with the time until they hit and how far */
const AROUND: Record<number, { hits: number; radius: number }> = { 57516: { hits: 1500, radius: 430 }, 57729: { hits: 9700, radius: 420 }, 58515: { hits: 9700, radius: 420 } };

/** With a solid edge, as a soft area alone is lost on snow */
const edged = (shape: GroundShape): GroundShape[] => [shape, { ...shape, isOutline: true, isGrowing: false, opacity: 1 }];

/** The sizes follow from where players were hit, the ring from Elite Insights. */
function constructAttacks({ events, replay }: EncounterContext, species: number): void {
  const construct = npcsOf(replay, species);
  if (construct.length === 0) return;
  const own = events.effects.filter((effect) => effect.source?.speciesId === species);
  for (const { guid, time, end, point, rotation } of own) {
    if (!point) continue;
    if (guid === STOMP) {
      const isDeadly = castsOf(construct, DEADLY_ICE_SHOCK_WAVE).some(({ cast }) => time >= cast.start && time < cast.end);
      const color = isDeadly ? "#e01808" : "#2f8fd8";
      if (!own.some((other) => other.guid === STOMP_CIRCLE && Math.abs(other.time - time) < 100)) {
        replay.shapes.push(area({ start: time, end: time + 3000, size: [200], color: ON_SNOW, opacity: 0.6, isGrowing: true, point }));
      }
      const ring = { start: time + 2900, end: time + 4900, size: [1200], startRadius: 200, color, point };
      replay.shapes.push(area({ ...ring, opacity: 1, style: "shockwave" }), area({ ...ring, opacity: 0.9, isOutline: true }));
    } else if (guid === ARM_SWEEP) {
      /* the effect looks a quarter turn away from where the arm is */
      replay.shapes.push(...edged(area({ start: time, end: time + 450, kind: "pie", size: [520, 30], color: ON_SNOW, opacity: 0.85, point, rotation: rotation + Math.PI / 2 })));
    } else if (ICE_LINE.includes(guid)) {
      replay.shapes.push(area({ start: time, end, size: [150], color: ON_SNOW, opacity: 0.55, isGrowing: true, point }));
    } else if (guid === FALLING_ICE) {
      replay.shapes.push(area({ start: time, end, size: [90], color: "#2f8fd8", opacity: 0.55, isGrowing: true, point }));
    }
  }
  for (const { actor, cast } of castsOf(construct, ...Object.keys(AROUND).map(Number))) {
    const { hits, radius } = AROUND[cast.skill];
    replay.shapes.push(
      ...edged(areaAt(actor, { start: cast.start, end: cast.start + hits }, { size: [radius], color: ON_SNOW, opacity: 0.4, isGrowing: true })),
      ...edged(areaAt(actor, { start: cast.start + hits, end: cast.start + hits + 600 }, { size: [radius], color: "#e01808", opacity: 0.65 })),
    );
  }
}

export const icebroodConstruct: EncounterModule = {
  adjust: (context) => constructAttacks(context, SHIVERPEAKS_CONSTRUCT),
};

export const fraenirOfJormag: EncounterModule = {
  bosses: [ICEBROOD_CONSTRUCT],
  adjust: (context) => constructAttacks(context, ICEBROOD_CONSTRUCT),
};

const BONESKINNER = 22521;
const [DEATH_WIND, DOUSE_IN_DARKNESS, CASCADE, CRUSHING_CRUELTY] = [58546, 58809, 58653, 58503];
/** Where Crushing Cruelty brings it back to */
const MIDDLE: [number, number] = [613, -85];
/** The torches of the cave have this much health. They are gadgets, and their state is "off" when they go out. */
const TORCH_HEALTH = 14940;
const WARNING = "#ff8a1e";

/** The sizes and times are those of Elite Insights. */
function boneskinnerAttacks({ events, replay, guidOf }: EncounterContext): void {
  const boss = npcsOf(replay, BONESKINNER);
  for (const { actor, cast } of castsOf(boss, DEATH_WIND)) {
    /* it still turns while the cast starts */
    const cone = { kind: "pie" as const, size: [1500, 30], color: WARNING, rotation: facingAt(actor.facing, cast.start + 500, 0) };
    replay.shapes.push(
      areaAhead(actor, cast, 0, 1180, { ...cone, opacity: 0.35, isGrowing: true }),
      areaAhead(actor, cast, 1180, 3330, { ...cone, opacity: 0.18 }),
    );
  }
  for (const { actor, cast } of castsOf(boss, DOUSE_IN_DARKNESS)) {
    const at = (from: number, to: number) => ({ start: cast.start + from, end: cast.start + to });
    replay.shapes.push(areaAt(actor, at(0, 2500), { size: [1500], color: WARNING, opacity: 0.2, isGrowing: true }));
    /* it pulls four times, each a ring that closes in on it */
    for (let pull = 0; pull < 4; pull++) replay.shapes.push(areaAt(actor, at(2500 + pull * 300, 2800 + pull * 300), { size: [150], startRadius: 1500, color: "#ff3a20", opacity: 0.8, isOutline: true }));
    replay.shapes.push(areaAt(actor, at(4200, 5700), { size: [1500], color: WARNING, opacity: 0.3, isGrowing: true }));
  }
  for (const { cast } of castsOf(boss, CRUSHING_CRUELTY)) {
    replay.shapes.push(area({ start: cast.start, end: cast.start + 2830, size: [1500], color: WARNING, opacity: 0.2, isGrowing: true, point: [...MIDDLE, -7075] }));
  }
  /* two rows of five stripes, one in front of each paw, each wider and deeper than the one before */
  const [skinner] = boss;
  if (skinner && castsOf(boss, CASCADE).length > 0) {
    for (let step = 1; step <= 5; step++) {
      const guid = guidOf(`CascadeAoEIndicator${step}`);
      for (const effect of events.effects) {
        if (effect.guid !== guid || !effect.point) continue;
        replay.shapes.push(area({ start: effect.time, end: effect.time + 500, kind: "rectangle", size: [40 * step, 200 * step], color: WARNING, opacity: 0.45, point: effect.point, rotation: facingAt(skinner.facing, effect.time, 0) }));
      }
    }
  }
}

/** The log says when a torch goes out, not when somebody lights it again. So only that moment shows. */
function boneskinnerTorches({ events, replay }: EncounterContext): void {
  for (const { history, point } of findGadgets(events, ({ history }) => history.maxHealth === TORCH_HEALTH)) {
    history.states.times.forEach((time, index) => {
      if (history.states.names[index] !== "off") return;
      replay.shapes.push(area({ start: time, end: time + 1500, size: [220], startRadius: 60, color: "#2a1c3d", opacity: 0.85, style: "dome", point }));
    });
  }
}

export const boneskinner: EncounterModule = {
  adjust(context) {
    boneskinnerAttacks(context);
    boneskinnerTorches(context);
  },
};
