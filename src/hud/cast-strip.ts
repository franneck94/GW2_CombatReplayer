/* The skills of the last seconds, moving to the left. The line is the present, what comes next is already visible on its right. */
import { skillIconUrl, skills } from "../data/index.ts";
import type { Actor, Cast } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import { element, icon, setStyle } from "./dom.ts";

const BEFORE = 7000;
const AFTER = 2500;
const MAX_DURATION = 6000;

export class CastStrip {
  readonly root = element(".cast-strip", element(".now"));
  private readonly nodes = new Map<Cast, HTMLElement>();
  private casts: Cast[] = [];
  private times = new Int32Array();

  setActor(actor: Actor): void {
    for (const node of this.nodes.values()) node.remove();
    this.nodes.clear();
    /* unknown ones without a cast time are mostly effects of traits, not something somebody pressed */
    this.casts = actor.casts.filter((cast) => !cast.isInstant || skills[cast.skill]?.icon);
    this.times = Int32Array.from(this.casts, (cast) => cast.start);
  }

  update(time: number): void {
    const visible = new Set<Cast>();
    for (let index = indexAt(this.times, time + AFTER); index >= 0 && this.times[index] > time - BEFORE - MAX_DURATION; index--) {
      const cast = this.casts[index];
      if (cast.end < time - BEFORE) continue;
      visible.add(cast);
      const node = this.nodes.get(cast) ?? this.addNode(cast);
      setStyle(node, "left", `${(((cast.start - time + BEFORE) / (BEFORE + AFTER)) * 100).toFixed(2)}%`);
      node.classList.toggle("future", cast.start > time);
      node.classList.toggle("current", cast.start <= time && time < cast.end);
    }
    for (const [cast, node] of this.nodes) {
      if (visible.has(cast)) continue;
      node.remove();
      this.nodes.delete(cast);
    }
  }

  private addNode(cast: Cast): HTMLElement {
    const node = element(`.cast${cast.isInstant ? ".instant" : ""}${cast.isCancelled ? ".cancelled" : ""}`, icon(skillIconUrl(cast.skill)));
    node.dataset.skill = String(cast.skill);
    setStyle(node, "width", `${(((cast.end - cast.start) / (BEFORE + AFTER)) * 100).toFixed(2)}%`);
    this.nodes.set(cast, node);
    this.root.append(node);
    return node;
  }
}
