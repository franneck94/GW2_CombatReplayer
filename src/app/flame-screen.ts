import { iconUrl, speciesIcons, specIcon } from "../data/index.ts";
import type { FlameRules } from "../flames/domain.ts";
import type { FlameFight } from "../flames/fight.ts";
import { flame, type FlameLine, type FlameScore, type Part } from "../flames/report.ts";
import { element, formatTime, icon } from "../hud/dom.ts";
import { mechanicsTable } from "../replay/mechanics.ts";

const ROLES: Record<string, string | undefined> = {
  quick_healer: "Quickness healer",
  alac_healer: "Alacrity healer",
  healer: "Healer",
  quick_dps: "Quickness DPS",
  alac_dps: "Alacrity DPS",
  pdps: "Power DPS",
  cdps: "Condition DPS",
  hybrid_dps: "Hybrid DPS",
};

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export interface FlameActions {
  close(): void;
  watch(): void;
}

/** The page with what everybody did wrong or well in one log */
export class FlameScreen {
  readonly root: HTMLElement;
  private readonly body = element(".flame-body");
  private withBoons = false;

  constructor(
    private readonly rules: FlameRules,
    private readonly fight: FlameFight,
    private readonly hidesNames: boolean,
    actions: FlameActions,
  ) {
    const back = element("button.back", "‹ All logs");
    back.onclick = actions.close;
    const watch = element("button.primary", "Watch the replay");
    watch.onclick = actions.watch;
    const boons = element("input");
    boons.type = "checkbox";
    boons.onchange = () => {
      this.withBoons = boons.checked;
      this.show();
    };
    const option = element("label.boons", boons, "Boon uptimes");
    option.title = "Also flames players for boons that they had too rarely. The flame bot leaves these out, as they are mostly up to the one who gives the boon.";
    const mode = element("span.mode", fight.mode);
    mode.dataset.mode = fight.mode ?? "";
    mode.hidden = !fight.mode;
    const result = element("span.result", fight.isSuccess ? "Kill" : "Failed");
    result.classList.toggle("failed", !fight.isSuccess);
    this.root = element(
      ".flame-screen",
      element("nav", back, watch),
      element(
        "header",
        icon(iconUrl(speciesIcons[fight.bossId])),
        element("div", element("h1", fight.name), element("p", mode, result, element("span", formatTime(fight.length)), element("span", fight.startedAt > 0 ? dateFormat.format(new Date(fight.startedAt * 1000)) : ""))),
        option,
      ),
      this.body,
      element("footer", "The flames are those of the flame bot of gw2analytics, but counted from the log on this computer. Some numbers can differ a little from the bot."),
    );
    this.show();
  }

  private show(): void {
    const { mistakes, neutral, praise, scores } = flame(this.rules, this.fight, this.withBoons);
    const lines = element(
      ".flame-lines",
      this.buildSection("mistakes", "🔥 MVPs", "What went wrong", mistakes, "Nobody made a mistake. Suspicious."),
      this.buildSection("neutral", "👀 NVPs", "Good to know", neutral),
      this.buildSection("praise", "👏 LVPs", "Well done", praise),
    );
    if (![...mistakes, ...neutral, ...praise].every(({ counts }) => counts)) lines.append(element("p.hint", "* does not count for the score"));
    const mechanics = this.buildMechanics();
    if (mechanics) lines.append(mechanics);
    this.body.replaceChildren(lines, this.buildScores(scores));
  }

  private nameOf(id: number): string {
    const player = this.fight.players.find((entry) => entry.id === id)!;
    return ((this.hidesNames || player.isBuyer) && player.alias) || player.performance.characterName;
  }

  /** Those that are only sometimes there are left out without a line. */
  private buildSection(kind: string, title: string, note: string, lines: FlameLine[], empty?: string): HTMLElement | undefined {
    if (lines.length === 0 && !empty) return undefined;
    const rows = lines.map((line) => element(line.kind === "clown" ? "li.clown" : "li", ...line.parts.map((part) => this.buildPart(part)), line.counts ? undefined : element("span.uncounted", " *")));
    return element(`section.${kind}`, element("h2", title, element("small", note)), rows.length > 0 ? element("ul", ...rows) : element("p.hint", empty));
  }

  private buildPart(part: Part): Node | string {
    if (typeof part === "string") return part;
    return "bold" in part ? element("b", part.bold) : element("span.player", this.nameOf(part.player));
  }

  /** The same numbers as in the Mechanics tab of the replay, for the whole fight */
  private buildMechanics(): HTMLElement | undefined {
    const { mechanics, players, length } = this.fight;
    if (mechanics.length === 0) return undefined;
    const { rows, totals } = mechanicsTable(mechanics, players.map(({ id }) => id), length);
    const format = (value: number) => (value > 0 ? Math.round(value).toLocaleString("en-US") : "·");
    const heads = mechanics.map(({ name, title }) => {
      const head = element("th", name);
      head.title = title;
      return head;
    });
    const body = rows.map(({ player, cells }) => {
      const numbers = cells.map(({ value, times }) => {
        const cell = element("td", format(value));
        cell.title = times.map((time) => formatTime(time)).join(", ");
        return cell;
      });
      return element("tr", element("td.name", element("span.player", this.nameOf(player))), ...numbers);
    });
    const total = element("tr.total", element("td.name", "Squad"), ...totals.map((value) => element("td", format(value))));
    return element("section.mechanic-counts", element("h2", "Mechanics", element("small", "Point at a column or a number for details")), element("table", element("thead", element("tr", element("th.name", "Player"), ...heads)), element("tbody", ...body, total)));
  }

  private buildScores(scores: FlameScore[]): HTMLElement {
    const rows = scores.map(({ player, role, score, flames }, index) => {
      const points = element("td.score", score > 0 ? `+${score}` : String(score).replace("-", "−"));
      points.classList.add(score < 0 ? "bad" : score > 0 ? "good" : "even");
      const name = element("td.name", icon(specIcon(player.spec, player.profession)), element("div", element("span.player", this.nameOf(player.id)), element("small", ROLES[role] ?? role)));
      /* the one with the lowest score, if there was anything to flame */
      const isMost = index === 0 && flames > 0 && score < 0;
      if (isMost) name.append(element("span.crown", "🔥"));
      const row = element(isMost ? "tr.most" : "tr", name, element("td", flames > 0 ? String(flames) : "–"), points);
      return row;
    });
    const head = element("tr", element("th", "Player"), element("th", "Flames"), element("th.score", "Score"));
    head.lastElementChild!.setAttribute("title", "+1 for each praise and for the most damage, −1 for each mistake, −2 for a really bad one");
    return element("aside.flame-scores", element("h2", "Flame counter"), element("table", element("thead", head), element("tbody", ...rows)));
  }
}
