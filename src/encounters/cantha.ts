/* The strikes of End of Dragons: the hideout of the Aetherblades, Ankka, Minister Li and the Dragonvoid */
import type { Actor, Phase } from "../replay/model.ts";
import { area, findGadgets, isNear, toFixture, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** The middle of the arena, where the lamps draw a ring on the ground */
const HIDEOUT: [number, number, number] = [2764, 1624, -1801];
const RING = [735, 765];
/** Mai Trin while the echo of Scarlet fights */
const MAI_TRIN_LATER = 23826;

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

const nameOf = (dragon: string) => dragon.replace(/(^|-)[a-z]/g, (letter) => letter.toUpperCase());

/** When a gadget can be hit, from the first time on */
function timesOpen({ events, replay, actorOf }: EncounterContext, gadget: Actor): TimeSpan[] {
  for (const [target, owner] of events.attackTargets) {
    const track = actorOf(owner) === gadget ? events.histories.get(target)?.targetable.build() : undefined;
    if (!track?.values.includes(1)) continue;
    return [...track.values].flatMap((value, index) => (value === 1 ? [{ start: track.times[index], end: track.times[index + 1] ?? replay.end }] : []));
  }
  return [];
}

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

  adjust({ replay }) {
    replay.shapes.push(area({ kind: "doughnut", size: RING, start: 0, end: replay.end, color: "#ffd9b0", opacity: 0.3, point: HIDEOUT }));
  },
};

export const xunlaiJadeJunkyard: EncounterModule = {
  bosses: [OTHER_ANKKA],

  adjust({ events, replay }) {
    const gates = findGadgets(events, ({ point, history }) => history.states.names[0] === "on" && GATES.some((gate) => isNear(point, gate, 20)));
    replay.fixtures.push(...gates.map((gate) => toFixture("fence", gate, { radius: GATE_WIDTH })));
  },
};

export const kainengOverlook: EncounterModule = {
  adjust({ events, replay }) {
    const [min, max] = FENCE_WIDTHS;
    const fences = findGadgets(events, ({ agent, point, history }) => agent.hitboxWidth >= min && agent.hitboxWidth <= max && history.states.names.includes("on") && FENCE_HEIGHTS.some((height) => Math.abs(point[2] - height) < 5));
    replay.fixtures.push(...fences.map((fence) => toFixture("fence", fence, { radius: fence.agent.hitboxWidth })));
  },
};

export const harvestTemple: EncounterModule = {
  adjust(context) {
    const { replay } = context;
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
      else phases.push({ name: nameOf(LAST_DRAGON), start: spans[0].start, end: spans.at(-1)!.end });
    });
    replay.phases = phases;
  },
};
