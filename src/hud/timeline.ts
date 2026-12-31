import { SPEEDS, type Player } from "../app/player.ts";
import { LifeState, type Highlight, type Replay } from "../replay/model.ts";
import { bossHealthAt } from "../replay/tracks.ts";
import { element, formatTime, setStyle, setText } from "./dom.ts";

const CHART_WIDTH = 1200;
const CHART_HEIGHT = 34;
/** As a part of the fight, how close the mouse has to be to a mark of a single moment */
const POINT_REACH = 0.004;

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

  constructor(
    private readonly replay: Replay,
    private readonly player: Player,
    private readonly nameOf: (actor: number) => string,
    ...controls: HTMLElement[]
  ) {
    this.track = element(".track", this.drawHealth(), ...this.buildPhases(), ...this.buildHighlights(), ...this.buildMarks(), this.head, this.hint);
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
    setStyle(this.head, "left", `${(this.toPart(time) * 100).toFixed(3)}%`);
  }

  private showState(): void {
    setText(this.playButton, this.player.isPlaying ? "❚❚" : "▶");
    this.speed.value = String(this.player.speed);
    this.update();
  }

  private toPart(time: number): number {
    return (time - this.replay.start) / (this.replay.end - this.replay.start);
  }

  private listen(): void {
    const timeAt = (event: PointerEvent) => {
      const { left, width } = this.track.getBoundingClientRect();
      const part = Math.max(0, Math.min(1, (event.clientX - left) / width));
      return this.replay.start + part * (this.replay.end - this.replay.start);
    };
    let isDragging = false;
    this.track.onpointerdown = (event) => {
      isDragging = true;
      this.track.setPointerCapture(event.pointerId);
      this.player.seek(timeAt(event));
    };
    this.track.onpointermove = (event) => {
      const time = timeAt(event);
      const phase = this.replay.phases.findLast((entry) => entry.start <= time && time <= entry.end);
      const health = bossHealthAt(this.replay, time);
      setText(this.hint, [formatTime(time), health === undefined ? undefined : `${health.toFixed(1)}%`, phase && (phase.name === "CC" ? withDuration(phase) : phase.name), ...this.highlightsAt(time)].filter(Boolean).join(" · "));
      setStyle(this.hint, "left", `${this.toPart(time) * 100}%`);
      if (isDragging) this.player.seek(time);
    };
    this.track.onpointerup = this.track.onpointercancel = () => (isDragging = false);
  }

  /** What is marked at this time, with those whom it got */
  private highlightsAt(time: number): string[] {
    const reach = (this.replay.end - this.replay.start) * POINT_REACH;
    const isNear = ({ start, end }: Highlight) => (start === end ? Math.abs(time - start) <= reach : start <= time && time <= end);
    const texts = (this.replay.highlights ?? []).filter(isNear).map((highlight) => {
      const { name, players } = highlight;
      const text = name.startsWith("Defiance bar") ? withDuration(highlight) : name;
      return players ? `${text}: ${players.map(this.nameOf).join(", ")}` : text;
    });
    return [...new Set(texts)];
  }

  /** The bosses one after the other, as a line that falls */
  private drawHealth(): HTMLCanvasElement {
    const canvas = element("canvas.chart");
    canvas.width = CHART_WIDTH;
    canvas.height = CHART_HEIGHT;
    const context = canvas.getContext("2d")!;
    const { start, end } = this.replay;
    if (bossHealthAt(this.replay, start) === undefined) return canvas;
    context.fillStyle = "rgba(196, 52, 34, 0.42)";
    context.strokeStyle = "rgba(255, 128, 96, 0.9)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, CHART_HEIGHT);
    for (let x = 0; x <= CHART_WIDTH; x++) {
      const time = start + (x / CHART_WIDTH) * (end - start);
      const health = bossHealthAt(this.replay, time)!;
      context.lineTo(x, CHART_HEIGHT - (health / 100) * (CHART_HEIGHT - 2));
    }
    context.stroke();
    context.lineTo(CHART_WIDTH, CHART_HEIGHT);
    context.fill();
    return canvas;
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
