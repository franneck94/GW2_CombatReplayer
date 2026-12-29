import { DefianceState, LifeState, type Actor, type BuffTrack } from "../replay/model.ts";
import { INVULNERABLE_BUFFS } from "../replay/build/borders.ts";
import { indexAt, smoothValueAt, valueAt } from "../replay/tracks.ts";
import { castIndexAt } from "../scene/actors/pose.ts";
import { iconUrl, speciesIcons } from "../data/index.ts";
import { BuffRow } from "./buff-row.ts";
import { element, formatShort, icon, setIcon, setStyle, setText } from "./dom.ts";

const MIN_CAST = 450;
/** With those which only single bosses or fractals have: the other kinds of Determined and invulnerability */
const INVULNERABLE = new Set([...INVULNERABLE_BUFFS, 785, 788, 801, 3892, 31450, 52271, 52329, 56227, 64843, 69236, 69722, 70037, 70133, 70986, 80356, 81188]);

/** Name, health, defiance bar and the current attack of the target, at the top of the screen */
export class TargetFrame {
  readonly root: HTMLElement;
  private readonly portrait = icon("", "portrait");
  private readonly name = element("span.name");
  private readonly health = element("span.health");
  private readonly fill = element(".fill");
  private readonly defianceFill = element(".fill");
  private readonly defiance = element(".defiance", this.defianceFill);
  private readonly castFill = element(".fill");
  private readonly castName = element("span.name");
  private readonly cast = element(".enemy-cast", this.castFill, this.castName);
  private readonly buffs = new BuffRow(["conditions", "boons", "effects"], 18);
  private actor: Actor | undefined;
  private castTimes = new Int32Array();
  private invulnerability: BuffTrack[] = [];

  constructor(private readonly nameOf: (skill: number) => string) {
    this.root = element(".target-frame", element(".head", this.portrait, element(".bars", element(".health-bar", this.fill, this.name, this.health), this.defiance)), this.buffs.root, this.cast);
    this.root.hidden = true;
  }

  setActor(actor: Actor | undefined): void {
    if (actor === this.actor) return;
    this.actor = actor;
    this.root.hidden = !actor;
    if (!actor) return;
    this.castTimes = Int32Array.from(actor.casts, (cast) => cast.start);
    this.buffs.setActor(actor);
    this.invulnerability = actor.buffs.filter(({ buff }) => INVULNERABLE.has(buff));
    setText(this.name, actor.name || "Unknown");
    setIcon(this.portrait, iconUrl(speciesIcons[actor.speciesId]));
    this.root.classList.toggle("friendly", actor.side !== "enemy");
  }

  update(time: number, isInRange: boolean): void {
    const { actor } = this;
    if (!actor) return;
    const isDead = valueAt(actor.life, time, LifeState.Alive) === LifeState.Dead;
    const health = isDead ? 0 : smoothValueAt(actor.health, time, 100);
    setStyle(this.fill, "width", `${health.toFixed(2)}%`);
    const amount = actor.maxHealth > 0 ? `${formatShort((actor.maxHealth * health) / 100)} · ` : "";
    setText(this.health, isInRange || isDead ? `${amount}${health.toFixed(1)}%` : "not in range of the recording");
    this.root.classList.toggle("lost", !isInRange && !isDead);
    const isInvulnerable = isInRange && !isDead && this.invulnerability.some(({ times, stacks }) => (stacks[indexAt(times, time)] ?? 0) > 0);
    this.root.classList.toggle("invulnerable", isInvulnerable);

    const state = valueAt(actor.defianceState, time, DefianceState.None);
    this.defiance.hidden = state === DefianceState.None;
    this.defiance.dataset.state = ["active", "recover", "immune"][state] ?? "";
    setStyle(this.defianceFill, "width", state === DefianceState.Immune ? "100%" : `${smoothValueAt(actor.defiance, time, 100, 150).toFixed(1)}%`);

    const cast = actor.casts[castIndexAt(actor.casts, this.castTimes, time)];
    const isShown = cast !== undefined && cast.duration >= MIN_CAST;
    this.cast.classList.toggle("visible", isShown);
    if (isShown) {
      setStyle(this.castFill, "width", `${(Math.min(1, (time - cast.start) / cast.duration) * 100).toFixed(1)}%`);
      setText(this.castName, this.nameOf(cast.skill));
    }
    this.buffs.update(time);
  }
}
