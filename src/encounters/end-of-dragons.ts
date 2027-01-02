/*
 * The attacks of the End of Dragons strikes that the shared table of effects does not know, mostly for both modes.
 * Sizes and times are from Elite Insights.
 */
import type { RawEffect } from "../replay/build/events.ts";
import type { Actor } from "../replay/model.ts";
import { facingAt } from "../replay/tracks.ts";
import { areaAt, castsOf, npcsOf } from "./casts.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const WARNING = "#ff8a1e";
const DANGER = "#ff3a30";
const GREEN = "#2fc45a";
const DEGREE = Math.PI / 180;

/** An area that an effect of the log stands for. Around a player, or where the effect is. */
interface Mark {
  /** If the shared table knows it by the name of another boss */
  guid?: string;
  radius: number;
  duration: number;
  color: string;
  /** Milliseconds until it is full */
  growsFor?: number;
  isOnAgent?: boolean;
  /** A ring that runs from the middle to the radius */
  isWave?: boolean;
  /** It goes when the dragon goes. */
  endsWithPhase?: boolean;
}

const LARGE_SPREAD = "BDF708225224C64183BA3CE2A609D37F";

const MARKS: Record<string, Mark> = {
  AetherbladeHideoutKaleidoscopicChaosNM: { radius: 200, duration: 5000, color: WARNING, growsFor: 5000, isOnAgent: true },
  AetherbladeHideoutKaleidoscopicChaosCM: { guid: LARGE_SPREAD, radius: 300, duration: 5000, color: WARNING, growsFor: 5000, isOnAgent: true },
  KainengOverlookSharedDestructionGreen: { guid: "BFFF308926A8B647A729197D364C1095", radius: 180, duration: 6250, color: GREEN, growsFor: 6250, isOnAgent: true },
  HarvestTempleVoidPoolRedPuddleSelectionNM: { radius: 300, duration: 7936, color: DANGER, growsFor: 7000, isOnAgent: true, endsWithPhase: true },
  HarvestTempleVoidPoolRedPuddleSelectionCM: { radius: 400, duration: 7936, color: DANGER, growsFor: 7000, isOnAgent: true, endsWithPhase: true },
  HarvestTempleVoidPoolRedPuddleAoENM: { radius: 300, duration: 24_000, color: DANGER, growsFor: 1500, endsWithPhase: true },
  HarvestTempleVoidPoolRedPuddleAoECM: { radius: 400, duration: 240_000, color: DANGER, growsFor: 1500, endsWithPhase: true },
  HarvestTempleTargetedExpulsionSpreadNM: { radius: 240, duration: 5000, color: WARNING, growsFor: 5000, isOnAgent: true, endsWithPhase: true },
  HarvestTempleTargetedExpulsionSpreadCM: { guid: LARGE_SPREAD, radius: 300, duration: 5000, color: WARNING, growsFor: 5000, isOnAgent: true, endsWithPhase: true },
  HarvestTempleMordremothShockwave1: { radius: 2000, duration: 1600, color: "#b6d45a", isWave: true },
  HarvestTempleTsunami1: { radius: 2000, duration: 4500, color: "#5ab8ff", isWave: true },
  HarvestTempleVoidObliteratorShockwave: { radius: 1000, duration: 2500, color: "#d8d8e8", isWave: true },
  OldLionsCourtGravitationalWave: { guid: "B329CFB6B354C148A537E114DC14CED6", radius: 2000, duration: 3000, color: "#e8e0ff", isWave: true },
};

/** The effects of an encounter that are drawn here instead of by the shared table */
const namesOf = (prefix: string) => Object.keys(MARKS).filter((name) => name.startsWith(prefix));
const effectsOf = (prefix: string) => namesOf(prefix).map((name) => MARKS[name].guid ?? name);

/** When the effect is over, but not later than known */
const endOf = ({ time, end }: RawEffect, duration: number) => (end > time ? Math.min(end, time + duration) : time + duration);

