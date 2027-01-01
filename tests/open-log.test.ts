import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { answerLogRequest, compareError, FolderSetting, logArguments, openArgument, openedHash } from "../server/local-logs.ts";

describe("a log from the command line", () => {
  it("is found among the arguments", () => {
    const file = join(tmpdir(), "20261231-000000.zevtc");
    expect(logArguments(["--flag", ".", file])).toEqual([file]);
    expect(logArguments(["--flag", "."])).toEqual([]);
  });

  it("compares two logs of one boss only", async () => {
    const folder = await mkdtemp(join(tmpdir(), "compare-"));
    const write = async (name: string, boss: number) => {
      const log = Buffer.alloc(20);
      log.write("EVTC");
      log.writeUInt16LE(boss, 13);
      const file = join(folder, name);
      await writeFile(file, log);
      return file;
    };
    const first = await write("a.evtc", 17154);
    const second = await write("b.evtc", 17154);
    const other = await write("c.evtc", 15438);
    expect(openArgument([first, second])?.hash).toBe("#compare=opened%2F0%2Fa.evtc&with=opened%2F1%2Fb.evtc");
    expect(await compareError([first, second])).toBeUndefined();
    expect(await compareError([first, other])).toContain("same boss");
    expect(await compareError([first, join(folder, "missing.evtc")])).toContain("cannot be read");
  });

  it("can be a link to a report", () => {
    const link = "https://dps.report/AbCd-20261231-000000_dei";
    expect(openArgument([".", link])).toEqual({ hash: `#report=${encodeURIComponent(link)}` });
    expect(openArgument([".", "https://example.com/log"])).toBeUndefined();
  });

  it("is sent to the page although it is outside of the folder, and no other file", async () => {
    const folder = await mkdtemp(join(tmpdir(), "opened-"));
    const file = join(folder, "one.zevtc");
    await writeFile(file, "log");
    const setting = new FolderSetting(join(folder, "settings.json"), join(folder, "logs"));
    setting.opened = [file];
    const ask = (name: string) => answerLogRequest("GET", name, async () => undefined, setting);
    const path = new URLSearchParams(openedHash([file]).slice(1)).get("boss")!;
    expect(await ask(path)).toEqual({ file, size: 3 });
    expect(await ask("")).toMatchObject({ data: { opened: { path, size: 3 } } });
    expect(await ask("opened/0/two.zevtc")).not.toHaveProperty("file");
  });
});
