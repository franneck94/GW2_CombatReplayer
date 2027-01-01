import { brotliCompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildReportReplay } from "../src/report/build.ts";
import type { Report } from "../src/report/format.ts";
import { idleActorsOf } from "../src/scene/actors/presence.ts";

const DEIMOS = 17154;
const HANDS = 17221;

const circle = (metadataSignature: number, connectedTo: object, more: object = {}) => ({ metadataSignature, connectedTo, start: 1000, end: 2000, fill: true, growingEnd: 0, ...more });

const page = {
  inchToPixel: 0.226,
  sizes: [574, 750],
  pollingRate: 300,
  colorMap: { 0: "rgba(0, 0, 0, 0.2)", 1: "rgba(255, 0, 0, 0.2)" },
  actors: [{ id: 9, type: 9, img: "https://i.imgur.com/8JRPEoo.png", start: 600, end: 5000, positions: Array(30).fill(100), angles: Array(15).fill(-90) }],
  decorationMetadata: [{ signature: 0, type: 2, color: 0, radius: 200 }, { signature: 1, type: 2, color: 1, radius: 200 }, { signature: 2, type: 2, color: 1, radius: 90 }],
  decorationRenderings: [circle(0, { position: [200, 300] }), circle(1, { position: [200, 300] }, { fill: false }), circle(2, { masterID: 9 }), circle(9, { position: [0, 0] })],
};

const report: Report = {
  triggerID: DEIMOS,
  success: true,
  durationMS: 10_000,
  combatReplayMetaData: { inchToPixel: 0.226, pollingRate: 300, sizes: [574, 750] },
  players: [{ name: "Tester", account: "Tester.1234", group: 1, profession: "Guardian", combatReplayData: { start: 0, end: 10_000, positions: [[0, 0]] } }],
  targets: [],
  phases: [],
  page: brotliCompressSync(JSON.stringify(page)).toString("base64"),
};

describe("the page of a report", () => {
  it("adds the black oil and the hands of Deimos", () => {
    const replay = buildReportReplay(report);
    const hand = replay.actors.find((actor) => actor.speciesId === HANDS)!;
    expect(hand).toMatchObject({ name: "Grasping Hands", side: "enemy" });
    /* it never does anything, but must not be taken for an invisible helper */
    expect(idleActorsOf(replay).has(hand.id)).toBe(false);
    expect(replay.shapes.map(({ style, color, size, anchor }) => [style, color, size[0], anchor])).toEqual([
      ["oil", "#000000", 200, -1],
      ["hands", "#c00c24", 90, hand.id],
    ]);
  });

  it("does not double what the replay draws already, but keeps what is elsewhere", async () => {
    const { areasBeside } = await import("../src/replay/build/shapes.ts");
    const shape = (x: number) => ({ kind: "circle" as const, size: [200], start: 0, end: 1000, color: "#ff0000", opacity: 1, isOutline: false, isGrowing: false, point: [x, 0, 0] as [number, number, number], rotation: 0, isPlayerSkill: false, anchor: undefined });
    const drawn = { ...shape(0), anchor: -1 };
    expect(areasBeside([shape(10), shape(500)], [drawn], [], () => -1).map(({ point }) => point[0])).toEqual([500]);
  });

  it("is not needed, and a broken one is left out", () => {
    expect(buildReportReplay({ ...report, page: "not packed" }).shapes).toEqual([]);
    expect(buildReportReplay({ ...report, page: undefined }).actors).toHaveLength(1);
  });
});