function showMarks({ events, replay, actorOf, guidOf }: EncounterContext, prefix: string): void {
  const marks = new Map(namesOf(prefix).map((name) => [MARKS[name].guid ?? guidOf(name), MARKS[name]]));
  for (const effect of events.effects) {
    const mark = marks.get(effect.guid);
    if (!mark) continue;
    const { radius, color } = mark;
    const actor = mark.isOnAgent ? actorOf(effect.anchor ?? effect.source) : undefined;
    if (mark.isOnAgent && !actor) continue;
    const phase = mark.endsWithPhase ? replay.phases.find((entry) => !entry.isExtra && entry.start <= effect.time && effect.time < entry.end) : undefined;
    const place = actor ? { anchor: actor.id } : { point: effect.point };
    /* a ring runs on after its effect is over */
    const over = mark.isWave ? effect.time + mark.duration : endOf(effect, mark.duration);
    const span = { start: effect.time, end: Math.min(over, phase?.end ?? Infinity) };
    if (mark.isWave) replay.shapes.push(area({ ...place, ...span, size: [radius], startRadius: 60, color, opacity: 0.95, style: "shockwave" }));
    else replay.shapes.push(area({ ...place, ...span, size: [radius], color, opacity: 0.3, growsFor: mark.growsFor, startRadius: mark.growsFor ? radius * 0.1 : undefined }), area({ ...place, ...span, size: [radius], color, opacity: 0.9, isOutline: true }));
  }
}

/** A cone in front of an actor that fills until it hits */
function cone(replay: EncounterContext["replay"], actor: Actor, start: number, hit: number, radius: number, angle: number): void {
  const look = { kind: "pie" as const, size: [radius, angle], rotation: facingAt(actor.facing, start + 100, 0) };
  replay.shapes.push(areaAt(actor, { start, end: hit }, { ...look, color: WARNING, opacity: 0.3, isGrowing: true }));
  replay.shapes.push(areaAt(actor, { start: hit, end: hit + 350 }, { ...look, color: DANGER, opacity: 0.6 }));
}

const MAI_TRIN_ATTACKS = { fusillade: 65749, sideFusillade: 66089 };

/** The echo swipes an arm, and one circle after the other comes up on its way, each a bit larger than the last. By the skill: the first radius and how much more each next one has */
const ELECTRIC_BLASTS: Record<number, [radius: number, more: number]> = { 66173: [100, 2], 66461: [110, 10], 67906: [100, 2], 67944: [100, 5] };
const ELECTRIC = { warning: "AetherbladeHideoutElectricBlastIndicator", hit: "AetherbladeHideoutElectricBlastDetonation", delay: 1000, flash: 300 };
/** The smash of the echo. A wave runs from there, unless it is stunned before. */
const SMASH = { warning: "AetherbladeHideoutTormentingWaveIndicator1", delay: 3000, radius: 1200, duration: 3000, stun: 872 };

function electricBlasts({ events, replay, guidOf }: EncounterContext, echoes: Actor[]): void {
  const [warning, hit] = [guidOf(ELECTRIC.warning), guidOf(ELECTRIC.hit)];
  const warnings = events.effects.filter((effect) => effect.guid === warning);
  for (const { cast } of castsOf(echoes, ...Object.keys(ELECTRIC_BLASTS).map(Number))) {
    const [first, more] = ELECTRIC_BLASTS[cast.skill];
    warnings.filter(({ time }) => time >= cast.start - 100 && time <= cast.end).forEach(({ time, point }, index) => {
      const near = events.effects.find((effect) => effect.guid === hit && effect.time > time && Math.hypot(effect.point[0] - point[0], effect.point[1] - point[1]) < 1);
      const [size, at] = [[first + index * more], near?.time ?? time + ELECTRIC.delay];
      replay.shapes.push(area({ size, point, start: time, end: at, color: DANGER, opacity: 0.3, isGrowing: true }), area({ size, point, start: time, end: at, color: DANGER, opacity: 0.9, isOutline: true }));
      replay.shapes.push(area({ size, point, start: at, end: at + ELECTRIC.flash, color: "#ffe45a", opacity: 0.8, style: "burst" }));
    });
  }
}

function smashWaves({ events, replay, guidOf, actorOf }: EncounterContext): void {
  const warning = guidOf(SMASH.warning);
  for (const { guid, time, point, source } of events.effects) {
    if (guid !== warning) continue;
    const echo = actorOf(source) ?? replay.actors.find((actor) => actor.casts.some((cast) => ELECTRIC_BLASTS[cast.skill]));
    if (echo && timesWith(echo, SMASH.stun).some(({ start }) => start >= time && start < time + SMASH.delay)) continue;
    const start = time + SMASH.delay;
    replay.shapes.push(area({ point, size: [SMASH.radius], startRadius: 100, start, end: start + SMASH.duration, color: DANGER, opacity: 0.95, style: "shockwave" }));
  }
}

