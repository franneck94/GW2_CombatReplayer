/* Two logs of the same boss side by side, each on its map with its own timeline. Both run at their own length. */
import type { WebGLRenderer } from "three";
import { element, formatTime } from "../hud/dom.ts";
import { aliasesOf } from "../hud/names.ts";
import { Timeline } from "../hud/timeline.ts";
import type { Replay } from "../replay/model.ts";
import { CompareMap, createMapRenderer } from "./compare-map.ts";
import { Player, SPEEDS } from "./player.ts";
import { loadSettings } from "./settings.ts";

const MAX_FRAME = 250;

interface Side {
  map: CompareMap;
  player: Player;
  timeline: Timeline;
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
  private isClosed = false;

  static async create(replays: [Replay, Replay], onClose: () => void, onProgress: (percent: number) => void): Promise<CompareScreen> {
    const renderer = createMapRenderer();
    const maps: CompareMap[] = [];
    try {
      for (const [index, replay] of replays.entries()) maps.push(await CompareMap.create(renderer, replay, (percent) => onProgress(Math.round((index * 100 + percent) / replays.length))));
      return new CompareScreen(renderer, replays, maps, onClose);
    } catch (error) {
      release(renderer, maps);
      throw error;
    }
  }

  private constructor(private readonly renderer: WebGLRenderer, replays: Replay[], maps: CompareMap[], onClose: () => void) {
    const columns = replays.map((replay, index) => {
      const player = new Player(replay.start, replay.end);
      const aliases = aliasesOf(replay.actors);
      const timeline = new Timeline(replay, player, (actor) => aliases.get(actor) ?? replay.actors[actor].spec);
      timeline.setSkip(this.skip / 1000);
      this.sides.push({ map: maps[index], player, timeline });
      return element(".compare-side", titleOf(replay), element(".compare-map", maps[index].minimap.root), timeline.root);
    });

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
    this.root.append(element(".compare-controls", close, this.playButton, this.speed), element(".compare-sides", ...columns));
    window.addEventListener("keydown", (event) => this.onKey(event), { signal: this.cleanup.signal });
    this.showState();
    requestAnimationFrame((now) => this.frame(now));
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
    for (const { map, player, timeline } of this.sides) {
      /* one that ended and was taken back goes on with the other one */
      if (this.isPlaying && !player.isPlaying && player.time < player.end) player.play();
      player.advance(elapsed);
      map.draw(player.time);
      timeline.update();
    }
    if (this.isPlaying && this.sides.every(({ player }) => player.time >= player.end)) {
      this.isPlaying = false;
      this.showState();
    }
  }
}
