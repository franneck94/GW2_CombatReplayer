/* The popup that picks two logs of one boss and one mode */
import { element, formatTime } from "../hud/dom.ts";
import type { StatisticsLog } from "./statistics.ts";

const MODES = ["NM", "CM", "LCM"];
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Those that can be compared, newest first, by mode. Only modes with two logs are in it. */
export function comparableOf(logs: StatisticsLog[]): Map<string, StatisticsLog[]> {
  const found = new Map<string, StatisticsLog[]>();
  for (const mode of MODES) {
    const ofMode = logs.filter((log) => log.path && log.detail.mode === mode).sort((a, b) => Number(b.date) - Number(a.date));
    if (ofMode.length > 1) found.set(mode, ofMode);
  }
  return found;
}

export function openCompareDialog(boss: string, logs: StatisticsLog[], onCompare: (left: string, right: string) => void): void {
  const byMode = comparableOf(logs);
  const dialog = element("dialog.compare-dialog");
  const columns = element(".compare-columns");
  const cancel = element("button", "Cancel");
  const compare = element("button.compare-start", "Compare");
  let mode = [...byMode.keys()][0];
  let picked: (string | undefined)[] = [];

  const draw = () => {
    columns.replaceChildren(
      ...["Left log", "Right log"].map((label, side) =>
        element("fieldset", element("legend", label), ...(byMode.get(mode) ?? []).map((log) => {
          const input = element("input");
          input.type = "radio";
          input.name = `compare-${side}`;
          input.checked = picked[side] === log.path;
          input.disabled = picked[1 - side] === log.path;
          input.onchange = () => {
            picked[side] = log.path;
            draw();
            columns.querySelector<HTMLInputElement>(`input[name="compare-${side}"]:checked`)?.focus();
          };
          return element("label", input, log.date ? dateFormat.format(log.date) : "", element("span", formatTime(log.detail.length)), element("span", log.detail.isKill ? "Kill" : "Failed"));
        })),
      ),
    );
    compare.disabled = !picked[0] || !picked[1];
  };

  const modes = element(".compare-modes", "Mode:", ...MODES.map((name) => {
    const button = element("button", name);
    button.disabled = !byMode.has(name);
    button.setAttribute("aria-pressed", String(name === mode));
    button.onclick = () => {
      mode = name;
      picked = [];
      for (const other of modes.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === button));
      draw();
    };
    return button;
  }));

  cancel.onclick = () => dialog.close();
  compare.onclick = () => {
    dialog.close();
    onCompare(picked[0]!, picked[1]!);
  };
  /* also after Escape */
  dialog.onclose = () => dialog.remove();
  dialog.append(element("h2", `Compare two logs of ${boss}`), modes, columns, element(".compare-actions", cancel, compare));
  draw();
  document.body.append(dialog);
  dialog.showModal();
}
