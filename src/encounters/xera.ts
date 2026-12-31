/* Xera: towers above the clouds that she holds with her ribbons and breaks, ley lines between them, and giant shapes of her around them */
import type { Agent } from "../replay/build/agents.ts";
import type { Events } from "../replay/build/events.ts";
import type { Actor, Fixture } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, barTimes, findGadgets, isNear, standing, timesIn, toFixture, type Gadget, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** Her clone on the first platform. The fight starts when it is defeated. */
const EARLY_XERA = 16289;
const FIGHTING = [16246, 16286];

const FLOOR = -20170;
const OUTER_FLOOR = -20187;
const TOWER_RADIUS = 700;
/** The main tower, where she fights */
const CENTER: [number, number, number] = [-3025, -3159, FLOOR];

/**
 * The towers around it, and how far their pieces rise in inches while the squad glides: the middle, then eight pieces of the inner
 * and eight of the outer ring, counterclockwise from the east. Taken from where players stood in several logs.
 */
const TOWERS: { point: [number, number, number]; heights: number[] }[] = [
  { point: [-3829, -5284, OUTER_FLOOR], heights: [] },
  { point: [-5290, -3340, OUTER_FLOOR], heights: [205, 197, 70, 70, 0, 0, 0, 197, 150, 0, 70, 70, 0, 0, 0, 138, 95] },
  { point: [-4311, -1355, OUTER_FLOOR], heights: [0, 0, 0, 0, 0, 0, 114, 0, 0, 0, 0, 0, 0, 0, 70, 0, 0] },
  { point: [-1970, -1230, OUTER_FLOOR], heights: [32, 24, 0, 0, 197, 0, 197, 32, 0, 0, 0, 0, 197, 0, 197, 0, 0] },
  { point: [-633, -3085, OUTER_FLOOR], heights: [268, 126, 390, 95, 157, 319, 390, 70, 126, 0, 0, 95, 154, 0, 70, 70, 0] },
  { point: [-1683, -5059, OUTER_FLOOR], heights: [268, 70, 70, 70, 95, 390, 0, 0, 0, 70, 146, 0, 70, 47, 0, 0, 0] },
];

const MAIN_RADIUS = 1110;
/**
 * The ley lines: where their gadget is, and the towers at both ends. Six go around, clockwise from the south west, and the last
 * one goes to the main tower, which is -1.
 */
const LEY_LINES: { gadget: [number, number]; ends: [number, number] }[] = [
  { gadget: [-4788, -4015], ends: [0, 1] },
  { gadget: [-4665, -2069], ends: [1, 2] },
  { gadget: [-3540, -1268], ends: [2, 3] },
  { gadget: [-1481, -1830], ends: [3, 4] },
  { gadget: [-962, -3745], ends: [4, 5] },
  { gadget: [-2383, -5181], ends: [5, 0] },
  { gadget: [-3581, -4669], ends: [0, -1] },
];
/** Where the players glide, at the edges of the towers */
const LEY_HEIGHT = -20250;

const WELL_RADIUS = 1150;
const WELL_DURATION = 7500;
const PHANTOM_HEIGHT = -19075;
const GIANT_HEIGHT = -18812;

const SUMMON_FRAGMENTS = 34887;
const TEMPORAL_SHRED = 35128;

const BUTTONS: [number, number][] = [[-5785, -3160], [-5223, -3898], [-4882, -3048], [-1285, -4770], [-1626, -5620], [-2188, -4883]];
const BUTTON_RADIUS = 100;
const RIFT_RADIUS = 75;
/** Those that belong to the same tower as a shard */
const SAME_TOWER = 1000;
const SHIELD_RADIUS = 230;

const isGiant = ({ history: { states, pathPoints }, point }: Gadget) => pathPoints.length > 0 && states.names.some((name) => name.startsWith("cast")) && [PHANTOM_HEIGHT, GIANT_HEIGHT].some((height) => Math.abs(point[2] - height) < 20);

