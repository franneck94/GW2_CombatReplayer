/* Starts the page and opens one log right away: npm run open -- "C:\\path\\to\\log.zevtc", or a link from Wingman or dps.report */
import { existsSync } from "node:fs";
import { createServer } from "vite";
import { openArgument } from "../server/local-logs.ts";

const asked = openArgument(process.argv.slice(2), process.env.INIT_CWD);
if (!asked || (asked.file && !existsSync(asked.file))) {
  console.error('Give the path of a .zevtc or .evtc file, or a link from Wingman or dps.report: npm run open -- "C:\\path\\to\\log.zevtc"');
  process.exit(1);
}
if (asked.file) process.env.REPLAY_LOG = asked.file;
const server = await createServer({ server: { open: `/${asked.hash}` } });
await server.listen();
server.printUrls();
server.openBrowser();
