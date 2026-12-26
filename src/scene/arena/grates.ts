/* The iron plates of the Mursaat Overseer: rows of holes in a frame, with engraved leaves around it. The floor and the light from below share this drawing. */

type Context = OffscreenCanvasRenderingContext2D;

const HOLES = 9;
/* all others are parts of the length of a plate */
const STEP = 0.083;
const HOLE = 0.0165;
const FRAME = 0.118;
const EDGE = 0.012;

export interface Hole {
  x: number;
  y: number;
  radius: number;
}

export function holesOf(size: number): Hole[] {
  const place = (index: number) => size * (0.5 + (index - (HOLES - 1) / 2) * STEP);
  return Array.from({ length: HOLES * HOLES }, (_, index) => ({ x: place(index % HOLES), y: place(Math.floor(index / HOLES)), radius: size * HOLE }));
}

/** The lines between the plates and around the holes */
export function traceFrame(context: Context, size: number): void {
  context.beginPath();
  for (const inset of [EDGE, FRAME]) context.rect(inset * size, inset * size, (1 - inset * 2) * size, (1 - inset * 2) * size);
}

/** Rolled up from its end, to the left or to the right */
function curl(context: Context, x: number, y: number, radius: number, start: number, turn: number): void {
  for (let step = 0; step <= 22; step++) {
    const angle = start + turn * (step / 22) * Math.PI * 2.7;
    const own = radius * (1 - (step / 22) * 0.82);
    if (step === 0) context.moveTo(x + Math.cos(angle) * own, y + Math.sin(angle) * own);
    else context.lineTo(x + Math.cos(angle) * own, y + Math.sin(angle) * own);
  }
}

/** Twigs with rolled up ends between the two frames, the same on all four sides and both halves of them */
export function traceLeaves(context: Context, size: number): void {
  const before = context.getTransform();
  context.beginPath();
  for (let side = 0; side < 4; side++) {
    for (const half of [1, -1]) {
      context.setTransform(before);
      context.translate(size / 2, size / 2);
      context.rotate((side * Math.PI) / 2);
      context.scale(half * size, size);
      const middle = (EDGE + FRAME) / 2 - 0.5;
      const waveAt = (x: number) => middle + Math.sin(x * 39) * 0.021;
      for (let step = 0; step <= 40; step++) {
        const x = (step / 40) * 0.33;
        if (step === 0) context.moveTo(x, waveAt(x));
        else context.lineTo(x, waveAt(x));
      }
      for (let twig = 0; twig < 4; twig++) {
        const [x, up] = [0.04 + twig * 0.0805, twig % 2 === 0 ? 1 : -1];
        curl(context, x + 0.012, middle - up * 0.012, 0.028, up * 2.2, up);
      }
      /* two large ones around the corner */
      context.moveTo(0.33, waveAt(0.33));
      context.bezierCurveTo(0.37, middle + 0.05, 0.42, middle + 0.045, 0.45, middle + 0.005);
      context.bezierCurveTo(0.465, middle - 0.02, 0.44, middle - 0.045, 0.415, middle - 0.03);
      curl(context, 0.415, middle, 0.03, -Math.PI / 2, -1);
      context.moveTo(0.488, -0.488);
      context.bezierCurveTo(0.44, -0.43, 0.41, -0.36, 0.352, -0.366);
    }
  }
  context.setTransform(before);
}

/** What shines through a plate, on black */
export function paintGrateLight(size: number): OffscreenCanvas {
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#060300";
  context.fillRect(0, 0, size, size);
  context.globalCompositeOperation = "lighter";
  context.lineJoin = "round";
  for (const [trace, strength] of [[traceFrame, 1], [traceLeaves, 0.62]] as const) {
    for (const [width, color] of [[0.02, "255, 60, 0, 0.12"], [0.011, "255, 80, 6, 0.3"], [0.0045, "255, 140, 40, 0.85"]] as const) {
      context.strokeStyle = `rgba(${color})`;
      context.globalAlpha = strength;
      context.lineWidth = width * size * strength;
      trace(context, size);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  for (const { x, y, radius } of holesOf(size)) {
    const light = context.createRadialGradient(x, y, 0, x, y, radius * 1.5);
    for (const [part, color] of [[0, "#ffe838"], [0.42, "#ffc814"], [0.6, "#f07a06"], [0.74, "rgba(190, 46, 0, 0.55)"], [1, "rgba(110, 20, 0, 0)"]] as const) light.addColorStop(part, color);
    context.fillStyle = light;
    context.fillRect(x - radius * 1.5, y - radius * 1.5, radius * 3, radius * 3);
  }
  return canvas;
}
