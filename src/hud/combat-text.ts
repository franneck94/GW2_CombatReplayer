/* The numbers that fly up from the target with every hit */
import { Vector2, Vector3 } from "three";
import { accumulateHits, type AccumulatedHits } from "../replay/accumulated.ts";
import { HitKind, type Replay } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import { scatter } from "../scene/effects/skill-lights.ts";
import type { World } from "../scene/world.ts";
import { element } from "./dom.ts";

export type CombatTextMode = "selected" | "off";

const DURATION = 1100;
const MAX_NUMBERS = 90;
const WORDS: Partial<Record<number, string>> = { [HitKind.Block]: "Block", [HitKind.Evade]: "Evade", [HitKind.Miss]: "Miss", [HitKind.Absorb]: "Invulnerable", [HitKind.Interrupt]: "Interrupt" };

export class CombatText {
  readonly root = element("canvas.combat-text");
  mode: CombatTextMode = "selected";
  private readonly context = this.root.getContext("2d")!;
  private readonly point = new Vector3();
  private readonly pixel = new Vector2();
  private readonly accumulated: AccumulatedHits;

  constructor(
    private readonly replay: Replay,
    private readonly world: World,
  ) {
    this.accumulated = accumulateHits(replay);
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.world.canvas;
    const ratio = Math.min(2, window.devicePixelRatio);
    if (this.root.width !== Math.round(width * ratio) || this.root.height !== Math.round(height * ratio)) {
      this.root.width = Math.round(width * ratio);
      this.root.height = Math.round(height * ratio);
    }
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.context.clearRect(0, 0, width, height);
  }

  update(time: number, selected: number): void {
    this.resize();
    if (this.mode === "off") return;
    const { times, sources, targets, amounts, kinds } = this.replay.hits;
    const { actors } = this.replay;
    let count = 0;
    for (let index = indexAt(times, time); index >= 0 && times[index] > time - DURATION && count < MAX_NUMBERS; index--) {
      if (this.accumulated.replacedAt[index] <= time) continue;
      const source = actors[sources[index]];
      if (!source) continue;
      if (this.world.isConcealed(source.id)) continue;
      const owner = source.master >= 0 ? source.master : source.id;
      const isIncoming = targets[index] === selected && source.side === "enemy";
      /* with their pets and other minions */
      if ((owner !== selected && !isIncoming) || kinds[index] === HitKind.Defiance) continue;
      if (this.draw(index, (time - times[index]) / DURATION, amounts[index], kinds[index], isIncoming)) count++;
    }
  }

  private draw(index: number, age: number, amount: number, kind: number, isIncoming: boolean): boolean {
    const { totals, replacedAt, first } = this.accumulated;
    const isTotal = totals[index] > 0;
    const isCritical = kind === HitKind.Critical;
    const number = amount > 0 ? (isTotal ? totals[index] : amount).toLocaleString("en-US") : WORDS[kind];
    /* a total that counts up looks critical while its last hit was one */
    const text = number && isCritical ? `${number}!` : number;
    const place = this.world.views[this.replay.hits.targets[index]]?.place;
    if (!text || !place?.isVisible) return false;
    this.point.copy(place.position).y += Math.min(place.height * 0.62, 5);
    if (!this.world.project(this.point, this.pixel)) return false;

    const { context } = this;
    const isCondition = kind === HitKind.Condition;
    /* large at the start, like in the game */
    const size = (isTotal ? 28 : isCritical ? 27 : isCondition ? 16 : 18) * (1 + Math.max(0, 0.14 - age) * (isTotal ? 1.5 : 4));
    /* a number that counts up stays where it is until its last hit */
    const flown = isTotal && replacedAt[index] < Infinity ? 0 : age;
    const side = (scatter(first[index]) - 0.5) * 190;
    const x = this.pixel.x + side * (0.6 + flown * 0.6);
    const y = this.pixel.y - flown * 95 - scatter(first[index] + 0.5) * 34;
    context.globalAlpha = Math.min(1, (1 - flown) * 2.4);
    context.font = `${isCritical ? "italic " : ""}${isCritical || isTotal ? 700 : 500} ${size.toFixed(1)}px "Alegreya Sans", sans-serif`;
    context.textAlign = "center";
    context.lineWidth = isCritical ? 4 : 3;
    context.strokeStyle = isCritical && !isIncoming ? "rgba(90, 20, 0, 0.9)" : "rgba(0, 0, 0, 0.75)";
    context.fillStyle = isIncoming ? "#ff5340" : isCritical ? "#ffb21f" : isCondition ? "#e0825a" : amount > 0 ? "#fff8e6" : "#b8c4cc";
    context.strokeText(text, x, y);
    context.fillText(text, x, y);
    context.globalAlpha = 1;
    return true;
  }
}
