import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGuild } from "../src/app/statistics-view.ts";

afterEach(() => void vi.unstubAllGlobals());

describe("the name of a guild", () => {
  it("is asked again after a refusal, and not for one that is gone", async () => {
    const answer = vi.fn().mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(Response.json({ name: "Guild", tag: "G", id: "x" }));
    vi.stubGlobal("fetch", answer);
    expect(await fetchGuild("x", 0)).toEqual({ name: "Guild", tag: "G" });
    answer.mockResolvedValue(new Response("", { status: 404 }));
    expect(await fetchGuild("x", 0)).toBeUndefined();
    expect(answer).toHaveBeenCalledTimes(3);
  });
});
