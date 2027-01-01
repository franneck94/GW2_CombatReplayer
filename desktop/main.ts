/*
 * The desktop app: a window with the built page, so that nobody needs Node.js or a browser.
 * The page has an address of its own instead of a local web server, so no website and no other program can ask for the logs.
 */
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { app, BrowserWindow, dialog, Menu, net, protocol, session, shell } from "electron";
import { answerArenaRequest, ROUTE as ARENA_ROUTE } from "../server/arena-cache.ts";
import { answerLogRequest, compareError, defaultLogFolder, FolderSetting, logArguments, openArgument, ROUTE, SETTINGS_FILE } from "../server/local-logs.ts";
import { withoutFrameBan } from "./frames.ts";

const SCHEME = "replayer";
/* The settings of the page are stored for this address, so it must stay the same. */
const PAGE = `${SCHEME}://app/`;
/** The reports of uploaded logs, which open in the browser like the pages of Wingman */
const REPORT_PAGE = /^https:\/\/(?:b\.)?(?:dps|wvw)\.report\/[\w-]+$/;
const WINGMAN_PAGE = /^https:\/\/gw2wingman\.nevermindcreations\.de\/(?:boss|log)\/[\w-]+$/;
/** These are also shown in a frame of the page. */
const REPORT_FRAMES = { urls: ["https://dps.report/*", "https://b.dps.report/*", "https://wvw.report/*"], types: ["subFrame" as const] };
const PAGE_FOLDER = join(import.meta.dirname, "..", "dist");

async function answerLogs(request: Request, path: string, setting: FolderSetting): Promise<Response> {
  const answer = await answerLogRequest(request.method, path, () => request.json(), setting);
  if ("data" in answer) return Response.json(answer.data, { status: answer.status, headers: { "Cache-Control": "no-store" } });
  return net.fetch(pathToFileURL(answer.file).href);
}

/** The floor pictures of arenas, which the user can bake from their own game */
async function answerArenas(path: string, folder: string): Promise<Response> {
  const answer = await answerArenaRequest(path, folder);
  if (answer.status !== 200) return new Response(null, { status: answer.status });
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

function openWindow(hash: string): void {
  const window = new BrowserWindow({ width: 1600, height: 900, show: false, backgroundColor: "#000000" });
  window.maximize();
  window.on("page-title-updated", (event, title) => {
    event.preventDefault();
    window.setTitle(`${title} ${app.getVersion()}`);
  });
  /* The window only ever shows the replayer. */
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (REPORT_PAGE.test(url) || WINGMAN_PAGE.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event) => {
    if (!event.url.startsWith(PAGE)) event.preventDefault();
  });
  void window.loadURL(PAGE + hash);
}

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

/** Of the logs or link in the command line, if there is one */
function hashOf(setting: FolderSetting, args: string[], folder?: string): string {
  const asked = openArgument(args, folder);
  if (asked?.files) setting.opened = asked.files;
  return asked?.hash ?? "";
}

function start(): void {
  Menu.setApplicationMenu(null);
  const setting = new FolderSetting(join(app.getPath("userData"), SETTINGS_FILE), defaultLogFolder(app.getPath("documents")));
  const arenas = join(app.getPath("userData"), "arenas");
  protocol.handle(SCHEME, (request) => {
    const path = new URL(request.url).pathname;
    if (path.startsWith(`${ARENA_ROUTE}/`)) return answerArenas(path.slice(ARENA_ROUTE.length), arenas);
    const isLogs = path === ROUTE || path.startsWith(`${ROUTE}/`);
    return isLogs ? answerLogs(request, path.slice(ROUTE.length), setting) : answerPage(path);
  });
  session.defaultSession.webRequest.onHeadersReceived(REPORT_FRAMES, ({ responseHeaders = {} }, answer) => answer({ responseHeaders: withoutFrameBan(responseHeaders) }));
  /* the screenshot button captures the window of the replayer itself */
  session.defaultSession.setDisplayMediaRequestHandler((_request, answer) => {
    const [window] = BrowserWindow.getAllWindows();
    /* the window as Windows shows it, with its title bar */
    answer(window ? { video: { id: window.getMediaSourceId(), name: window.getTitle() } } : {});
  });
  openWindow(hashOf(setting, process.argv.slice(1)));
  /* a second start hands its log to the window that is already there */
  app.on("second-instance", (_event, commandLine, workingDirectory) => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
    const hash = hashOf(setting, commandLine.slice(1), workingDirectory);
    /* by way of the page, so that it also loads a log with the same name again */
    if (hash) void window.webContents.executeJavaScript(`history.pushState(undefined, "", ${JSON.stringify(hash)}); dispatchEvent(new PopStateEvent("popstate"))`);
  });
}

/* Before the lock, so that the error shows in the command line that asked, also if the app is already open. */
void compareError(logArguments(process.argv.slice(1))).then((error) => {
  if (error) {
    console.error(error);
    /* the portable app is started by a launcher, which does not pass the output on */
    if (process.env.PORTABLE_EXECUTABLE_FILE) dialog.showErrorBox("GW2 Combat Replayer", error);
    app.exit(1);
    return;
  }
  if (app.requestSingleInstanceLock()) {
    app.on("window-all-closed", () => app.quit());
    /* Not with await, because Electron only gets ready after this file has run to its end. */
    void app.whenReady().then(start);
  } else {
    app.quit();
  }
});
