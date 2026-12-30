import { element } from "../hud/dom.ts";

/**
 * The page of dps.report for an uploaded log. It stays the page of the website in a frame instead of being copied:
 * its scripts come from several other websites, and in a page of ours they could read the logs of this computer.
 */
export function buildReportScreen(link: string, onClose: () => void): HTMLElement {
  const back = element("button.back", "‹ All logs");
  back.onclick = onClose;
  const page = element("a", "Open in the browser");
  page.href = link;
  page.target = "_blank";
  page.rel = "noreferrer";
  const frame = element("iframe");
  frame.title = "Report of dps.report";
  frame.referrerPolicy = "no-referrer";
  /* the storage is that of dps.report, which the report needs. It cannot replace our page. */
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups");
  frame.src = link;
  return element(".report-screen", element("nav", back, page), element("p", "Loading the report. If nothing appears here, open it in the browser."), frame);
}
