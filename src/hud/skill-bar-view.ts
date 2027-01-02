/* The interface of the game at the bottom: weapon skills, health, other skills, and what is being cast */
import { iconUrl, skillIconUrl, skills, UNKNOWN_SKILL_ICON } from "../data/index.ts";
import { LifeState, Slot, type Actor, type Cast, type SkillBar } from "../replay/model.ts";
import { mantraOf, weaponSwapsOf } from "../replay/build/skill-bar.ts";
import { buffAt, indexAt, smoothValueAt, valueAt } from "../replay/tracks.ts";
import { castIndexAt } from "../scene/actors/pose.ts";
import { BuffRow } from "./buff-row.ts";
import { CastStrip } from "./cast-strip.ts";
import { element, icon, setIcon, setStyle, setText } from "./dom.ts";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "F1", "F2", "F3", "F4", "F5", "F6", "F7"];
/** How long a slot shines after a skill without an animation */
const FLASH = 420;
/** The next skill of a chain is shown for this long. */
const CHAIN_DURATION = 1400;
const WEAPON_SETS: Record<number, string> = { 0: "I", 1: "II", 4: "I", 5: "II" };
const SWAP_ICON = "w/c/ce/Weapon_Swap_Button.png";

class SlotView {
  readonly root: HTMLElement;
  private readonly image = icon("");
  private readonly seconds = element("span.seconds");
  private readonly charges = element("span.charges");

  constructor(key: string) {
    this.root = element(".slot", this.image, element(".cooldown"), element(".casting"), this.seconds, this.charges, element("span.key", key));
  }

  /** The cooldown is the part that is left, the progress is that of the cast. A blank slot has no skill at all, not only an unknown one. */
  update(skill: number, remaining: number, cooldown: number, progress: number | undefined, isFlashing: boolean, isBlank: boolean, charges = 0): void {
    setText(this.charges, charges > 0 ? String(charges) : "");
    const { root } = this;
    const content = isBlank ? "blank" : String(skill);
    if (root.dataset.content !== content) {
      root.dataset.content = content;
      root.dataset.skill = String(skill);
      root.classList.toggle("empty", isBlank);
      setIcon(this.image, isBlank ? "" : skillIconUrl(skill));
    }
    this.recharge(remaining, cooldown);
    root.classList.toggle("active", progress !== undefined);
    if (progress !== undefined) setStyle(root, "--progress", progress.toFixed(3));
    root.classList.toggle("flash", isFlashing);
  }

  /** The remaining milliseconds, and the part of the cooldown that they are */
  recharge(remaining: number, cooldown: number): void {
    this.root.classList.toggle("on-cooldown", remaining > 0);
    if (remaining > 0) setStyle(this.root, "--cooldown", cooldown.toFixed(3));
    setText(this.seconds, remaining <= 0 ? "" : remaining > 3000 ? String(Math.ceil(remaining / 1000)) : (remaining / 1000).toFixed(1));
  }

  /** For what is not a skill */
  picture(url: string, title: string): this {
    setIcon(this.image, url);
    this.root.title = title;
    return this;
  }
}

/** The casts of one slot, for each weapon set or legend on its own */
class SlotHistory {
  private readonly lists = new Map<string, { times: Int32Array; casts: Cast[] }>();

  constructor(casts: Cast[], bar: SkillBar) {
    const groups = new Map<string, Cast[]>();
    for (const cast of casts) {
      if (cast.slot < 0) continue;
      const key = SlotHistory.keyOf(cast.slot, bar, cast.start);
      groups.set(key, [...(groups.get(key) ?? []), cast]);
    }
    for (const [key, group] of groups) this.lists.set(key, { casts: group, times: Int32Array.from(group, (cast) => cast.start) });
  }

  private static keyOf(slot: number, bar: SkillBar, time: number): string {
    if (slot < Slot.Heal) return `${valueAt(bar.mode, time, 0)} ${slot}`;
    if (slot < Slot.Profession) return `u${valueAt(bar.utilitySet, time, 0)} ${slot}`;
    /* F1 to F3 of soulbeasts are other skills with each pet, while F5 is one recharge for entering and leaving */
    if (bar.beast && slot < Slot.Profession + 3) return `f${valueAt(bar.beast.set, time, 0)} ${slot}`;
    return `f ${slot}`;
  }

