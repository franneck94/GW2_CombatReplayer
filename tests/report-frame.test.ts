import { expect, it } from "vitest";
import { withoutFrameBan } from "../desktop/frames.ts";

it("only takes away what forbids a frame", () => {
  const headers = { "x-frame-options": ["SAMEORIGIN"], "Content-Security-Policy": ["default-src 'self'; frame-ancestors 'none'; img-src *"], "Content-Type": ["text/html"] };
  expect(withoutFrameBan(headers)).toEqual({ "Content-Security-Policy": ["default-src 'self';  img-src *"], "Content-Type": ["text/html"] });
});
