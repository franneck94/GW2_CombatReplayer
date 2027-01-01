/* The strikes of End of Dragons: the hideout of the Aetherblades, Ankka, Minister Li and the Dragonvoid */
import { INVULNERABLE_BUFFS } from "../replay/build/borders.ts";
import type { Events } from "../replay/build/events.ts";
import type { Actor, Fixture, Phase, Replay } from "../replay/model.ts";
import { facingAt, positionAt, valueAt } from "../replay/tracks.ts";
import { castsOf, npcsOf } from "./casts.ts";
import { endOfDragons } from "./end-of-dragons.ts";
import { goneAt } from "./phases/tools.ts";
import { area, findGadgets, isNear, standing, timesOpen, timesWith, toFixture, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** The middle of the arena, where the lamps draw a ring on the ground */
const HIDEOUT: [number, number, number] = [2764, 1624, -1801];
const RING = [735, 765];
const MAI_TRIN = 24033;
const INVULNERABLE = 762;
/** Mai Trin while the echo of Scarlet fights */
const MAI_TRIN_LATER = 23826;
/** At 60 and 20 % a phantom outside of the arena aims a laser through it, while three circles travel around the echo and then burst. */
const PUZZLE = { effect: "AetherbladeHideoutPuzzleNormalMode", away: 375, inner: 160, outer: 480, arena: 750 };
/** The shot of the phantom. Its area on the ground warns a moment before. */
const LASER = { skill: 65205, length: 1600, width: 300, warning: 1520, duration: 600 };

/** Where the ways between the places of Ankka are closed until she runs away */
const GATES = [[-1940, -588], [874, 3110]];
const GATE_WIDTH = 350;
/** She already waits at her next places. */
const OTHER_ANKKA = 24634;

/** The walls of light around the roofs are as wide as this. */
const FENCE_WIDTHS = [500, 900];
const FENCE_HEIGHTS = [-10821, -10479];

/** They appear one after the other. Only the last one has a gadget of its own. */
const DRAGONS = ["jormag", "primordus", "kralkatorrik", "mordremoth", "zhaitan"];
const LAST_DRAGON = "soo-won";
const MIN_DRAGON_HEALTH = 3e6;
const TEMPLE = [605, -20398];
/** The dragons rise before anybody can hit them. */
const RISE = 1800;

/** The log has an orb below the floor as soon as it moves, where nobody would see it. */
const FLOOR = -15422;
const VOID_SHELL = 65563;
/** The hearts that each orb is, one after the other. It takes on the next one with each rift that it reaches. */
const HEARTS = [["jormag", "primordus", "kralkatorrik"], ["mordremoth", "zhaitan"], ["soo-won", "soo-won"]];
/** Where the orb has to go. A second ring sets it apart from the blue areas of the lightning of Jormag. */
const RIFT = { effect: "HarvestTemplePurificationZones", radius: 280, inner: 140, color: "#a8e6ff" };

/** The first circle makes a whole turn, the others start after a third and two thirds of the time. So they end a third apart, and the first one where the laser does not reach. */
function showPuzzle({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const guid = guidOf(PUZZLE.effect);
  const [x, y] = HIDEOUT;
  const limit: [number, number, number] = [x, y, PUZZLE.arena];
  const place = { x: 0, y: 0, z: 0 };
  for (const effect of events.effects) {
    const phantom = actorOf(effect.source);
    if (effect.guid !== guid || !phantom) continue;
    positionAt(phantom.path, effect.time, place);
    const from: [number, number, number] = [place.x, place.y, place.z];
    const facing = facingAt(phantom.facing, effect.time + 100, -Math.PI / 2);
    const [east, north] = [Math.cos(facing), Math.sin(facing)];
    /* from the nearest point of the laser to the middle, and on in the same direction */
    const along = (x - from[0]) * east + (y - from[1]) * north;
    const safe = Math.atan2(y - (from[1] + along * north), x - (from[0] + along * east));
    const duration = effect.end - effect.time;
    const spin = (Math.PI * 2000) / duration;
    for (let third = 0; third < 3; third++) {
      const circle = { point: HIDEOUT, ahead: PUZZLE.away, rotation: safe, spin, start: effect.time + (duration * third) / 3, end: effect.end, limit };
      replay.shapes.push(area({ ...circle, kind: "doughnut", size: [PUZZLE.inner, PUZZLE.outer], color: "#ff8a1e", opacity: 0.22 }));
      /* only the first one is safe in the end, the laser crosses the others */
      replay.shapes.push(area({ ...circle, size: [PUZZLE.inner], color: third === 0 ? "#40ff70" : "#ffffff", opacity: third === 0 ? 0.7 : 0.15 }));
    }
    for (const { cast } of castsOf([phantom], LASER.skill)) {
      if (cast.start < effect.time || cast.start > effect.end + 1000) continue;
      const way = { kind: "rectangle" as const, size: [LASER.length, LASER.width], point: from, ahead: LASER.length / 2, rotation: facing };
      replay.shapes.push(area({ ...way, start: cast.start - LASER.warning, end: cast.start, color: "#ff5a1e", opacity: 0.5, isGrowing: true }));
      replay.shapes.push(area({ ...way, start: cast.start, end: cast.start + LASER.duration, color: "#9fe0ff", opacity: 1, style: "energy" }));
      /* the safe place stays while the laser fires */
      replay.shapes.push(area({ point: HIDEOUT, ahead: PUZZLE.away, rotation: safe, size: [PUZZLE.inner], start: effect.end, end: cast.start + LASER.duration, color: "#40ff70", opacity: 0.7 }));
      const to: [number, number, number] = [from[0] + east * LASER.length, from[1] + north * LASER.length, from[2]];
      replay.links.push({ kind: "beam", from, to, start: cast.start, end: cast.start + LASER.duration, color: "#6fc8ff", width: LASER.width });
    }
  }
  replay.links.sort((a, b) => a.start - b.start);
}

const nameOf = (dragon: string) => dragon.replace(/(^|-)[a-z]/g, (letter) => letter.toUpperCase());

/** The gadget has another shape for each of the dragons. */
function showDragons(gadget: Actor, spans: TimeSpan[], names: string[]): void {
  gadget.look = "dragon";
  gadget.role = "boss";
  gadget.states = {
    times: [0, ...spans.flatMap(({ start, end }) => [Math.max(1, start - RISE), end])],
    names: ["gone", ...spans.flatMap((_, index) => [names[Math.min(index, names.length - 1)], "gone"])],
  };
  const [x, y] = gadget.path.points;
  gadget.facing = { times: Int32Array.of(0), values: Float32Array.of(Math.atan2(TEMPLE[1] - y, TEMPLE[0] - x)) };
  gadget.presence = { times: Int32Array.of(0, ...spans.flatMap(({ start, end }) => [start, end])), values: Float32Array.of(0, ...spans.flatMap(() => [1, 0])) };
}

export const aetherbladeHideout: EncounterModule = {
  bosses: [MAI_TRIN_LATER],
  effects: [PUZZLE.effect, ...endOfDragons.aetherblade.effects],

  adjust(context) {
    const { replay } = context;
    for (const actor of npcsOf(replay, MAI_TRIN)) {
      /* she is defeated when she becomes invulnerable for the echo, and the game takes her away */
      const [defeated] = timesWith(actor, INVULNERABLE);
      if (defeated) actor.end = defeated.start;
    }
    replay.shapes.push(area({ kind: "doughnut", size: RING, start: 0, end: replay.end, color: "#ffd9b0", opacity: 0.3, point: HIDEOUT }));
    showPuzzle(context);
    endOfDragons.aetherblade.show(context);
  },
};

export const xunlaiJadeJunkyard: EncounterModule = {
  bosses: [OTHER_ANKKA],

  adjust({ events, replay }) {
    const gates = findGadgets(events, ({ point, history }) => history.states.names[0] === "on" && GATES.some((gate) => isNear(point, gate, 20)));
    replay.fixtures.push(...gates.map((gate) => toFixture("fence", gate, { radius: GATE_WIDTH })));
  },
};

/**
 * Between the roofs is no bridge: a floating disc of jade carries each player along a line. The log has a gadget for each ride, which
 * moves along the line above the feet of the player.
 */
const RIDE = { hitbox: 50, health: 14_940, length: 300, above: 101, linger: 300, pause: 1500 };
const DISC = { radius: 42, waiting: 75 };
/** Beside the edge of the lower roof, where the line to the upper one starts, a larger disc waits. That it does is a guess. */
const STATIONS: [number, number, number][] = [[-22139, -15124, -10476]];

function floatingDiscs(events: Events): Fixture[] {
  const rides = findGadgets(events, ({ agent, history: { pathPoints: path, maxHealth } }) => agent.hitboxWidth === RIDE.hitbox && maxHealth === RIDE.health && !isNear(path.slice(-3), path, RIDE.length));
  const moving = rides.map((ride) => {
    const path = ride.history.buildPath();
    for (let index = 2; index < path.points.length; index += 3) path.points[index] -= RIDE.above;
    /* the same gadget can carry somebody again later */
    const starts = [...path.times].filter((time, index) => index === 0 || time - path.times[index - 1] > RIDE.pause);
    const times = starts.flatMap((start, index) => [start, path.times.findLast((time) => time < (starts[index + 1] ?? Infinity))! + RIDE.linger]);
    return { ...toFixture("disc", ride, { radius: DISC.radius }), path, states: { times, names: times.map((_, index) => (index % 2 ? "off" : "on")) } };
  });
  return [...moving, ...STATIONS.map((point): Fixture => ({ kind: "disc", ...standing(point), radius: DISC.waiting, states: { times: [-1e9], names: ["on"] } }))];
}

const MINISTER_LI = [24485, 24266];
/** Who fights while he is away: first Enforcer, Mindblade and Ritualist, then Mech Rider and Sniper, each in the normal and in the challenge mode */
const SPLITS = [[24261, 25236, 24254, 25280, 23618, 25242], [24660, 25271, 23612, 25259]];
/** In percent. The last health in the log can be a bit above zero. */
const DEFEATED_HEALTH = 2;
/** The log writes the health a few times in a second, so the last one can come a bit after somebody is gone. */
const HEALTH_DELAY = 500;

/** The log does not say that they die: without health they become invulnerable and stay where they are. They are gone at the latest when Minister Li is back. */
function removeDefeated(replay: Replay): void {
  const away = npcsOf(replay, ...MINISTER_LI).flatMap((minister) => timesWith(minister, INVULNERABLE)).sort((a, b) => a.start - b.start);
  SPLITS.forEach((species, index) => {
    const back = away[index]?.end ?? Infinity;
    for (const actor of npcsOf(replay, ...species)) {
      const { health } = actor;
      const empty = [...health.times].filter((_, change) => health.values[change] === 0);
      const invulnerable = [...INVULNERABLE_BUFFS].flatMap((buff) => timesWith(actor, buff)).map(({ start }) => start);
      const defeated = [...empty, ...invulnerable.filter((time) => valueAt(health, time, 100) < DEFEATED_HEALTH)];
      actor.end = Math.min(actor.end, ...defeated, back > actor.start ? back : Infinity);
      /* the last one of a split falls at the moment when he is back */
      if (valueAt(health, actor.end + HEALTH_DELAY, 100) < DEFEATED_HEALTH) {
        (replay.highlights ??= []).push({ name: `${actor.name} killed`, start: actor.end, end: actor.end, color: "#ff9a3c" });
      }
    }
  });
  replay.highlights?.sort((a, b) => a.start - b.start);
}

/** endOfDragons.kaineng draws it together with the beam. */
const JADE_CANNON_WARNING = "C047F635A01A4441945CD0EB85AD3D2C";

export const kainengOverlook: EncounterModule = {
  effects: [...endOfDragons.kaineng.effects, JADE_CANNON_WARNING],

  adjust(context) {
    const { events, replay } = context;
    const [min, max] = FENCE_WIDTHS;
    const fences = findGadgets(events, ({ agent, point, history }) => agent.hitboxWidth >= min && agent.hitboxWidth <= max && history.states.names.includes("on") && FENCE_HEIGHTS.some((height) => Math.abs(point[2] - height) < 5));
    replay.fixtures.push(...fences.map((fence) => toFixture("fence", fence, { radius: fence.agent.hitboxWidth })), ...floatingDiscs(events));
    removeDefeated(replay);
    endOfDragons.kaineng.show(context);
  },
};

export const harvestTemple: EncounterModule = {
  effects: [RIFT.effect, ...endOfDragons.harvestTemple.effects],

  adjust(context) {
    const { replay } = context;
    showOrbs(context);
    /* the name depends on the language, but all of them have the same one */
    const dragons = replay.bosses.map((id) => replay.actors[id]).filter((actor) => actor.kind === "gadget" && actor.maxHealth > MIN_DRAGON_HEALTH);
    const seen = dragons.map((gadget) => ({ gadget, spans: timesOpen(context, gadget) })).filter(({ spans }) => spans.length > 0);
    if (seen.length === 0) return;
    seen.sort((a, b) => a.spans[0].start - b.spans[0].start);
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.name === seen[0].gadget.name) actor.look = "hidden";
    const phases: Phase[] = [];
    seen.forEach(({ gadget, spans }, index) => {
      showDragons(gadget, spans, index === 0 ? DRAGONS : [LAST_DRAGON]);
      if (index === 0) phases.push(...spans.map((span, dragon) => ({ name: nameOf(DRAGONS[dragon] ?? LAST_DRAGON), ...span })));
      else phases.push(...spans.map((span, part) => ({ name: spans.length > 1 ? `${nameOf(LAST_DRAGON)} ${part + 1}` : nameOf(LAST_DRAGON), ...span })));
    });
    replay.phases = [...phases, ...purifications(context), ...voidChampions(context)].sort((a, b) => a.start - b.start);
    /* after the phases, as some areas go with their dragon */
    endOfDragons.harvestTemple.show(context);
  },
};

/** The orbs that the group pushes between the dragons, and the one inside of the fight against Soo-Won */
const [PUSHED_ORB, LAST_ORB] = [24375, 23956];
/** The ones that stand around at the start can never be hit, and are gone at once */
const MIN_ORB = 5000;

function orbsOf(replay: Replay): Actor[] {
  const orbs = npcsOf(replay, PUSHED_ORB, LAST_ORB).filter(({ speciesId, targetable, start, end }) => end - start > MIN_ORB && (speciesId === LAST_ORB || (targetable.values[0] === 0 && targetable.values.includes(1))));
  return orbs.sort((a, b) => a.start - b.start);
}

function purifications({ replay }: EncounterContext): Phase[] {
  return orbsOf(replay).map((orb, index) => ({ name: `Purification ${index + 1}`, start: Math.max(0, orb.start), end: Math.min(goneAt(orb), replay.end) }));
}

/** The orbs float above the floor, and the pushed ones show by their color which heart they are. The rift that they have to reach is blue. */
function showOrbs({ events, replay, guidOf }: EncounterContext): void {
  const orbs = orbsOf(replay);
  for (const { path } of orbs) for (let index = 2; index < path.points.length; index += 3) path.points[index] = FLOOR;
  const pushed = orbs.filter((orb) => orb.speciesId === PUSHED_ORB);
  const shellOf = (orb: Actor) => orb.buffs.find((track) => track.buff === VOID_SHELL);
  pushed.forEach((orb, index) => {
    orb.look = "void-heart";
    const shell = shellOf(orb);
    const hearts = HEARTS[index];
    if (!shell || !hearts) return;
    const most = Math.max(...shell.stacks);
    /* without a shell it shines in all colors, and its defiance bar can be broken */
    orb.states = { times: [0, ...shell.times], names: [hearts[0], ...Array.from(shell.stacks, (left) => hearts[most - left] ?? "prismatic")] };
  });

  const rift = guidOf(RIFT.effect);
  for (const { guid, time, end, point } of events.effects) {
    if (guid !== rift) continue;
    const orb = pushed.find((entry) => entry.start <= time && time <= entry.end);
    const shell = orb && shellOf(orb);
    if (!orb || !shell) continue;
    /* one more appears where it began when the last shell is gone, which is none to go to */
    if (shell.stacks[shell.times.findLastIndex((change) => change <= time + 100)] === 0) continue;
    const span = { point, start: time, end: end > time ? end : (shell.times.find((change) => change > time) ?? orb.end), size: [RIFT.radius], color: RIFT.color };
    replay.shapes.push(area({ ...span, opacity: 0.35 }), area({ ...span, opacity: 0.95, isOutline: true }), area({ ...span, size: [RIFT.inner], opacity: 0.95, isOutline: true }));
  }
}

/** The enemies of their own that come with some of these, or with a dragon */
const CHAMPIONS: [name: string, species: number][] = [["Void Time Caster", 25025], ["Void Saltspray Dragon", 23846], ["Giants", 24450], ["Void Goliath", 24761], ["Void Obliterator", 23995]];

function voidChampions({ replay }: EncounterContext): Phase[] {
  return CHAMPIONS.flatMap(([name, species]) => {
    const actors = npcsOf(replay, species);
    if (actors.length === 0) return [];
    const start = Math.min(...actors.map((actor) => actor.start));
    return [{ name, start, end: Math.min(Math.max(...actors.map(goneAt)), replay.end), isExtra: true }];
  });
}
