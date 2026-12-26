/* The strikes of the newer expansions: Vloxx in the Nexus of Eternity */
import type { EffectLook } from "../replay/build/shapes.ts";
import { positionAt } from "../replay/tracks.ts";
import type { EncounterModule } from "./types.ts";

const CURTAIN = { effect: "NexusOfEternityWorldpiercerLineBarrier", length: 365, height: 95, color: "#6a48ff" };
/** The one who has to share a green circle is tied to Vloxx, half a second after it appeared. */
const TETHER = { effect: "NexusOfEternityAscensionsSacrifice2PeopleGreenSelect", delay: 500, width: 46, color: "#1f7cff" };
const SHIELD: EffectLook = { style: "sphere", color: "#3a16e0" };

export const vloxx: EncounterModule = {
  effects: [CURTAIN.effect],
  looks: {
    NexusOfEternityCosmicChargeTrailAndProbabilityDistributionAoE: { style: "cosmos", color: "#141c6c", isScaled: true },
    NexusOfEternityWorldpiercerIndicator: { style: "energy", color: "#ff1f34", opacity: 0.75 },
    NexusOfEternityBlueShield: SHIELD,
    NexusOfEternityAnnihilatingOrbPostTeleportBlueShield: SHIELD,
  },

  adjust({ events, replay, actorOf, guidOf }) {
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
