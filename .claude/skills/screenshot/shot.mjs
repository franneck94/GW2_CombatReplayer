// Takes a picture of the app in a headless Edge or Chrome. Run from the root of the project, see SKILL.md.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createServer } from "vite";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    hash: { type: "string", default: "" }, // log=<path>&t=<seconds>, or flames=<path>
    click: { type: "string", multiple: true, default: [] }, // CSS selectors, one after the other
    key: { type: "string", multiple: true, default: [] }, // such as h or v
    eval: { type: "string", multiple: true, default: [] }, // scripts for the page, after the clicks and keys
    wait: { type: "string", default: "8" }, // seconds after loading
    size: { type: "string", default: "1600,900" },
    names: { type: "boolean", default: false }, // show the names of other players
  },
});
const out = resolve(positionals[0] ?? "shot.png");
const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

const exe = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].find((path) => path && existsSync(path));
if (!exe) throw new Error("No Edge or Chrome found, set BROWSER to one");

const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const url = `${server.resolvedUrls.local[0]}${values.hash ? `#${values.hash}` : ""}`;
const profile = await mkdtemp(join(tmpdir(), "shot-"));
const browser = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", `--window-size=${values.size}`, "about:blank"], { stdio: "ignore" });

try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(0.2);
    port = (await readFile(join(profile, "DevToolsActivePort"), "utf8").catch(() => "")).split("\n")[0];
  }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((target) => target.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done, fail) => ((socket.onopen = done), (socket.onerror = fail)));
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
  };
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++id, ({ result, error }) => (error ? fail(new Error(error.message)) : done(result)));
      socket.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;

  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("gw2-combat-replayer", ${JSON.stringify(JSON.stringify({ hidesNames: !values.names }))})` });
  await send("Page.navigate", { url });
  await sleep(2);
  for (let i = 0; i < 120 && (await run('!!document.querySelector(".loading:not([hidden])")')); i++) await sleep(0.5);
  await sleep(Number(values.wait));
  for (const selector of values.click) {
    if (!(await run(`!!document.querySelector(${JSON.stringify(selector)})?.click() || !!document.querySelector(${JSON.stringify(selector)})`))) throw new Error(`Nothing matches ${selector}`);
    await sleep(2);
  }
  for (const key of values.key) {
    const code = key === " " ? "Space" : /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key;
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, code });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code });
    await sleep(1);
  }
  for (const script of values.eval) {
    await run(script);
    await sleep(3);
  }
  await writeFile(out, Buffer.from((await send("Page.captureScreenshot")).data, "base64"));
  console.log(out);
  const failed = await run('document.querySelector(".status.error")?.textContent');
  if (failed) console.log(`The page says: ${failed}`);
  await send("Browser.close").catch(() => undefined);
} finally {
  browser.kill();
  await server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 10 }).catch(() => undefined);
}
