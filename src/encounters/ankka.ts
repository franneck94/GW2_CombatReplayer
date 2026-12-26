/*
 * Ankka in the Xunlai Jade Junkyard: the hands that rise from the ground, her pulls, the hallucinations and adds,
 * and the places where she goes. Sizes are from Elite Insights, checked with the places of the hits in a log.
 */
import type { Actor, GroundShape } from "../replay/model.ts";
import { valueAt } from "../replay/tracks.ts";
import { xunlaiJadeJunkyard } from "./cantha.ts";
import { area, isNear, standing, timesWith, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const ANKKA = 23957;
const KRAIT = 24258;
const LICH = 24158;
const QUAGGANS = [24969, 25289];
const REACH = 23839;

const SKILL = {
  graspingHorror: 66246,
  embrace: 67160,
  leap: 64090,
  /* Zhaitan's Reach: two ways to pull in, and a slam with the time until it hits */
  thrash: [64805, 66861],
  slam: new Map([[66534, 800], [66397, 2500]]),
  /* Wave of Torment, in the normal and in the challenge mode */
  wave: new Map([[64669, { radius: 300, time: 2900 }], [67839, { radius: 450, time: 5600 }]]),
};

const BUFF = { deathsHand: 65661, ritual: 67447, changingPlace: 66962 };

const EFFECT = {
  /* Grasping Horror: the warning, then the hands */
  graspWarning: "171A7BD24B5D0B4BA3770FF8A6A37EC0",
  grasp: "EFF57CA1ECA2754E9E6C5B593FEA3C2D",
  graspPulse: "C1546DF661F11C4B9C993CDE1FEC8668",
  /* Death's Hand */
  handDrop: "805E3CE2A313584797C614082C44197D",
  handArea: "1A3957AD0CF04B42858607EF22CC5316",
  handRises: "176AD91C5BD7964188AC7E9930087C9D",
  handDust: "7C4DDD8F8F7E254C9016EA84F74DAA5A",
  /* warnings of the pulls and of the hands on her way, also by Zhaitan's Reach */
  warning: "651CA3631083EF4A81159989AB58F787",
  pull: "4AC57C4159E0804D8DBEB6F0F39F5EF3",
  nextPlace: "0FAA8DE0E20F6F48BFF3810B24DDE468",
  /* where a spider or a spite appears */
  spawn: "E52F2D6DBABA934882BBBB8F0832C777",
  /* only the hit on a player, but known as the large mark of a necromancer */
  hitMark: "255FBE1C15D0C6488BD018748184624F",
  /* the mark of the player who drops a hand, known from Greer */
  handMark: "BD95008C94F51345B954D36AA21B3736",
};

const WARNING = "#ff9a2e";
const DANGER = "#ff4438";
const NECROTIC = "#47e08a";
const HANDS = "#62ffb0";

/** Inches. The radius of an area is that of the effect times this. */
const PER_SCALE = 300;
/** The same for the effect of a rising hand */
const RISE_SCALE = 166.7;
const GRASP_RADIUS = 200;
const HAND_RADIUS = 300;
const DROP_WARNING = 3000;
const PULL_RADIUS = 350;
/** A ring runs to the middle of a pull this often. */
const RING_EVERY = 700;

type Point = [number, number, number];

/** Whether one of the spans covers most of the time */
const covers = (spans: TimeSpan[], start: number, end: number) => spans.some((span) => Math.min(span.end, end) - Math.max(span.start, start) > (end - start) / 2);

function hands({ replay }: EncounterContext, point: Point, radius: number, start: number, end: number): void {
  if (end > start) replay.fixtures.push({ kind: "hands", ...standing(point), states: { times: [start, end], names: ["on", "off"] }, radius, color: HANDS });
}

function grasping(context: EncounterContext): void {
  const { events, replay } = context;
  const hasGrasp = events.effects.filter((effect) => effect.guid === EFFECT.grasp);
  const warnings = events.effects.filter((effect) => effect.guid === EFFECT.graspWarning);
  for (const { time, end, point } of hasGrasp) {
    const warning = warnings.find((entry) => entry.time <= time && time - entry.time < 1500 && isNear(entry.point, point, 40));
    if (warning) replay.shapes.push(area({ point, size: [GRASP_RADIUS], start: warning.time, end: time, color: WARNING, opacity: 0.4, isGrowing: true }));
    replay.shapes.push(area({ point, size: [GRASP_RADIUS], start: time, end, color: "#2f9a62", opacity: 0.55, style: "hands" }));
    hands(context, point, GRASP_RADIUS, time, end);
  }
}

/** Three players get a mark and drop a hand where they are when it ends. */
function deathsHands(context: EncounterContext): void {
  const { events, replay, actorOf } = context;
  for (const { time, buff, target, duration } of events.buffApplies) {
    const player = buff === BUFF.deathsHand ? actorOf(target) : undefined;
    if (!player) continue;
    const lost = events.buffLosses.find((loss) => loss.buff === buff && loss.target === target && loss.time > time);
    const end = Math.min(lost?.time ?? Infinity, time + duration);
    replay.shapes.push(area({ anchor: player.id, size: [HAND_RADIUS], start: time, end, color: WARNING, opacity: 0.35, isGrowing: true }));
  }
  const areas = events.effects.filter((effect) => effect.guid === EFFECT.handArea);
  for (const { time, point, guid } of events.effects) {
    if (guid === EFFECT.handDrop) replay.shapes.push(area({ point, size: [HAND_RADIUS], start: time, end: time + DROP_WARNING, color: WARNING, opacity: 0.4, isGrowing: true }));
  }
  for (const { time, end, point, scale = 1.8 } of events.effects.filter((effect) => effect.guid === EFFECT.handRises)) {
    const radius = Math.round(scale * RISE_SCALE);
    /* a dropped hand stays there, the others sink again */
    const stays = areas.find((entry) => entry.time > time - 500 && entry.time - time < 1500 && isNear(entry.point, point, 40));
    const until = stays?.end ?? end;
    if (stays) {
      const puddle = { point, start: time, end: until };
      replay.shapes.push(area({ ...puddle, size: [radius], color: "#1f7a45", opacity: 0.75 }), area({ ...puddle, kind: "doughnut", size: [radius - 22, radius], color: DANGER, opacity: 0.9 }));
    }
    replay.shapes.push(area({ point, size: [radius], startRadius: radius * 0.4, start: time, end: time + 600, color: NECROTIC, opacity: 0.8, style: "burst" }));
    hands(context, point, radius, time, until);
  }
}

/** Rings that run to the middle, as long as something pulls there */
function pullRings(anchor: number, point: Point, radius: number, { start, end }: TimeSpan): GroundShape[] {
  const rings: GroundShape[] = [];
  for (let time = start; time + 300 < end; time += RING_EVERY) {
    rings.push(area({ kind: "doughnut", anchor, point, size: [radius * 0.03, radius * 0.1], startRadius: radius, start: time, end: Math.min(end, time + RING_EVERY * 1.6), color: "#ffb0a0", opacity: 0.75 }));
  }
  return rings;
}

/** Death's Embrace pulls to its places, and the warnings on her way only end in a hand. */
function embrace(context: EncounterContext, ankka: Actor): void {
  const { events, replay } = context;
  const casts = ankka.casts.filter((cast) => cast.skill === SKILL.embrace);
  for (const { time, end, point, scale = 1, guid, source } of events.effects) {
    if (source?.speciesId !== ANKKA) continue;
    if (guid === EFFECT.warning) {
      const isPull = casts.some((cast) => Math.abs(cast.start - time) < 300);
      replay.shapes.push(area({ point, size: [Math.round(scale * PER_SCALE)], start: time, end, color: isPull ? DANGER : WARNING, opacity: isPull ? 0.45 : 0.35, isGrowing: true }));
    } else if (guid === EFFECT.pull) {
      replay.shapes.push(area({ point, size: [PULL_RADIUS], start: time, end, color: DANGER, opacity: 0.6 }), ...pullRings(-1, point, PULL_RADIUS, { start: time, end }));
    } else if (guid === EFFECT.nextPlace) {
      replay.fixtures.push({ kind: "light-column", ...standing(point), states: { times: [time, end], names: ["on", "off"] }, color: "#8cffc0" });
    }
  }
}

/** Krait, lich and quaggans carry their area with them. */
function hallucinations({ replay }: EncounterContext): void {
  const carried = (actor: Actor, radius: number, warning: number) => {
    const start = Math.max(0, actor.start);
    const danger = start + warning;
    replay.shapes.push(area({ anchor: actor.id, size: [radius], start, end: danger, color: WARNING, opacity: 0.35, isGrowing: true }));
    replay.shapes.push(area({ anchor: actor.id, size: [radius], start: danger, end: actor.end, color: DANGER, opacity: 0.3 }));
  };
  for (const actor of replay.actors) {
    if (actor.speciesId === KRAIT) carried(actor, 420, 2550);
    /* some are only there for a moment, far away from everybody */
    if (actor.speciesId === LICH && actor.end - actor.start > 1500) carried(actor, 280, 1000);
    if (!QUAGGANS.includes(actor.speciesId)) continue;
    for (const cast of actor.casts) {
      const wave = SKILL.wave.get(cast.skill);
      if (!wave) continue;
      const hit = cast.start + wave.time;
      replay.shapes.push(area({ anchor: actor.id, size: [wave.radius], start: cast.start, end: Math.min(hit, actor.end), color: WARNING, opacity: 0.4, isGrowing: true }));
      if (actor.end >= hit) replay.shapes.push(area({ anchor: actor.id, size: [wave.radius], startRadius: wave.radius * 0.5, start: hit, end: hit + 450, color: DANGER, opacity: 0.85, style: "burst" }));
    }
  }
}

function reaches({ replay }: EncounterContext): void {
  for (const actor of replay.actors.filter((entry) => entry.speciesId === REACH)) {
    for (const cast of actor.casts) {
      const slam = SKILL.slam.get(cast.skill);
      if (slam) {
        const hit = cast.start + slam;
        replay.shapes.push(area({ anchor: actor.id, size: [400], start: cast.start, end: hit, color: WARNING, opacity: 0.35, isGrowing: true }));
        replay.shapes.push(area({ anchor: actor.id, size: [400], startRadius: 120, start: hit, end: hit + 450, color: DANGER, opacity: 0.8, style: "burst" }));
      } else if (SKILL.thrash.includes(cast.skill)) {
        const span = { start: cast.start, end: Math.min(cast.start + 1900, actor.end) };
        replay.shapes.push(area({ kind: "doughnut", anchor: actor.id, size: [300, 500], ...span, color: WARNING, opacity: 0.45, isGrowing: true }), ...pullRings(actor.id, [0, 0, 0], 500, span));
      }
    }
  }
}

/** Her jumps, and the names of the phases */
function ankkaItself({ replay }: EncounterContext, ankka: Actor): void {
  ankka.leaps = ankka.casts.filter((cast) => cast.skill === SKILL.leap).map((cast) => ({ start: cast.start + 250, end: cast.end - 150, height: 240 }));
  const changing = timesWith(ankka, BUFF.changingPlace);
  const ritual = timesWith(ankka, BUFF.ritual);
  let [transitions, rituals] = [0, 0];
  replay.phases = replay.phases.map((phase) => {
    if (covers(ritual, phase.start, phase.end)) return { ...phase, name: `Necrotic Ritual ${++rituals}` };
    if (covers(changing, phase.start, phase.end)) return { ...phase, name: `Transition ${++transitions}` };
    const health = valueAt(ankka.health, phase.start + 500, 100);
    return { ...phase, name: health > 75 ? "Phase 100-75%" : health > 40.5 ? "Phase 75-40%" : "Phase 40-0%" };
  });
}

export const ankka: EncounterModule = {
  ...xunlaiJadeJunkyard,
  effects: [...Object.values(EFFECT).filter((guid) => guid !== EFFECT.spawn)],
  /* in the file of the effects these are the marks of necromancers, which are much larger */
  looks: { [EFFECT.spawn]: { size: [40], color: "#1f8a52", opacity: 0.15, isOutline: false, icon: undefined } },
  links: [
    /* the spites give their energy to her, the lich and the hatred hunt one player */
    { buffs: [63621], kind: "braid", color: "#5cff9e", width: 30 },
    { buffs: [66075], kind: "beam", color: "#4ac8ff", width: 16 },
    { buffs: [66140], kind: "beam", color: "#d04aff", width: 16 },
    /* who a krait pulls towards it, for a second each time */
    { buffs: [66395], kind: "beam", color: "#9a7aff", width: 7 },
  ],

  adjust(context) {
    xunlaiJadeJunkyard.adjust?.(context);
    const { replay } = context;
    const boss = replay.actors.find((actor) => actor.speciesId === ANKKA);
    grasping(context);
    deathsHands(context);
    hallucinations(context);
    reaches(context);
    if (!boss) return;
    embrace(context, boss);
    ankkaItself(context, boss);
  },
};
