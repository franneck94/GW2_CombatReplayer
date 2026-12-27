/* A window of the interface that can be dragged by its head to where the user wants it */

export type WindowPlace = [x: number, y: number];

/** In pixels, so much of it stays in view that it can be dragged back */
const REACHABLE = 60;
const CLICK_DISTANCE = 4;

/** Keeps the upper left corner where its head can still be reached */
export function keptInside([x, y]: WindowPlace, width: number, viewWidth: number, viewHeight: number): WindowPlace {
  return [Math.round(Math.max(REACHABLE - width, Math.min(x, viewWidth - REACHABLE))), Math.round(Math.max(0, Math.min(y, viewHeight - REACHABLE)))];
}

export interface Dragging {
  /** Where the window is in the layout without a place */
  home: HTMLElement;
  /** Where it is put when it has a place, then it is positioned in it */
  floating: HTMLElement;
  place: WindowPlace | null;
  /** Called when it was dragged somewhere, or back with null */
  onPlace(place: WindowPlace | null): void;
  signal: AbortSignal;
}

/**
 * A double click on the head puts it back. Buttons in the head stay buttons.
 * Returns what puts it at its place again, which is needed after the size of the interface changed.
 */
export function makeDraggable(window_: HTMLElement, head: HTMLElement, { home, floating, place, onPlace, signal }: Dragging): () => void {
  let current = place;
  let grabbed: { x: number; y: number; left: number; top: number; isMoving: boolean } | undefined;

  const apply = (): void => {
    const parent = current ? floating : home;
    if (window_.parentElement !== parent) parent.append(window_);
    window_.classList.toggle("floating", current !== null);
    if (!current) {
      window_.style.removeProperty("left");
      window_.style.removeProperty("top");
      window_.style.removeProperty("--room");
      return;
    }
    /* the size of the interface zooms the window, also its place */
    const zoom = Number(getComputedStyle(window_).zoom) || 1;
    /* a hidden window has no width */
    const [x, y] = keptInside(current, window_.getBoundingClientRect().width || REACHABLE, innerWidth, innerHeight);
    window_.style.left = `${x / zoom}px`;
    window_.style.top = `${y / zoom}px`;
    window_.style.setProperty("--room", `${(innerHeight - y) / zoom}px`);
  };

  head.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    const box = window_.getBoundingClientRect();
    grabbed = { x: event.clientX, y: event.clientY, left: box.left, top: box.top, isMoving: false };
    head.setPointerCapture(event.pointerId);
  }, { signal });
  head.addEventListener("pointermove", (event) => {
    if (!grabbed) return;
    const [dx, dy] = [event.clientX - grabbed.x, event.clientY - grabbed.y];
    /* a click, or one of two, does not move it */
    grabbed.isMoving ||= Math.hypot(dx, dy) >= CLICK_DISTANCE;
    if (!grabbed.isMoving) return;
    current = [grabbed.left + dx, grabbed.top + dy];
    apply();
  }, { signal });
  const drop = (): void => {
    if (grabbed?.isMoving && current) {
      current = keptInside(current, window_.getBoundingClientRect().width, innerWidth, innerHeight);
      onPlace(current);
    }
    grabbed = undefined;
  };
  head.addEventListener("pointerup", drop, { signal });
  head.addEventListener("pointercancel", drop, { signal });
  head.addEventListener("dblclick", (event) => {
    if ((event.target as Element).closest("button")) return;
    current = null;
    apply();
    onPlace(null);
  }, { signal });
  /* also called once the screen is on the page, before that nothing can be measured */
  const observer = new ResizeObserver(apply);
  observer.observe(floating);
  signal.addEventListener("abort", () => observer.disconnect());
  apply();
  return apply;
}
