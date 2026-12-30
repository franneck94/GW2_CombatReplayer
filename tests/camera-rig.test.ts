import { Vector3 } from "three";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CameraRig } from "../src/scene/camera-rig.ts";

type Update = Parameters<CameraRig["update"]>;

const place = (x: number, z: number) => ({ position: new Vector3(x, 0, z), facing: 0 }) as Update[1];
const stage = { center: new Vector3(), radius: 30, bottomAt: () => 0 } as unknown as Update[3];
let element: EventTarget;
let rig: CameraRig;

beforeAll(() => {
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("HTMLInputElement", class {});
  vi.stubGlobal("HTMLSelectElement", class {});
});
afterAll(() => void vi.unstubAllGlobals());

beforeEach(() => {
  element = Object.assign(new EventTarget(), { setPointerCapture: () => undefined });
  rig = new CameraRig(element as HTMLElement);
  wait();
});

afterEach(() => rig.dispose());

/** Five seconds next to a target that does not move */
function wait(): void {
  for (let frame = 0; frame < 300; frame++) rig.update(1 / 60, place(0, 0), place(0, 10), stage);
}

function drag(x: number, y: number): void {
  const send = (type: string, clientX: number, clientY: number) => element.dispatchEvent(Object.assign(new Event(type), { clientX, clientY, button: 0, shiftKey: false, pointerId: 1 }));
  send("pointerdown", 0, 0);
  send("pointermove", x, y);
  send("pointerup", x, y);
}

describe("the camera behind the player", () => {
  it("has nothing to go back to at first", () => {
    expect(rig.isBehind).toBe(true);
  });

  it.each([["turned", 300, 0], ["tilted", 0, 150]])("comes back after it was %s", (_name, x, y) => {
    const before = rig.camera.position.clone();
    drag(x, y);
    wait();
    expect(rig.isBehind).toBe(false);
    expect(rig.camera.position.distanceTo(before)).toBeGreaterThan(1);
    rig.lookFromBehind();
    expect(rig.isBehind).toBe(true);
    wait();
    expect(rig.isBehind).toBe(true);
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(0.05);
  });

  it("stops coming back when it is moved again", () => {
    drag(0, 150);
    rig.lookFromBehind();
    drag(0, 50);
    const { y } = rig.camera.position;
    wait();
    expect(rig.isBehind).toBe(false);
    expect(rig.camera.position.y).toBeGreaterThan(y);
  });
});

