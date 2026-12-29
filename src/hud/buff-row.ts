import { buffs, iconUrl, type BuffInfo } from "../data/index.ts";
import type { Actor, BuffTrack } from "../replay/model.ts";
import { buffAt, smoothValueAt } from "../replay/tracks.ts";
import { element, icon, setIcon, setStyle, setText } from "./dom.ts";

/** As in the game: might, fury, quickness, alacrity, and then the others */
const BOON_ORDER = [740, 725, 1187, 30328, 717, 718, 726, 743, 1122, 719, 26980, 873];
const SHOWN_EFFECTS: BuffInfo["class"][] = ["Offensive", "Defensive", "Support", "Debuff", "Gear", "Other"];
/** Food and utility items last longer than that, everything else that does is not worth showing. */
const MAX_DURATION = 3_600_000;
/** The bonus of a writ only counts above this health, in percent. */
const WRIT_HEALTH = 90;
/** Keep Construct gets these for orbs. They come first and stay, although Magic Blast has no end. */
const ALWAYS_SHOWN = [35119, 35096];

export type BuffGroup = "boons" | "conditions" | "effects" | "consumables";

function groupOf(info: BuffInfo | undefined): BuffGroup | undefined {
  if (info?.class === "Boon") return "boons";
  if (info?.class === "Condition") return "conditions";
  if (info?.class === "Nourishment" || info?.class === "Enhancement") return "consumables";
  return info && SHOWN_EFFECTS.includes(info.class) ? "effects" : undefined;
}

interface Entry {
  track: BuffTrack;
  info: BuffInfo;
  rank: number;
  isLasting: boolean;
  isWrit: boolean;
}

interface Cell {
  root: HTMLElement;
  image: HTMLImageElement;
  count: HTMLElement;
}

/** The icons of the buffs on an actor with their stacks */
export class BuffRow {
  readonly root: HTMLElement;
  private readonly cells: Cell[] = [];
  private entries: Entry[] = [];
  private actor: Actor | undefined;

  constructor(
    private readonly groups: BuffGroup[],
    private readonly maximum: number,
  ) {
    this.root = element(`.buffs.${groups.join(".")}`);
  }

  setActor(actor: Actor | undefined): void {
    this.actor = actor;
    this.entries = (actor?.buffs ?? [])
      .map((track) => ({ track, info: buffs[track.buff], group: groupOf(buffs[track.buff]) }))
      .filter((entry): entry is { track: BuffTrack; info: BuffInfo; group: BuffGroup } => entry.group !== undefined && this.groups.includes(entry.group))
      .map(({ track, info, group }) => ({ track, info, isLasting: group === "consumables" || ALWAYS_SHOWN.includes(track.buff), isWrit: info.name.startsWith("Writ of "), rank: ALWAYS_SHOWN.includes(track.buff) ? -1 : this.groups.indexOf(group) * 1000 + (BOON_ORDER.indexOf(track.buff) + 1 || 500) }))
      .sort((a, b) => a.rank - b.rank || a.track.buff - b.track.buff);
  }

  update(time: number): void {
    let count = 0;
    for (const { track, info, isLasting, isWrit } of this.entries) {
      if (count >= this.maximum) break;
      const state = buffAt(track, time);
      if (!state || (!isLasting && state.duration > MAX_DURATION)) continue;
      const cell = (this.cells[count] ??= this.addCell());
      count++;
      cell.root.hidden = false;
      if (cell.root.dataset.buff !== String(track.buff)) {
        cell.root.dataset.buff = String(track.buff);
        setIcon(cell.image, iconUrl(info.icon));
      }
      setText(cell.count, state.stacks > 1 ? String(state.stacks) : "");
      cell.root.classList.toggle("active", isWrit && smoothValueAt(this.actor!.health, time, 100) > WRIT_HEALTH);
      cell.root.dataset.remaining = (state.remaining / 1000).toFixed(1);
      setStyle(cell.root, "--left", Math.min(1, state.remaining / state.duration).toFixed(2));
    }
    for (let index = count; index < this.cells.length; index++) this.cells[index].root.hidden = true;
  }

  private addCell(): Cell {
    const image = icon("");
    const count = element("span.count");
    const root = element(".buff", image, count);
    this.root.append(root);
    return { root, image, count };
  }
}
