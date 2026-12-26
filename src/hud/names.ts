/* The names that are shown instead of those of the other players, for sharing the screen or a video */
import type { Actor } from "../replay/model.ts";

/**
 * "Player 1 (group 2)" for everybody but the one who recorded the log, by the id of the actor.
 * The numbers start in each group and go down the list of the squad panel.
 */
export function aliasesOf(actors: Actor[]): Map<number, string> {
  const others = actors.filter((actor) => actor.kind === "player" && !actor.isRecorder).sort((a, b) => a.subgroup - b.subgroup || a.spec.localeCompare(b.spec));
  const counts = new Map<number, number>();
  return new Map(
    others.map((actor) => {
      const number = (counts.get(actor.subgroup) ?? 0) + 1;
      counts.set(actor.subgroup, number);
      return [actor.id, `Player ${number} (group ${actor.subgroup})`];
    }),
  );
}