describe("the camera in the arena", () => {
  const key = (type: "keydown" | "keyup", code: string) => {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, altKey: false, metaKey: false });
    window.dispatchEvent(event);
    return event;
  };
  const show = (on = stage) => rig.update(1 / 60, place(0, 0), place(0, 10), on);
  const look = () => rig.camera.getWorldDirection(new Vector3());

  /** How the camera moves while these keys are pressed */
  function fly(frames: number, ...codes: string[]): Vector3 {
    const before = rig.camera.position.clone();
    for (const code of codes) key("keydown", code);
    for (let frame = 0; frame < frames; frame++) show();
    for (const code of codes) key("keyup", code);
    return rig.camera.position.clone().sub(before);
  }

  beforeEach(() => {
    /* without another view before it, it starts above the whole arena */
    rig.dispose();
    rig = new CameraRig(element as HTMLElement);
    rig.setMode("free");
    show();
  });

  it.each(["follow", "top"] as const)("stays where it is after the view %s", (mode) => {
    rig.setMode(mode);
    wait();
    drag(120, 60);
    wait();
    const [before, direction, up] = [rig.camera.position.clone(), look(), rig.camera.up.clone()];
    const right = direction.clone().cross(up).normalize();
    rig.setMode("free");
    show();
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(0.001);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
    expect(look().cross(rig.camera.up).normalize().distanceTo(right)).toBeLessThan(0.001);
    wait();
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(0.001);
  });

  it("stays where it is when it is chosen again", () => {
    fly(30, "KeyW", "KeyD");
    const [before, direction] = [rig.camera.position.clone(), look()];
    rig.setMode("free");
    show();
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(0.001);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("flies where it looks with W, and back with S", () => {
    const direction = look();
    expect(direction.y).toBeLessThan(-0.3);
    const there = fly(20, "KeyW");
    expect(there.length()).toBeGreaterThan(3);
    expect(there.normalize().distanceTo(direction)).toBeLessThan(0.001);
    expect(fly(20, "KeyS").normalize().distanceTo(direction.clone().negate())).toBeLessThan(0.001);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("flies to the sides without getting higher or lower", () => {
    const right = look().cross(new Vector3(0, 1, 0)).normalize();
    expect(fly(20, "KeyD").normalize().distanceTo(right)).toBeLessThan(0.001);
    expect(fly(20, "KeyA").normalize().distanceTo(right.negate())).toBeLessThan(0.001);
  });

  it.each([["Space", 1], ["ShiftLeft", -1], ["ShiftRight", -1]])("goes straight up or down with %s", (code, y) => {
    expect(fly(20, code).normalize().distanceTo(new Vector3(0, y, 0))).toBeLessThan(0.001);
  });

  it("stays above the ground, and still looks in the same direction", () => {
    const direction = look();
    fly(600, "ShiftLeft", "KeyW");
    expect(rig.camera.position.y).toBeCloseTo(0.35);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("does not move by itself after flying", () => {
    fly(30, "KeyW", "KeyD");
    expect(fly(10).length()).toBeLessThan(0.001);
  });

  it.each([["right away", 0], ["after flying", 30], ["on the ground", 600]])("turns on the spot %s", (_name, frames) => {
    if (frames > 0) fly(frames, "KeyW");
    const [before, direction] = [rig.camera.position.clone(), look()];
    drag(200, 0);
    drag(0, -300);
    show();
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(0.001);
    expect(look().distanceTo(direction)).toBeGreaterThan(0.5);
    /* also up into the sky */
    expect(look().y).toBeGreaterThan(0.5);
  });

  it("flies with the mouse wheel, also when it looks up", () => {
    drag(0, -300);
    show();
    const [before, direction] = [rig.camera.position.clone(), look()];
    element.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: -100 }));
    show();
    const step = rig.camera.position.clone().sub(before);
    expect(step.length()).toBeGreaterThan(0.5);
    expect(step.normalize().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("keeps the keys for itself, but only there", () => {
    expect(key("keydown", "Space").defaultPrevented).toBe(true);
    expect(key("keydown", "KeyP").defaultPrevented).toBe(false);
    key("keyup", "Space");
    rig.setMode("top");
    expect(key("keydown", "Space").defaultPrevented).toBe(false);
    key("keyup", "Space");
  });

  it("goes to a place at the same height, and looks at it in the same direction", () => {
    fly(20, "ShiftLeft");
    const [{ y }, direction] = [rig.camera.position.clone(), look()];
    rig.goTo(12, -7, rig.viewpoint);
    show();
    expect(rig.focus.distanceTo(new Vector3(12, 0, -7))).toBeLessThan(0.001);
    expect(rig.camera.position.y).toBeCloseTo(y);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("has the place ahead when it looks into the sky", () => {
    drag(0, -300);
    show();
    const [{ y }, direction] = [rig.camera.position.clone(), look()];
    rig.goTo(12, -7, rig.viewpoint);
    show();
    const way = new Vector3(12, y, -7).sub(rig.camera.position);
    expect(way.y).toBeCloseTo(0);
    expect(way.normalize().distanceTo(direction.setY(0).normalize())).toBeLessThan(0.001);
  });

  it("also keeps the height from behind a player", () => {
    rig.setMode("follow");
    wait();
    const [{ y }, direction, { viewpoint }] = [rig.camera.position.clone(), look(), rig];
    rig.setMode("free");
    rig.goTo(12, -7, viewpoint);
    show();
    expect(rig.camera.position.y).toBeCloseTo(y);
    expect(look().distanceTo(direction)).toBeLessThan(0.001);
  });

  it("also goes there when another part of the arena is shown from then on", () => {
    const { y } = rig.camera.position;
    rig.goTo(100, 5, rig.viewpoint);
    show({ ...stage, center: new Vector3(90, 50, 0), bottomAt: () => 50 } as typeof stage);
    expect(rig.focus.distanceTo(new Vector3(100, 50, 5))).toBeLessThan(0.001);
    expect(rig.camera.position.y).toBeCloseTo(y + 50);
  });

  it("goes to a place on the map at the same height", () => {
    rig.setMode("top");
    show();
    const { y } = rig.camera.position;
    rig.goTo(12, -7, rig.viewpoint);
    show();
    expect(rig.focus.distanceTo(new Vector3(12, 0, -7))).toBeLessThan(0.001);
    expect(rig.camera.position.y).toBeCloseTo(y);
  });
});
