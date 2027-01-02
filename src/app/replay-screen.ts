import { BossIntro, loadBossPicture } from "../hud/boss-intro.ts";
import { CombatText } from "../hud/combat-text.ts";
import { DamageMeter } from "../hud/damage-meter.ts";
import { DamageWindow } from "../hud/damage-window.ts";
import { element, formatTime } from "../hud/dom.ts";
import { makeDraggable } from "../hud/draggable.ts";
import { EventFeed } from "../hud/event-feed.ts";
import { Labels } from "../hud/labels.ts";
import { Minimap } from "../hud/minimap.ts";
import { aliasesOf, buyersOf } from "../hud/names.ts";
import { PhaseBanner } from "../hud/phase-banner.ts";
import { SkillBarView } from "../hud/skill-bar-view.ts";
import { buildSkillIcons } from "../hud/skill-icons.ts";
import { SquadPanel } from "../hud/squad-panel.ts";
import { AllyBars } from "../hud/ally-bar.ts";
import { TargetFrame } from "../hud/target-frame.ts";
import { Timeline } from "../hud/timeline.ts";
import { Tooltip } from "../hud/tooltip.ts";
import { Broadcast } from "../replay/broadcast.ts";
import type { Actor, ActorRole, Replay } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import type { CameraMode } from "../scene/camera-rig.ts";
import { World } from "../scene/world.ts";
import { nextFrameDue, Player } from "./player.ts";
import { copyScreenshot } from "./screenshot.ts";
import { buildSettings, loadSettings, type Settings } from "./settings.ts";

const TARGET_INTERVAL = 250;
/** For how long the last target stays the target */
const TARGET_MEMORY = 12_000;
const CLICK_DISTANCE = 5;
const MAX_FRAME = 250;
/** The broadcast is also behind a player, but chooses them by itself. */
type ViewMode = CameraMode | "broadcast";
const CAMERAS: [mode: ViewMode, label: string, title: string][] = [
  ["follow", "Player", "Behind the selected player"],
  ["broadcast", "Broadcast", "Always behind the player with the highest DPS of the last 10 seconds. Selecting a player ends it"],
  ["free", "Free cam", "A free camera, drag to look around. W A S D fly where it looks, space goes up and shift down"],
  ["top", "Map", "From above"],
];

/** The settings that hide some of the actors */
const ROLES: [setting: keyof Settings, role: ActorRole][] = [["showsIllusions", "illusion"], ["showsPets", "pet"], ["showsSpirits", "spirit"], ["showsAdds", "add"]];

/** Everything that is visible while a log is open */
export class ReplayScreen {
  readonly root = element(".replay-screen");
  readonly player: Player;
  private readonly settings = loadSettings();
  private readonly aliases: Map<number, string>;
  private readonly buyers: Set<number>;
  private readonly skillBar: SkillBarView;
  private readonly targetFrame: TargetFrame;
  private readonly allyBars: AllyBars;
  private readonly squad: SquadPanel;
  private readonly meter: DamageMeter;
  private readonly damageWindow: DamageWindow;
  /** The players that were clicked away in the squad panel */
  private readonly hiddenPlayers = new Set<number>();
  private readonly minimap: Minimap;
  private readonly feed: EventFeed;
  private readonly timeline: Timeline;
  private readonly phaseBanner: PhaseBanner;
  private readonly bossIntro: BossIntro;
  private readonly labels: Labels;
  private readonly combatText: CombatText;
  private readonly hud: HTMLElement;
  private readonly cameraButtons = new Map<ViewMode, HTMLButtonElement>();
  private readonly behindButton = element("button.behind", "Behind");
  private readonly cleanup = new AbortController();
  /** Put the windows where the user dragged them */
  private readonly placeMeter: () => void;
  private readonly placeDamageWindow: () => void;
  private readonly broadcast: Broadcast;
  private viewMode: ViewMode = "follow";
  private selected: number;
  /** A target that was clicked, otherwise it is chosen by what the player hits */
  private chosenTarget = -1;
  private target = -1;
  private lastTargetSearch = Number.NaN;
  private lastFrame = 0;
  private frameDue = 0;
  private isClosed = false;
  private readonly screenshotButton = element("button.screenshot", "📷");

  static async create(container: HTMLElement, replay: Replay, onClose: () => void, onProgress?: (percent: number) => void): Promise<ReplayScreen> {
    const stage = element(".stage");
    /* the scene needs to know its size */
    container.append(stage);
    try {
      const [world, picture] = await Promise.all([World.create(stage, replay, onProgress), loadBossPicture(replay.encounter)]);
      const screen = new ReplayScreen(replay, world, picture, stage, onClose);
      world.warmUp();
      return screen;
    } catch (error) {
      stage.remove();
      throw error;
    }
  }

