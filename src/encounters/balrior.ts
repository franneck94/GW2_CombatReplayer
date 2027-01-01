/* Decima, a titan with lightning */
import type { Actor, StateTrack } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { addAttacks, breakOpen, DECIMA_EFFECTS } from "./decima-attacks.ts";
import { area, barTimes, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/* Each with the buffs of the normal and of the challenge mode */
/** What shows the charge of a conduit */
const CONDUIT = { health: 15_276, width: 50 };
const CHARGES = [{ buffs: [74846, 75963], radius: 100 }, { buffs: [75128, 75433], radius: 200 }, { buffs: [75017, 75654], radius: 400 }];
const PRESENCE = { buffs: [74982, 75588], radius: 700 };
/** They follow a player first, and then they are shot. */
const BEAMS = [{ loading: [75198, 75960, 75956], shot: [74922, 75726], color: "#ff8a0a", width: 80 }, { loading: [75090, 75986, 75451], shot: [74726, 75619], color: "#ff2030", width: 160 },
  /* the green one of the last phase, to a conduit */
  { loading: [75092, 75624], shot: [75296, 75759], color: "#3ee05a", width: 80 }];
/** Who gets one of several arrows in a row sees its number, from the first to the fifth. */
const ARROW_ORDER = [[75023, "one"], [75151, "two"], [74789, "three"], [74712, "four"], [75034, "five"]] as const;
/** The arrow on the ground that shows where one goes: it ends inside of the arena, after a picture of the game. The head is wider than the beam. */
const ARROW = { length: 2600, head: 2.5 };
/** Balls that players have to take, for one, two or three of them */
const GREENS = [{ species: [26798, 26884], radius: 90 }, { species: [26783, 26813], radius: 185 }, { species: [26727, 26871], radius: 285 }];
/** Eight parts of a ring that break open together */
const EARTHREND = { effect: "DecimaEarthrendDoughnutSlice", radius: [1200, 3000] };
/** Chorus of Thunder spreads the squad. The data does not say that its circles go with those whom they are on. */
const CHORUS = { effect: "DecimaChorusOfThunderAoE", radius: 285 };
/** The ball above Decima, 800 inches over the ground */
const CHARGE_BALL = { guid: "F8BEBAA1D2B67548856914173DC52441", radius: 190 };

export const decima: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && agent.hitboxWidth === CONDUIT.width && events.histories.get(agent)?.maxHealth === CONDUIT.health,

  effects: [EARTHREND.effect, CHORUS.effect, ...DECIMA_EFFECTS],
  links: [
    { buffs: [74761, 75763], kind: "warning", color: "#ff3848", width: 60 },
    { buffs: [74962, 75479], kind: "lightning", color: "#7428ff", width: 72 },
  ],

  adjust(context) {
    const { events, replay, actorOf, guidOf } = context;
    addAttacks(context);
    const spansOf = (actor: Actor, buffs: number[]) => buffs.flatMap((buff) => timesWith(actor, buff));
    for (const actor of replay.actors) {
      if (actor.kind === "gadget" && actor.maxHealth === CONDUIT.health) {
        actor.look = "hidden";
        for (const { buffs, radius } of CHARGES) for (const span of spansOf(actor, buffs)) replay.shapes.push(area({ ...span, size: [radius], color: "#8a2cff", style: "storm", anchor: actor.id }));
      }
      for (const { loading, color, width } of BEAMS) {
        for (const span of spansOf(actor, loading)) replay.shapes.push(area({ ...span, kind: "arrow", size: [ARROW.length, width * ARROW.head], color, opacity: 0.35, anchor: actor.id, ahead: ARROW.length / 2, rotation: "facing" }));
      }
      if (actor.kind === "player") {
        const numbers = ARROW_ORDER.flatMap(([buff, symbol]) => timesWith(actor, buff).map((span) => ({ ...span, color: "#ff8a0a", symbol })));
        /* before the others, as only the first one is shown */
        if (numbers.length > 0) actor.marks = [...numbers, ...(actor.marks ?? [])];
      }
      const green = GREENS.find(({ species }) => species.includes(actor.speciesId));
      if (green) replay.shapes.push(area({ start: actor.start, end: actor.end, size: [green.radius], color: "#1f8a3c", opacity: 0.9, anchor: actor.id }));
      for (const span of spansOf(actor, PRESENCE.buffs)) replay.shapes.push(area({ ...span, size: [PRESENCE.radius], color: "#ff2222", isOutline: true, anchor: actor.id }));
    }

    const place = { x: 0, y: 0, z: 0 };
    const pointOf = (actor: Actor, time: number): [number, number, number] => (positionAt(actor.path, time, place), [place.x, place.y, place.z]);
    for (const { time, buff, source, target } of events.buffApplies) {
      const beam = BEAMS.find(({ shot }) => shot.includes(buff));
      const [end, start] = [actorOf(source), actorOf(target)];
      /* it moves just before the shot */
      if (beam && start && end) replay.links.push({ kind: "beam", from: pointOf(start, time - 500), to: pointOf(end, time + 500), start: time, end: time + 1000, color: beam.color, width: beam.width * 1.6 });
    }
    replay.links.sort((a, b) => a.start - b.start);
    replay.highlights = replay.bosses.flatMap((id) => barTimes(replay.actors[id], replay.end));

    const chorus = guidOf(CHORUS.effect);
    /* on players, and on the conduits that are charged */
    for (const { guid, time, end, anchor } of events.effects) {
      const target = guid === chorus ? actorOf(anchor) : undefined;
      if (target) replay.shapes.push(area({ start: time, end, size: [CHORUS.radius], color: "#ff7a00", opacity: 0.3, isGrowing: true, anchor: target.id }));
    }

    const slices = events.effects.filter(({ guid }) => guid === guidOf(EARTHREND.effect));
    for (const { time, end, source } of slices.filter((slice, index) => index === 0 || slice.time - slices[index - 1].time > 1000)) {
      const boss = actorOf(source);
      if (!boss) continue;
      breakOpen(replay, { kind: "doughnut", size: EARTHREND.radius, point: pointOf(boss, end), rotation: 0 }, end);
      replay.shapes.push(area({ start: time, end, kind: "doughnut", size: EARTHREND.radius, color: "#e01414", style: "lava", anchor: boss.id, rotation: "facing" }));
    }
    for (const { time, end, point } of events.effects.filter(({ guid }) => guid === CHARGE_BALL.guid)) {
      const states: StateTrack = { times: [time, end], names: ["on", "off"] };
      replay.fixtures.push({ kind: "orb", path: { times: Int32Array.of(0), points: Float32Array.of(...point), jumps: Uint8Array.of(0) }, facing: { times: Int32Array.of(0), values: Float32Array.of(0) }, states, radius: CHARGE_BALL.radius, color: "#c02cff", secondColor: "#8f8210" });
    }
  },
};
