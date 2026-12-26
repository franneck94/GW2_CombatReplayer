import type { Actor, Message, Replay } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import { element, formatTime } from "./dom.ts";

const SHOWN = 7;
const DURATION = 14_000;

/** What happened in the last seconds: attacks of the boss, who is down, and who died */
export class EventFeed {
  readonly root = element(".event-feed");
  private readonly times: Int32Array;
  private shown = "";

  constructor(
    private readonly replay: Replay,
    private readonly nameOf: (actor: Actor) => string,
    private readonly isWanted: (actor: number) => boolean,
    private readonly onSeek: (time: number) => void,
  ) {
    this.times = Int32Array.from(replay.messages, (message) => message.time);
  }

  /** Forces it to write everything again, for other names or other actors. */
  refresh(): void {
    this.shown = "";
  }

  update(time: number): void {
    const last = indexAt(this.times, time);
    const visible: Message[] = [];
    for (let index = last; index >= 0 && visible.length < SHOWN && this.times[index] > time - DURATION; index--) {
      const message = this.replay.messages[index];
      if (this.isWanted(message.actor)) visible.unshift(message);
    }
    const key = `${last} ${visible.length}`;
    if (key === this.shown) return;
    this.shown = key;
    this.root.replaceChildren(...visible.map((message) => this.build(message)));
  }

  private build(message: Message): HTMLElement {
    const actor = this.replay.actors[message.actor];
    const name = actor ? this.nameOf(actor) : "";
    const text = message.kind === "cast" || message.kind === "defiance" ? `${name}: ${message.text}` : `${name} ${message.text}`;
    const line = element(`button.message.${message.kind}`, element("span.time", formatTime(message.time)), text);
    line.onclick = () => this.onSeek(message.time - 1500);
    return line;
  }
}
