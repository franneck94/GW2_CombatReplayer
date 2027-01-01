/* Who is there at a moment, without their bodies, as the replay and the maps of two logs both need it */
import type { Actor, Replay } from "../../replay/model.ts";
import { valueAt } from "../../replay/tracks.ts";

/** Dead enemies stay for a moment. */
const CORPSE_SECONDS = 3.5;
/** For bosses that the recording player could not see */
const LOST_OPACITY = 0.35;

/** `isPresent` is false if they are only at their last known place, as the recording player was too far away. */
export function presenceOf(actor: Actor, time: number, isBoss: boolean): { opacity: number; isPresent: boolean } {
  const isPresent = valueAt(actor.presence, time, 0) === 1;
  const found = (opacity: number) => ({ opacity, isPresent });
  if (actor.kind === "player") return found(1);
  if (time < actor.start || time > actor.end + 300) return found(0);
  if (actor.absent && valueAt(actor.absent, time, 0) === 1) return found(0);
  const isDead = valueAt(actor.life, time, 0) === 2;
  if (isDead && time - actor.life.times[actor.life.times.length - 1] > CORPSE_SECONDS * 1000) return found(0);
  if (isPresent) return found(1);
  const comesBack = time < (actor.presence.times.at(-1) ?? 0);
  return found(isBoss && comesBack ? LOST_OPACITY : 0);
}

/** Those who do nothing are only helpers of the game that nobody can see. */
export function idleActorsOf({ actors, hits, bosses }: Replay): Set<number> {
  const active = new Set<number>([...hits.sources, ...hits.targets, ...bosses]);
  return new Set(actors.filter((actor) => actor.kind !== "player" && !actor.isDrawn && !active.has(actor.id) && actor.casts.length === 0 && actor.side === "enemy" && !(actor.maxHealth > 0)).map((actor) => actor.id));
}
