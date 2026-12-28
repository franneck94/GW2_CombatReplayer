/* The tooltips of skills with their description, which comes from the official API when it is needed for the first time */
import { buffs, skills } from "../data/index.ts";
import { element } from "./dom.ts";

interface Fact {
  type: string;
  text?: string;
  value?: number | boolean;
  duration?: number;
  distance?: number;
  percent?: number;
  hit_count?: number;
  dmg_multiplier?: number;
  status?: string;
  apply_count?: number;
  field_type?: string;
  finisher_type?: string;
}
interface Description {
  description?: string;
  facts?: Fact[];
}

const API = "https://api.guildwars2.com/v2/skills?v=latest&ids=";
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

function describeFact(fact: Fact): string | undefined {
  const label = fact.text ?? "";
  switch (fact.type) {
    case "Damage":
      return `${label}${fact.hit_count && fact.hit_count > 1 ? ` (${fact.hit_count}×)` : ""}: ${fact.dmg_multiplier?.toFixed(2)}`;
    case "Buff":
    case "PrefixedBuff":
      return fact.status ? `${fact.status}${fact.apply_count && fact.apply_count > 1 ? ` ×${fact.apply_count}` : ""}${fact.duration ? ` (${fact.duration} s)` : ""}` : undefined;
    case "Time":
    case "Duration":
    case "Recharge":
      return fact.type === "Recharge" ? undefined : `${label}: ${fact.duration ?? fact.value} s`;
    case "Distance":
    case "Radius":
      return `${label}: ${fact.distance ?? fact.value}`;
    case "Percent":
      return `${label}: ${fact.percent}%`;
    case "Range":
    case "Number":
      return `${label}: ${fact.value}`;
    case "StunBreak":
    case "Unblockable":
      return label;
    case "ComboField":
      return `Combo field: ${fact.field_type}`;
    case "ComboFinisher":
      return `Combo finisher: ${fact.finisher_type}`;
    default:
      return undefined;
  }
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
    this.root.replaceChildren(element("strong", buffs[id]?.name ?? this.nameOf(id)), remaining > 0 && remaining < 600 ? element("span.fact", `${remaining} s left`) : "", target.dataset.note ? element("span.fact", target.dataset.note) : "");
    this.place(target);
  }

  private async showSkill(id: number, target: HTMLElement): Promise<void> {
    const recharge = skills[id]?.recharge;
    const title = element(".title", element("strong", skills[id]?.name || this.nameOf(id) || "Unknown skill"), recharge ? element("span.recharge", `${recharge} s`) : undefined);
    this.root.replaceChildren(title);
    this.place(target);
    if (id < 0) return;
    const details = await loadDescription(id);
    if (this.current !== target || !details) return;
    const facts = (details.facts ?? []).map(describeFact).filter((fact) => fact !== undefined);
    this.root.append(details.description ? element("p", plain(details.description)) : "", ...facts.slice(0, 12).map((fact) => element("span.fact", fact)));
    this.place(target);
  }

  private place(target: HTMLElement): void {
    const box = target.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = this.root;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, box.left + box.width / 2 - width / 2));
    const top = box.top - height - 10 > 8 ? box.top - height - 10 : box.bottom + 10;
    this.root.style.transform = `translate(${left}px, ${top}px)`;
  }
}
