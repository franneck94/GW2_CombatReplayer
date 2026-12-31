/* The numbers that fly up from the target with every hit */
import { Vector2, Vector3 } from "three";
import { iconUrl } from "../data/index.ts";
import { accumulateHits, type AccumulatedHits } from "../replay/accumulated.ts";
import { HitKind, type Replay } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import { scatter } from "../scene/effects/skill-lights.ts";
import type { World } from "../scene/world.ts";
import { element } from "./dom.ts";

export type CombatTextMode = "selected" | "off";

const DURATION = 1100;
const MAX_NUMBERS = 90;
/** Higher up than this share of the screen, numbers would fly behind the health bar of the boss. */
const TOP = 0.37;

/** The number of a condition is on a brush stroke with its icon. It is small and soon gone, as measured in videos of the game. */
const FLOATER = { duration: 550, fade: 100, rise: 40, font: 16, width: 77, height: 38.5, text: 24 };
/** The pictures of the game, and where each condition has its place next to the target, in pixels, so that they do not cover each other */
const FLOATERS: Record<number, { picture: string; x: number; y: number } | undefined> = {
  737: { picture: "w/3/3d/Burning_floater.png", x: -72, y: -18 },
  19426: { picture: "w/9/95/Torment_floater.png", x: -72, y: 0 },
  723: { picture: "w/4/40/Poisoned_floater.png", x: -72, y: 18 },
  791: { picture: "w/5/5f/Fear_floater.png", x: 4, y: -18 },
  736: { picture: "w/d/da/Bleeding_floater.png", x: 4, y: 0 },
  861: { picture: "w/4/42/Confusion_floater.png", x: 4, y: 18 },
};
const WORDS: Partial<Record<number, string>> = { [HitKind.Block]: "Block", [HitKind.Evade]: "Evade", [HitKind.Miss]: "Miss", [HitKind.Absorb]: "Invulnerable", [HitKind.Interrupt]: "Interrupt" };

/** At the chest, but near the players if somebody is very tall. Some giants stand far below the platform of the players, and higher up the numbers would be behind the health bar. All in meters. */
export const numberHeight = (height: number, playerAbove: number): number => Math.min(height * 0.62, Math.max(5, playerAbove + 1.5));

export class CombatText {
  readonly root = element("canvas.combat-text");
  mode: CombatTextMode = "selected";
  private readonly context = this.root.getContext("2d")!;
  private readonly point = new Vector3();
  private readonly pixel = new Vector2();
  private readonly accumulated: AccumulatedHits;
  /** By the id of the condition */
  private readonly pictures = new Map<number, HTMLImageElement>();

  constructor(
    private readonly replay: Replay,
    private readonly world: World,
  ) {
    this.accumulated = accumulateHits(replay);
    for (const [id, floater] of Object.entries(FLOATERS)) {
      const image = element("img");
      image.src = iconUrl(floater!.picture);
      this.pictures.set(Number(id), image);
    }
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
      if (this.draw(index, selected, (time - times[index]) / DURATION, amounts[index], kinds[index], isIncoming)) count++;
    }
  }

  private draw(index: number, selected: number, age: number, amount: number, kind: number, isIncoming: boolean): boolean {
    const { totals, replacedAt, first } = this.accumulated;
    const isTotal = totals[index] > 0;
    const isCritical = kind === HitKind.Critical;
    const number = amount > 0 ? (isTotal ? totals[index] : amount).toLocaleString("en-US") : WORDS[kind];
    /* a total that counts up looks critical while its last hit was one */
    const text = number && isCritical ? `${number}!` : number;
    const place = this.world.views[this.replay.hits.targets[index]]?.place;
    if (!text || !place?.isVisible) return false;
    this.point.copy(place.position).y += numberHeight(place.height, (this.world.views[selected]?.place.position.y ?? 0) - place.position.y);
    if (!this.world.project(this.point, this.pixel)) {
      /* a giant can reach far above the screen, then they start at the height of the players */
      this.point.y = (this.world.views[selected]?.place.position.y ?? place.position.y) + 1.5;
      if (!this.world.project(this.point, this.pixel)) return false;
    }
    this.pixel.y = Math.max(this.pixel.y, this.world.canvas.clientHeight * TOP);

    const floater = isTotal && kind === HitKind.Condition ? FLOATERS[this.replay.hits.skills[index]] : undefined;
    if (floater) return this.drawFloater(index, age * DURATION, isIncoming);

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

  /** At this.pixel, with the time since the tick in milliseconds */
  private drawFloater(index: number, since: number, isIncoming: boolean): boolean {
    const { duration, fade, rise, font, width, height, text } = FLOATER;
    if (since >= duration) return false;
    const { context } = this;
    const skill = this.replay.hits.skills[index];
    const place = FLOATERS[skill]!;
    const x = this.pixel.x + place.x;
    /* fast at first, then it slows down */
    const y = this.pixel.y + place.y - rise * (1 - (1 - since / duration) ** 3);
    context.globalAlpha = Math.max(0, Math.min(1, since / fade, (duration - since) / fade));
    const picture = this.pictures.get(skill);
    /* a picture that failed to load can not be drawn */
    if (picture?.complete && picture.naturalWidth > 0) context.drawImage(picture, x, y - height / 2, width, height);
    context.font = `500 ${font}px "Alegreya Sans", sans-serif`;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.lineWidth = 2.5;
    context.strokeStyle = "rgba(0, 0, 0, 0.75)";
    context.fillStyle = isIncoming ? "#ff5340" : "#ffffff";
    const number = String(this.accumulated.totals[index]);
    context.strokeText(number, x + text, y);
    context.fillText(number, x + text, y);
    context.textBaseline = "alphabetic";
    context.globalAlpha = 1;
    return true;
  }
}