/** The storm in the middle blows while the squad glides from tower to tower. */
function findStorm(events: Events): Gadget | undefined {
  return findGadgets(events, ({ point, history }) => isNear(point, CENTER, 60) && history.states.names.includes("windstorm"))[0];
}

/** Without the states, as in older logs, nobody knows when, so there are none. */
function addTowers({ events, replay }: EncounterContext, storm: Gadget | undefined): void {
  for (const holder of findGadgets(events, ({ history }) => history.states.names.includes("warmupc"))) {
    const tower = TOWERS.find(({ point }) => isNear(point, holder.point, 60));
    if (tower) replay.fixtures.push(toFixture("ribbons", holder, { ...standing(tower.point), radius: TOWER_RADIUS }));
  }
  if (!storm) return;
  for (const { point, heights } of TOWERS) {
    if (heights.length > 0) replay.fixtures.push({ kind: "chunks", ...standing(point), states: storm.history.states, radius: TOWER_RADIUS, heights } satisfies Fixture);
  }
}

/**
 * A line is there while its gadget is on. It flows away from the end where more players are when it appears, as in the opening
 * one half of the squad goes around the other way.
 */
function addLeyLines({ events, replay }: EncounterContext): void {
  const players = replay.actors.filter((actor) => actor.kind === "player");
  const position = { x: 0, y: 0, z: 0 };
  for (const { gadget, ends } of LEY_LINES) {
    const [found] = findGadgets(events, ({ point, history }) => history.states.names.includes("on") && isNear(point, gadget, 40));
    if (!found) continue;
    const towers = ends.map((index) => (index < 0 ? { point: CENTER, radius: MAIN_RADIUS } : { point: TOWERS[index].point, radius: TOWER_RADIUS }));
    /* from the edge of one to the edge of the other */
    const [from, to] = towers.map(({ point: [x, y], radius }, index): [number, number, number] => {
      const [otherX, otherY] = towers[1 - index].point;
      const share = radius / Math.hypot(otherX - x, otherY - y);
      return [x + (otherX - x) * share, y + (otherY - y) * share, LEY_HEIGHT];
    });
    const { times, names } = found.history.states;
    const states = names.map((name, index) => {
      if (name !== "on") return "off";
      const [first, second] = towers.map(({ point, radius }) => players.filter(({ path }) => positionAt(path, times[index], position) && isNear([position.x, position.y], point, radius)).length);
      return second > first ? "back" : "on";
    });
    replay.fixtures.push({ kind: "leyline", ...standing(from), to, states: { times, names: states } });
  }
}

/** Each of them appears when it attacks for the first time. */
function showGiants({ events, replay, actorOf }: EncounterContext): void {
  const phantoms = findGadgets(events, (gadget) => isGiant(gadget) && Math.abs(gadget.point[2] - PHANTOM_HEIGHT) < 20);
  for (const gadget of findGadgets(events, isGiant)) {
    const actor = actorOf(gadget.agent);
    const { times, names } = gadget.history.states;
    const first = times[names.findIndex((name) => name.startsWith("cast"))];
    const gone = names.indexOf("invis");
    if (!actor) continue;
    const isPhantom = phantoms.some(({ agent }) => agent === gadget.agent);
    Object.assign(actor, { name: isPhantom ? "Phantom of Xera" : "Xera", look: isPhantom ? "phantom-xera" : "giant-xera", side: "enemy", role: "add", start: first, end: gone >= 0 ? times[gone] : replay.end } satisfies Partial<Actor>);
    actor.presence = { times: Int32Array.of(first), values: Float32Array.of(1) };
  }
  /* one of them reaches over the half of the tower on its side, while the others only wave */
  for (const { point: [x, y], history: { states } } of phantoms) {
    states.names.forEach((name, index) => {
      if (name !== "castshort") return;
      const start = states.times[index];
      replay.shapes.push(area({ kind: "pie", size: [WELL_RADIUS, 180], start, end: start + WELL_DURATION, color: "#a43cff", opacity: 0.55, isGrowing: true, point: CENTER, rotation: Math.atan2(y - CENTER[1], x - CENTER[0]) }));
    });
  }
}

