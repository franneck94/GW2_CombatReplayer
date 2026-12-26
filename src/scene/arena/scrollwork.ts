/* The platforms of the Twin Largos: a golden frame with carved waves around a field of glass, where light swirls over the dark water */

type Context = OffscreenCanvasRenderingContext2D;
type Random = () => number;
type Point = [x: number, y: number];

const GOLD = { base: "#96692a", light: "#d9ad62", dark: "#2f1c08", bone: "#cdb58f" };
const SWIRLS = ["#5f74b8", "#8fa6dc", "#eaf2ff", "#6a52a8", "#0a0c1a", "#eaf2ff"];
/* parts of the distance from the middle to a corner */
const FRAME = 0.115;
const SPIKE = 0.42;
const WAVES = [0.17, 0.42, 0.67];
const WAVE_SIZE = 0.215;

/** A breaking wave: its foot is on the x axis, and it rises to -y. The size is 1. */
function traceWave(context: Context): void {
  context.beginPath();
  context.moveTo(-0.12, 0.06);
  context.bezierCurveTo(0.28, 0, 0.66, -0.1, 0.92, -0.56);
  context.bezierCurveTo(1.03, -0.84, 0.86, -1.06, 0.6, -1.04);
  context.bezierCurveTo(0.42, -1.02, 0.34, -0.88, 0.42, -0.74);
  /* the tip rolls in */
  context.bezierCurveTo(0.5, -0.86, 0.68, -0.8, 0.62, -0.6);
  context.bezierCurveTo(0.54, -0.38, 0.32, -0.3, 0.12, -0.36);
  context.bezierCurveTo(-0.06, -0.42, -0.14, -0.62, -0.06, -0.78);
  context.bezierCurveTo(-0.24, -0.6, -0.26, -0.3, -0.12, 0.06);
  context.closePath();
}

/** A long leaf with barbs at both sides. Its foot is at the origin, and its tip at -1 on the y axis. */
function traceSpike(context: Context): void {
  const side: Point[] = [[0.5, 0.1], [0.36, -0.1], [0.3, -0.26], [0.34, -0.42], [0.2, -0.36], [0.17, -0.5], [0.22, -0.68], [0.1, -0.62], [0.06, -0.78]];
  context.beginPath();
  context.moveTo(...side[0]);
  for (const point of [...side, [0, -1] as Point, ...side.toReversed().map(([x, y]): Point => [-x, y])]) context.lineTo(...point);
  context.closePath();
}

/** The same shape with a dark side, a light side and gold between them */
function carve(color: Context, bump: Context, trace: (context: Context) => void, width: number): void {
  for (const [context, fill, dark, light] of [[color, GOLD.base, GOLD.dark, GOLD.light], [bump, "#d0d0d0", "#505050", "#ffffff"]] as const) {
    trace(context);
    context.fillStyle = fill;
    context.fill();
    context.lineJoin = "round";
    context.strokeStyle = dark;
    context.lineWidth = width * 2;
    context.stroke();
    context.strokeStyle = light;
    context.lineWidth = width * 0.7;
    context.stroke();
  }
}

function paintGlass(context: Context, random: Random, x: number, y: number, radius: number): void {
  const light = context.createRadialGradient(x, y, 0, x, y, radius);
  for (const [stop, color] of [[0, "#404b7a"], [0.3, "#232b50"], [0.62, "#0f1328"], [1, "#05060c"]] as const) light.addColorStop(stop, color);
  context.fillStyle = light;
  context.fillRect(x - radius * 1.1, y - radius * 1.1, radius * 2.2, radius * 2.2);
  context.lineCap = "round";
  for (let line = 0; line < 620; line++) {
    const [start, length, own] = [random() * Math.PI * 2, 0.35 + random() * 1.5, (0.04 + random() * 0.86) * radius];
    context.strokeStyle = SWIRLS[Math.floor(random() * SWIRLS.length)];
    /* brighter near the middle, where the light comes through */
    context.globalAlpha = (0.05 + random() ** 2 * 0.4) * (1.1 - (own / radius) * 0.75);
    context.lineWidth = (0.0015 + random() ** 4 * 0.03) * radius;
    context.beginPath();
    for (let step = 0; step <= 18; step++) {
      const part = step / 18;
      const [angle, away] = [start + part * length, own * (1 + part * 0.22) + Math.sin(part * 5 + line) * radius * 0.012];
      context.lineTo(x + Math.cos(angle) * away, y + Math.sin(angle) * away);
    }
    context.stroke();
  }
  context.globalAlpha = 1;
}

