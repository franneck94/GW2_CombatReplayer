/* The optional filters of the list of logs, by date, player, specialization and category like in the arcdps Log Manager */
import { professions, specs } from "../data/index.ts";
import { element, setText } from "../hud/dom.ts";

const WINGS = ["Spirit Vale", "Salvation Pass", "Stronghold of the Faithful", "Bastion of the Penitent", "Hall of Chains", "Mythwright Gambit", "The Key of Ahdashim", "Mount Balrior"];
/** By the part of the folder of an encounter that names them */
const OTHERS: [part: string, category: string][] = [
  ["IcebroodSaga", "Icebrood Saga"],
  ["EndOfDragons", "End of Dragons"],
  ["SotO", "Secrets of the Obscure"],
  ["VisionsOfEternity", "Visions of Eternity"],
  ["Festival", "Festivals"],
  ["Fractals", "Fractals"],
  ["Golem", "Golems"],
];
export const CATEGORIES = [...WINGS.map((name, index) => `${name} (W${index + 1})`), ...OTHERS.map(([, category]) => category), "Old Lion's Court", "Other"];

export function categoryOf(folder = "", encounterKey?: string): string {
  if (encounterKey === "OldLionsCourt") return "Old Lion's Court";
  const wing = /\/W(\d)$/.exec(folder)?.[1];
  if (wing) return CATEGORIES[Number(wing) - 1];
  return OTHERS.find(([part]) => folder.includes(part))?.[1] ?? "Other";
}

function dateInput(label: string): [HTMLElement, HTMLInputElement] {
  const input = element("input");
  input.type = "date";
  return [element("label", label, input), input];
}

/** As the value of a date input, in local time */
const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export class LogFilters {
  readonly button = element("button", "Filters");
  readonly panel = element(".filter-panel");
  private readonly from: HTMLInputElement;
  private readonly to: HTMLInputElement;
  private readonly playerInput = element("input");
  /** A profession stands for those without an elite specialization */
  private readonly specInput = element(
    "select",
    new Option("All", ""),
    ...Object.keys(professions).map((profession) => {
      const group = element("optgroup", ...[profession, ...Object.values(specs).flatMap((spec) => (spec?.profession === profession ? [spec.name] : []))].map((name) => new Option(name)));
      group.label = profession;
      return group;
    }),
  );
  /** None means all */
  private readonly categories = new Set<string>();
  private readonly list = element(".categories");

  constructor(private readonly onChange: () => void) {
    this.panel.hidden = true;
    this.button.title = "Filter by date, player, specialization and category";
    this.button.setAttribute("aria-expanded", "false");
    this.button.onclick = () => {
      this.panel.hidden = !this.panel.hidden;
      this.button.setAttribute("aria-expanded", String(!this.panel.hidden));
    };

    const [fromLabel, from] = dateInput("From");
    const [toLabel, to] = dateInput("To");
    [this.from, this.to] = [from, to];
    from.onchange = to.onchange = () => this.changed();
    const preset = (label: string, start: () => string) => {
      const button = element("button", label);
      button.onclick = () => {
        from.value = start();
        to.value = "";
        this.changed();
      };
      return button;
    };
    this.playerInput.type = "search";
    this.playerInput.placeholder = "Character or account";
    this.playerInput.oninput = () => this.changed();
    const week = () => {
      const date = new Date();
      date.setDate(date.getDate() - 6);
      return dayOf(date);
    };
    this.panel.append(element(".dates", fromLabel, toLabel, preset("All time", () => ""), preset("Last 7 days", week), element("label", "Player", this.playerInput), element("label", "Spec", this.specInput)), this.list);
    this.specInput.title = "Of the player in the search beside it, or else your own";
    this.specInput.onchange = () => this.changed();
  }

  /** What is filtered, in a few words, empty if nothing is */
  get summary(): string {
    const { size } = this.categories;
    return [
      this.spec,
      this.playerInput.value.trim(),
      this.from.value || this.to.value ? "date" : "",
      size === 0 ? "" : size === 1 ? [...this.categories][0] : `${size} categories`,
    ]
      .filter(Boolean)
      .join(", ");
  }

  /** In small letters, empty for all. Names are only known from reading the logs, so `fits` does not check it. */
  get player(): string {
    return this.playerInput.value.trim().toLowerCase();
  }

  /** Empty for all. Like `player`, it is only known from reading the logs. */
  get spec(): string {
    return this.specInput.value;
  }

  /** Builds the checkboxes of the categories that have logs, with how many they have */
  show(categories: string[]): void {
    const counts = new Map<string, number>();
    for (const category of categories) counts.set(category, (counts.get(category) ?? 0) + 1);
    this.list.replaceChildren(
      ...CATEGORIES.filter((category) => counts.has(category) || this.categories.has(category)).map((category) => {
        const input = element("input");
        input.type = "checkbox";
        input.checked = this.categories.has(category);
        input.onchange = () => {
          if (input.checked) this.categories.add(category);
          else this.categories.delete(category);
          this.changed();
        };
        return element("label", input, category, element("span.count", String(counts.get(category) ?? 0)));
      }),
    );
  }

  fits({ date, category }: { date: Date; category: string }): boolean {
    const day = dayOf(date);
    if (this.from.value && day < this.from.value) return false;
    if (this.to.value && day > this.to.value) return false;
    return this.categories.size === 0 || this.categories.has(category);
  }

  /** The button stays marked and names the filters, also with the panel closed. */
  private changed(): void {
    const { summary } = this;
    this.button.setAttribute("aria-pressed", String(Boolean(summary)));
    setText(this.button, summary ? `Filters: ${summary}` : "Filters");
    this.onChange();
  }
}
