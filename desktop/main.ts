/*
 * The desktop app: a window with the built page, so that nobody needs Node.js or a browser.
 * The page has an address of its own instead of a local web server, so no website and no other program can ask for the logs.
 */
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { app, BrowserWindow, Menu, net, protocol } from "electron";
import { answerLogRequest, defaultLogFolder, FolderSetting, ROUTE, SETTINGS_FILE } from "../server/local-logs.ts";

const SCHEME = "replayer";
/* The settings of the page are stored for this address, so it must stay the same. */
const PAGE = `${SCHEME}://app/`;
const PAGE_FOLDER = join(import.meta.dirname, "..", "dist");

async function answerLogs(request: Request, path: string, setting: FolderSetting): Promise<Response> {
  const answer = await answerLogRequest(request.method, path, () => request.json(), setting);
  if ("data" in answer) return Response.json(answer.data, { status: answer.status, headers: { "Cache-Control": "no-store" } });
  return net.fetch(pathToFileURL(answer.file).href);
}

async function answerPage(path: string): Promise<Response> {
  try {
    const file = join(PAGE_FOLDER, path === "/" ? "index.html" : decodeURIComponent(path));
    if (file.startsWith(PAGE_FOLDER + sep)) return await net.fetch(pathToFileURL(file).href);
  } catch {
    /* there is no such file */
  }
  return new Response("Not found", { status: 404 });
}

function openWindow(): void {
  const window = new BrowserWindow({ width: 1600, height: 900, show: false, backgroundColor: "#000000" });
  window.maximize();
  /* The window only ever shows the replayer. */
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => {
    if (!event.url.startsWith(PAGE)) event.preventDefault();
  });
  void window.loadURL(PAGE);
}

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

function start(): void {
  Menu.setApplicationMenu(null);
  const setting = new FolderSetting(join(app.getPath("userData"), SETTINGS_FILE), defaultLogFolder(app.getPath("documents")));
  protocol.handle(SCHEME, (request) => {
    const path = new URL(request.url).pathname;
    const isLogs = path === ROUTE || path.startsWith(`${ROUTE}/`);
    return isLogs ? answerLogs(request, path.slice(ROUTE.length), setting) : answerPage(path);
  });
  openWindow();
}

if (app.requestSingleInstanceLock()) {
  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  /* Not with await, because Electron only gets ready after this file has run to its end. */
  void app.whenReady().then(start);
} else {
  app.quit();
}
