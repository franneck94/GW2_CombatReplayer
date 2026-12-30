/* Hall of Chains: the River of Souls, where the players lead Desmina up to the hall of Dhuum */
import { HitKind, type Actor, type GroundShape } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const DESMINA = 19828;
/** The bosses at the three statues of Grenth: arcdps also takes Desmina for the boss of a log when they are fought. */
const STATUE_BOSSES = [19691, 19536, 19651, 19844];
const BOMBERS = [19399, 19656];
const WALL = 19829;
const ENERVATOR = 19863;

/** Desmina protects everybody in a sphere around her. */
const ASYLUM = { buff: 47122, radius: 300 };
/** A bomber cannot be attacked or seen as long as it has this buff. */
const DETERMINED = 762;
const BOMB_SHELL = { skill: 48272, radius: 480, duration: 3500, flash: 600 };
/** A wall has it as soon as it burns. */
const BURNING = 48132;
const WALL_FIRE = "D6E19B1E";
/** In the direction in which it looks, and across it */
const WALL_SIZE = [160, 390];
/** The Enervator hurts Desmina again and again. */
const TETHER = { skill: 48730, interval: 600 };
/** Things that nobody sees */
const HELPERS = ["Spatial Rift", "River of Souls"];

function bombsOf(bomber: Actor): GroundShape[] {
  const place = { x: 0, y: 0, z: 0 };
  return bomber.casts.filter(({ skill }) => skill === BOMB_SHELL.skill).flatMap(({ start, end }) => {
    if (!positionAt(bomber.path, start + 300, place)) return [];
    const [hit, size, point] = [start + BOMB_SHELL.duration, [BOMB_SHELL.radius], [place.x, place.y, place.z] as [number, number, number]];
    /* the players can stun it or kill it before */
    const isDone = end > hit - 500;
    const warning = area({ size, point, start, end: isDone ? hit : end, color: "#ff8a2a", isGrowing: true, opacity: 0.35 });
    return isDone ? [warning, area({ size, point, start: hit, end: hit + BOMB_SHELL.flash, color: "#ff7a1a", opacity: 0.9, style: "fire" })] : [warning];
  });
}

/** The Broken King: players have to stand in the green circles of Hailstorm, and Numbing Breach is ice. */
export const brokenKingStatue: EncounterModule = {
  looks: {
    BrokenKingHailstormGreen: { color: "#22d34a" },
    BrokenKingNumbingBreachIndicator: { color: "#2f8fd8" },
    BrokenKingNumbingBreachDamage: { color: "#2f8fd8", opacity: 0.45 },
  },
};

export const riverOfSouls: EncounterModule = {
  bossOf: ({ hits }) => hits.find(({ target, isFoe }) => isFoe && target?.kind === "npc" && STATUE_BOSSES.includes(target.speciesId))?.target?.speciesId,
  adjust({ events, replay, actorOf }) {
    const { actors, shapes, links, hits } = replay;
    const desmina = actors.find(({ speciesId, buffs }) => speciesId === DESMINA && buffs.some(({ buff }) => buff === ASYLUM.buff)) ?? actors.find(({ speciesId }) => speciesId === DESMINA);
    const fires = events.effects.filter(({ guid }) => guid.startsWith(WALL_FIRE));

    for (const actor of actors) {
      if (actor.kind === "gadget" && HELPERS.includes(actor.name)) actor.look = "hidden";
      if (actor.speciesId === DESMINA) {
        Object.assign(actor, { side: "friendly", role: "friend" });
        for (const span of timesWith(actor, ASYLUM.buff)) shapes.push(area({ ...span, size: [ASYLUM.radius], anchor: actor.id, color: "#8a6426", opacity: 0.02, style: "dome" }));
      }
      if (BOMBERS.includes(actor.speciesId)) {
        const waiting = actor.buffs.find(({ buff }) => buff === DETERMINED);
        const appears = waiting?.times.find((_, index) => waiting.stacks[index] === 0);
        if (appears !== undefined) actor.start = Math.max(actor.start, appears);
        /* it was never there */
        else if (waiting) actor.look = "hidden";
        shapes.push(...bombsOf(actor));
      }
      if (actor.speciesId === WALL) {
        const begins = actor.buffs.find(({ buff }) => buff === BURNING)?.times[0] ?? fires.find(({ anchor, source }) => [anchor, source].some((agent) => actorOf(agent) === actor))?.time;
        if (begins === undefined) {
          actor.look = "hidden";
          continue;
        }
        actor.start = Math.max(actor.start, begins);
        shapes.push(area({ kind: "rectangle", size: WALL_SIZE, anchor: actor.id, rotation: "facing", start: actor.start, end: actor.end, color: "#ff6a1a", opacity: 0.35 }));
      }
    }

    if (!desmina) return;
    const tether = (from: Actor, start: number) => links.push({ kind: "beam", from: from.id, to: desmina.id, start, end: start + TETHER.interval, color: "#c8f03a", width: 26 });
    for (const actor of actors) if (actor.speciesId === ENERVATOR) for (const { skill, start } of actor.casts) if (skill === TETHER.skill) tether(actor, start);
    hits.times.forEach((time, index) => {
      if (hits.skills[index] === TETHER.skill && hits.targets[index] === desmina.id && hits.kinds[index] !== HitKind.Miss && hits.sources[index] >= 0) tether(actors[hits.sources[index]], time);
    });
    links.sort((a, b) => a.start - b.start);
  },
};
