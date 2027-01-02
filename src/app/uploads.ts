import { element, setText } from "../hud/dom.ts";
import { downloadLocalLog, linkOf } from "./logs.ts";

/* the second one is for those who cannot reach the first */
const UPLOAD_HOSTS = ["https://dps.report", "https://b.dps.report"];
/** Fights of World vs. World get a link to wvw.report. */
export const REPORT_PAGE = /^https:\/\/(?:b\.)?(?:dps|wvw)\.report\/[\w-]+$/;
const STORE = "uploaded-logs";
const WINGMAN_STORE = "wingman-logs";
/** Wingman's own upload needs the files of Elite Insights, so it gets the link of dps.report instead. */
const WINGMAN_API = "https://gw2wingman.nevermindcreations.de/api";
/** How long the button says that the link was copied. In milliseconds */
const COPIED_TIME = 1500;

interface UploadAnswer {
  permalink?: string;
  error?: string | null;
}

function copyButton(link: string, label: string): HTMLButtonElement {
  const copy = element("button.copy-link");
  copy.type = "button";
  copy.title = `Copy ${label}`;
  copy.setAttribute("aria-label", copy.title);
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 16 16");
  icon.setAttribute("aria-hidden", "true");
  const back = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  back.setAttribute("x", "5");
  back.setAttribute("y", "2");
  back.setAttribute("width", "9");
  back.setAttribute("height", "10");
  const front = document.createElementNS("http://www.w3.org/2000/svg", "path");
  front.setAttribute("d", "M3 5H2v9h9v-1");
  icon.append(back, front);
  copy.append(icon);
  copy.onclick = async () => {
    const isCopied = await navigator.clipboard.writeText(link).then(
      () => true,
      () => false,
    );
    copy.title = isCopied ? `${label} copied` : `Could not copy ${label}`;
    copy.setAttribute("aria-label", copy.title);
    copy.classList.toggle("copied", isCopied);
    setTimeout(() => {
      copy.title = `Copy ${label}`;
      copy.setAttribute("aria-label", copy.title);
      copy.classList.remove("copied");
    }, COPIED_TIME);
  };
  return copy;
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

/** Undefined if Wingman gives no usable answer */
async function askWingman<T>(endpoint: string, link: string): Promise<T | undefined> {
  try {
    const response = await fetch(`${WINGMAN_API}/${endpoint}?link=${encodeURIComponent(link)}`, { referrerPolicy: "no-referrer" });
    return (await response.json()) as T;
  } catch {
    return undefined;
  }
}

/** Puts a log of dps.report into the import queue of Wingman, and gives its link there. */
export async function sendToWingman(link: string): Promise<string> {
  const answer = await askWingman<{ success?: number; note?: string }>("importLogQueued", link);
  if (!answer) throw new Error("Wingman cannot be reached.");
  /* it also refuses a log that it has already, for example from another player of the squad */
  const known = answer.success === 1 ? undefined : await askWingman<{ inQueue?: boolean; inDB?: boolean }>("checkLogQueuedOrDB", link);
  if (answer.success !== 1 && !known?.inQueue && !known?.inDB) throw new Error(`Wingman did not take the log: ${answer.note ?? "no reason given"}`);
  /* Wingman lists the logs of dps.report under the same names */
  return linkOf({ website: "Wingman", id: link.split("/").at(-1)! });
}

function loadLinks(store: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(store) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function saveLink(store: string, key: string, link: string): void {
  try {
    localStorage.setItem(store, JSON.stringify({ ...loadLinks(store), [key]: link }));
  } catch {
    /* the storage is full, then the link is only there until the page is closed */
  }
}

export interface UploadView {
  button: HTMLButtonElement;
  /** The line below the log, with the link or what went wrong. Empty before the upload */
  result: HTMLElement;
}

/** The button that sends an uploaded log on to Wingman, or the link there */
function wingmanOf(link: string): HTMLElement {
  const line = element("span");
  const showPage = (address: string) => {
    const page = element("a", "Open on gw2wingman ↗");
    page.href = address;
    page.target = "_blank";
    page.rel = "noreferrer";
    page.title = "Wingman adds logs one after the other, so this can take a while";
    line.replaceChildren(element("span.upload-link", page, copyButton(address, "Wingman link")));
  };
  const known = loadLinks(WINGMAN_STORE)[link];
  if (known) {
    showPage(known);
    return line;
  }
  const button = element("button", "Send to Wingman");
  button.title = "Wingman shows the log with the names of all players and counts it in its statistics";
  button.onclick = async () => {
    button.disabled = true;
    line.replaceChildren(button, " Sending…");
    try {
      const address = await sendToWingman(link);
      saveLink(WINGMAN_STORE, link, address);
      showPage(address);
    } catch (error) {
      button.disabled = false;
      line.replaceChildren(button, ` ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  line.append(button);
  return line;
}

/** The uploads to dps.report. The links are kept in this browser, so that nobody has to upload a log twice. */
export class Uploads {
  /** The list is built again while logs are uploaded, so each log keeps its elements. */
  private readonly views = new Map<string, UploadView>();
  private readonly links = loadLinks(STORE);

  viewOf(path: string, label: string, onUpload: () => void): UploadView {
    const known = this.views.get(path);
    if (known) return known;
    const button = element("button.upload", "⬆");
    button.title = "Upload this log to dps.report, to share it. Everybody with the link sees the names of all players.";
    button.setAttribute("aria-label", `Upload ${label} to dps.report`);
    const view = { button, result: element(".upload-result") };
    view.result.setAttribute("role", "status");
    button.onclick = () => {
      onUpload();
      void this.upload(path, view);
    };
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
      saveLink(STORE, path, link);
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
    result.replaceChildren(element("span.upload-link", page, copyButton(link, "dps.report link")), wingmanOf(link));
  }
}
