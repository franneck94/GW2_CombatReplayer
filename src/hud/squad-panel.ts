import { iconUrl, skills, specIcon } from "../data/index.ts";
import { damageAt, perSecond, type DamageTarget } from "../replay/damage.ts";
import { LifeState, Slot, type Actor, type DamageSum, type Replay } from "../replay/model.ts";
import { indexAt, smoothValueAt, valueAt } from "../replay/tracks.ts";
import { castIndexAt } from "../scene/actors/pose.ts";
import { element, formatShort, icon, setIcon, setStyle, setText } from "./dom.ts";

const CAST_HOLD = 700;

class MemberView {
  readonly root: HTMLElement;
  private readonly fill = element(".fill");
  private readonly barrier = element(".barrier");
  private readonly damage = element("span.damage");
  private readonly skill = icon("", "skill");
  private readonly name = element("span.name");
  private readonly toggle: HTMLElement;
  private readonly castTimes: Int32Array;

  constructor(
    readonly actor: Actor,
    private readonly sum: DamageSum | undefined,
    onToggle: () => void,
  ) {
    this.castTimes = Int32Array.from(actor.casts, (cast) => cast.start);
    this.toggle = element("span.toggle", icon(specIcon(actor.spec, actor.profession), "spec"));
    /* the rest of the row selects the player */
    this.toggle.onclick = (event) => {
      event.stopPropagation();
      onToggle();
    };
    this.root = element("button.member", this.toggle, element(".bar", this.fill, this.barrier, this.name, this.damage), this.skill);
    this.setHidden(false);
    this.root.dataset.profession = actor.profession;
    this.root.title = `${actor.spec}${actor.isRecorder ? ", recorded this log" : ""}`;
  }

  setName(name: string): void {
    setText(this.name, `${this.actor.isCommander ? "★ " : ""}${name}`);
  }

  setHidden(isHidden: boolean): void {
    this.root.classList.toggle("is-hidden", isHidden);
    this.toggle.title = isHidden ? "Hidden. Click to show in the replay again" : "Hide from the replay";
  }

  update(time: number, target: DamageTarget): void {
    const { actor } = this;
    const life = valueAt(actor.life, time, LifeState.Alive);
    this.root.classList.toggle("is-down", life === LifeState.Down);
    this.root.classList.toggle("is-dead", life === LifeState.Dead);
    setStyle(this.fill, "width", `${life === LifeState.Dead ? 0 : smoothValueAt(actor.health, time, 100).toFixed(1)}%`);
    setStyle(this.barrier, "width", `${Math.min(100, smoothValueAt(actor.barrier, time, 0)).toFixed(1)}%`);
    /* the same number as in the damage meter */
    setText(this.damage, formatShort(this.sum ? perSecond(damageAt(this.sum, time, target), time) : 0));

    const active = actor.casts[castIndexAt(actor.casts, this.castTimes, time)] ?? actor.casts[indexAt(this.castTimes, time)];
    const isShown = active !== undefined && time - active.end < CAST_HOLD && active.slot > Slot.Weapon;
    this.skill.classList.toggle("visible", isShown);
    if (isShown) {
      setIcon(this.skill, iconUrl(skills[active.skill]?.icon));
      this.skill.dataset.skill = String(active.skill);
    }
  }
}

/** The players by subgroup. A click selects one of them, one on the icon hides them. */
export class SquadPanel {
  readonly root = element(".squad-panel");
  private readonly members: MemberView[] = [];

  constructor(replay: Replay, onSelect: (actor: number) => void, onToggle: (actor: number) => void) {
    const players = replay.actors.filter((actor) => actor.kind === "player");
    const sums = new Map(replay.damage.map((sum) => [sum.player, sum]));
    const groups = [...new Set(players.map((player) => player.subgroup))].sort((a, b) => a - b);
    for (const group of groups) {
      const list = element(".group", element("span.title", `Group ${group}`));
      for (const player of players.filter((entry) => entry.subgroup === group).sort((a, b) => a.spec.localeCompare(b.spec))) {
        const member = new MemberView(player, sums.get(player.id), () => onToggle(player.id));
        member.root.onclick = () => onSelect(player.id);
        this.members.push(member);
        list.append(member.root);
      }
      this.root.append(list);
    }
  }

  /** In the order of the panel, for the number keys */
  get order(): number[] {
    return this.members.map((member) => member.actor.id);
  }

  setNames(nameOf: (actor: Actor) => string): void {
    for (const member of this.members) member.setName(nameOf(member.actor));
  }

  select(actor: number): void {
    for (const member of this.members) member.root.classList.toggle("selected", member.actor.id === actor);
  }

  setHidden(hidden: ReadonlySet<number>): void {
    for (const member of this.members) member.setHidden(hidden.has(member.actor.id));
  }

  update(time: number, target: DamageTarget): void {
    for (const member of this.members) member.update(time, target);
  }
}
