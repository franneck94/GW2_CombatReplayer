import { Vector3 } from "three";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CameraRig } from "../src/scene/camera-rig.ts";

type Update = Parameters<CameraRig["update"]>;

const place = (x: number, z: number) => ({ position: new Vector3(x, 0, z), facing: 0 }) as Update[1];
const stage = { center: new Vector3(), radius: 30, bottomAt: () => 0 } as unknown as Update[3];
let element: EventTarget;
let rig: CameraRig;

beforeAll(() => void vi.stubGlobal("window", new EventTarget()));
afterAll(() => void vi.unstubAllGlobals());

beforeEach(() => {
  element = Object.assign(new EventTarget(), { setPointerCapture: () => undefined });
  rig = new CameraRig(element as HTMLElement);
  wait();
});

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
