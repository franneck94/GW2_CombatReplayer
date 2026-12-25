import { iconUrl, skills, specIcon } from "../data/index.ts";
import { HitKind, LifeState, Slot, type Actor, type Replay } from "../replay/model.ts";
import { indexAt, smoothValueAt, valueAt } from "../replay/tracks.ts";
import { castIndexAt } from "../scene/actors/pose.ts";
import { element, formatShort, icon, setIcon, setStyle, setText } from "./dom.ts";

const CAST_HOLD = 700;

/** The damage of a player and their minions, added up over time */
class DamageMeter {
  private readonly times: number[] = [];
  private readonly sums: number[] = [];

  add(time: number, amount: number): void {
    this.times.push(time);
    this.sums.push((this.sums.at(-1) ?? 0) + amount);
  }

  /** Per second since the first hit */
  at(time: number): number {
    const index = indexAt(this.times, time);
    if (index < 0) return 0;
    return this.sums[index] / Math.max(1, (time - this.times[0]) / 1000);
  }
}

function measureDamage({ hits, actors }: Replay): Map<number, DamageMeter> {
  const meters = new Map(actors.filter((actor) => actor.kind === "player").map((actor) => [actor.id, new DamageMeter()]));
  hits.times.forEach((time, index) => {
    const source = actors[hits.sources[index]];
    if (!source || hits.kinds[index] === HitKind.Defiance || actors[hits.targets[index]]?.side !== "enemy") return;
    meters.get(source.master >= 0 ? source.master : source.id)?.add(time, hits.amounts[index]);
  });
  return meters;
}

class MemberView {
  readonly root: HTMLElement;
  private readonly fill = element(".fill");
  private readonly barrier = element(".barrier");
  private readonly damage = element("span.damage");
  private readonly skill = icon("", "skill");
  private readonly name = element("span.name");
  private readonly castTimes: Int32Array;

  constructor(
    readonly actor: Actor,
    private readonly meter: DamageMeter | undefined,
  ) {
    this.castTimes = Int32Array.from(actor.casts, (cast) => cast.start);
    this.root = element("button.member", icon(specIcon(actor.spec, actor.profession), "spec"), element(".bar", this.fill, this.barrier, this.name, this.damage), this.skill);
    this.root.dataset.profession = actor.profession;
    this.root.title = `${actor.spec}${actor.isRecorder ? ", recorded this log" : ""}`;
  }

  setName(name: string): void {
    setText(this.name, `${this.actor.isCommander ? "★ " : ""}${name}`);
  }

  update(time: number): void {
    const { actor } = this;
    const life = valueAt(actor.life, time, LifeState.Alive);
    this.root.classList.toggle("is-down", life === LifeState.Down);
    this.root.classList.toggle("is-dead", life === LifeState.Dead);
    setStyle(this.fill, "width", `${life === LifeState.Dead ? 0 : smoothValueAt(actor.health, time, 100).toFixed(1)}%`);
    setStyle(this.barrier, "width", `${Math.min(100, smoothValueAt(actor.barrier, time, 0)).toFixed(1)}%`);
    setText(this.damage, formatShort(this.meter?.at(time) ?? 0));

    const active = actor.casts[castIndexAt(actor.casts, this.castTimes, time)] ?? actor.casts[indexAt(this.castTimes, time)];
    const isShown = active !== undefined && time - active.end < CAST_HOLD && active.slot > Slot.Weapon;
    this.skill.classList.toggle("visible", isShown);
    if (isShown) {
      setIcon(this.skill, iconUrl(skills[active.skill]?.icon));
      this.skill.dataset.skill = String(active.skill);
    }
  }
}

/** The players by subgroup. A click selects one of them. */
export class SquadPanel {
  readonly root = element(".squad-panel");
  private readonly members: MemberView[] = [];

  constructor(replay: Replay, onSelect: (actor: number) => void) {
    const players = replay.actors.filter((actor) => actor.kind === "player");
    const meters = measureDamage(replay);
    const groups = [...new Set(players.map((player) => player.subgroup))].sort((a, b) => a - b);
    for (const group of groups) {
      const list = element(".group", element("span.title", `Group ${group}`));
      for (const player of players.filter((entry) => entry.subgroup === group).sort((a, b) => a.spec.localeCompare(b.spec))) {
        const member = new MemberView(player, meters.get(player.id));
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

  update(time: number): void {
    for (const member of this.members) member.update(time);
  }
}
