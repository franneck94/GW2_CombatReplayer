import { encounters, iconUrl, PROFESSION_COLORS } from "../data/index.ts";
import { LifeState, type GroundShape, type Replay } from "../replay/model.ts";
import { indexAt, valueAt } from "../replay/tracks.ts";
import type { ActorView } from "../scene/actors/actor-view.ts";
import type { Arena } from "../scene/arena/arena.ts";
import { METERS } from "../scene/space.ts";
import { element } from "./dom.ts";

const SIZE = 230;
const MARGIN = 8;

type Rect = [minX: number, minY: number, maxX: number, maxY: number];

/** The arena from above. North is up, as in the game. */
export class Minimap {
  readonly root: HTMLElement;
  private readonly canvas = element("canvas");
  private readonly context: CanvasRenderingContext2D;
  private readonly rect: Rect;
  private readonly shapeTimes: Int32Array;
  private hasPicture = false;
  /** Where the players are at the moment, for clicks */
  private places: { actor: number; x: number; y: number }[] = [];

  constructor(
    private readonly replay: Replay,
    private readonly arena: Arena,
    onSelect: (actor: number) => void,
  ) {
    const scale = Math.min(2, window.devicePixelRatio);
    this.canvas.width = this.canvas.height = SIZE * scale;
    this.context = this.canvas.getContext("2d")!;
    this.context.scale(scale, scale);
    const info = encounters[replay.bossId]?.arena;
    this.rect = info?.rect ?? this.rectOfStages();
    this.root = element(".minimap", info && this.buildPicture(iconUrl(info.image)), this.canvas);
    this.shapeTimes = Int32Array.from(replay.shapes, (shape) => shape.start);
    this.canvas.onclick = (event) => {
      const box = this.canvas.getBoundingClientRect();
      const nearest = this.nearestPlayer(((event.clientX - box.left) / box.width) * SIZE, ((event.clientY - box.top) / box.height) * SIZE);
      if (nearest >= 0) onSelect(nearest);
    };
  }

  /** It is behind the canvas, so that it does not have to be drawn all the time. */
  private buildPicture(url: string): HTMLImageElement {
    const [left, top] = this.toMap(this.rect[0], this.rect[3]);
    const [right, bottom] = this.toMap(this.rect[2], this.rect[1]);
    const percent = (value: number) => `${(value / SIZE) * 100}%`;
    const picture = element("img");
    Object.assign(picture.style, { left: percent(left), top: percent(top), width: percent(right - left), height: percent(bottom - top) });
    picture.alt = "";
    picture.referrerPolicy = "no-referrer";
    picture.onload = () => (this.hasPicture = true);
    picture.src = url;
    return picture;
  }

  private nearestPlayer(x: number, y: number): number {
    const [nearest] = this.places.toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    return nearest && Math.hypot(nearest.x - x, nearest.y - y) < 24 ? nearest.actor : -1;
  }

  private rectOfStages(): Rect {
    const bounds = this.arena.stages.map(({ center, radius }) => [center.x - radius, -center.z - radius, center.x + radius, -center.z + radius].map((value) => value / METERS));
    return [Math.min(...bounds.map((b) => b[0])), Math.min(...bounds.map((b) => b[1])), Math.max(...bounds.map((b) => b[2])), Math.max(...bounds.map((b) => b[3]))];
  }

  private get scale(): number {
    const [minX, minY, maxX, maxY] = this.rect;
    return (SIZE - MARGIN * 2) / Math.max(maxX - minX, maxY - minY);
  }

  /** From the game to the map */
  private toMap(x: number, y: number): [number, number] {
    const [minX, minY, maxX, maxY] = this.rect;
    return [SIZE / 2 + (x - (minX + maxX) / 2) * this.scale, SIZE / 2 - (y - (minY + maxY) / 2) * this.scale];
  }