  private constructor(
    private readonly replay: Replay,
    private readonly world: World,
    picture: HTMLImageElement | undefined,
    stage: HTMLElement,
    onClose: () => void,
  ) {
    this.player = new Player(replay.start, replay.end);
    this.aliases = aliasesOf(replay.actors);
    this.buyers = buyersOf(replay.actors);
    this.broadcast = new Broadcast(replay);
    const skillName = (skill: number) => replay.skillNames[skill] ?? "";
    const seek = (time: number) => this.player.seek(time);
    const select = (actor: number) => this.select(actor);
    this.skillBar = new SkillBarView(skillName);
    this.targetFrame = new TargetFrame(skillName);
    this.allyBars = new AllyBars(replay);
    this.squad = new SquadPanel(replay, select, (actor) => this.togglePlayer(actor));
    this.minimap = new Minimap(replay, world.arena, world.map, (x, z, actor) => this.visit(x, z, actor));
    this.feed = new EventFeed(replay, (actor) => this.nameOf(actor), (actor) => world.isWanted(actor), seek);
    this.labels = new Labels(world, replay.bosses);
    this.combatText = new CombatText(replay, world);
    this.phaseBanner = new PhaseBanner(replay.phases);
    this.bossIntro = new BossIntro(picture);
    this.timeline = new Timeline(replay, this.player, (actor) => this.nameOf(replay.actors[actor]), ...this.buildCameraButtons(), this.buildScreenshotButton());
    const settings = buildSettings(this.settings, () => this.applySettings());
    this.meter = new DamageMeter(replay, (mode) => settings.setDamageMeter(mode), (value) => settings.setMeterValue(value), select, (actor) => this.damageWindow.toggle(actor));
    this.damageWindow = new DamageWindow(replay, (actor) => this.nameOf(actor));

    const close = element("button.close", "← Logs");
    close.onclick = onClose;
    const result = element(`span.result.${replay.isSuccess ? "kill" : "wipe"}`, replay.isSuccess ? "Kill" : "Not killed");
    const mode = replay.mode && replay.mode !== "NM" ? element("span.mode", replay.mode) : undefined;
    if (mode) Object.assign(mode, { title: replay.mode === "LCM" ? "Legendary challenge mode" : "Challenge mode" }).dataset.mode = replay.mode;
    const date = replay.startedAt > 0 ? new Date(replay.startedAt * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
    this.hud = element(
      ".hud",
      this.bossIntro.root,
      element(".top-left", element(".log-title", close, element("strong", replay.name), mode, result, element("span.details", `${formatTime(replay.end)} · ${date}`)), this.squad.root, this.meter.root),
      this.targetFrame.root,
      this.phaseBanner.root,
      element(".top-right", settings.root, this.allyBars.root),
      element(".bottom-left", this.feed.root),
      this.skillBar.root,
      element(".bottom-right", this.minimap.root),
      this.timeline.root,
      this.damageWindow.root,
    );
    this.root.append(stage, this.labels.root, this.combatText.root, this.hud, new Tooltip(this.hud, skillName).root, buildSkillIcons(replay.actors));
    this.placeMeter = makeDraggable(this.meter.root, this.meter.head, {
      home: this.meter.root.parentElement!,
      floating: this.hud,
      place: this.settings.meterPlace,
      onPlace: (place) => settings.setMeterPlace(place),
      signal: this.cleanup.signal,
    });
    this.placeDamageWindow = makeDraggable(this.damageWindow.root, this.damageWindow.head, { home: this.hud, floating: this.hud, place: null, onPlace: () => {}, signal: this.cleanup.signal });

    this.selected = replay.actors.find((actor) => actor.isRecorder)?.id ?? replay.actors.findIndex((actor) => actor.kind === "player");
    this.select(this.selected);
    this.settings.meterValue = "damage";
    this.applySettings();
    this.listen();
    this.setCamera("follow");
    requestAnimationFrame((now) => this.frame(now));
  }

  /** Selects a player, or an enemy as the target. */
  select(id: number): void {
    const actor = this.replay.actors[id];
    if (!actor) return;
    if (actor.kind !== "player") {
      this.chosenTarget = this.chosenTarget === id ? -1 : id;
      this.lastTargetSearch = Number.NaN;
      return;
    }
    this.chosenTarget = -1;
    this.watch(actor);
    /* otherwise it would soon go on to somebody else */
    if (this.viewMode === "broadcast") this.setCamera("follow");
  }

  private watch(actor: Actor): void {
    this.selected = actor.id;
    this.lastTargetSearch = Number.NaN;
    this.squad.select(actor.id);
    this.meter.select(actor.id);
    this.skillBar.setActor(actor);
    this.world.camera.isAutomatic = true;
  }

  setCamera(mode: ViewMode): void {
    this.viewMode = mode;
    this.world.camera.setMode(mode === "broadcast" ? "follow" : mode);
    this.broadcast.restart();
    for (const [key, button] of this.cameraButtons) button.classList.toggle("selected", key === mode);
    this.behindButton.hidden = !this.isBehindPlayer;
  }

  private get isBehindPlayer(): boolean {
    return this.viewMode === "follow" || this.viewMode === "broadcast";
  }

  /** After a click on the minimap. Behind a player the camera can only go to another one, so for any other place it changes to the arena. */
  private visit(x: number, z: number, actor: number): void {
    if (actor >= 0) this.select(actor);
    const { camera } = this.world;
    /* before the arena is shown from its usual height */
    const { viewpoint } = camera;
    if (this.isBehindPlayer) {
      if (actor >= 0) return;
      this.setCamera("free");
    }
    camera.goTo(x, z, viewpoint);
  }

  close(): void {
    this.isClosed = true;
    this.cleanup.abort();
    this.world.dispose();
    this.root.remove();
  }

  private nameOf(actor: Actor): string {
    return (this.settings.hidesNames || this.buyers.has(actor.id) ? this.aliases.get(actor.id) : undefined) ?? actor.name;
  }

  private applySettings(): void {
    const { settings } = this;
    this.world.setQuality({ bloom: settings.bloom, shadows: settings.shadows, resolution: settings.resolution });
    this.world.arena.setScenery(settings.showsScenery);
    this.world.showsPlayerSkills = settings.showsPlayerSkills;
    this.world.showsOthersEffects = settings.showsOthersEffects;
    this.world.outlinesTarget = settings.outlinesTarget;
    this.applyVisibility();
    this.meter.show(settings.damageMeter, settings.meterValue);
    this.combatText.mode = settings.combatText;
    this.labels.root.hidden = !settings.showsLabels;
    this.root.style.setProperty("--ui", String(settings.interfaceSize));
    this.placeMeter();
    this.placeDamageWindow();
    this.timeline.setSkip(settings.skipSeconds);
    this.labels.setNames((actor) => this.nameOf(actor));
    this.squad.setNames((actor) => this.nameOf(actor));
    this.meter.setNames((actor) => this.nameOf(actor));
    this.feed.refresh();
  }

  private applyVisibility(): void {
    const { settings } = this;
    this.world.hide(ROLES.flatMap(([setting, role]) => (settings[setting] ? [] : [role])), this.hiddenPlayers);
    /* the target can be hidden now */
    this.lastTargetSearch = Number.NaN;
  }

  /** Takes a player out of the picture, or brings them back. The damage meter still counts them. */
  private togglePlayer(id: number): void {
    if (!this.hiddenPlayers.delete(id)) this.hiddenPlayers.add(id);
    this.squad.setHidden(this.hiddenPlayers);
    this.applyVisibility();
    this.feed.refresh();
  }

  private buildCameraButtons(): HTMLElement[] {
    this.behindButton.title = "Back behind the player, after you turned the camera (C)";
    this.behindButton.onclick = () => {
      this.world.camera.lookFromBehind();
      /* it gets disabled, and then it must not keep the keys to itself */
      this.behindButton.blur();
    };
    const buttons = CAMERAS.map(([mode, label, title]) => {
      const button = element("button.camera", label);
      button.title = `${title} (V)`;
      button.onclick = () => this.setCamera(mode);
      this.cameraButtons.set(mode, button);
      return button;
    });
    /* The "Behind" button is not yet used: it is set up above but not shown. Add this.behindButton here to show it. */
    return buttons;
  }

  private showScreenshotResult(mark: string): void {
    this.screenshotButton.textContent = mark;
    setTimeout(() => (this.screenshotButton.textContent = "📷"), 1500);
  }

  private buildScreenshotButton(): HTMLElement {
    const button = this.screenshotButton;
    button.title = "Copy a picture of the window, with the interface and names";
    button.onclick = () =>
      void copyScreenshot().then(
        () => this.showScreenshotResult("✔"),
        () => this.showScreenshotResult("✖"),
      );
    return button;
  }

  private listen(): void {
    const { signal } = this.cleanup;
    const { canvas } = this.world;
    let down: { x: number; y: number } | undefined;
    canvas.addEventListener("pointerdown", (event) => (down = { x: event.clientX, y: event.clientY }), { signal });
    canvas.addEventListener("pointerup", (event) => {
      const isClick = down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < CLICK_DISTANCE;
      if (!isClick) return;
      const box = canvas.getBoundingClientRect();
      this.select(this.world.pick(event.clientX - box.left, event.clientY - box.top));
    }, { signal });
    window.addEventListener("keydown", (event) => this.onKey(event), { signal });
  }

  private onKey(event: KeyboardEvent): void {
    /* the camera flies with it */
    if (event.defaultPrevented) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.ctrlKey || event.altKey || event.metaKey) return;
    const { player } = this;
    const step = event.shiftKey ? 1000 : this.settings.skipSeconds * 1000;
    const actions: Record<string, () => void> = {
      Space: () => player.toggle(),
      KeyP: () => player.toggle(),
      ArrowLeft: () => player.seek(player.time - step),
      ArrowRight: () => player.seek(player.time + step),
      ArrowUp: () => player.changeSpeed(1),
      ArrowDown: () => player.changeSpeed(-1),
      Tab: () => this.selectNext(event.shiftKey ? -1 : 1),
      KeyC: () => this.world.camera.lookFromBehind(),
      KeyV: () => this.setNextCamera(),
      KeyH: () => this.root.classList.toggle("without-hud"),
      KeyF: () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
    };
    const digit = /^Digit(\d)$/.exec(event.code)?.[1];
    if (digit !== undefined) this.select(this.squad.order[(Number(digit) + 9) % 10] ?? -1);
    else if (actions[event.code]) actions[event.code]();
    else return;
    event.preventDefault();
  }

