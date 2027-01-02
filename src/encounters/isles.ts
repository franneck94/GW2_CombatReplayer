/* The strikes of the newer expansions: Vloxx in the Nexus of Eternity */
import type { EffectLook } from "../replay/build/shapes.ts";
import type { Actor, OrbLook } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const CURTAIN = { effect: "NexusOfEternityWorldpiercerLineBarrier", length: 365, height: 95, color: "#6a48ff" };
/** A green circle for three. Other attacks have the same explosion, so it only failed if that comes at its end and harms the chosen player. */
const SACRIFICE = { effect: "NexusOfEternityAscensionsSacrifice2PeopleGreenSelect", explosion: "NexusOfEternityEternalReflectionAscensionsSacrificeExplosionAoE", skill: 81076, ascension: 80368, radius: 150, duration: 5000, tolerance: 50 };
/** The one who has to share it is tied to Vloxx, half a second after it appeared. */
const TETHER = { delay: 500, width: 46, color: "#1f7cff" };
const SHIELD: EffectLook = { style: "sphere", color: "#3a16e0" };
/*
 * Judgment of Eternity has a green circle for three as well. Its effect is the one of Greer's Eruption of Rot, and is only known by that name.
 * The circle is drawn from the data, so the effect is not listed as shown here.
 */
const JUDGMENT = { effect: "GreerEruptionofRotGreen3", duration: 8000 };

/*
 * Annihilating Orb: a line shows where he will go, an orb flies along it, and he ports to where it arrives. The line has the effect of another
 * fight, and the length that is known for it goes beyond that place. The look of the orb is a guess.
 */
const ORB = { skill: 80323, line: "WhisperingShadowFrozenTeethArrows", delay: 2000 };
const ORB_LOOK: OrbLook = { style: "ball", color: "#5a2cff", radius: 60 };

function showPortOrbs({ events, replay, guidOf }: EncounterContext): void {
  for (const missile of replay.missiles) if (missile.skill === ORB.skill) missile.look = ORB_LOOK;
  const lines = events.effects.filter(({ guid }) => guid === guidOf(ORB.line));
  for (const { skill, start, end, from, to, speed } of events.missiles) {
    if (skill !== ORB.skill || speed <= 0) continue;
    const line = lines.find(({ time }) => start >= time && start - time < ORB.delay);
    const shape = line && replay.shapes.find((candidate) => candidate.kind === "rectangle" && candidate.start === line.time);
    if (!shape) continue;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    shape.size = [length, shape.size[1]];
    shape.point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, shape.point[2]];
    shape.end = Math.min(end, start + (length / speed) * 1000);
  }
}

function markGreen(player: Actor, start: number, end: number): void {
  /* before the others, as only the first one is shown */
  player.marks = [{ start, end, color: "#5dff7c", symbol: "greenThree" }, ...(player.marks ?? [])];
}

function showSacrifices({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const [green, explosion] = [guidOf(SACRIFICE.effect), guidOf(SACRIFICE.explosion)];
  for (const { guid, time, end: last, source, anchor } of events.effects) {
    const [boss, player] = [actorOf(source), actorOf(anchor)];
    if (guid !== green || !boss || !player) continue;
    const end = last > time ? Math.min(last, time + SACRIFICE.duration) : time + SACRIFICE.duration;
    replay.shapes.push(area({ size: [SACRIFICE.radius], start: time, end, color: "#008000", opacity: 0.2, anchor: player.id }));
    markGreen(player, time, end);
    replay.links.push({ kind: "braid", from: boss.id, to: player.id, start: time + TETHER.delay, end, color: TETHER.color, width: TETHER.width });

    const isAtEnd = (moment: number) => Math.abs(moment - end) < SACRIFICE.tolerance;
    const ascension = player.buffs.find(({ buff }) => buff === SACRIFICE.ascension);
    const losesAscension = ascension?.times.some((moment, index) => isAtEnd(moment) && ascension.stacks[index] < (ascension.stacks[index - 1] ?? 0));
    const isHarmed = losesAscension || events.hits.some((hit) => hit.skill === SACRIFICE.skill && hit.target === anchor && hit.amount > 0 && isAtEnd(hit.time));
    const failure = isHarmed && events.effects.find((effect) => effect.guid === explosion && effect.source === source && isAtEnd(effect.time));
    if (failure) replay.shapes.push(area({ size: [SACRIFICE.radius], start: failure.time, end: Math.max(failure.end, failure.time + 1), color: "#454b1b", opacity: 0.4, point: failure.point }));
  }
}

export const vloxx: EncounterModule = {
  effects: [CURTAIN.effect, SACRIFICE.effect],
  looks: {
    NexusOfEternityCosmicChargeTrailAndProbabilityDistributionAoE: { style: "cosmos", color: "#141c6c" },
    NexusOfEternityWorldpiercerIndicator: { style: "energy", color: "#ff1f34", opacity: 0.75 },
    NexusOfEternityBlueShield: SHIELD,
    NexusOfEternityAnnihilatingOrbPostTeleportBlueShield: SHIELD,
    /* the spreads fill up until they are put down, and the circles that they leave until they go off */
    DecimaChorusOfThunderAoE: { isGrowing: true },
    AoEIndicatorFilling280: { isGrowing: true },
  },

  adjust(context) {
    const { events, replay, actorOf, guidOf } = context;
    showPortOrbs(context);
    showSacrifices(context);
    const [curtain, judgment] = [guidOf(CURTAIN.effect), guidOf(JUDGMENT.effect)];
    const place = { x: 0, y: 0, z: 0 };
    for (const { guid, time, end, point: [x, y], rotation, source, anchor } of events.effects) {
      const chosen = guid === judgment ? actorOf(anchor) : undefined;
      if (chosen) markGreen(chosen, time, end > time ? end : time + JUDGMENT.duration);
      const boss = actorOf(source);
      if (guid === curtain && boss) {
        /* the effect is a bit below the ground */
        positionAt(boss.path, time, place);
        const { z } = place;
        const [reachX, reachY] = [(Math.cos(rotation) * CURTAIN.length) / 2, (Math.sin(rotation) * CURTAIN.length) / 2];
        replay.links.push({ kind: "curtain", from: [x - reachX, y - reachY, z], to: [x + reachX, y + reachY, z], start: time, end, color: CURTAIN.color, width: CURTAIN.height });
      }
    }
    replay.links.sort((a, b) => a.start - b.start);
  },
};
