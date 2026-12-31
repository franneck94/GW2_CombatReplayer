/* Names, health and the current skill above the heads */
import { Vector2, Vector3 } from "three";
import { skillIconUrl, specIcon } from "../data/index.ts";
import { LifeState, Slot, type Actor } from "../replay/model.ts";
import { indexAt, smoothValueAt, valueAt } from "../replay/tracks.ts";
import { castIndexAt } from "../scene/actors/pose.ts";
import type { World } from "../scene/world.ts";
import { element, icon, setIcon, setStyle, setText } from "./dom.ts";

const MAX_DISTANCE = 95;
/** From here on only the icon of the specialization, as names would cover each other */
const NAME_DISTANCE = 34;
const SKILL_HOLD = 550;
/** In meters above the head */
const GAP = 0.32;
/** In pixels. Closer to the upper edge, a label would be cut off. */
const MIN_TOP = 40;
/** While one of these is cast, a speech bubble tells that they sleep: Sleeping of Slothasor */
const SLEEP_SKILLS = [34515];

interface Label {
  actor: Actor;
  root: HTMLElement;
  name: HTMLElement;
  fill: HTMLElement;
  skill: HTMLImageElement;
  skillFrame: HTMLElement;
  /** Only for those who have a countdown at some time */
  countdown?: HTMLElement;
  /** Only for those who sleep at some time */
  sleep?: HTMLElement;
  castTimes: Int32Array;
}

/** The seconds that are left, in a circle that fills up */
function updateCountdown(root: HTMLElement, { countdowns }: Actor, time: number, isSelected: boolean): void {
  const active = countdowns?.find(({ start, end, isPersonal }) => time >= start && time < end && (isSelected || !isPersonal));
  root.classList.toggle("visible", active !== undefined);
  if (!active) return;
  setText(root, String(Math.max(1, Math.ceil((active.zero - time) / 1000))));
  setStyle(root, "--progress", Math.min(1, (time - active.start) / Math.max(1, active.zero - active.start)).toFixed(2));
  root.title = active.title;
}

export class Labels {
  readonly root = element(".labels");
  private readonly labels: Label[];
  private readonly point = new Vector3();
  private readonly pixel = new Vector2();

  constructor(
    private readonly world: World,
    bosses: number[],
  ) {
    const isLabeled = (actor: Actor) => actor.kind === "player" || bosses.includes(actor.id) || actor.showsHealth || (actor.side === "enemy" && actor.maxHealth > 0 && actor.kind === "npc");
    this.labels = world.views.filter((view) => isLabeled(view.actor)).map((view) => this.build(view.actor, bosses.includes(view.actor.id)));
  }

  private build(actor: Actor, isBoss: boolean): Label {
    const isPlayer = actor.kind === "player";
    const name = element("span.name");
    const fill = element(".fill");
    const skill = icon("");
    const skillFrame = element(".skill", skill);
    const head = element(".title", isPlayer ? icon(specIcon(actor.spec, actor.profession), "spec") : undefined, name);
    const root = element(`.label.${isPlayer ? "player" : isBoss ? "boss" : actor.side === "friendly" ? "friend" : "enemy"}`, skillFrame, head, element(".health", fill));
    root.dataset.profession = actor.profession;
    const countdown = actor.countdowns && element(".countdown");
    if (countdown) root.prepend(countdown);
    const sleep = actor.casts.some((cast) => SLEEP_SKILLS.includes(cast.skill)) ? element(".sleep", element("span", "z"), element("span", "Z"), element("span", "z")) : undefined;
    if (sleep) root.prepend(sleep);
    this.root.append(root);
    return { actor, root, name, fill, skill, skillFrame, countdown, sleep, castTimes: Int32Array.from(actor.casts, (cast) => cast.start) };
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const { actor, name } of this.labels) setText(name, nameOf(actor));
  }

  update(time: number, selected: number): void {
    const camera = this.world.camera.camera.position;
    for (const label of this.labels) {
      const { place, isPresent } = this.world.views[label.actor.id];
      this.point.copy(place.position).y += place.height + GAP;
      const distance = this.point.distanceTo(camera);
      /* a friend whose health matters is shown from any distance, like with the free camera */
      const isVisible = place.isVisible && isPresent && (distance < MAX_DISTANCE || label.actor.showsHealth === true) && this.world.project(this.point, this.pixel) && this.pixel.y > MIN_TOP;
      label.root.hidden = !isVisible;
      if (!isVisible) continue;
      /* nearer ones are on top of others */
      label.root.style.transform = `translate(${this.pixel.x.toFixed(1)}px, ${this.pixel.y.toFixed(1)}px) translate(-50%, -100%) scale(${Math.max(0.62, Math.min(1, 15 / distance)).toFixed(2)})`;
      setStyle(label.root, "z-index", String(1000 - Math.round(distance * 5)));
      label.root.classList.toggle("selected", label.actor.id === selected);
      label.root.classList.toggle("far", distance > NAME_DISTANCE);
      this.updateState(label, time);
      if (label.countdown) updateCountdown(label.countdown, label.actor, time, label.actor.id === selected);
    }
  }

  private updateState({ actor, root, fill, skill, skillFrame, sleep, castTimes }: Label, time: number): void {
    const life = valueAt(actor.life, time, LifeState.Alive);
    root.classList.toggle("is-down", life === LifeState.Down);
    root.classList.toggle("is-dead", life === LifeState.Dead);
    setStyle(fill, "width", `${smoothValueAt(actor.health, time, 100).toFixed(1)}%`);
    if (sleep) sleep.hidden = !actor.casts.some((cast) => SLEEP_SKILLS.includes(cast.skill) && time >= cast.start && time < cast.end);
    if (actor.kind !== "player") return;
    const active = actor.casts[castIndexAt(actor.casts, castTimes, time)] ?? actor.casts[indexAt(castTimes, time)];
    /* the first skill of a weapon is used all the time */
    const isShown = active !== undefined && time - active.end < SKILL_HOLD && active.slot > Slot.Weapon;
    skillFrame.classList.toggle("visible", isShown);
    if (!isShown) return;
    setIcon(skill, skillIconUrl(active.skill));
    setStyle(skillFrame, "--progress", Math.min(1, (time - active.start) / Math.max(1, active.end - active.start)).toFixed(2));
  }
}
