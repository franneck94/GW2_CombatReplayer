/*
 * The portals that players place. The entrance waits until the exit is placed, then both are open for
 * a moment. The log has an effect for each of these, but not always the right time when it ends.
 * Which effects and buffs these are, and their sizes, is known from Elite Insights.
 */
import type { GroundShape } from "../model.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { Events, RawEffect } from "./events.ts";
import { guidOf } from "./shapes.ts";

/** Of the mesmer, and of the White Mantle device that everybody can use */
const PORTALS = [
  /* the buff Portal Weaving lasts while the entrance waits */
  { waiting: guidOf("MesmerPortalInactive")!, open: guidOf("MesmerPortalActive")!, weaving: 10198, color: "#a63cff" },
  { waiting: guidOf("WhiteMantlePortalInactive")!, open: guidOf("WhiteMantlePortalActive")!, weaving: 34978, color: "#3c9cff" },
];

/** Of these, each effect is one end of a portal that is open at once: Sand Swell of the scourge, and Shadow Portal of the thief */
const OPEN_PORTALS = [
  { guid: guidOf("ScourgeSandSwellPortal")!, color: "#e8b84c" },
  { guid: guidOf("ThiefShadowPortalActiveEntrance")!, color: "#ff4d6a" },
  { guid: guidOf("ThiefShadowPortalArmedInactive")!, color: "#ff4d6a" },
];

/** Their own shapes replace what these effects would be otherwise. */
export const PORTAL_EFFECTS = [...PORTALS.flatMap(({ waiting, open }) => [waiting, open]), ...OPEN_PORTALS.map(({ guid }) => guid)];

const RADIUS = 90;
const WAIT_TIME = 60_000;
const OPEN_TIME = 10_000;
/** How far the effects of one portal can be apart, in inches */
const SAME_PLACE = 30;

/* Dimensional Aperture is a single portal, which is an actor of its own with this buff. */
const APERTURE = guidOf("MesmerDimensionalAperturePortal")!;
const APERTURE_BUFF = 71890;
const APERTURE_RADIUS = 60;
/** The buff can come a bit before or after the effect. */
const APERTURE_DELAY = 300;

type IdOf = (agent: Agent | undefined) => number;

/** Without its end in the log, the known time of a portal is used. */
const endOf = ({ time, end }: RawEffect, longest: number) => (end > time ? Math.min(end, time + longest) : time + longest);

const isSamePlace = (first: RawEffect, second: RawEffect) => Math.hypot(first.point[0] - second.point[0], first.point[1] - second.point[1]) < SAME_PLACE;

export function buildPortals(events: Events, idOf: IdOf): GroundShape[] {
  const shapes: GroundShape[] = [];
  const add = (owner: Agent, point: RawEffect["point"], start: number, end: number, radius: number, color: string, isOpen: boolean) => {
    const until = Math.min(end, events.end);
    if (until <= start) return;
    /* the opacity also tells the scene whether it is open */
    shapes.push({ kind: "circle", style: "portal", size: [radius], start, end: until, color, opacity: isOpen ? 0.85 : 0.3, isOutline: false, isGrowing: false, anchor: -1, point, rotation: 0, isPlayerSkill: false, source: idOf(owner) });
  };
  const made = (guid: string) => events.effects.filter((effect) => effect.guid === guid && effect.source);

  for (const { waiting, open, weaving, color } of PORTALS) {
    const opened = made(open);
    for (const effect of opened) add(ownerOf(effect.source!), effect.point, effect.time, endOf(effect, OPEN_TIME), RADIUS, color, true);
    for (const effect of made(waiting)) {
      const owner = ownerOf(effect.source!);
      let end = endOf(effect, WAIT_TIME);
      /* the exit is charged for a second too, and both become open ones */
      const opening = opened.find((other) => ownerOf(other.source!) === owner && other.time >= effect.time && other.time <= effect.end && isSamePlace(effect, other));
      if (opening) end = opening.time;
      else {
        const loss = events.buffLosses.find((entry) => entry.buff === weaving && entry.target === owner && entry.time > effect.time);
        end = Math.min(end, loss?.time ?? Infinity);
      }
      add(owner, effect.point, effect.time, end, RADIUS, color, false);
    }
  }

  for (const { guid, color } of OPEN_PORTALS) {
    for (const effect of made(guid)) add(ownerOf(effect.source!), effect.point, effect.time, endOf(effect, OPEN_TIME), RADIUS, color, true);
  }

  for (const effect of made(APERTURE)) {
    const owner = ownerOf(effect.source!);
    const portal = events.buffApplies.find((apply) => apply.buff === APERTURE_BUFF && apply.source && ownerOf(apply.source) === owner && Math.abs(apply.time - effect.time) <= APERTURE_DELAY);
    /* it is there until it despawns */
    if (portal) add(owner, effect.point, portal.time, portal.target.end - events.origin, portal.target.hitboxWidth || APERTURE_RADIUS, PORTALS[0].color, true);
  }
  return shapes;
}
