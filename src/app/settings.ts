import type { CombatTextMode } from "../hud/combat-text.ts";
import { element } from "../hud/dom.ts";

const STORAGE_KEY = "gw2-combat-replayer";

export interface Settings {
  /** Shows the specialization instead of the name, for sharing the screen */
  hidesNames: boolean;
  showsLabels: boolean;
  showsPlayerSkills: boolean;
  combatText: CombatTextMode;
  bloom: boolean;
  shadows: boolean;
  resolution: number;
  interfaceSize: number;
}

const DEFAULTS: Settings = {
  hidesNames: false,
  showsLabels: true,
  showsPlayerSkills: true,
  combatText: "selected",
  bloom: true,
  shadows: true,
  resolution: 1,
  interfaceSize: 1,
};

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Settings>) };
  } catch {
    return { ...DEFAULTS };
  }
}

function checkbox(label: string, value: boolean, onChange: (value: boolean) => void): HTMLElement {
  const input = element("input");
  input.type = "checkbox";
  input.checked = value;
  input.onchange = () => onChange(input.checked);
  return element("label.setting", input, label);
}

function choice<T extends string | number>(label: string, value: T, options: [value: T, label: string][], onChange: (value: T) => void): HTMLElement {
  const select = element("select");
  for (const [option, text] of options) select.append(new Option(text, String(option), false, option === value));
  select.onchange = () => onChange(options[select.selectedIndex][0]);
  return element("label.setting", label, select);
}

const KEYS: [key: string, action: string][] = [
  ["Space", "Play or pause"],
  ["← →", "5 seconds, with shift 1 second"],
  ["↑ ↓", "Speed"],
  ["1 to 0, Tab", "Select a player"],
  ["C", "Look at the target again"],
  ["V", "Next camera"],
  ["H", "Hide the interface"],
  ["F", "Full screen"],
];

/** A button that opens the settings. They are saved right away. */
export function buildSettings(settings: Settings, onChange: () => void): HTMLElement {
  const change = <K extends keyof Settings>(key: K) => (value: Settings[K]) => {
    settings[key] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    onChange();
  };
  const panel = element(
    ".settings-panel",
    checkbox("Hide names", settings.hidesNames, change("hidesNames")),
    checkbox("Names above the heads", settings.showsLabels, change("showsLabels")),
    checkbox("Wells, symbols and fields of players", settings.showsPlayerSkills, change("showsPlayerSkills")),
    choice("Damage numbers", settings.combatText, [["selected", "Selected player"], ["squad", "Whole squad"], ["off", "Off"]], change("combatText")),
    choice("Size of the interface", settings.interfaceSize, [[0.8, "Small"], [1, "Normal"], [1.2, "Large"], [1.4, "Larger"]], change("interfaceSize")),
    checkbox("Shining lights", settings.bloom, change("bloom")),
    checkbox("Shadows", settings.shadows, change("shadows")),
    choice("Resolution", settings.resolution, [[0.5, "Low"], [0.75, "Medium"], [1, "Full"]], change("resolution")),
    element("dl.keys", ...KEYS.flatMap(([key, action]) => [element("dt", key), element("dd", action)])),
  );
  panel.hidden = true;
  const button = element("button.settings-button", "⚙");
  button.title = "Settings and keys";
  button.onclick = () => (panel.hidden = !panel.hidden);
  return element(".settings", button, panel);
}
