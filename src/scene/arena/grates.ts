/* The iron plates of the Mursaat Overseer: nine fields with rows of holes, and a triangle of engraved leaves on each side. The floor and the light from below share this drawing. */

type Context = OffscreenCanvasRenderingContext2D;

/** In a row, and holes in a row of each of them */
const FIELDS = 3;
const HOLES = 4;
/* all others are parts of the length of a plate */
const STEP = 0.0705;
const HOLE = 0.0158;
/** Half of the stone border between two plates */
export const BORDER = 0.017;
const FRAME = 0.048;
/** The triangles, from the edge of the plate to their tip, and half of their width at the edge */
const TIP = 0.285;
const SPREAD = 0.165;

export interface Hole {
  x: number;
  y: number;
  radius: number;
}

/** Without those below the triangles */
export function holesOf(size: number): Hole[] {
  const field = (1 - FRAME * 2) / FIELDS;
  const places = Array.from({ length: FIELDS * HOLES }, (_, index) => FRAME + field * (Math.floor(index / HOLES) + 0.5) + ((index % HOLES) - (HOLES - 1) / 2) * STEP);
  const isCovered = (along: number, away: number) => Math.abs(along - 0.5) < SPREAD * 1.05 * (1 - Math.min(away, 1 - away) / TIP);
  return places.flatMap((y) => places.filter((x) => !isCovered(x, y) && !isCovered(y, x)).map((x) => ({ x: x * size, y: y * size, radius: HOLE * size })));
}

/** The lines between the plates and around the fields */
export function traceFrame(context: Context, size: number): void {
  context.beginPath();
  for (const inset of [BORDER, FRAME]) context.rect(inset * size, inset * size, (1 - inset * 2) * size, (1 - inset * 2) * size);
  for (let line = 1; line < FIELDS; line++) {
    const place = (FRAME + ((1 - FRAME * 2) * line) / FIELDS) * size;
    context.moveTo(place, FRAME * size);
    context.lineTo(place, (1 - FRAME) * size);
    context.moveTo(FRAME * size, place);
    context.lineTo((1 - FRAME) * size, place);
  }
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

/** The leaves along the sides of a triangle, from the edge of the plate to the tip, as their place, their length and how much they lean */
const LEAVES = [[0.1, 0.045, 0.9], [0.28, 0.04, 1], [0.46, 0.036, 1.1], [0.64, 0.03, 1.2], [0.8, 0.022, 1.3]] as const;

/** A triangle of twigs in the middle of each side, the same on both halves of it */
export function traceLeaves(context: Context, size: number): void {
  const before = context.getTransform();
  context.beginPath();
  for (let side = 0; side < 4; side++) {
    for (const half of [1, -1]) {
      context.setTransform(before);
      context.translate(size / 2, size / 2);
      context.rotate((side * Math.PI) / 2);
      /* from the middle of the side to the inside */
      context.translate(0, (BORDER - 0.5) * size);
      context.scale(half * size, size);
      /* the long twig next to the edge, with a rolled up end */
      context.moveTo(0.1, 0.03);
      context.bezierCurveTo(0.15, 0.002, 0.2, 0.004, 0.235, 0.02);
      context.bezierCurveTo(0.26, 0.032, 0.285, 0.026, 0.29, 0.012);
      curl(context, 0.281, 0.012, 0.01, 0, -1);
      /* two lines from there to the tip */
      const sideAt = (part: number, inside: number) => [SPREAD * (1 - part) * inside + Math.sin(part * 26) * 0.003, 0.02 + part * (TIP - 0.035)] as const;
      for (const inside of [1, 0.78]) {
        for (let step = 0; step <= 30; step++) {
          const [x, y] = sideAt((step / 30) * (inside === 1 ? 1 : 0.86), inside);
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
      }
      for (const [part, length, lean] of LEAVES) {
        const [x, y] = sideAt(part, 1);
        context.moveTo(x, y);
        context.quadraticCurveTo(x + length * 0.5, y - length * 0.1, x + length * 0.45 * lean, y + length * 0.75);
        context.quadraticCurveTo(x + length * 0.1, y + length * 0.6, x - length * 0.25, y + length * 0.5);
      }
      /* the twigs inside */
      curl(context, 0.028, 0.05, 0.024, Math.PI, 1);
      curl(context, 0.082, 0.05, 0.024, 0, -1);
      curl(context, 0.05, 0.1, 0.021, Math.PI, 1);
      context.moveTo(0.004, 0.02);
      context.bezierCurveTo(0.03, 0.09, 0.012, 0.11, 0.028, 0.135);
      context.moveTo(0.016, 0.15);
      context.arc(0, 0.15, 0.016, 0, Math.PI);
      context.moveTo(0.045, 0.16);
      context.quadraticCurveTo(0.02, 0.17, 0, 0.225);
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
  for (const [trace, strength] of [[traceFrame, 1], [traceLeaves, 0.5]] as const) {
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
