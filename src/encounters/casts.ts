/* Areas that follow from what somebody casts or has, instead of from an effect in the log */
import type { Actor, Cast, GroundShape, Replay } from "../replay/model.ts";
import { facingAt } from "../replay/tracks.ts";
import { area, timesWith, type TimeSpan } from "./tools.ts";

const TANK_COLOR = "#b44cff";

type AreaLook = Partial<GroundShape> & Pick<GroundShape, "size" | "color">;

export const npcsOf = ({ actors }: Replay, ...species: number[]): Actor[] => actors.filter((actor) => actor.kind === "npc" && species.includes(actor.speciesId));
export const playersOf = ({ actors }: Replay): Actor[] => actors.filter((actor) => actor.kind === "player");

/** The diamond over whoever the boss is after. With it he holds this buff. */
export function markTank(replay: Replay, buff: number): void {
  for (const player of playersOf(replay)) {
    for (const { start, end } of timesWith(player, buff)) (player.marks ??= []).push({ start, end, color: TANK_COLOR, symbol: "tank" });
  }
}

export function castsOf(actors: Actor[], ...skills: number[]): { actor: Actor; cast: Cast }[] {
  return actors.flatMap((actor) => actor.casts.filter((cast) => skills.includes(cast.skill)).map((cast) => ({ actor, cast })));
}

/** An area that moves with an actor */
export const areaAt = (actor: Actor, { start, end }: TimeSpan, look: AreaLook): GroundShape => area({ start, end, anchor: actor.id, ...look });

/** An area in the direction where an actor looks when the cast starts. The times are in milliseconds after that. */
export function areaAhead(actor: Actor, cast: Cast, from: number, to: number, look: AreaLook): GroundShape {
  return areaAt(actor, { start: cast.start + from, end: cast.start + to }, { rotation: facingAt(actor.facing, cast.start, 0), ...look });
}
