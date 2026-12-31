import { SPEEDS, type Player } from "../app/player.ts";
import { LifeState, type Highlight, type Replay } from "../replay/model.ts";
import { bossHealthAt } from "../replay/tracks.ts";
import { element, formatTime, setStyle, setText } from "./dom.ts";

const CHART_WIDTH = 1200;
const CHART_HEIGHT = 34;
/** As a part of the fight, how close the mouse has to be to a mark of a single moment */
const POINT_REACH = 0.004;
/** In milliseconds, zoomed in all the way the timeline shows this much */
const SHORTEST_VIEW = 10_000;
/** How much one pixel of the mouse wheel zooms */
const WHEEL_ZOOM = 0.002;
/** A wheel that counts in lines goes this many pixels for each */
const WHEEL_LINE = 40;

/** What of the fight the timeline shows: 1 / zoom of it, from offset, as a part of the fight */
export interface View {
  zoom: number;
  offset: number;
}

/** The view from this offset, kept within the fight */
export const viewFrom = (zoom: number, offset: number): View => ({ zoom, offset: Math.max(0, Math.min(1 - 1 / zoom, offset)) });

/** Zooms so that what is at this place of the timeline, from 0 at its left to 1 at its right, stays there */
export function zoomAt({ zoom, offset }: View, place: number, factor: number, most: number): View {
  const next = Math.max(1, Math.min(most, zoom * factor));
  return viewFrom(next, offset + place / zoom - place / next);
}

/** How long a defiance bar was up, behind its name */
const withDuration = ({ name, start, end }: { name: string; start: number; end: number }) => `${name} (${((end - start) / 1000).toFixed(1)} s)`;

/** The bar at the bottom with the phases, the health of the boss, its weaknesses and mechanics, and who was down when */
export class Timeline {
  readonly root: HTMLElement;
  private readonly playButton = element("button.play");
  private readonly backButton = element("button.skip");
  private readonly forwardButton = element("button.skip");
  private readonly clock = element("span.clock");
  private readonly speed = element("select.speed");
  private readonly head = element(".head");
  private readonly hint = element(".hint");
  private readonly track: HTMLElement;
  /** As wide as the whole fight, shifted so that the view is what can be seen of it */
  private readonly strip: HTMLElement;
  private readonly chart = element("canvas.chart");
  private readonly phases: HTMLElement[];
  private view: View = { zoom: 1, offset: 0 };
  private shownTime = Number.NaN;

  constructor(
    private readonly replay: Replay,
    private readonly player: Player,
    private readonly nameOf: (actor: number) => string,
    ...controls: HTMLElement[]
  ) {
    this.phases = this.buildPhases();
    this.strip = element(".strip", ...this.phases, ...this.buildHighlights(), ...this.buildMarks(), this.head);
    this.track = element(".track", element(".view", this.chart, this.strip), this.hint);
    this.drawHealth();
    for (const speed of SPEEDS) this.speed.append(new Option(`${speed}×`, String(speed)));
    this.speed.title = "Speed (arrow up and down)";
    this.speed.onchange = () => {
      player.setSpeed(Number(this.speed.value));
      this.speed.blur();
    };
    this.playButton.title = "Play or pause (space or P, in the view Free cam only P)";
    this.playButton.onclick = () => player.toggle();
    this.root = element(".timeline", element(".controls", this.backButton, this.playButton, this.forwardButton, this.clock, this.speed), this.track, element(".controls", ...controls));
    this.listen();
    player.onChange(() => this.showState());
    this.showState();
  }

  /** How far the two buttons beside play go */
  setSkip(seconds: number): void {
    setText(this.backButton, `−${seconds}`);
    setText(this.forwardButton, `+${seconds}`);
    this.backButton.title = `${seconds} s back (arrow left)`;
    this.forwardButton.title = `${seconds} s forward (arrow right)`;
    this.backButton.onclick = () => this.player.seek(this.player.time - seconds * 1000);
    this.forwardButton.onclick = () => this.player.seek(this.player.time + seconds * 1000);
  }

