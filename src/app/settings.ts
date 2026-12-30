import type { CombatTextMode } from "../hud/combat-text.ts";
import type { MeterMode, MeterValue } from "../hud/damage-meter.ts";
import type { WindowPlace } from "../hud/draggable.ts";
import { element } from "../hud/dom.ts";

const STORAGE_KEY = "gw2-combat-replayer";

export interface Settings {
  /** Shows the other players as "Player 1 (group 1)", for sharing the screen */
  hidesNames: boolean;
  showsLabels: boolean;
  /** Clones and phantasms */
  showsIllusions: boolean;
  /** Also all other minions of players */
  showsPets: boolean;
  showsSpirits: boolean;
  /** All enemies except for the boss */
  showsAdds: boolean;
  showsPlayerSkills: boolean;
  /** Attacks and effects of the players who are not selected */
  showsOthersEffects: boolean;
  combatText: CombatTextMode;
  damageMeter: MeterMode;
  meterValue: MeterValue;
  /** Where the user dragged the window of the damage meter, or null while it is at its usual place */
  meterPlace: WindowPlace | null;
  /** A red line around the body of the target */
  outlinesTarget: boolean;
  bloom: boolean;
  shadows: boolean;
  /** What stands around the arena */
  showsScenery: boolean;
  resolution: number;
  /** Most pictures per second */
  frameRate: number;
  interfaceSize: number;
  /** How far the arrow keys and the buttons in the timeline go */
  skipSeconds: number;
}

const DEFAULTS: Settings = {
  hidesNames: false,
  showsLabels: true,
  showsIllusions: true,
  showsPets: true,
  showsSpirits: true,
  showsAdds: true,
  showsPlayerSkills: true,
  showsOthersEffects: true,
  combatText: "selected",
  damageMeter: "boss",
  meterValue: "damage",
  meterPlace: null,
  outlinesTarget: true,
  bloom: true,
  shadows: true,
  showsScenery: true,
  resolution: 1,
  frameRate: 60,
  interfaceSize: 1,
  skipSeconds: 5,
};

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Settings>) };
  } catch {
    return { ...DEFAULTS };
  }
}

function checkbox(label: string, value: boolean, onChange: (value: boolean) => void, title = ""): HTMLElement {
  const input = element("input");
  input.type = "checkbox";
  input.checked = value;
  input.onchange = () => onChange(input.checked);
  const setting = element("label.setting", input, label);
  setting.title = title;
  return setting;
}

function choice<T extends string | number>(label: string, value: T, options: [value: T, label: string][], onChange: (value: T) => void): HTMLElement {
  const select = element("select");
  for (const [option, text] of options) select.append(new Option(text, String(option), false, option === value));
  select.onchange = () => onChange(options[select.selectedIndex][0]);
  return element("label.setting", label, select);
}

const KEYS: [key: string, action: string][] = [
  ["Space, P", "Play or pause"],
  ["← →", "Back and forward, with shift 1 second"],
  ["↑ ↓", "Speed"],
  ["1 to 0, Tab", "Select a player"],
  ["C", "Back behind the player"],
  ["V", "Next camera"],
  ["W A S D", "Move the camera in Arena and Map"],
  ["Space, Shift", "Up and down in Arena"],
  ["H", "Hide the interface"],
  ["F", "Full screen"],
];

const METER_MODES: [MeterMode, string][] = [["boss", "Boss"], ["all", "Everything"], ["off", "Off"]];

export interface SettingsView {
  root: HTMLElement;
  /** For the damage meter, which has its own buttons */
  setDamageMeter(mode: MeterMode): void;
  setMeterValue(value: MeterValue): void;
  setMeterPlace(place: WindowPlace | null): void;
}

/** A button that opens the settings. They are saved right away. */
export function buildSettings(settings: Settings, onChange: () => void): SettingsView {
  const change = <K extends keyof Settings>(key: K) => (value: Settings[K]) => {
    settings[key] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    onChange();
  };
  const meter = choice("Damage meter", settings.damageMeter, METER_MODES, change("damageMeter"));
  const panel = element(
    ".settings-panel",
    checkbox("Hide names of others", settings.hidesNames, change("hidesNames"), "Shows the other players as Player 1 (group 1) and so on, for sharing. Your own name stays."),
    checkbox("Names above the heads", settings.showsLabels, change("showsLabels")),
    element(
      "fieldset.shown",
      element("legend", "Show"),
      checkbox("Phantasms and clones", settings.showsIllusions, change("showsIllusions")),
      checkbox("Pets and minions", settings.showsPets, change("showsPets"), "Also mechs, golems, elementals, the warband of Renegades, and everything else that players summon"),
      checkbox("Spirits", settings.showsSpirits, change("showsSpirits"), "Of Rangers and Ritualists"),
      checkbox("Enemy adds", settings.showsAdds, change("showsAdds"), "All enemies except for the boss, which is always visible"),
      checkbox("Wells, symbols and fields of players", settings.showsPlayerSkills, change("showsPlayerSkills")),
      checkbox("Attacks and effects of other players", settings.showsOthersEffects, change("showsOthersEffects"), "Portals and reflections are always shown"),
    ),
    choice("Damage numbers", settings.combatText, [["selected", "Selected player"], ["off", "Off"]], change("combatText")),
    meter,
    choice("Size of the interface", settings.interfaceSize, [[0.8, "Small"], [1, "Normal"], [1.2, "Large"], [1.4, "Larger"]], change("interfaceSize")),
    choice("Skip back and forward", settings.skipSeconds, [1, 2, 3, 5, 10, 15, 20, 30, 60].map((seconds) => [seconds, `${seconds} s`]), change("skipSeconds")),
    checkbox("Red outline around the target", settings.outlinesTarget, change("outlinesTarget")),
    checkbox("Shining lights", settings.bloom, change("bloom")),
    checkbox("Shadows", settings.shadows, change("shadows")),
    checkbox("Scenery around the arena", settings.showsScenery, change("showsScenery"), "Turn off on slower computers"),
    choice("Resolution", settings.resolution, [[0.5, "Low"], [0.75, "Medium"], [1, "Full"]], change("resolution")),
    choice("Frame rate limit", settings.frameRate, [30, 45, 60, 75, 90, 120, 144].map((rate) => [rate, `${rate} fps`]), change("frameRate")),
    element("dl.keys", ...KEYS.flatMap(([key, action]) => [element("dt", key), element("dd", action)])),
  );
  panel.hidden = true;
  const button = element("button.settings-button", "⚙");
  button.title = "Settings and keys";
  button.onclick = () => (panel.hidden = !panel.hidden);
  const setDamageMeter = (mode: MeterMode) => {
    meter.querySelector("select")!.selectedIndex = METER_MODES.findIndex(([option]) => option === mode);
    change("damageMeter")(mode);
  };
  return { root: element(".settings", button, panel), setDamageMeter, setMeterValue: change("meterValue"), setMeterPlace: change("meterPlace") };
}