  last(slot: number, bar: SkillBar, time: number): Cast | undefined {
    const list = this.lists.get(SlotHistory.keyOf(slot, bar, time));
    return list?.casts[indexAt(list.times, time)];
  }

  first(slot: number, bar: SkillBar, time: number): Cast | undefined {
    return this.lists.get(SlotHistory.keyOf(slot, bar, time))?.casts[0];
  }
}

export class SkillBarView {
  readonly root: HTMLElement;
  private readonly slots = KEYS.map((key) => new SlotView(key));
  private readonly specialIcon = icon("");
  private readonly special = element(".slot.special", this.specialIcon, element("span.key", "-"));
  private readonly weaponSet = element("span.set");
  private readonly weapons = element("span.weapons");
  private readonly swap = new SlotView("").picture(iconUrl(SWAP_ICON), "Weapon swap");
  private swaps: ReturnType<typeof weaponSwapsOf>;
  private readonly liquid = element(".liquid");
  private readonly barrier = element(".barrier");
  private readonly healthText = element("span.health");
  private readonly castFill = element(".fill");
  private readonly castName = element("span.name");
  private readonly castBar = element(".cast-bar", this.castFill, this.castName);
  private readonly boons = new BuffRow(["boons"], 12);
  private readonly others = new BuffRow(["consumables", "conditions", "effects"], 18);
  private readonly strip = new CastStrip();
  private readonly professionRow: HTMLElement;
  private actor: Actor | undefined;
  private history: SlotHistory | undefined;
  private castTimes = new Int32Array();

  constructor(private readonly nameOf: (skill: number) => string) {
    const views = (from: number, to: number) => this.slots.slice(from, to).map((slot) => slot.root);
    this.professionRow = element(".profession-skills", ...views(Slot.Profession, Slot.Count), this.special);
    const orb = element(".orb", element(".glass", this.liquid, this.barrier), this.healthText);
    this.root = element(
      ".skill-bar",
      this.strip.root,
      this.castBar,
      element(".buff-rows", this.boons.root, this.others.root),
      this.professionRow,
      element(
        ".main-skills",
        element(".weapon-swap", element(".held", this.weaponSet, this.weapons), this.swap.root),
        element(".skills", ...views(Slot.Weapon, Slot.Heal)),
        orb,
        element(".skills", ...views(Slot.Heal, Slot.Profession)),
      ),
    );
  }

  setActor(actor: Actor | undefined): void {
    this.actor = actor?.skillBar ? actor : undefined;
    this.root.hidden = !this.actor;
    if (!this.actor) return;
    this.history = new SlotHistory(this.actor.casts, this.actor.skillBar!);
    this.castTimes = Int32Array.from(this.actor.casts, (cast) => cast.start);
    this.boons.setActor(actor);
    this.others.setActor(actor);
    this.strip.setActor(this.actor);
    this.swaps = weaponSwapsOf(this.actor);
    this.swap.root.hidden = !this.swaps;
    this.professionRow.dataset.profession = this.actor.profession;
  }

  update(time: number): void {
    const { actor } = this;
    if (!actor?.skillBar) return;
    const active = actor.casts[castIndexAt(actor.casts, this.castTimes, time)];
    const isDown = valueAt(actor.life, time, LifeState.Alive) === LifeState.Down;
    this.updateSlots(actor.skillBar, time, active, isDown);
    this.updateHealth(actor, time);
    this.updateSpecial(actor, time);
    this.updateSwap(time);
    this.updateCast(active, time);
    this.boons.update(time);
    this.others.update(time);
    this.strip.update(time);

    const mode = actor.skillBar.modes[valueAt(actor.skillBar.mode, time, 0)];
    setText(this.weaponSet, mode?.isShroud && !isDown ? "" : (WEAPON_SETS[valueAt(actor.weaponSet, time, 4)] ?? ""));
    setText(this.weapons, isDown ? "Downed" : [mode?.mainHand, mode?.offHand].filter(Boolean).join(" / "));
  }

  /** What is in the bar before anything of a chain was used */
  private skillsAt(bar: SkillBar, time: number, isDown: boolean): number[] {
    const weapon = isDown ? [...bar.downed, 0] : (bar.modes[valueAt(bar.mode, time, 0)]?.skills ?? []);
    return [...weapon, ...bar.utilitySets[valueAt(bar.utilitySet, time, 0)], ...this.professionAt(bar, time).map((skill) => skill ?? 0)];
  }