  update(): void {
    const { time } = this.player;
    setText(this.clock, `${formatTime(time, true)} / ${formatTime(this.replay.end)}`);
    const part = this.toPart(time);
    setStyle(this.head, "left", `${(part * 100).toFixed(3)}%`);
    if (time === this.shownTime) return;
    /* it goes along with the playhead, except when you scrolled away from it while it plays */
    const follows = !this.player.isPlaying || this.isShown(this.toPart(this.shownTime));
    this.shownTime = time;
    if (follows && !this.isShown(part)) this.show(viewFrom(this.view.zoom, part - 0.1 / this.view.zoom));
  }

  private isShown(part: number): boolean {
    const { zoom, offset } = this.view;
    return part >= offset - 1e-9 && part <= offset + 1 / zoom + 1e-9;
  }

  private show(view: View): void {
    const { zoom, offset } = view;
    if (zoom === this.view.zoom && offset === this.view.offset) return;
    this.view = view;
    setStyle(this.strip, "width", `${zoom * 100}%`);
    setStyle(this.strip, "left", `${-offset * zoom * 100}%`);
    /* the name of a phase stays in sight while the phase is */
    this.replay.phases.forEach((phase, index) => {
      const start = this.toPart(phase.start);
      const length = this.toPart(phase.end) - start;
      const hidden = length > 0 ? Math.max(0, Math.min(1, (offset - start) / length)) : 0;
      setStyle(this.phases[index].firstElementChild as HTMLElement, "left", `calc(${hidden * 100}% + 5px)`);
    });
    this.drawHealth();
  }

  private showState(): void {
    setText(this.playButton, this.player.isPlaying ? "❚❚" : "▶");
    this.speed.value = String(this.player.speed);
    this.update();
  }

  private toPart(time: number): number {
    return (time - this.replay.start) / (this.replay.end - this.replay.start);
  }

