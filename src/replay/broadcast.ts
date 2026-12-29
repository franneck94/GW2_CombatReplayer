/* Whom the camera shows in the broadcast: the player with the most damage per second at the moment */
import { damageAt, type DamageTarget } from "./damage.ts";
import { LifeState, type Replay } from "./model.ts";
import { valueAt } from "./tracks.ts";

/** The damage of this time counts. Since the start of the fight, the first one would hardly ever change. */
const WINDOW = 10_000;
/** For how long somebody is shown at least. It is real time, so that the camera also stays calm when the replay is fast. */
const MIN_STAY = 4000;
/** How much more damage somebody else needs, so that the camera does not go back and forth between two equal players */
const LEAD = 1.1;
/** A longer step is a jump to another moment of the fight. A slow frame at the highest speed is shorter. */
const JUMP = 3000;

export class Broadcast {
  private lastTime = Number.NaN;
  /** For how long the current player was shown */
  private stay = 0;

  constructor(private readonly replay: Pick<Replay, "actors" | "damage">) {}

  /** The next choice is free, without waiting for the end of the stay. */
  restart(): void {
    this.lastTime = Number.NaN;
  }

  /** Returns whom to show, which is the current player while there is no reason to change. The elapsed time is the real one in milliseconds. */
  next(time: number, elapsed: number, current: number, target: DamageTarget, hidden: ReadonlySet<number>): number {
    const step = time - this.lastTime;
    const isJump = !(step >= 0 && step < JUMP);
    this.lastTime = time;
    if (step !== 0) this.stay += elapsed;

    /* the damage of those who can be shown, without the swords at the Conjured Amalgamate, which are no player */
    const amounts = new Map<number, number>();
    for (const sum of this.replay.damage) {
      const actor = this.replay.actors[sum.player];
      if (!actor || hidden.has(actor.id) || valueAt(actor.life, time, LifeState.Alive) === LifeState.Dead) continue;
      amounts.set(actor.id, damageAt(sum, time, target) - damageAt(sum, time - WINDOW, target));
    }
    let best = current;
    for (const [player, amount] of amounts) if (amount > (amounts.get(best) ?? 0)) best = player;
    if (best === current) return current;

    const own = amounts.get(current);
    const mustWait = !isJump && own !== undefined && (this.stay < MIN_STAY || amounts.get(best)! < own * LEAD);
    if (mustWait) return current;
    this.stay = 0;
    return best;
  }
}