function aetherblade(context: EncounterContext): void {
  const { replay } = context;
  const actors = replay.actors.filter((actor) => actor.kind !== "player");
  for (const { actor, cast } of castsOf(actors, MAI_TRIN_ATTACKS.fusillade)) cone(replay, actor, cast.start, cast.start + 1767, 1200, 90);
  for (const { actor, cast } of castsOf(actors, MAI_TRIN_ATTACKS.sideFusillade)) cone(replay, actor, cast.start, cast.start + 3167, 1200, 90);
  electricBlasts(context, actors);
  smashWaves(context);
  showMarks(context, "AetherbladeHideout");
}

/** The Mech Rider, in the normal and in the challenge mode */
const AXE = { small: [66187, 68015], big: [63503, 68023] };
/** A beam that turns with him */
const LASER = { skill: 64016, length: 3000, width: 375, ahead: 1400, warning: 2800, duration: 10_367 };

/*
 * Minister Li's Dragon Slash, marked by effects of his one second ahead. The cone of the wave points a quarter turn to the left of its effect, the
 * arrow of the rush a quarter turn to the right. The cone is from Elite Insights, the rest is measured from who was hit.
 */
const WAVE = { effect: "AiConeIndicator", radius: 1200, angle: 160 };
const RUSH = { effect: "ArrowIndicator", length: 560, width: 320, ahead: 180 };
const BURST = { effect: "KainengOverlookDragonSlashBurstRedAoE2", radius: 220, warning: 600 };
const SLASH = { warning: 1000, flash: 350 };

