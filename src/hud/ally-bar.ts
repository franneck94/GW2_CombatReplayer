/* The health of somebody whom the squad has to keep alive, like the Shackled Prisoner at Deimos */
import type { Actor, Replay } from "../replay/model.ts";
import { smoothValueAt } from "../replay/tracks.ts";
import { element, formatShort, setStyle, setText } from "./dom.ts";

export class AllyBars {
  readonly root = element(".ally-bars");
  private readonly bars: { actor: Actor; fill: HTMLElement; health: HTMLElement }[];

  constructor(replay: Replay) {
    this.bars = replay.actors
      .filter((actor) => actor.healthBar)
      .map((actor) => {
        const fill = element(".fill");
        const health = element("span.health");
        this.root.append(element(".ally-bar", fill, element("span.name", actor.healthBar), health));
        return { actor, fill, health };
      });
  }

  update(time: number): void {
    for (const { actor, fill, health } of this.bars) {
      const percent = smoothValueAt(actor.health, time, 100);
      setStyle(fill, "width", `${percent.toFixed(2)}%`);
      setText(health, `${formatShort((actor.maxHealth * percent) / 100)} · ${percent.toFixed(1)}%`);
    }
  }
}