  private selectNext(step: number): void {
    const { order } = this.squad;
    this.select(order[(order.indexOf(this.selected) + step + order.length) % order.length]);
  }

  private setNextCamera(): void {
    const index = CAMERAS.findIndex(([mode]) => mode === this.viewMode);
    this.setCamera(CAMERAS[(index + 1) % CAMERAS.length][0]);
  }

  /** The boss that the player hit last, otherwise the most important one that is there */
  private findTarget(time: number): number {
    const { hits, actors, bosses } = this.replay;
    const isVisible = (id: number) => this.world.views[id]?.place.isVisible;
    /* others are only at their last known place */
    const isThere = (id: number) => isVisible(id) && this.world.views[id].isPresent;
    if (this.chosenTarget >= 0 && isVisible(this.chosenTarget)) return this.chosenTarget;
    for (let index = indexAt(hits.times, time); index >= 0 && hits.times[index] > time - TARGET_MEMORY; index--) {
      const source = actors[hits.sources[index]];
      const isOwn = source && (source.id === this.selected || source.master === this.selected);
      if (isOwn && bosses.includes(hits.targets[index]) && isThere(hits.targets[index])) return hits.targets[index];
    }
    return bosses.find(isThere) ?? bosses.find(isVisible) ?? -1;
  }

