import { describe, expect, it } from "vitest";
// @ts-expect-error the scripts are plain JavaScript
import { blockAfter, findCalls, splitArguments, stripComments } from "../scripts/lib/csharp.mjs";

describe("reading C#", () => {
  it("removes comments, but not links in texts", () => {
    expect(stripComments('var a = "https://x.y"; // note\n/* more */b')).toBe('var a = "https://x.y"; \nb');
  });

  it("splits arguments only at the outer commas", () => {
    expect(splitArguments('1, f(2, 3), "a,b", [4, 5]')).toEqual(["1", "f(2, 3)", '"a,b"', "[4, 5]"]);
  });

  it("finds calls with everything that is chained to them", () => {
    const [call] = [...findCalls("x = new Finder(Skill, 5)\n  .WithTarget()\n  .UsingICD(200);", /new Finder/)];
    expect(call).toMatchObject({ name: "new Finder", args: ["Skill", "5"], chain: [{ name: "WithTarget", args: [] }, { name: "UsingICD", args: ["200"] }] });
  });

  it("finds the block after a condition", () => {
    expect(blockAfter("if (a) { b { c } } d", 0).trim()).toBe("b { c }");
  });
});
