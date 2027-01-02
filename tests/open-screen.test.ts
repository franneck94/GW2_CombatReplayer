import { describe, expect, it } from "vitest";
import { describeLog } from "../src/app/open-screen.ts";

describe("logs in the boss list", () => {
  it("uses the encounter category for Old Lion's Court", () => {
    const log = describeLog({ path: "Old Lion's Court (25413)/20261225-002826.zevtc", size: 1, modified: 0 });
    expect(log.category).toBe("Old Lion's Court");
  });
});