function dragonSlashes({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const [wave, rush, burst] = [guidOf(WAVE.effect), guidOf(RUSH.effect), guidOf(BURST.effect)];
  for (const { guid, time, end, point, rotation, source } of events.effects) {
    if (guid === burst) {
      const circle = { point, size: [BURST.radius], color: DANGER };
      replay.shapes.push(area({ ...circle, start: time - BURST.warning, end: time, opacity: 0.35, isGrowing: true }), area({ ...circle, start: time, end, opacity: 0.3 }), area({ ...circle, start: time, end, opacity: 0.9, isOutline: true }));
    }
    if ((guid !== wave && guid !== rush) || !actorOf(source)) continue;
    const isWave = guid === wave;
    const shape = isWave
      ? { kind: "pie" as const, size: [WAVE.radius, WAVE.angle], rotation: rotation + Math.PI / 2, point }
      : { kind: "rectangle" as const, size: [RUSH.length, RUSH.width], ahead: RUSH.ahead, rotation: rotation - Math.PI / 2, point };
    const hit = time + SLASH.warning;
    replay.shapes.push(area({ ...shape, start: time, end: hit, color: WARNING, opacity: 0.3, isGrowing: isWave }), area({ ...shape, start: hit, end: hit + SLASH.flash, color: DANGER, opacity: 0.6 }));
  }
}

function kaineng(context: EncounterContext): void {
  const { replay } = context;
  const actors = replay.actors.filter((actor) => actor.kind !== "player");
  for (const { actor, cast } of castsOf(actors, ...AXE.small)) cone(replay, actor, cast.start, cast.start + 965, 480, 35);
  for (const { actor, cast } of castsOf(actors, ...AXE.big)) cone(replay, actor, cast.start, cast.start + 1030, 480, 75);
  for (const { actor, cast } of castsOf(actors, LASER.skill)) {
    const beam = { kind: "rectangle" as const, size: [LASER.length, LASER.width], ahead: LASER.ahead, rotation: "facing" as const };
    const [from, to] = [cast.start + LASER.warning, Math.min(cast.start + LASER.duration - LASER.warning, actor.end)];
    replay.shapes.push(areaAt(actor, { start: cast.start, end: from }, { ...beam, color: WARNING, opacity: 0.3, isGrowing: true }));
    if (to > from) replay.shapes.push(areaAt(actor, { start: from, end: to }, { ...beam, color: "#4cff8a", opacity: 0.55, style: "energy" }));
  }
  dragonSlashes(context);
  showMarks(context, "KainengOverlook");
}

/** Thundering Ultimatum of Indigo: most of the arena, in front of the prototype or behind it */
const ULTIMATUM = {
  front: "OldLionsCourtThunderingUltimatumFrontalCone",
  back: "OldLionsCourtThunderingUltimatumFlipCone",
  safe: "OldLionsCourtThunderingUltimatumSafeZone",
  hit: "OldLionsCourtThunderingUltimatumDetonation",
  radius: 1800,
  indigo: [25419, 25423],
};
/** The pools of the prototypes, which first grow and then stay */
const AETHER = { growing: "OldLionsCourtBoilingAetherExpanding", grown: "OldLionsCourtBoilingAetherFullyExpanded1", from: 100, radius: 320, challenge: 400, growth: 10_000, stays: 590_000 };
/** Skills that the prototypes only use in the challenge mode */
const CHALLENGE_SKILLS = new Set([68580, 68483, 68539, 68372, 68414, 68425, 68435, 68318]);

function ultimatum({ events, replay, guidOf }: EncounterContext): void {
  const [front, back, safe, hit] = [ULTIMATUM.front, ULTIMATUM.back, ULTIMATUM.safe, ULTIMATUM.hit].map(guidOf);
  const prototypes = npcsOf(replay, ...ULTIMATUM.indigo);
  let isBack = false;
  let last = -Infinity;
  for (const effect of events.effects) {
    const { guid, time, point, rotation } = effect;
    /* an effect points a quarter turn before its rotation */
    const heading = rotation - 90 * DEGREE;
    const pie = { kind: "pie" as const, point, start: time };
    if (guid === front || guid === back) {
      isBack = guid === back;
      const span = { ...pie, end: endOf(effect, 30_000), size: [ULTIMATUM.radius, isBack ? 120 : 240], rotation: isBack ? heading + Math.PI : heading };
      replay.shapes.push(area({ ...span, color: WARNING, opacity: 0.2 }), area({ ...span, color: WARNING, opacity: 0.8, isOutline: true }));
    } else if (guid === safe) {
      replay.shapes.push(area({ ...pie, end: endOf(effect, 30_000), size: [ULTIMATUM.radius, 120], rotation: heading + Math.PI, color: "#ffffff", opacity: 0.18 }));
    } else if (guid === hit && time - last > 200) {
      /* the effect can come twice with another rotation, so it takes the facing of the prototype */
      const prototype = prototypes.find((actor) => actor.start <= time && time <= actor.end);
      if (!prototype) continue;
      last = time;
      const facing = facingAt(prototype.facing, time, heading);
      replay.shapes.push(area({ ...pie, end: time + 1500, size: [ULTIMATUM.radius, isBack ? 120 : 240], rotation: isBack ? facing + Math.PI : facing, color: "#3a78ff", opacity: 0.4 }));
    }
  }
}

function aetherPools({ events, replay, guidOf }: EncounterContext): void {
  const [growing, grown] = [AETHER.growing, AETHER.grown].map(guidOf);
  const radius = events.hits.some((hit) => CHALLENGE_SKILLS.has(hit.skill)) ? AETHER.challenge : AETHER.radius;
  for (const effect of events.effects) {
    const { guid, time, point } = effect;
    if (guid !== growing && guid !== grown) continue;
    const isGrowing = guid === growing;
    const pool = { point, start: time, end: endOf(effect, isGrowing ? AETHER.growth : AETHER.stays), size: [radius], color: DANGER };
    replay.shapes.push(area({ ...pool, opacity: 0.28, startRadius: isGrowing ? AETHER.from : undefined, growsFor: isGrowing ? AETHER.growth : undefined }));
    if (!isGrowing) replay.shapes.push(area({ ...pool, opacity: 0.85, isOutline: true }));
  }
}

export const oldLionsCourt: EncounterModule = {
  effects: [...effectsOf("OldLionsCourt"), ULTIMATUM.front, ULTIMATUM.back, ULTIMATUM.safe, ULTIMATUM.hit, AETHER.growing, AETHER.grown],
  adjust(context) {
    ultimatum(context);
    aetherPools(context);
    showMarks(context, "OldLionsCourt");
  },
};

export const endOfDragons = {
  aetherblade: { effects: [...effectsOf("AetherbladeHideout"), ELECTRIC.warning], show: aetherblade },
  kaineng: { effects: [...effectsOf("KainengOverlook"), WAVE.effect, RUSH.effect, BURST.effect], show: kaineng },
  harvestTemple: { effects: effectsOf("HarvestTemple"), show: (context: EncounterContext) => showMarks(context, "HarvestTemple") },
};
