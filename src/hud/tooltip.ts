/* The tooltips of skills with their description, which comes from the official API when it is needed for the first time */
import { buffs, iconUrl, skills } from "../data/index.ts";
import { element, icon } from "./dom.ts";

export interface Fact {
  type?: string;
  text?: string;
  icon?: string;
  value?: number | boolean;
  duration?: number;
  distance?: number;
  percent?: number;
  hit_count?: number;
  dmg_multiplier?: number;
  status?: string;
  description?: string;
  apply_count?: number;
  field_type?: string;
  finisher_type?: string;
  target?: string;
  /** What has to be active for a buff, like an attunement */
  prefix?: { icon?: string; status?: string };
}
interface Description {
  description?: string;
  facts?: Fact[];
}

/** The symbol of the game beside the recharge */
const RECHARGE = "r/D767B963D120F077C3B163A05DC05A7317D7DB70/156651";
const API = "https://api.guildwars2.com/v2/skills?v=latest&lang=en&ids=";
const descriptions = new Map<number, Promise<Description | undefined>>();

function loadDescription(id: number): Promise<Description | undefined> {
  let description = descriptions.get(id);
  if (!description) {
    description = fetch(API + id)
      .then((response) => (response.ok ? response.json() : []))
      .then(([entry]: Description[]) => entry)
      .catch(() => undefined);
    descriptions.set(id, description);
  }
  return description;
}

/** The texts have tags for colors. */
const plain = (text: string) => text.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "");

const rounded = (value: number) => value.toLocaleString("en", { maximumFractionDigits: 3 });

/** As in the game, but damage is a factor for the power of the player, which is not in the logs. Like there it is that of all hits together. */
export function describeFact({ type, text, value, duration, distance, percent, hit_count: hits = 1, dmg_multiplier: factor, status, description, field_type: field, finisher_type: finisher, target }: Fact): string | undefined {
  const label = plain(text ?? target ?? "");
  const seconds = duration ? `(${rounded(duration)}s)` : "";
  switch (type) {
    case "Recharge":
    case "BuffArray":
      return undefined;
    case "Damage":
      return factor === undefined ? undefined : `${label}${hits > 1 ? `(${hits}x)` : ""}: ${rounded(factor * hits)}`;
    case "Buff":
    case "PrefixedBuff":
      return status && `${status}${seconds}${description ? `: ${plain(description)}` : ""}`;
    case "ComboField":
      return `${label}: ${field}`;
    case "ComboFinisher":
      return `${label}: ${finisher}${percent && percent < 100 ? ` (${percent}%)` : ""}`;
    case "StunBreak":
      return "Breaks Stun";
    case "Time":
    case "Duration":
      return `${label}: ${rounded(duration ?? Number(value))}s`;
    default: {
      const amount = percent !== undefined ? `${rounded(percent)}%` : distance ?? value;
      return typeof amount === "number" ? `${label}: ${rounded(amount)}` : typeof amount === "string" ? `${label}: ${amount}` : label || undefined;
    }
  }
}

/** One line with its symbol. That of a buff has the number of its stacks. */
function factRow(fact: Fact): HTMLElement | undefined {
  const text = describeFact(fact);
  if (!text) return undefined;
  const { icon: url, prefix, apply_count: stacks = 1 } = fact;
  const symbol = element(".symbol", icon(url ?? ""), stacks > 1 ? element("span.stacks", String(stacks)) : undefined);
  return element(".fact", prefix?.icon ? element(".symbol", icon(prefix.icon)) : undefined, symbol, element("span", text));
}

export class Tooltip {
  readonly root = element(".tooltip");
  private current: HTMLElement | undefined;

  /** Shows it for everything in the container that has the id of a skill or a buff. */
  constructor(
    container: HTMLElement,
    private readonly nameOf: (skill: number) => string,
  ) {
    this.root.hidden = true;
    container.addEventListener("pointerover", (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-skill], [data-buff]");
      if (target !== this.current) this.show(target ?? undefined);
    });
    container.addEventListener("pointerleave", () => this.show(undefined));
  }

  private show(target: HTMLElement | undefined): void {
    this.current = target;
    const id = Number(target?.dataset.skill ?? target?.dataset.buff ?? 0);
    this.root.hidden = !target || id === 0;
    if (!target || id === 0) return;
    if (target.dataset.buff) this.showBuff(id, target);
    else void this.showSkill(id, target);
  }

  private showBuff(id: number, target: HTMLElement): void {
    const remaining = Number(target.dataset.remaining ?? 0);
    this.root.replaceChildren(element("strong", buffs[id]?.name ?? this.nameOf(id)), remaining > 0 && remaining < 600 ? element("span.note", `${remaining} s left`) : "", target.dataset.note ? element("span.note", target.dataset.note) : "");
    this.place(target);
  }

  private async showSkill(id: number, target: HTMLElement): Promise<void> {
    const recharge = skills[id]?.recharge;
    const title = element(".title", element("strong", skills[id]?.name || this.nameOf(id) || "Unknown skill"), recharge ? element("span.recharge", String(recharge), icon(iconUrl(RECHARGE))) : undefined);
    this.root.replaceChildren(title);
    this.place(target);
    if (id < 0) return;
    const details = await loadDescription(id);
    if (this.current !== target || !details) return;
    /* the API has the range first, the game has it last */
    const facts = (details.facts ?? []).toSorted((a, b) => Number(a.type === "Range") - Number(b.type === "Range"));
    this.root.append(details.description ? element("p", plain(details.description)) : "", ...facts.map(factRow).filter((row) => row !== undefined));
    this.place(target);
  }

  private place(target: HTMLElement): void {
    const box = target.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = this.root;
    const inside = (value: number, size: number, room: number) => Math.max(8, Math.min(room - size - 8, value));
    const [above, below] = [box.top - height - 10, box.bottom + 10];
    const hasRoom = above > 8 || below + height + 8 < window.innerHeight;
    /* a long one that fits neither above nor below stands beside it */
    const beside = box.right + width + 18 < window.innerWidth ? box.right + 10 : box.left - width - 10;
    const left = inside(hasRoom ? box.left + box.width / 2 - width / 2 : beside, width, window.innerWidth);
    const top = inside(above > 8 ? above : hasRoom ? below : above, height, window.innerHeight);
    this.root.style.transform = `translate(${left}px, ${top}px)`;
  }
}
