/* Starts the page and opens one log right away: npm run open -- "C:\\path\\to\\log.zevtc", or a link from Wingman or dps.report. Two logs of one boss are compared. */
import { existsSync } from "node:fs";
import { createServer } from "vite";
import { compareError, openArgument } from "../server/local-logs.ts";

const asked = openArgument(process.argv.slice(2), process.env.INIT_CWD);
if (!asked || asked.files?.some((file) => !existsSync(file))) {
  console.error('Give the path of a .zevtc or .evtc file, or a link from Wingman or dps.report: npm run open -- "C:\\path\\to\\log.zevtc"');
  process.exit(1);
}
const error = await compareError(asked.files ?? []);
if (error) {
  console.error(error);
  process.exit(1);
}
const [first, second] = asked.files ?? [];
if (first) process.env.REPLAY_LOG = first;
if (second) process.env.REPLAY_LOG_2 = second;
const server = await createServer({ server: { open: `/${asked.hash}` } });
await server.listen();
server.printUrls();
server.openBrowser();