  /** Where the pointer is on the timeline, from 0 at its left to 1 at its right */
  private placeOf({ clientX }: MouseEvent): number {
    const { left, width } = this.track.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - left) / width));
  }

  private timeAt(event: MouseEvent): number {
    const part = this.view.offset + this.placeOf(event) / this.view.zoom;
    return this.replay.start + part * (this.replay.end - this.replay.start);
  }

  private showHint(event: MouseEvent): void {
    const time = this.timeAt(event);
    const phase = this.replay.phases.findLast((entry) => entry.start <= time && time <= entry.end);
    const health = bossHealthAt(this.replay, time);
    setText(this.hint, [formatTime(time), health === undefined ? undefined : `${health.toFixed(1)}%`, phase && (phase.name === "CC" ? withDuration(phase) : phase.name), ...this.highlightsAt(time)].filter(Boolean).join(" · "));
    setStyle(this.hint, "left", `${this.placeOf(event) * 100}%`);
  }

  private listen(): void {
    let isDragging = false;
    this.track.onpointerdown = (event) => {
      isDragging = true;
      this.track.setPointerCapture(event.pointerId);
      this.player.seek(this.timeAt(event));
    };
    this.track.onpointermove = (event) => {
      this.showHint(event);
      if (isDragging) this.player.seek(this.timeAt(event));
    };
    this.track.onpointerup = this.track.onpointercancel = () => (isDragging = false);
    this.track.onwheel = (event) => {
      event.preventDefault();
      const pixels = event.deltaMode === 0 ? 1 : WHEEL_LINE;
      const { zoom, offset } = this.view;
      /* with shift or sideways it scrolls, a whole turn of the wheel by about a tenth of what is shown */
      if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        const by = (event.deltaX || event.deltaY) * pixels;
        this.show(viewFrom(zoom, offset + by / this.track.clientWidth / zoom));
      } else {
        const most = Math.max(1, (this.replay.end - this.replay.start) / SHORTEST_VIEW);
        this.show(zoomAt(this.view, this.placeOf(event), Math.exp(-event.deltaY * pixels * WHEEL_ZOOM), most));
      }
      this.showHint(event);
    };
  }

  /** What is marked at this time, with those whom it got */
  private highlightsAt(time: number): string[] {
    const reach = ((this.replay.end - this.replay.start) * POINT_REACH) / this.view.zoom;
    const isNear = ({ start, end }: Highlight) => (start === end ? Math.abs(time - start) <= reach : start <= time && time <= end);
    const texts = (this.replay.highlights ?? []).filter(isNear).map((highlight) => {
      const { name, players } = highlight;
      const text = name.startsWith("Defiance bar") ? withDuration(highlight) : name;
      return players ? `${text}: ${players.map(this.nameOf).join(", ")}` : text;
    });
    return [...new Set(texts)];
  }

  /** The bosses one after the other, as a line that falls */
  private drawHealth(): void {
    const canvas = this.chart;
    canvas.width = CHART_WIDTH;
    canvas.height = CHART_HEIGHT;
    const context = canvas.getContext("2d")!;
    if (bossHealthAt(this.replay, this.replay.start) === undefined) return;
    /* only what is shown, so that it stays sharp when zoomed in */
    const length = this.replay.end - this.replay.start;
    const start = this.replay.start + this.view.offset * length;
    context.fillStyle = "rgba(196, 52, 34, 0.42)";
    context.strokeStyle = "rgba(255, 128, 96, 0.9)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, CHART_HEIGHT);
    for (let x = 0; x <= CHART_WIDTH; x++) {
      const time = start + (x / CHART_WIDTH) * (length / this.view.zoom);
      const health = bossHealthAt(this.replay, time)!;
      context.lineTo(x, CHART_HEIGHT - (health / 100) * (CHART_HEIGHT - 2));
    }
    context.stroke();
    context.lineTo(CHART_WIDTH, CHART_HEIGHT);
    context.fill();
  }

  private buildPhases(): HTMLElement[] {
    return this.replay.phases.map((phase) => {
      const node = element(`.phase${phase.isExtra ? ".inner" : ""}${phase.isPlain ? ".plain" : ""}`, element("span", phase.name));
      setStyle(node, "left", `${this.toPart(phase.start) * 100}%`);
      setStyle(node, "width", `${(this.toPart(phase.end) - this.toPart(phase.start)) * 100}%`);
      return node;
    });
  }

  private buildHighlights(): HTMLElement[] {
    return (this.replay.highlights ?? []).map((highlight) => {
      const node = element(`.highlight${highlight.color ? ".mechanic" : ""}${highlight.start === highlight.end ? ".point" : ""}`);
      if (highlight.color) setStyle(node, "--color", highlight.color);
      setStyle(node, "left", `${this.toPart(highlight.start) * 100}%`);
      setStyle(node, "width", `${(this.toPart(highlight.end) - this.toPart(highlight.start)) * 100}%`);
      return node;
    });
  }

  private buildMarks(): HTMLElement[] {
    return this.replay.actors
      .filter((actor) => actor.kind === "player")
      .flatMap((actor) =>
        [...actor.life.times].flatMap((time, index) => {
          const state = actor.life.values[index];
          if (state === LifeState.Alive) return [];
          const mark = element(`.mark.${state === LifeState.Dead ? "dead" : "down"}`);
          setStyle(mark, "left", `${this.toPart(time) * 100}%`);
          /* read at the pointing, as names can be hidden later in the settings */
          mark.onpointerenter = () => (mark.title = `${this.nameOf(actor.id)} (${actor.spec}) ${state === LifeState.Dead ? "died" : "is downed"} at ${formatTime(time)}`);
          return [mark];
        }),
      );
  }
}
