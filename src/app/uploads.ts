import { element, setText } from "../hud/dom.ts";
import { downloadLocalLog } from "./logs.ts";

/* the second one is for those who cannot reach the first */
const UPLOAD_HOSTS = ["https://dps.report", "https://b.dps.report"];
/** Fights of World vs. World get a link to wvw.report. */
export const REPORT_PAGE = /^https:\/\/(?:b\.)?(?:dps|wvw)\.report\/[\w-]+$/;
const STORE = "uploaded-logs";
/** How long the button says that the link was copied. In milliseconds */
const COPIED_TIME = 1500;

interface UploadAnswer {
  permalink?: string;
  error?: string | null;
}

/** Undefined if the website cannot be reached */
async function sendLog(name: string, log: ArrayBuffer): Promise<Response | undefined> {
  for (const host of UPLOAD_HOSTS) {
    const body = new FormData();
    body.append("file", new Blob([log]), name);
    try {
      return await fetch(`${host}/uploadContent?json=1&generator=ei`, { method: "POST", body, referrerPolicy: "no-referrer" });
    } catch {
      /* the next address */
    }
  }
  return undefined;
}

/** Gives the link to the report. The website only answers when the report is ready, which can take minutes. */
export async function uploadLog(name: string, log: ArrayBuffer): Promise<string> {
  const response = await sendLog(name, log);
  if (!response) throw new Error("dps.report cannot be reached.");
  if (response.status === 429) throw new Error("dps.report does not take more logs right now. Try it again in a minute.");
  const answer = (await response.json().catch(() => undefined)) as UploadAnswer | undefined;
  /* there can be a report in spite of an error */
  if (answer?.permalink && REPORT_PAGE.test(answer.permalink)) return answer.permalink;
  throw new Error(answer?.error ? `dps.report could not make a report: ${answer.error}` : `dps.report could not make a report (error ${response.status}). Try it again later.`);
}

function loadLinks(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function saveLink(path: string, link: string): void {
  try {
    localStorage.setItem(STORE, JSON.stringify({ ...loadLinks(), [path]: link }));
  } catch {
    /* the storage is full, then the link is only there until the page is closed */
  }
}

export interface UploadView {
  button: HTMLButtonElement;
  /** The line below the log, with the link or what went wrong. Empty before the upload */
  result: HTMLElement;
}

/** The uploads to dps.report. The links are kept in this browser, so that nobody has to upload a log twice. */
export class Uploads {
  /** The list is built again while logs are uploaded, so each log keeps its elements. */
  private readonly views = new Map<string, UploadView>();
  private readonly links = loadLinks();

  constructor(private readonly openPage: (link: string) => void) {}

  viewOf(path: string, label: string): UploadView {
    const known = this.views.get(path);
    if (known) return known;
    const button = element("button.upload", "⬆");
    button.title = "Upload this log to dps.report, to share it. Everybody with the link sees the names of all players.";
    button.setAttribute("aria-label", `Upload ${label} to dps.report`);
    const view = { button, result: element(".upload-result") };
    view.result.setAttribute("role", "status");
    button.onclick = () => void this.upload(path, view);
    if (this.links[path]) this.showLink(view, this.links[path]);
    this.views.set(path, view);
    return view;
  }

  private async upload(path: string, view: UploadView): Promise<void> {
    view.button.disabled = true;
    view.result.classList.remove("error");
    setText(view.result, "Uploading to dps.report, this can take some minutes…");
    try {
      const link = await uploadLog(path.split("/").at(-1)!, await downloadLocalLog(path));
      saveLink(path, link);
      this.showLink(view, link);
    } catch (error) {
      view.result.classList.add("error");
      setText(view.result, error instanceof Error ? error.message : String(error));
      view.button.disabled = false;
    }
  }

  private showLink({ button, result }: UploadView, link: string): void {
    button.disabled = true;
    button.title = "This log is already on dps.report";
    const page = element("a", link);
    page.href = link;
    page.target = "_blank";
    page.rel = "noreferrer";
    const open = element("button", "Open here");
    open.title = "Shows the report in this window, with the names of all players";
    open.onclick = () => this.openPage(link);
    const copy = element("button", "Copy");
    copy.onclick = async () => {
      const isCopied = await navigator.clipboard.writeText(link).then(
        () => true,
        () => false,
      );
      setText(copy, isCopied ? "Copied" : "Could not be copied");
      setTimeout(() => setText(copy, "Copy"), COPIED_TIME);
    };
    result.replaceChildren(page, open, copy);
  }
}