  private frame(now: number): void {
    if (this.isClosed) return;
    requestAnimationFrame((next) => this.frame(next));
    const due = nextFrameDue(this.frameDue, now, this.settings.frameRate);
    if (due === undefined) return;
    this.frameDue = due;
    const elapsed = Math.min(MAX_FRAME, this.lastFrame === 0 ? 0 : now - this.lastFrame);
    this.lastFrame = now;
    this.player.advance(elapsed);
    const { time } = this.player;
    if (this.viewMode === "broadcast") {
      const next = this.broadcast.next(time, elapsed, this.selected, this.meter.target, this.hiddenPlayers);
      if (next !== this.selected) this.watch(this.replay.actors[next]);
    }

    this.world.render(time, elapsed / 1000, this.selected, this.target, this.chosenTarget);
    if (!(Math.abs(time - this.lastTargetSearch) < TARGET_INTERVAL)) {
      this.lastTargetSearch = time;
      this.target = this.findTarget(time);
      this.targetFrame.setActor(this.replay.actors[this.target]);
    }
    this.skillBar.update(time);
    this.targetFrame.update(time, this.world.views[this.target]?.isPresent ?? false);
    this.allyBars.update(time);
    this.squad.update(time, this.meter.target);
    this.meter.update(time);
    this.damageWindow.update(time, this.meter.target);
    this.minimap.update(time, this.world.views, this.selected, this.replay.bosses);
    this.feed.update(time);
    this.timeline.update();
    this.phaseBanner.update(time, this.player.speed);
    this.bossIntro.update(time, this.player.speed);
    const { isBehind } = this.world.camera;
    if (this.behindButton.disabled !== isBehind) this.behindButton.disabled = isBehind;
    this.labels.update(time, this.selected);
    this.combatText.update(time, this.selected);
  }
}
