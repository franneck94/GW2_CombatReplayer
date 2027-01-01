import { describe, expect, it } from "vitest";
import { mama } from "../src/encounters/nightmare.ts";
import type { Actor, Replay } from "../src/replay/model.ts";

const track = { times: Int32Array.of(0), values: Float32Array.of(0) };
const path = { times: Int32Array.of(0), points: Float32Array.of(100, 200, 0), jumps: Uint8Array.of(0) };
const npc = (id: number, speciesId: number, extra: Partial<Actor>) => ({ id, kind: "npc", speciesId, path, facing: track, casts: [], buffs: [], start: 0, end: 60_000, ...extra }) as unknown as Actor;
const cast = (skill: number, start: number) => ({ skill, start, end: start + 100 }) as Actor["casts"][number];

describe("MAMA", () => {
  const stun = { buff: 872, times: Int32Array.of(11_000, 15_000), stacks: Uint16Array.of(1, 0), ends: Int32Array.of(15_000, 15_000) };
  const replay = {
    actors: [npc(0, 17021, { casts: [cast(37408, 0), cast(37577, 10_000)], buffs: [stun] }), npc(1, 16906, { start: 20_000 })],
    shapes: [],
    missiles: [{ skill: 37180, start: 100, end: 900, to: [0, 0, 0] }],
    phases: [{ name: "Phase 1", start: 0, end: 19_000 }, { name: "Split 1", start: 19_000, end: 40_000 }],
  } as unknown as Replay;
  mama.adjust!({ replay } as never);

  it("warns of the Blastwave and colors the grenades", () => {
    expect(replay.shapes.filter((shape) => shape.size[0] === 530).map(({ end }) => end)).toEqual([2750, 2750]);
    expect(replay.missiles[0].look?.style).toBe("ball");
  });

  it("has no shockwaves for a leap that a stun stops", () => {
    expect(replay.shapes.find((shape) => shape.size[0] === 350)?.end).toBe(11_000);
    expect(replay.shapes.some((shape) => shape.style === "shockwave")).toBe(false);
  });

  it("names a split phase after its knight", () => {
    expect(replay.phases.map(({ name }) => name)).toEqual(["Phase 1", "Green Knight"]);
  });
});
