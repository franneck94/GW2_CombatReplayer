/* Two logs of the same boss side by side, each on its map with its own timeline. Both run at their own length, and are sought together. */
import type { WebGLRenderer } from "three";
import { DamageMeter, type MeterValue } from "../hud/damage-meter.ts";
import { DamageWindow } from "../hud/damage-window.ts";
import { TargetFrame } from "../hud/target-frame.ts";
import { element, formatTime } from "../hud/dom.ts";
import { makeDraggable } from "../hud/draggable.ts";
import { aliasesOf, buyersOf } from "../hud/names.ts";
import { Timeline } from "../hud/timeline.ts";
import { Tooltip } from "../hud/tooltip.ts";
import type { Actor, Replay } from "../replay/model.ts";
import { CompareMap, createMapRenderer } from "./compare-map.ts";
import { Player, SPEEDS } from "./player.ts";
import { loadSettings } from "./settings.ts";

const MAX_FRAME = 250;

interface Side {
  map: CompareMap;
  player: Player;
  timeline: Timeline;
  meter: DamageMeter;
  damageWindow: DamageWindow;
  targetFrame: TargetFrame;
}

function titleOf(replay: Replay): HTMLElement {
  const date = replay.startedAt > 0 ? new Date(replay.startedAt * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
  const result = element(`span.result.${replay.isSuccess ? "kill" : "wipe"}`, replay.isSuccess ? "Kill" : "Not killed");
  return element(".compare-title", element("strong", replay.name), replay.mode ? element("span.mode", replay.mode) : undefined, result, element("span.details", `${formatTime(replay.end)} · ${date}`));
}

/** The memory of the graphics card, which is otherwise only free much later */
function release(renderer: WebGLRenderer, maps: CompareMap[]): void {
  for (const map of maps) map.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
}

export class CompareScreen {
  readonly root = element(".compare-screen");
  private readonly sides: Side[] = [];
  private readonly playButton = element("button.play");
  private readonly speed = element("select.speed");
  private readonly skip = loadSettings().skipSeconds * 1000;
  private readonly cleanup = new AbortController();
  private isPlaying = true;
  private lastFrame = 0;
  private readonly names: ((actor: number) => string)[] = [];
  private isClosed = false;

  static async create(replays: [Replay, Replay], onClose: () => void, onProgress: (percent: number) => void): Promise<CompareScreen> {
    const renderer = createMapRenderer();
    const maps: CompareMap[] = [];
    /* the screen only exists after the maps */
    let screen: CompareScreen | undefined;
    try {
      for (const [index, replay] of replays.entries()) maps.push(await CompareMap.create(renderer, replay, (actor) => screen?.select(index, actor), (percent) => onProgress(Math.round((index * 100 + percent) / replays.length))));
      screen = new CompareScreen(renderer, replays, maps, onClose);
      return screen;
    } catch (error) {
      release(renderer, maps);
      throw error;
    }
  }

  private constructor(private readonly renderer: WebGLRenderer, replays: Replay[], maps: CompareMap[], onClose: () => void) {
    const settings = loadSettings();
    /* one for both, as dragged windows can go anywhere */
    const floating = element(".hud.compare-hud");
    const columns = replays.map((replay, index) => this.buildSide(index, replay, maps[index], floating, settings.hidesNames));

    const close = element("button.close", "← Logs");
    close.onclick = onClose;
    this.playButton.title = "Play or pause both (space or P)";
    this.playButton.onclick = () => this.toggle();
    for (const speed of SPEEDS) this.speed.append(new Option(`${speed}×`, String(speed)));
    this.speed.title = "Speed of both (arrow up and down)";
    this.speed.value = "1";
    this.speed.onchange = () => {
      this.setSpeed(Number(this.speed.value));
      this.speed.blur();
    };
    this.root.append(element(".compare-controls", close, this.playButton, this.speed), element(".compare-sides", ...columns), floating);
    const names = replays.map((replay) => replay.skillNames);
    floating.append(new Tooltip(this.root, (skill) => names[0][skill] ?? names[1][skill] ?? "").root);
    window.addEventListener("keydown", (event) => this.onKey(event), { signal: this.cleanup.signal });
    this.showState();
    requestAnimationFrame((now) => this.frame(now));
  }

  private buildSide(index: number, replay: Replay, map: CompareMap, floating: HTMLElement, hidesNames: boolean): HTMLElement {
    const player = new Player(replay.start, replay.end);
    const aliases = aliasesOf(replay.actors);
    const buyers = buyersOf(replay.actors);
    const nameOf = (actor: Actor) => (hidesNames || buyers.has(actor.id) ? aliases.get(actor.id) : undefined) ?? actor.name;
    const timeline = new Timeline(replay, player, (actor) => nameOf(replay.actors[actor]));
    timeline.setSkip(this.skip / 1000);
    /* a click or a drag on one takes the other one to the same second, at most to its end. The timeline has sought by then. */
    const follow = ({ buttons }: PointerEvent) => {
      if (buttons === 0) return;
      for (const { player: other } of this.sides) if (other !== player) other.seek(other.start + player.time - player.start);
    };
    timeline.root.addEventListener("pointerdown", follow);
    timeline.root.addEventListener("pointermove", follow);

    const damageWindow = new DamageWindow(replay, nameOf);
    let value: MeterValue = "damage";
    let isOpen = false;
    const toggle = element("button.compare-dps", "DPS");
    toggle.title = "Damage, CC, boons and mechanics of this log";
    const show = () => {
      meter.show(isOpen ? "boss" : "off", value);
      toggle.setAttribute("aria-pressed", String(isOpen));
    };
    let target: "boss" | "all" = "boss";
    const meter: DamageMeter = new DamageMeter(
      replay,
      (mode) => {
        isOpen = mode !== "off";
        if (mode !== "off") target = mode;
        meter.show(mode, value);
        toggle.setAttribute("aria-pressed", String(isOpen));
      },
      (next) => {
        value = next;
        meter.show(target, value);
      },
      (actor) => this.select(index, actor),
      (actor) => damageWindow.toggle(actor),
    );
    meter.setNames(nameOf);
    /* the tabs fill the head, so there is hardly anything left to grab */
    meter.head.prepend(element("span.compare-grip", `⠿ ${index === 0 ? "Left" : "Right"} log, drag to move`));
    toggle.onclick = () => {
      isOpen = !isOpen;
      show();
      /* or space would press it again */
      toggle.blur();
    };
    show();

    const targetFrame = new TargetFrame((skill) => replay.skillNames[skill] ?? "");
    const home = element(".hud.compare-hud", targetFrame.root, meter.root, damageWindow.root);
    for (const window_ of [meter, damageWindow]) makeDraggable(window_.root, window_.head, { home, floating, place: null, onPlace: () => {}, signal: this.cleanup.signal });
    const title = titleOf(replay);
    title.append(toggle);
    this.sides.push({ map, player, timeline, meter, damageWindow, targetFrame });
    this.names[index] = (actor) => `${nameOf(replay.actors[actor])} · ${replay.actors[actor].spec}`;
    return element(".compare-side", title, element(".compare-map", element(".compare-column", map.minimap.root, timeline.root), home));
  }

  /** A click on the same player again, or beside all of them, ends it. */
  private select(index: number, actor: number): void {
    const { map, meter } = this.sides[index];
    map.selected = map.selected === actor ? -1 : actor;
    map.minimap.label = map.selected < 0 ? "" : this.names[index](map.selected);
    meter.select(map.selected);
  }

  close(): void {
    this.isClosed = true;
    this.cleanup.abort();
    release(this.renderer, this.sides.map(({ map }) => map));
    this.root.remove();
  }

  private toggle(): void {
    this.isPlaying = !this.isPlaying;
    /* after both ended it starts again */
    if (this.isPlaying && this.sides.every(({ player }) => player.time >= player.end)) for (const { player } of this.sides) player.seek(player.start);
    if (!this.isPlaying) for (const { player } of this.sides) player.pause();
    this.showState();
  }

  private setSpeed(speed: number): void {
    for (const { player } of this.sides) player.setSpeed(speed);
    this.speed.value = String(speed);
  }

  private showState(): void {
    this.playButton.textContent = this.isPlaying ? "❚❚" : "▶";
  }

  private onKey(event: KeyboardEvent): void {
    if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.altKey || event.metaKey) return;
    const step = event.shiftKey ? 1000 : this.skip;
    const seek = (by: number) => this.sides.forEach(({ player }) => player.seek(player.time + by));
    const changeSpeed = (steps: number) => {
      const [{ player }] = this.sides;
      this.setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(player.speed) + steps))]);
    };
    const actions: Record<string, () => void> = {
      Space: () => this.toggle(),
      KeyP: () => this.toggle(),
      ArrowLeft: () => seek(-step),
      ArrowRight: () => seek(step),
      ArrowUp: () => changeSpeed(1),
      ArrowDown: () => changeSpeed(-1),
    };
    if (!actions[event.code]) return;
    actions[event.code]();
    event.preventDefault();
  }

  private frame(now: number): void {
    if (this.isClosed) return;
    requestAnimationFrame((next) => this.frame(next));
    const elapsed = Math.min(MAX_FRAME, this.lastFrame === 0 ? 0 : now - this.lastFrame);
    this.lastFrame = now;
    for (const { map, player, timeline, meter, damageWindow, targetFrame } of this.sides) {
      /* one that ended and was taken back goes on with the other one */
      if (this.isPlaying && !player.isPlaying && player.time < player.end) player.play();
      player.advance(elapsed);
      map.draw(player.time);
      const { target } = map;
      targetFrame.setActor(target?.actor);
      targetFrame.update(player.time, target?.isPresent ?? false);
      timeline.update();
      meter.update(player.time);
      damageWindow.update(player.time, meter.target);
    }
    if (this.isPlaying && this.sides.every(({ player }) => player.time >= player.end)) {
      this.isPlaying = false;
      this.showState();
    }
  }
}
