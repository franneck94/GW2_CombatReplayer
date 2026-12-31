import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { answerLogRequest, FolderSetting, logArgument, openArgument, openedHash } from "../server/local-logs.ts";

describe("a log from the command line", () => {
  it("is found among the arguments", () => {
    const file = join(tmpdir(), "20261231-000000.zevtc");
    expect(logArgument(["--flag", ".", file])).toBe(file);
    expect(logArgument(["--flag", "."])).toBeUndefined();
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
    setting.opened = file;
    const ask = (name: string) => answerLogRequest("GET", name, async () => undefined, setting);
    const path = new URLSearchParams(openedHash(file).slice(1)).get("log")!;
    expect(await ask(path)).toEqual({ file, size: 3 });
    expect(await ask("opened/two.zevtc")).not.toHaveProperty("file");
  });
});
