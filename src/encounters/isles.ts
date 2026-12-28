/* The strikes of the newer expansions: Vloxx in the Nexus of Eternity */
import type { EffectLook } from "../replay/build/shapes.ts";
import type { OrbLook } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const CURTAIN = { effect: "NexusOfEternityWorldpiercerLineBarrier", length: 365, height: 95, color: "#6a48ff" };
/** The one who has to share a green circle is tied to Vloxx, half a second after it appeared. */
const TETHER = { effect: "NexusOfEternityAscensionsSacrifice2PeopleGreenSelect", delay: 500, width: 46, color: "#1f7cff" };
const SHIELD: EffectLook = { style: "sphere", color: "#3a16e0" };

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

export const vloxx: EncounterModule = {
  effects: [CURTAIN.effect],
  looks: {
    NexusOfEternityCosmicChargeTrailAndProbabilityDistributionAoE: { style: "cosmos", color: "#141c6c", isScaled: true },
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
    const [curtain, tether] = [guidOf(CURTAIN.effect), guidOf(TETHER.effect)];
    const place = { x: 0, y: 0, z: 0 };
    for (const { guid, time, end, point: [x, y], rotation, source, anchor } of events.effects) {
      const [boss, player] = [actorOf(source), actorOf(anchor)];
      if (guid === curtain && boss) {
        /* the effect is a bit below the ground */
        positionAt(boss.path, time, place);
        const { z } = place;
        const [reachX, reachY] = [(Math.cos(rotation) * CURTAIN.length) / 2, (Math.sin(rotation) * CURTAIN.length) / 2];
        replay.links.push({ kind: "curtain", from: [x - reachX, y - reachY, z], to: [x + reachX, y + reachY, z], start: time, end, color: CURTAIN.color, width: CURTAIN.height });
      }
      if (guid === tether && boss && player) replay.links.push({ kind: "braid", from: boss.id, to: player.id, start: time + TETHER.delay, end, color: TETHER.color, width: TETHER.width });
    }
    replay.links.sort((a, b) => a.start - b.start);
  },
};