  update(time: number, views: ActorView[], selected: number, bosses: number[]): void {
    const { context } = this;
    context.clearRect(0, 0, SIZE, SIZE);
    if (!this.hasPicture) this.drawStages();
    this.drawShapes(time);
    const height = views[selected]?.place.position.y ?? 0;
    this.places = [];
    for (const id of bosses) this.drawEnemy(views[id], height);
    for (const view of views) if (view.actor.kind === "player" && view.actor.id !== selected) this.drawPlayer(view, time, height, false);
    if (views[selected]?.actor.kind === "player") this.drawPlayer(views[selected], time, height, true);
  }

  private drawStages(): void {
    const { context } = this;
    context.fillStyle = "#6b685f";
    for (const { center, radius } of this.arena.stages) {
      const [x, y] = this.toMap(center.x / METERS, -center.z / METERS);
      context.beginPath();
      context.arc(x, y, (radius / METERS) * this.scale, 0, Math.PI * 2);
      context.fill();
    }
  }

  private drawShapes(time: number): void {
    const { context } = this;
    const { shapes } = this.replay;
    const isLarge = (shape: GroundShape) => !shape.isPlayerSkill && shape.anchor < 0 && shape.size[0] > 120 && shape.kind !== "rectangle";
    for (let index = indexAt(this.shapeTimes, time), seen = 0; index >= 0 && seen < 400; index--, seen++) {
      const shape = shapes[index];
      if (time > shape.end || !isLarge(shape)) continue;
      const [x, y] = this.toMap(shape.point[0], shape.point[1]);
      context.globalAlpha = 0.45;
      context.fillStyle = shape.color;
      context.beginPath();
      if (shape.kind === "pie") {
        const half = (shape.size[1] * Math.PI) / 360;
        context.moveTo(x, y);
        context.arc(x, y, shape.size[0] * this.scale, -(shape.rotation as number) - half, -(shape.rotation as number) + half);
      } else context.arc(x, y, (shape.kind === "doughnut" ? shape.size[1] : shape.size[0]) * this.scale, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  private place(view: ActorView): [number, number] {
    const { position } = view.place;
    return this.toMap(position.x / METERS, -position.z / METERS);
  }

  private drawEnemy(view: ActorView | undefined, height: number): void {
    if (!view?.place.isVisible) return;
    const { context } = this;
    const [x, y] = this.place(view);
    context.globalAlpha = Math.abs(view.place.position.y - height) > 30 ? 0.3 : view.isPresent ? 1 : 0.5;
    context.fillStyle = "#e0301e";
    context.strokeStyle = "#2a0705";
    context.lineWidth = 1.5;
    context.beginPath();
    for (let corner = 0; corner < 4; corner++) context.lineTo(x + Math.cos((corner * Math.PI) / 2) * 7, y + Math.sin((corner * Math.PI) / 2) * 7);
    context.closePath();
    context.fill();
    context.stroke();
    context.globalAlpha = 1;
  }

  private drawPlayer(view: ActorView, time: number, height: number, isSelected: boolean): void {
    if (!view.place.isVisible) return;
    const { context } = this;
    const [x, y] = this.place(view);
    this.places.push({ actor: view.actor.id, x, y });
    const life = valueAt(view.actor.life, time, LifeState.Alive);
    /* on another platform */
    context.globalAlpha = Math.abs(view.place.position.y - height) > 30 ? 0.28 : 1;
    context.save();
    context.translate(x, y);
    context.rotate(-view.place.facing);
    context.fillStyle = life === LifeState.Dead ? "#5a5a5a" : life === LifeState.Down ? "#4a90ff" : (PROFESSION_COLORS[view.actor.profession] ?? "#ffffff");
    context.strokeStyle = isSelected ? "#ffffff" : "#11100e";
    context.lineWidth = isSelected ? 1.8 : 1.2;
    const size = isSelected ? 8 : 6;
    context.beginPath();
    context.moveTo(size, 0);
    context.lineTo(-size * 0.75, size * 0.7);
    context.lineTo(-size * 0.35, 0);
    context.lineTo(-size * 0.75, -size * 0.7);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
    context.globalAlpha = 1;
  }
}
