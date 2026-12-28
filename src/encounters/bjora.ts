/* The strike missions in the Bjora Marches */
import { facingAt } from "../replay/tracks.ts";
import { areaAt, areaAhead, castsOf, npcsOf } from "./casts.ts";
import { area, findGadgets } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** The construct that comes while Fraenir is away */
const ICEBROOD_CONSTRUCT = 22436;

export const fraenirOfJormag: EncounterModule = { bosses: [ICEBROOD_CONSTRUCT] };

const BONESKINNER = 22521;
const [DEATH_WIND, DOUSE_IN_DARKNESS, CASCADE, CRUSHING_CRUELTY] = [58546, 58809, 58653, 58503];
/** Where Crushing Cruelty brings it back to */
const MIDDLE: [number, number] = [613, -85];
/** The torches of the cave have this much health. They are gadgets, and their state is "off" when they go out. */
const TORCH_HEALTH = 14940;
const WARNING = "#ff8a1e";

/** The sizes and times are those of Elite Insights. */
function boneskinnerAttacks({ events, replay, guidOf }: EncounterContext): void {
  const boss = npcsOf(replay, BONESKINNER);
  for (const { actor, cast } of castsOf(boss, DEATH_WIND)) {
    /* it still turns while the cast starts */
    const cone = { kind: "pie" as const, size: [1500, 30], color: WARNING, rotation: facingAt(actor.facing, cast.start + 500, 0) };
    replay.shapes.push(
      areaAhead(actor, cast, 0, 1180, { ...cone, opacity: 0.35, isGrowing: true }),
      areaAhead(actor, cast, 1180, 3330, { ...cone, opacity: 0.18 }),
    );
  }
  for (const { actor, cast } of castsOf(boss, DOUSE_IN_DARKNESS)) {
    const at = (from: number, to: number) => ({ start: cast.start + from, end: cast.start + to });
    replay.shapes.push(areaAt(actor, at(0, 2500), { size: [1500], color: WARNING, opacity: 0.2, isGrowing: true }));
    /* it pulls four times, each a ring that closes in on it */
    for (let pull = 0; pull < 4; pull++) replay.shapes.push(areaAt(actor, at(2500 + pull * 300, 2800 + pull * 300), { size: [150], startRadius: 1500, color: "#ff3a20", opacity: 0.8, isOutline: true }));
    replay.shapes.push(areaAt(actor, at(4200, 5700), { size: [1500], color: WARNING, opacity: 0.3, isGrowing: true }));
  }
  for (const { cast } of castsOf(boss, CRUSHING_CRUELTY)) {
    replay.shapes.push(area({ start: cast.start, end: cast.start + 2830, size: [1500], color: WARNING, opacity: 0.2, isGrowing: true, point: [...MIDDLE, -7075] }));
  }
  /* two rows of five stripes, one in front of each paw, each wider and deeper than the one before */
  const [skinner] = boss;
  if (skinner && castsOf(boss, CASCADE).length > 0) {
    for (let step = 1; step <= 5; step++) {
      const guid = guidOf(`CascadeAoEIndicator${step}`);
      for (const effect of events.effects) {
        if (effect.guid !== guid || !effect.point) continue;
        replay.shapes.push(area({ start: effect.time, end: effect.time + 500, kind: "rectangle", size: [40 * step, 200 * step], color: WARNING, opacity: 0.45, point: effect.point, rotation: facingAt(skinner.facing, effect.time, 0) }));
      }
    }
  }
}

/** The log says when a torch goes out, not when somebody lights it again. So only that moment shows. */
function boneskinnerTorches({ events, replay }: EncounterContext): void {
  for (const { history, point } of findGadgets(events, ({ history }) => history.maxHealth === TORCH_HEALTH)) {
    history.states.times.forEach((time, index) => {
      if (history.states.names[index] !== "off") return;
      replay.shapes.push(area({ start: time, end: time + 1500, size: [220], startRadius: 60, color: "#2a1c3d", opacity: 0.85, style: "dome", point }));
    });
  }
}

export const boneskinner: EncounterModule = {
  adjust(context) {
    boneskinnerAttacks(context);
    boneskinnerTorches(context);
  },
};