  /** F1 and so on, undefined where there is no skill */
  private professionAt(bar: SkillBar, time: number): (number | undefined)[] {
    return bar.beast ? bar.beast.sets[valueAt(bar.beast.set, time, 0)] : bar.profession.map((skill) => skill || undefined);
  }

  private updateSlots(bar: SkillBar, time: number, active: Cast | undefined, isDown: boolean): void {
    const base = this.skillsAt(bar, time, isDown);
    this.professionAt(bar, time).forEach((skill, index) => (this.slots[Slot.Profession + index].root.hidden = skill === undefined));
    this.slots.forEach((view, slot) => {
      const last = this.history!.last(slot, bar, time);
      const isActive = active !== undefined && active.slot === slot && !active.isInstant;
      const progress = isActive ? Math.min(1, (time - active.start) / Math.max(1, active.duration)) : undefined;
      const age = last ? time - last.start : Infinity;
      const isInstant = last?.isInstant === true && age < FLASH;
      let skill = base[slot] ?? 0;
      /* some have an id of their own that has no icon */
      if (isActive) skill = skills[active.skill]?.icon ? active.skill : skill;
      else if (last && time - last.end < CHAIN_DURATION && slot < Slot.Heal && !isDown) skill = skills[last.skill]?.next ?? skill;
      /* a mantra that is used first in the fight was already charged before */
      const first = last ? undefined : this.history!.first(slot, bar, time);
      const mantra = mantraOf(last?.skill ?? first?.skill ?? 0);
      const isPrepared = first !== undefined && first.skill !== mantra?.base;
      const charges = !mantra || isDown ? 0 : isPrepared ? mantra.charges : last && time >= (last.skill === mantra.base ? last.end : last.start) ? (last.charges ?? 0) : 0;
      if (charges > 0 && !isActive) skill = mantra!.charged;
      const remaining = last && !isActive ? last.ready - time : 0;
      const total = last ? last.ready - last.end : 1;
      /* there is no fifth skill while somebody is down */
      const isBlank = isDown && slot === Slot.Heal - 1;
      view.update(skill, remaining, Math.min(1, remaining / Math.max(1, total)), progress, isInstant, isBlank, charges);
      view.root.classList.toggle("blocked", bar.blocked?.slot === slot && buffAt(bar.blocked.buff, time) !== undefined);
    });
  }

  private updateSpecial({ specialKeys, casts }: Actor, time: number): void {
    const key = specialKeys?.find(({ start, end }) => time >= start && time < end);
    this.special.hidden = !key;
    if (!key) return;
    setIcon(this.specialIcon, iconUrl(key.icon) || UNKNOWN_SKILL_ICON);
    this.special.title = key.name;
    this.special.classList.toggle("flash", key.skill !== 0 && casts.some((cast) => cast.skill === key.skill && time >= cast.start && time < cast.start + FLASH));
  }

  private updateSwap(time: number): void {
    if (!this.swaps) return;
    const { times, cooldown } = this.swaps;
    const last = times[indexAt(times, time)];
    const remaining = last === undefined ? 0 : Math.max(0, last + cooldown - time);
    this.swap.recharge(remaining, remaining / cooldown);
  }

  private updateHealth(actor: Actor, time: number): void {
    const health = smoothValueAt(actor.health, time, 100);
    const barrier = smoothValueAt(actor.barrier, time, 0);
    setStyle(this.liquid, "height", `${health.toFixed(1)}%`);
    setStyle(this.barrier, "height", `${Math.min(100, barrier).toFixed(1)}%`);
    const life = valueAt(actor.life, time, LifeState.Alive);
    this.root.classList.toggle("is-down", life === LifeState.Down);
    this.root.classList.toggle("is-dead", life === LifeState.Dead);
    setText(this.healthText, life === LifeState.Dead ? "Dead" : `${Math.round(health)}%`);
  }

  private updateCast(active: Cast | undefined, time: number): void {
    this.castBar.classList.toggle("visible", active !== undefined);
    if (!active) return;
    setStyle(this.castFill, "width", `${(Math.min(1, (time - active.start) / Math.max(1, active.duration)) * 100).toFixed(1)}%`);
    this.castBar.classList.toggle("cancelled", active.isCancelled && active.end - time < 160);
    setText(this.castName, this.nameOf(active.skill));
  }
}
