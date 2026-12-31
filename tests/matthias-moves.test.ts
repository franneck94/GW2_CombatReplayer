import { describe, expect, it } from "vitest";
import { keyedAt } from "../src/scene/actors/humanoid.ts";
import type { Key } from "../src/scene/actors/look.ts";

const KEYS: Key[] = [[1, { hands: [[1, 0, 0], [1, 0, 0]], lean: 0.4 }], [2, {}]];

describe("keyedAt", () => {
  it("goes from standing as usual into the pose and back", () => {
    expect(keyedAt(KEYS, 0)).toMatchObject({ weight: 0, lean: 0 });
    expect(keyedAt(KEYS, 1)).toMatchObject({ weight: 1, lean: 0.4 });
    expect(keyedAt(KEYS, 1.5)).toMatchObject({ weight: 0.5, lean: 0.2 });
    expect(keyedAt(KEYS, 3)).toMatchObject({ weight: 0, lean: 0 });
  });
});
