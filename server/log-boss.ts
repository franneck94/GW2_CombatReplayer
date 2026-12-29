/*
 * Finds out which boss a log is about, for logs that are not in a folder like "Deimos (17154)".
 * That is at the start of a log, so only a small part of the file is read and unpacked.
 */
import { open } from "node:fs/promises";
import { promisify } from "node:util";
import { constants, inflateRaw } from "node:zlib";

export interface LogBoss {
  id: number;
  /** In the language of the game. Missing if the game did not tell arcdps the name */
  name?: string;
}

/** Enough for the agents of a squad and all enemies, which are a tenth of it */
const HEAD_SIZE = 64 * 1024;
const ZIP_HEADER_SIZE = 30;
const DEFLATED = 8;
const HEADER_SIZE = 16;
const AGENT_SIZE = 96;
const NO_ELITE = 0xffffffff;
/** arcdps writes such a name if it does not know the real one */
const PLACEHOLDER = /^(?:ch|gd)\d+-\d+$/;

const inflate = promisify<Buffer, object, Buffer>(inflateRaw);

async function readHead(file: string): Promise<Buffer> {
  const handle = await open(file);
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(HEAD_SIZE), 0, HEAD_SIZE, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

/** A .zevtc is a ZIP archive with a single file. */
async function unpack(head: Buffer): Promise<Buffer> {
  if (head.toString("latin1", 0, 2) !== "PK") return head;
  const content = head.subarray(ZIP_HEADER_SIZE + head.readUInt16LE(26) + head.readUInt16LE(28));
  /* with this flush the missing rest is not an error */
  return head.readUInt16LE(8) === DEFLATED ? inflate(content, { finishFlush: constants.Z_SYNC_FLUSH }) : content;
}

/** Undefined if the file is not a log */
export async function readLogBoss(file: string): Promise<LogBoss | undefined> {
  const log = await unpack(await readHead(file));
  if (log.length < HEADER_SIZE + 4 || log.toString("latin1", 0, 4) !== "EVTC") return undefined;
  const id = log.readUInt16LE(13);
  const start = HEADER_SIZE + 4;
  const end = Math.min(log.length, start + log.readUInt32LE(HEADER_SIZE) * AGENT_SIZE);
  for (let offset = start; offset + AGENT_SIZE <= end; offset += AGENT_SIZE) {
    const isPlayer = log.readUInt32LE(offset + 12) !== NO_ELITE;
    if (isPlayer || log.readUInt16LE(offset + 8) !== id) continue;
    const name = log.toString("utf8", offset + 28, offset + 92).split("\0")[0].trim();
    if (name && !PLACEHOLDER.test(name)) return { id, name };
  }
  return { id };
}