/** Rifts that have to be closed, and three plates on which somebody has to stand. Until then a shield covers the shard of the tower. */
function addOpening({ events, replay }: EncounterContext): void {
  const spansOf = (gadgets: Gadget[]) => gadgets.flatMap(({ point, history }) => timesIn(history.states, (name) => name === "on", replay.end).map((span) => ({ ...span, point })));
  const rifts = spansOf(findGadgets(events, ({ agent }) => agent.name === "Unstable Ley Rift"));
  for (const { start, end, point } of rifts) replay.shapes.push(area({ size: [RIFT_RADIUS], start, end, color: "#c054ff", opacity: 1, style: "rift", point }));

  const plates = findGadgets(events, ({ point, history }) => history.states.names.includes("on") && BUTTONS.some((button) => isNear(button, point, 20)));
  for (const plate of plates) {
    const { point, history: { states } } = plate;
    replay.fixtures.push(toFixture("button", plate, { radius: BUTTON_RADIUS }));
    for (const span of timesIn(states, (name) => name === "on", replay.end)) replay.shapes.push(area({ ...span, size: [BUTTON_RADIUS], color: "#d08cff", opacity: 0.9, point, isOnlyOnMap: true }));
  }
  const pressed = spansOf(plates);
  for (const shard of replay.actors.filter((actor) => actor.kind === "gadget" && actor.name === "Bloodstone Shard")) {
    const [x, y, z] = shard.path.points;
    const own = (span: TimeSpan & { point: number[] }) => isNear(span.point, [x, y], SAME_TOWER) && span.end > shard.start && span.start < shard.end;
    const opened = Math.max(0, ...rifts.filter(own).map(({ end }) => end), ...pressed.filter(own).map(({ start }) => start));
    if (opened > shard.start) replay.shapes.push(area({ size: [SHIELD_RADIUS], start: shard.start, end: Math.min(opened, shard.end), color: "#ff5ad0", opacity: 0.3, style: "dome", point: [x, y, z] }));
    /* it breaks before the log forgets it */
    const broken = shard.states?.names.indexOf("destroy") ?? -1;
    if (shard.states && broken >= 0) shard.end = Math.min(shard.end, shard.states.times[broken] + 400);
  }
}

function addAttacks({ replay }: EncounterContext): void {
  for (const boss of replay.actors.filter((actor) => FIGHTING.includes(actor.speciesId))) {
    for (const { start, end } of boss.casts.filter((cast) => cast.skill === SUMMON_FRAGMENTS)) replay.shapes.push(area({ size: [180], start, end, color: "#8fd4ff", opacity: 0.4, isGrowing: true, anchor: boss.id }));
  }
  for (const missile of replay.missiles) if (missile.skill === TEMPORAL_SHRED) missile.look = { style: "ball", color: "#ff1c2c", radius: 25 };
  /* each of them only waits until the squad gets there */
  for (const stone of replay.actors.filter((actor) => actor.kind === "gadget" && actor.name === "Charged Bloodstone")) {
    const [span] = stone.states ? timesIn(stone.states, (name) => name === "on", replay.end) : [];
    if (span) Object.assign(stone, span);
  }
}

export const xera: EncounterModule = {
  bosses: [EARLY_XERA],

  isRelevant(agent: Agent, events: Events) {
    const history = events.histories.get(agent);
    return agent.kind === "gadget" && history !== undefined && isGiant({ agent, history, point: [history.pathPoints[0], history.pathPoints[1], history.pathPoints[2]] });
  },

  adjust(context) {
    addTowers(context, findStorm(context.events));
    addLeyLines(context);
    showGiants(context);
    addOpening(context);
    addAttacks(context);
    const { replay } = context;
    replay.highlights = replay.actors.filter((actor) => FIGHTING.includes(actor.speciesId)).flatMap((actor) => barTimes(actor, replay.end));
  },
};
