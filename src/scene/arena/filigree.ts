/* The black metal under the Soulless Horror. It is like lace: petals of pale glass along the edge, a ring of small panes, and a rosette in the middle. */

type Context = OffscreenCanvasRenderingContext2D;

const PETALS = 8;
/** The axis of the first petal, clockwise from the east */
const FIRST = -1.431;
/* all others are parts of the radius */
const PETAL_TIP = 0.57;
const PETAL_WIDTH = 0.2;
const PANES = { distance: 0.35, radius: 0.038 };
const ROSETTE = 0.2;

const METAL = { base: "#0d1416", ridge: "#26363a", shade: "#020405" };
const GLASS = ["#5f7579", "#8c9ea1"];

/** The outline of a petal along the x axis. It can be larger than the glass. */
function tracePetal(context: Context, grow: number): void {
  const half = Array.from({ length: 25 }, (_, step): [number, number] => {
    const part = (step / 24) ** 2;
    return [PETAL_TIP - grow + part * (1.02 - PETAL_TIP + grow), (PETAL_WIDTH + grow) * Math.sqrt(1 - (1 - part) ** 3.2)];
  });
  context.beginPath();
  for (const [x, y] of [...half.toReversed().map(([x, y]) => [x, -y]), ...half]) context.lineTo(x, y);
}

interface Layer {
  context: Context;
  isBump: boolean;
}

/** Lines of metal with light at one side */
function ridge({ context, isBump }: Layer, width: number, strength = 1): void {
  context.lineJoin = "round";
  for (const [own, color, bump] of [[width * 1.9, METAL.shade, "#4a4a4a"], [width, METAL.ridge, "#d8d8d8"]] as const) {
    context.globalAlpha = own === width ? strength : strength * 0.8;
    context.strokeStyle = isBump ? bump : color;
    context.lineWidth = own;
    context.stroke();
  }
  context.globalAlpha = 1;
}

function glass({ context, isBump }: Layer, from: number, to: number): void {
  if (isBump) context.fillStyle = "#6a6a6a";
  else {
    const light = context.createLinearGradient(from, 0, to, 0);
    GLASS.forEach((color, index) => light.addColorStop(index, color));
    context.fillStyle = light;
  }
  context.fill();
}

const circle = (context: Context, x: number, y: number, radius: number) => {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
};

function paintPetal(layer: Layer): void {
  const { context } = layer;
  for (const [index, grow] of [0.135, 0.108, 0.08, 0.052].entries()) {
    tracePetal(context, grow);
    ridge(layer, 0.0045 + (index % 2) * 0.003, 0.75);
  }
  tracePetal(context, 0.02);
  context.fillStyle = layer.isBump ? "#b0b0b0" : "#121b1e";
  context.fill();
  ridge(layer, 0.009);
  tracePetal(context, 0);
  glass(layer, PETAL_TIP, 1);
}

/** Between two petals, along the x axis: a small pane, and a leaf of metal that points to the edge */
function paintSpoke(layer: Layer): void {
  const { context, isBump } = layer;
  context.beginPath();
  context.moveTo(0.46, -0.1);
  context.quadraticCurveTo(0.55, -0.05, 0.68, 0);
  context.quadraticCurveTo(0.55, 0.05, 0.46, 0.1);
  context.quadraticCurveTo(0.49, 0, 0.46, -0.1);
  context.fillStyle = isBump ? "#404040" : METAL.shade;
  context.fill();
  ridge(layer, 0.006);
  for (const side of [1, -1]) {
    context.beginPath();
    context.moveTo(0.69, side * 0.012);
    context.bezierCurveTo(0.78, side * 0.03, 0.86, side * 0.075, 0.97, side * 0.09);
    context.moveTo(0.74, side * 0.004);
    context.bezierCurveTo(0.83, side * 0.012, 0.9, side * 0.035, 1, side * 0.04);
    ridge(layer, 0.005, 0.8);
    /* they lead from the rosette around the small pane */
    context.beginPath();
    context.moveTo(ROSETTE + 0.015, side * 0.07);
    context.bezierCurveTo(0.3, side * 0.1, 0.38, side * 0.09, 0.42, side * 0.03);
    ridge(layer, 0.006, 0.9);
  }
  for (const grow of [0.026, 0.012]) {
    circle(context, PANES.distance, 0, PANES.radius + grow);
    ridge(layer, 0.006);
  }
  circle(context, PANES.distance, 0, PANES.radius);
  glass(layer, PANES.distance - 0.04, PANES.distance);
}

function paintRosette(layer: Layer): void {
  const { context, isBump } = layer;
  const step = (Math.PI * 2) / PETALS;
  for (let leaf = 0; leaf < PETALS; leaf++) {
    context.save();
    context.rotate((leaf + 0.5) * step);
    context.beginPath();
    context.moveTo(0.088, 0);
    context.quadraticCurveTo(0.12, -0.044, 0.172, -0.026);
    context.quadraticCurveTo(0.18, 0, 0.172, 0.026);
    context.quadraticCurveTo(0.12, 0.044, 0.088, 0);
    context.fillStyle = isBump ? "#606060" : "#4b6267";
    context.fill();
    ridge(layer, 0.005);
    circle(context, 0.1, 0, 0.09);
    ridge(layer, 0.005, 0.8);
    context.restore();
  }
  for (const radius of [0.078, 0.064, ROSETTE - 0.012, ROSETTE + 0.004]) {
    circle(context, 0, 0, radius);
    ridge(layer, 0.007);
  }
  circle(context, 0, 0, 0.05);
  glass(layer, -0.05, 0.05);
}

/** The middle and the radius are in pixels. */
export function paintFiligree(color: Context, bump: Context, x: number, y: number, radius: number): void {
  for (const layer of [{ context: color, isBump: false }, { context: bump, isBump: true }]) {
    const { context, isBump } = layer;
    context.save();
    context.fillStyle = isBump ? "#909090" : METAL.base;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.translate(x, y);
    context.scale(radius, radius);
    const around = (paint: (layer: Layer) => void, shift: number) => {
      for (let index = 0; index < PETALS; index++) {
        context.save();
        context.rotate(FIRST + ((index + shift) * Math.PI * 2) / PETALS);
        paint(layer);
        context.restore();
      }
    };
    around(paintPetal, 0);
    for (const distance of [0.462, 0.43, 0.272]) {
      circle(context, 0, 0, distance);
      ridge(layer, distance === 0.43 ? 0.014 : 0.006);
    }
    around(paintSpoke, 0.5);
    paintRosette(layer);
    circle(context, 0, 0, 0.993);
    ridge(layer, 0.012);
    context.restore();
  }
}
