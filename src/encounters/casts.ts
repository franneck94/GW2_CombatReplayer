/* Areas that follow from what somebody casts or has, instead of from an effect in the log */
import type { Actor, Cast, GroundShape, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area, timesWith, type TimeSpan } from "./tools.ts";

const TANK_COLOR = "#b44cff";

type AreaLook = Partial<GroundShape> & Pick<GroundShape, "size" | "color">;

export const npcsOf = ({ actors }: Replay, ...species: number[]): Actor[] => actors.filter((actor) => actor.kind === "npc" && species.includes(actor.speciesId));
export const playersOf = ({ actors }: Replay): Actor[] => actors.filter((actor) => actor.kind === "player");

/** In milliseconds: how long the fire on the ground and the ball of an explosion stay */
const BLAST = { ground: 700, ball: 500 };

/** When the buff of a bomb is gone, it goes off where its player is. No effect of the log shows it. */
export function addExplosion(replay: Replay, player: Actor, time: number, radius: number, speed = 1): void {
  const place = { x: 0, y: 0, z: 0 };
  if (time >= replay.end || !positionAt(player.path, time, place)) return;
  const at = { point: [place.x, place.y, place.z] as [number, number, number], start: time };
  replay.shapes.push(
    area({ ...at, size: [radius], startRadius: 40, end: time + BLAST.ground / speed, color: "#ff4a1a", opacity: 0.9, style: "burst" }),
    area({ ...at, size: [radius * 0.6], startRadius: 30, growsFor: 180 / speed, end: time + BLAST.ball / speed, color: "#ffb03c", opacity: 0.75, style: "dome" }),
    area({ ...at, size: [radius * 1.5], startRadius: 60, end: time + BLAST.ground / speed, color: "#ffe0a0", opacity: 0.8, style: "shockwave" }),
  );
}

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
