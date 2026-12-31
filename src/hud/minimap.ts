import { encounters, PROFESSION_COLORS } from "../data/index.ts";
import { LifeState, type GroundShape, type LinkEnd, type Replay } from "../replay/model.ts";
import { indexAt, valueAt } from "../replay/tracks.ts";
import type { ActorView } from "../scene/actors/actor-view.ts";
import type { Arena } from "../scene/arena/arena.ts";
import type { ArenaMap } from "../scene/arena-map.ts";
import { METERS } from "../scene/space.ts";
import { element } from "./dom.ts";
import { doughnutAt, radiusAt, turnAt } from "../replay/shapes.ts";
import { MapView, type Rect } from "./map-view.ts";

const SIZE = 230;
const MARGIN = 8;
const ZOOM_STEP = 1.5;
/** With less movement it is a click. */
const DRAG_DISTANCE = 4;
/** In pixels around a player. Next to them the click is for the place. */
const PLAYER_REACH = 10;
/** In meters. What is further above or below is on another platform. */
const SAME_LEVEL = 30;
/** Smaller areas would only be dots. */
const MIN_SHAPE = 120;

/** What the map needs of an actor, so that it also works without the 3D scene */
export type Dot = Pick<ActorView, "actor" | "isPresent"> & { place: Pick<ActorView["place"], "position" | "facing" | "isVisible"> };

/** For arenas without known borders */
function rectOf({ stages }: Arena): Rect {
  const bounds = stages.map(({ center, radius }) => [center.x - radius, -center.z - radius, center.x + radius, -center.z + radius].map((value) => value / METERS));
  return [Math.min(...bounds.map((b) => b[0])), Math.min(...bounds.map((b) => b[1])), Math.max(...bounds.map((b) => b[2])), Math.max(...bounds.map((b) => b[3]))];
}

/** The arena on the screen from above. North is up, as in the game. The mouse wheel zooms, and then the map can be dragged. */
export class Minimap {
  readonly root: HTMLElement;
  private readonly canvas = element("canvas");
  private readonly context: CanvasRenderingContext2D;
  private readonly view: MapView;
  private readonly zoomIn = element("button", "+");
  private readonly zoomOut = element("button", "−");
  private selected = -1;
  /** Written beside the selected player, on a large map */
  label = "";
  private readonly shapeTimes: Int32Array;
  private readonly orbs: Replay["missiles"];
  /** Where the players are at the moment, for clicks */
  private places: { actor: number; x: number; y: number }[] = [];

  constructor(
    private readonly replay: Replay,
    arena: Arena,
    private readonly map: ArenaMap,
    /** The place is in the scene. The actor is the player there, or -1. */
    private readonly onClick: (x: number, z: number, actor: number) => void,
    /** In pixels of the canvas */
    private readonly size = SIZE,
    /** Also small areas and those that move with somebody, as there is room for them */
    private readonly showsAll = false,
  ) {
    const scale = Math.min(2, window.devicePixelRatio);
    this.canvas.width = this.canvas.height = size * scale;
    this.context = this.canvas.getContext("2d")!;
    this.context.scale(scale, scale);
    this.view = new MapView(encounters[replay.bossId]?.arena?.rect ?? rectOf(arena), size, MARGIN);
    this.zoomIn.title = "Zoom in (mouse wheel)";
    this.zoomOut.title = "Zoom out (mouse wheel)";
    this.zoomIn.onclick = () => this.zoomBy(ZOOM_STEP);
    this.zoomOut.onclick = () => this.zoomBy(1 / ZOOM_STEP);
    this.root = element(".minimap", this.canvas, element(".zoom", this.zoomIn, this.zoomOut));
    this.shapeTimes = Int32Array.from(replay.shapes, (shape) => shape.start);
    this.orbs = replay.missiles.filter(({ look }) => look);
    this.zoomBy(1);
    this.listen();
  }

