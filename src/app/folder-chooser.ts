import { element, setText } from "../hud/dom.ts";
import { changeLogFolder, type LogFolder } from "./logs.ts";

/** Shows which folder the logs come from, and a form to choose another one. Browsers do not reveal the path of a picked folder, so it has to be entered. */
export class FolderChooser {
  readonly root: HTMLElement;
  private readonly path = element("span.path");
  private readonly row: HTMLElement;
  private readonly form = element("form.folder-form");
  private readonly input = element("input");
  private readonly error = element("p.error");
  private readonly toDefault = element("button", "Use the default folder");
  private folder = "";

  constructor(private readonly onChange: (folder: LogFolder) => void) {
    const change = element("button", "Change");
    change.type = "button";
    change.onclick = () => {
      this.openForm();
      this.input.select();
    };
    this.row = element(".folder-row", element("span", "Logs from ", this.path), change);

    const save = element("button", "Use this folder");
    save.type = "submit";
    this.toDefault.type = "button";
    this.toDefault.onclick = () => void this.save("");
    const cancel = element("button", "Cancel");
    cancel.type = "button";
    cancel.onclick = () => this.closeForm();
    this.input.required = true;
    this.input.spellcheck = false;
    this.form.append(element("label", "Folder with the logs of arcdps", this.input), this.error, element(".buttons", save, this.toDefault, cancel));
    this.form.onsubmit = (event) => {
      event.preventDefault();
      void this.save(this.input.value);
    };

    this.root = element(".folder", this.row, this.form);
    this.root.hidden = true;
  }

  show({ folder, defaultFolder, logs }: LogFolder): void {
    this.folder = folder;
    this.root.hidden = false;
    setText(this.path, folder);
    this.toDefault.hidden = folder === defaultFolder;
    if (logs) this.closeForm();
    else this.openForm("This folder could not be read. Enter the full path of the folder where arcdps saves your logs.");
  }

  private openForm(error = ""): void {
    this.input.value = this.folder;
    this.showError(error);
    this.row.hidden = true;
    this.form.hidden = false;
  }

  private closeForm(): void {
    this.row.hidden = false;
    this.form.hidden = true;
  }

  private showError(text: string): void {
    setText(this.error, text);
    this.error.hidden = text === "";
  }

  private async save(folder: string): Promise<void> {
    this.showError("");
    try {
      this.onChange(await changeLogFolder(folder));
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
    }
  }
}
