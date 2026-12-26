/* Mythwright Gambit: Conjured Amalgamate, Twin Largos and Qadim */
import type { ActorLook, StateTrack } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, findGadgets, isNear, placeFixtures, timesWith, toFixture, type Place } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/** The boss stands next to the platform and looks to the west. */
const WEST = Math.PI;
const AMALGAMATE_PARTS: [look: ActorLook, x: number, y: number][] = [
  ["amalgamate", -2879, -12914],
  ["amalgamate-left", -2879, -13349],
  ["amalgamate-right", -2879, -12465],
];
const SCEPTER_HEALTH = 14_940;
/** All parts have the animations of the whole body. These are the ones where an arm does something. */
const BOTH_ARMS = /^(?:clap|throw|absorb|death|offngone)/;
const ONE_ARM = { "amalgamate-left": /^(?:smashleft|armlostl|armbackl)/, "amalgamate-right": /^(?:smashright|armlostr|armbackr)/ };
const IDLE = "ugmidle";

const LARGOS_PLATFORM_SIZE = 996;
const TIDAL_POOL = 53097;
/** The buff becomes a pool that grows as long as the platform can be used. */
const POOL = { delay: 5000, duration: 83_000, startRadius: 100, radius: 500 };
const AQUATIC_DETAINMENT = 51755;
const BUBBLE_RADIUS = 65;

/** At the start they form a star. */
const QADIM_PLATFORMS: Place[] = [
  [-5171, 12077, 0], [-6296, 12077, 180], [-6298, 14023, 180], [-6856, 13047, 0], [-8540, 14023, 0], [-7981, 13047, 180],
  [-9657, 12077, 180], [-8538, 12078, 0], [-8540, 10138, 0], [-7981, 11109, 180], [-6296, 10135, 180], [-6856, 11109, 0],
].map(([x, y, degrees]) => ({ point: [x, y, -4729], degrees }));

/** Only what this arm does. After it was destroyed nothing else happens until it is back. */
function statesOfArm({ times, names }: StateTrack, own: RegExp): StateTrack {
  const result: StateTrack = { times: [], names: [] };
  let isLost = false;
  names.forEach((name, index) => {
    const isOwn = own.test(name);
    if (isOwn) isLost = name.startsWith("armlost");
    else if (isLost && name !== "death") return;
    result.times.push(times[index]);
    result.names.push(isOwn || BOTH_ARMS.test(name) ? name : IDLE);
  });
  return result;
}

export const conjuredAmalgamate: EncounterModule = {
  adjust({ replay }) {
    for (const actor of replay.actors.filter((entry) => entry.kind === "gadget")) {
      const [x, y] = actor.path.points;
      const part = AMALGAMATE_PARTS.find(([, partX, partY]) => isNear([x, y], [partX, partY], 30));
      if (part && actor.maxHealth > SCEPTER_HEALTH) {
        [actor.look] = part;
        actor.role = "boss";
        actor.facing = { times: Int32Array.of(0), values: Float32Array.of(WEST) };
        const own = ONE_ARM[part[0] as keyof typeof ONE_ARM];
        if (own && actor.states) actor.states = statesOfArm(actor.states, own);
      } else if (actor.maxHealth === SCEPTER_HEALTH && actor.look !== "hidden") Object.assign(actor, { look: "scepter", role: "friend" });
    }
  },
};

export const twinLargos: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...findGadgets(events, ({ agent }) => agent.hitboxWidth === LARGOS_PLATFORM_SIZE).map((platform) => toFixture("sinking", platform)));
    const place = { x: 0, y: 0, z: 0 };
    for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
      for (const span of timesWith(player, TIDAL_POOL)) {
        replay.shapes.push(area({ ...span, size: [POOL.startRadius], color: "#35e0d0", opacity: 0.4, isGrowing: true, anchor: player.id }));
        if (!positionAt(player.path, span.end, place)) continue;
        replay.shapes.push(area({ size: [POOL.radius], startRadius: POOL.startRadius, start: span.end, end: span.start + POOL.duration, color: "#4aa4d4", opacity: 0.7, style: "water", point: [place.x, place.y, place.z] }));
      }
      for (const span of timesWith(player, AQUATIC_DETAINMENT)) replay.shapes.push(area({ ...span, size: [BUBBLE_RADIUS], color: "#9fe2ff", opacity: 0.4, style: "sphere", anchor: player.id }));
    }
  },
};

export const qadim: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "triangle", QADIM_PLATFORMS));
  },
};