  private listen(): void {
    const { canvas } = this;
    let last: { x: number; y: number } | undefined;
    let distance = 0;
    canvas.onpointerdown = (event) => {
      last = { x: event.clientX, y: event.clientY };
      distance = 0;
      canvas.setPointerCapture(event.pointerId);
    };
    canvas.onpointermove = (event) => {
      if (!last) return;
      const [x, y] = [event.clientX - last.x, event.clientY - last.y];
      last = { x: event.clientX, y: event.clientY };
      distance += Math.hypot(x, y);
      if (distance < DRAG_DISTANCE) return;
      /* the interface can have another size than the canvas */
      const pixels = this.size / canvas.getBoundingClientRect().width;
      this.view.drag(x * pixels, y * pixels);
    };
    canvas.onpointerup = (event) => {
      if (last && distance < DRAG_DISTANCE) this.click(event);
      last = undefined;
    };
    canvas.onpointercancel = () => (last = undefined);
    this.root.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.zoomBy(Math.exp(-event.deltaY * 0.002));
    }, { passive: false });
  }

  private zoomBy(factor: number): void {
    this.view.zoomBy(factor);
    this.root.classList.toggle("zoomed", this.view.zoom > 1);
    this.zoomIn.disabled = !this.view.canZoomIn;
    this.zoomOut.disabled = this.view.zoom === 1;
    /* a disabled button would keep the keys to itself */
    this.zoomIn.blur();
    this.zoomOut.blur();
  }

  private click(event: PointerEvent): void {
    const box = this.canvas.getBoundingClientRect();
    const [mapX, mapY] = [((event.clientX - box.left) / box.width) * this.size, ((event.clientY - box.top) / box.height) * this.size];
    const [x, y] = this.view.toGame(mapX, mapY);
    this.onClick(x * METERS, -y * METERS, this.nearestPlayer(mapX, mapY));
  }

  private nearestPlayer(x: number, y: number): number {
    const [nearest] = this.places.toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    return nearest && Math.hypot(nearest.x - x, nearest.y - y) < PLAYER_REACH * this.grow ? nearest.actor : -1;
  }

  /** A large map has larger marks. */
  private get grow(): number {
    return this.showsAll ? 1.8 : 1;
  }

  update(time: number, views: Dot[], selected: number, bosses: number[]): void {
    const { context } = this;
    if (selected !== this.selected) this.view.lookAtPlayer();
    this.selected = selected;
    const followed = views[selected]?.place.position;
    if (followed) this.view.follow(followed.x / METERS, -followed.z / METERS);
    this.map.wanted = this.view.area;
    context.clearRect(0, 0, this.size, this.size);
    this.drawArena();
    /* without a selected player, the level of the one in the middle of them */
    const levels = views.filter((view) => view.actor.kind === "player").map((view) => view.place.position.y).sort((a, b) => a - b);
    const height = views[selected]?.place.position.y ?? levels[Math.floor(levels.length / 2)] ?? 0;
    this.drawShapes(time, height, views);
    this.drawLinks(time, views);
    this.drawOrbs(time);
    this.places = [];
    if (this.showsAll) for (const view of views) if (view.actor.role === "add" && view.actor.kind === "npc" && view.actor.side === "enemy") this.drawAdd(view, height);
    /* on a large map the bosses are above the players, so that a stack does not hide them */
    const drawBosses = () => bosses.forEach((id) => this.drawEnemy(views[id], height));
    if (!this.showsAll) drawBosses();
    for (const view of views) if (view.actor.kind === "player" && view.actor.id !== selected) this.drawPlayer(view, time, height, false);
    if (views[selected]?.actor.kind === "player") this.drawPlayer(views[selected], time, height, true);
    if (this.showsAll) drawBosses();
  }

  /** The picture can be a bit older than the view, so it has its own place. */
  private drawArena(): void {
    const { picture, shown } = this.map;
    if (!shown) return;
    const [left, top] = this.view.toMap(shown.x - shown.length / 2, shown.y + shown.length / 2);
    const size = shown.length * this.view.scale;
    this.context.drawImage(picture, left, top, size, size);
  }

  private drawShapes(time: number, height: number, views: Dot[]): void {
    const { context } = this;
    const { shapes } = this.replay;
    const isDrawn = (shape: GroundShape) => !shape.isPlayerSkill && shape.style !== "border" && (this.showsAll || (shape.anchor < 0 && Math.max(...shape.size.slice(0, shape.kind === "pie" ? 1 : 2)) > MIN_SHAPE));
    for (let index = indexAt(this.shapeTimes, time), seen = 0; index >= 0 && seen < 400; index--, seen++) {
      const shape = shapes[index];
      if (time > shape.end || !isDrawn(shape) || (shape.onlyFor !== undefined && shape.onlyFor !== this.selected)) continue;
      const anchor = shape.anchor >= 0 ? views[shape.anchor]?.place : undefined;
      if (shape.anchor >= 0 && !anchor?.isVisible) continue;
      const level = anchor ? anchor.position.y : -shape.point[2] * METERS;
      context.globalAlpha = Math.abs(level - height) > SAME_LEVEL ? 0.15 : 0.45;
      context.fillStyle = shape.color;
      this.drawShape(shape, time, anchor);
    }
    context.globalAlpha = 1;
  }

  /** Only those that everybody has to watch */
  private drawOrbs(time: number): void {
    const { context } = this;
    for (const { from, to, start, end, look } of this.orbs) {
      if (start > time) break;
      if (time > end) continue;
      const part = (time - start) / (end - start);
      const [x, y] = this.view.toMap(from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part);
      context.fillStyle = look!.style === "ball" ? look!.color : "#ffffff";
      context.beginPath();
      context.arc(x, y, Math.max(look!.style === "ball" ? 1.6 : 2.6, look!.radius * this.view.scale), 0, Math.PI * 2);
      context.fill();
    }
  }

  private drawShape(shape: GroundShape, time: number, anchor?: Dot["place"]): void {
    const { context } = this;
    const [first, second = 0] = shape.size.map((size) => size * this.view.scale);
    context.save();
    if (shape.limit) {
      const [x, y, radius] = shape.limit;
      context.beginPath();
      if (radius > 0) context.arc(...this.view.toMap(x, y), radius * this.view.scale, 0, Math.PI * 2);
      else {
        for (let corner = 0; corner < 6; corner++) {
          const angle = (corner * Math.PI) / 3;
          context.lineTo(...this.view.toMap(x - Math.cos(angle) * radius, y - Math.sin(angle) * radius));
        }
      }
      context.clip();
    }
    const [x, y] = anchor ? [anchor.position.x / METERS, -anchor.position.z / METERS] : shape.point;
    context.translate(...this.view.toMap(x, y));
    context.rotate(-(shape.rotation === "facing" ? (anchor?.facing ?? 0) : turnAt(shape, time)));
    context.translate((shape.ahead ?? 0) * this.view.scale, 0);
    context.beginPath();
    if (shape.kind === "rectangle") context.rect(-first / 2, -second / 2, first, second);
    else if (shape.kind === "arrow") {
      const [end, wide, head] = [first / 2, second / 2, Math.min(second * 1.2, first / 2)];
      context.moveTo(-end, wide * 0.4);
      for (const [x, y] of [[end - head * 0.72, wide * 0.4], [end - head, wide], [end, 0], [end - head, -wide], [end - head * 0.72, -wide * 0.4], [-end, -wide * 0.4]]) context.lineTo(x, y);
    }
    else if (shape.kind === "pie") {
      const half = (shape.size[1] * Math.PI) / 360;
      const hole = (shape.size[2] ?? 0) * this.view.scale;
      if (hole === 0) context.moveTo(0, 0);
      context.arc(0, 0, first, -half, half);
      if (hole > 0) context.arc(0, 0, hole, half, -half, true);
    } else if (shape.kind === "doughnut") {
      const [inner, outer] = doughnutAt(shape, time).map((radius) => radius * this.view.scale);
      context.arc(0, 0, outer, 0, Math.PI * 2);
      context.moveTo(inner, 0);
      context.arc(0, 0, inner, 0, Math.PI * 2, true);
    } else context.arc(0, 0, radiusAt(shape, time) * this.view.scale, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  private drawLinks(time: number, views: Dot[]): void {
    const { context } = this;
    const placeOf = (end: LinkEnd) => (typeof end === "number" ? views[end]?.place.isVisible && this.place(views[end]) : this.view.toMap(end[0], end[1]));
    context.globalAlpha = 0.8;
    for (const { from, to, start, end, color, width, sweep } of this.replay.links) {
      if (start > time) break;
      const [first, second] = [placeOf(from), placeOf(to)];
      /* one that turns also has an area on the ground */
      if (time > end || sweep || !first || !second) continue;
      context.strokeStyle = color;
      context.lineWidth = Math.max(1.2, width * this.view.scale);
      context.beginPath();
      context.moveTo(...first);
      context.lineTo(...second);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  private place(view: Dot): [number, number] {
    const { position } = view.place;
    return this.view.toMap(position.x / METERS, -position.z / METERS);
  }

  private drawEnemy(view: Dot | undefined, height: number): void {
    if (!view?.place.isVisible) return;
    const { context } = this;
    const [x, y] = this.place(view);
    context.globalAlpha = Math.abs(view.place.position.y - height) > SAME_LEVEL ? 0.3 : view.isPresent ? 1 : 0.5;
    context.fillStyle = "#e0301e";
    context.strokeStyle = "#2a0705";
    context.lineWidth = 1.5;
    const size = 7 * this.grow;
    context.save();
    context.translate(x, y);
    /* on a large map one corner of the square looks where the boss does, and is white */
    if (this.showsAll) context.rotate(-view.place.facing);
    context.beginPath();
    for (let corner = 0; corner < 4; corner++) context.lineTo(Math.cos((corner * Math.PI) / 2) * size, Math.sin((corner * Math.PI) / 2) * size);
    context.closePath();
    context.fill();
    if (this.showsAll) {
      context.fillStyle = "#ffffff";
      context.beginPath();
      context.moveTo(size, 0);
      context.lineTo(size / 2, size / 2);
      context.lineTo(size / 2, -size / 2);
      context.fill();
    }
    context.beginPath();
    for (let corner = 0; corner < 4; corner++) context.lineTo(Math.cos((corner * Math.PI) / 2) * size, Math.sin((corner * Math.PI) / 2) * size);
    context.closePath();
    context.stroke();
    context.restore();
    context.globalAlpha = 1;
  }

  /** A dot, so that it is not taken for the boss */
  private drawAdd(view: Dot, height: number): void {
    if (!view.place.isVisible) return;
    const { context } = this;
    const [x, y] = this.place(view);
    context.globalAlpha = Math.abs(view.place.position.y - height) > SAME_LEVEL ? 0.3 : view.isPresent ? 1 : 0.5;
    context.fillStyle = "#ff9a1f";
    context.strokeStyle = "#2a1405";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x, y, 4 * this.grow, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    this.drawFacing(x, y, view.place.facing, 4 * this.grow, "#ff9a1f");
    context.globalAlpha = 1;
  }

  /** A tip in front of the mark, to where it looks */
  private drawFacing(x: number, y: number, facing: number, radius: number, color: string): void {
    const { context } = this;
    context.save();
    context.translate(x, y);
    context.rotate(-facing);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(radius * 1.9, 0);
    context.lineTo(radius * 0.9, radius * 0.55);
    context.lineTo(radius * 0.9, -radius * 0.55);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }

  private drawPlayer(view: Dot, time: number, height: number, isSelected: boolean): void {
    if (!view.place.isVisible) return;
    const { context } = this;
    const [x, y] = this.place(view);
    this.places.push({ actor: view.actor.id, x, y });
    const life = valueAt(view.actor.life, time, LifeState.Alive);
    /* on another platform */
    context.globalAlpha = Math.abs(view.place.position.y - height) > SAME_LEVEL ? 0.28 : 1;
    context.save();
    context.translate(x, y);
    context.rotate(-view.place.facing);
    context.fillStyle = life === LifeState.Dead ? "#5a5a5a" : life === LifeState.Down ? "#4a90ff" : (PROFESSION_COLORS[view.actor.profession] ?? "#ffffff");
    context.strokeStyle = isSelected ? "#ffffff" : "#11100e";
    context.lineWidth = isSelected ? 1.8 : 1.2;
    const size = (isSelected ? 8 : 6) * this.grow;
    context.beginPath();
    context.moveTo(size, 0);
    context.lineTo(-size * 0.75, size * 0.7);
    context.lineTo(-size * 0.35, 0);
    context.lineTo(-size * 0.75, -size * 0.7);
    context.closePath();
    /* on a large map the even subgroups are hollow: a dark middle and a rim in the color */
    if (this.showsAll && view.actor.subgroup % 2 === 0) {
      const color = context.fillStyle;
      if (isSelected) {
        context.lineWidth = 7;
        context.stroke();
      }
      context.fillStyle = "#11100e";
      context.fill();
      context.strokeStyle = color;
      context.lineWidth = 3.5;
      context.stroke();
    } else {
      context.fill();
      context.stroke();
    }
    context.restore();
    context.globalAlpha = 1;
    if (isSelected && this.label) this.drawLabel(x, y);
  }

  private drawLabel(x: number, y: number): void {
    const { context } = this;
    context.font = "700 18px 'Alegreya Sans', sans-serif";
    context.textAlign = "center";
    context.lineWidth = 4;
    context.strokeStyle = "#000000";
    context.fillStyle = "#ffffff";
    const half = context.measureText(this.label).width / 2 + 4;
    const at = Math.min(this.size - half, Math.max(half, x));
    const top = y < 40 ? y + 34 : y - 20;
    context.strokeText(this.label, at, top);
    context.fillText(this.label, at, top);
  }
}