/** The hexagon has corners in the west and the east. The radius goes to the corners, in pixels. */
export function paintScrollwork(color: Context, bump: Context, random: Random, x: number, y: number, radius: number): void {
  paintGlass(color, random, x, y, radius);
  bump.fillStyle = "#8a8a8a";
  bump.fillRect(x - radius * 1.1, y - radius * 1.1, radius * 2.2, radius * 2.2);
  const corner = (index: number, size: number): Point => [x + Math.cos((index * Math.PI) / 3) * radius * size, y + Math.sin((index * Math.PI) / 3) * radius * size];
  const thin = radius * 0.007;
  const both = [color, bump];

  for (let edge = 0; edge < 6; edge++) {
    const [from, to] = [corner(edge, 1), corner(edge + 1, 1)];
    const along = Math.atan2(to[1] - from[1], to[0] - from[0]);
    /* the waves of neighboring edges run against each other */
    const isMirrored = edge % 2 === 1;
    WAVES.forEach((place, index) => {
      const size = WAVE_SIZE * radius * (0.82 + index * 0.14);
      for (const context of both) {
        context.save();
        context.translate(...(isMirrored ? to : from));
        context.rotate(along);
        /* the middle of the hexagon is at the right hand side of the way from corner to corner */
        context.scale(isMirrored ? -1 : 1, -1);
        context.translate((place * 0.92 + 0.02) * radius, -FRAME * radius * 0.8);
        context.scale(size, size);
      }
      carve(color, bump, traceWave, thin / size);
      /* ribs inside of the wave */
      for (const [context, style, width] of [[color, GOLD.dark, 0.05], [color, GOLD.bone, 0.026], [bump, "#ffffff", 0.035]] as const) {
        context.strokeStyle = style;
        context.lineWidth = width;
        context.lineCap = "round";
        context.beginPath();
        for (let rib = 0; rib < 12; rib++) {
          const part = rib / 11;
          const [ribX, ribY] = [0.2 + Math.sin(part * 1.9) * 0.62, -0.1 - part * 0.82];
          context.moveTo(ribX, ribY);
          context.lineTo(ribX - 0.13 + part * 0.03, ribY - 0.1 + part * 0.07);
        }
        context.stroke();
      }
      for (const context of both) context.restore();
    });
  }

  for (let index = 0; index < 6; index++) {
    const angle = (index * Math.PI) / 3;
    for (const context of both) {
      context.save();
      context.translate(...corner(index, 1 - FRAME * 0.9));
      context.rotate(angle + Math.PI / 2);
      context.scale(radius * SPIKE * 0.74, -radius * SPIKE);
    }
    carve(color, bump, traceSpike, 0.016);
    for (const context of both) {
      context.strokeStyle = context === color ? GOLD.dark : "#404040";
      context.lineWidth = 0.02;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(0, -0.84);
      context.stroke();
      context.restore();
    }
  }

  /* the frame, with carved lines along it and a plate at each corner */
  const trace = (context: Context, size: number) => {
    context.moveTo(...corner(0, size));
    for (let index = 1; index < 6; index++) context.lineTo(...corner(index, size));
    context.closePath();
  };
  for (const context of both) {
    context.beginPath();
    trace(context, 1.02);
    trace(context, 1 - FRAME);
    context.fillStyle = context === color ? GOLD.base : "#d8d8d8";
    context.fill("evenodd");
    for (const [size, width, dark, light] of [[1 - FRAME, 1.6, GOLD.dark, GOLD.light], [1 - FRAME * 0.68, 0.9, GOLD.dark, GOLD.light], [1 - FRAME * 0.3, 0.9, GOLD.dark, GOLD.light]] as const) {
      for (const [style, own, shift] of [[context === color ? dark : "#404040", width * 2, 0.002], [context === color ? light : "#ffffff", width * 0.8, 0]] as const) {
        context.beginPath();
        trace(context, size + shift);
        context.strokeStyle = style;
        context.lineWidth = thin * own;
        context.stroke();
      }
    }
    context.strokeStyle = context === color ? GOLD.dark : "#505050";
    context.lineWidth = thin * 1.2;
    context.beginPath();
    for (let index = 0; index < 6; index++) {
      /* joints next to the corners */
      for (const side of [-1, 1]) {
        const [near, far] = [corner(index, 1), corner(index + side, 1)];
        const [startX, startY] = [near[0] + (far[0] - near[0]) * 0.16, near[1] + (far[1] - near[1]) * 0.16];
        const inside = Math.atan2(y - startY, x - startX);
        context.moveTo(startX, startY);
        context.lineTo(startX + Math.cos(inside) * radius * FRAME, startY + Math.sin(inside) * radius * FRAME);
      }
    }
    context.stroke();
  }
  /* the grain of the wood */
  color.lineWidth = thin * 0.5;
  color.strokeStyle = GOLD.dark;
  for (let line = 0; line < 420; line++) {
    const [edge, part, size, length] = [Math.floor(random() * 6), random(), 1 - random() * FRAME, 0.04 + random() * 0.12];
    const [from, to] = [corner(edge, size), corner(edge + 1, size)];
    const at = (place: number): Point => [from[0] + (to[0] - from[0]) * place, from[1] + (to[1] - from[1]) * place];
    color.globalAlpha = 0.1 + random() * 0.25;
    color.beginPath();
    color.moveTo(...at(part));
    color.lineTo(...at(Math.min(1, part + length)));
    color.stroke();
  }
  color.globalAlpha = 1;
}
