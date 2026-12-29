import { beforeEach, describe, expect, it } from "vitest";
import { MapView } from "../src/hud/map-view.ts";

let view: MapView;

beforeEach(() => void (view = new MapView([0, 0, 1000, 500], 220, 10)));

describe("the part of the arena on the minimap", () => {
  it("is everything at first, wherever the player is", () => {
    view.follow(900, 400);
    expect(view.toMap(0, 250)).toEqual([10, 110]);
    expect(view.toMap(1000, 250)).toEqual([210, 110]);
    /* north is up */
    expect(view.toMap(500, 500)).toEqual([110, 60]);
  });

  it("is around the player when it is zoomed in", () => {
    view.zoomBy(4);
    view.follow(400, 300);
    expect(view.toMap(400, 300)).toEqual([110, 110]);
    expect(view.toMap(500, 300)).toEqual([190, 110]);
  });

  it("stays inside of the arena", () => {
    view.zoomBy(4);
    view.follow(1000, 250);
    expect(view.toMap(1000, 250)).toEqual([210, 110]);
  });

  it("cannot be zoomed out further than the arena, or in without an end", () => {
    view.zoomBy(0.1);
    expect(view.zoom).toBe(1);
    view.zoomBy(1000);
    expect(view.zoom).toBe(8);
    expect(view.canZoomIn).toBe(false);
  });

  it("can be dragged, and still moves with the player", () => {
    view.zoomBy(4);
    view.follow(400, 250);
    view.drag(-80, 0);
    expect(view.toMap(500, 250)).toEqual([110, 110]);
    view.follow(450, 250);
    expect(view.toMap(550, 250)).toEqual([110, 110]);
    view.lookAtPlayer();
    view.follow(450, 250);
    expect(view.toMap(450, 250)).toEqual([110, 110]);
  });

  it("can be dragged right away when the player is at the edge", () => {
    view.zoomBy(4);
    view.follow(1000, 250);
    view.drag(80, 0);
    view.follow(1000, 250);
    expect(view.toMap(775, 250)[0]).toBeCloseTo(110);
  });

  it("tells which place of the game somebody clicked", () => {
    view.zoomBy(4);
    view.follow(400, 300);
    expect(view.toGame(110, 110)).toEqual([400, 300]);
    const [x, y] = view.toGame(...view.toMap(450, 260));
    expect(x).toBeCloseTo(450);
    expect(y).toBeCloseTo(260);
  });

  it("tells which area of the game is visible", () => {
    expect(view.area.length).toBeCloseTo(1100);
    view.zoomBy(4);
    view.follow(400, 300);
    expect(view.area).toMatchObject({ x: 400, y: 300 });
    expect(view.area.length).toBeCloseTo(275);
  });

  it("shows everything again after zooming out, also without a player", () => {
    view.zoomBy(4);
    view.drag(-200, 0);
    view.zoomBy(0.01);
    expect(view.toMap(500, 250)).toEqual([110, 110]);
  });

  it("does not remember how far somebody dragged beyond the edge", () => {
    view.zoomBy(2);
    view.follow(500, 250);
    view.drag(-10_000, 0);
    view.drag(40, 0);
    expect(view.toMap(650, 250)[0]).toBeCloseTo(110);
  });
});
