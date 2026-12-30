/* The labyrinth in Qadim's lamp: a hall with sixteen rooms on old planks. Stone pillars stand at their corners, and walls of blue tiles around all of them. */
import { BackSide, CanvasTexture, Color, FrontSide, Group, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type Texture } from "three";
import { box, join } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { polygonBlueprint } from "./blueprint.ts";
import { Carver, lines, type Context } from "./floors/carver.ts";
import type { Parts } from "./fixtures/parts.ts";
import type { StagePlan } from "./plans.ts";
import { createRandom } from "./random.ts";
import { brickMaterial, wrapped } from "./scenery/bricks.ts";
import { clearNearby, hideFromBehind, repeat, still, UP } from "./scenery/tools.ts";
import type { Theme } from "./theme.ts";

/** In inches */
const ROOM = 1383;
const FLOOR = -81;
const [WEST, NORTH] = [-9470 - ROOM / 2, 14158 + ROOM / 2];
const COUNT = 4;
const SIDE = ROOM * METERS;
/** Of the hall in meters */
export const LAMP_HEIGHT = 22;

const THEME: Theme = {
  platform: { floor: { paving: "planks", color: [28, 22, 40], joint: "#1b1a18", stone: 40, markings: 0 }, isFlat: true, wall: 0x3a4a50, depth: 330 },
  sky: [0x1a0d08, 0x4a2412, 0x2a140a],
  fog: { color: 0x4a2010, near: 40, far: 210 },
  sun: { color: 0xffd9a8, intensity: 1.9, direction: [0.25, 1, 0.35] },
  ambient: { sky: 0xffb27a, ground: 0x9a4a20, intensity: 1.25 },
  below: { kind: "ground", color: 0xb98a36, depth: 330, reach: 130 },
  props: [],
  particles: { color: 0xff9a40, size: 0.06, rise: 0.9 },
};

/** The middle of a room or, with halves, the place of a corner, in the scene */
const placeOf = (column: number, row: number) => new Vector3((WEST + (column + 0.5) * ROOM) * METERS, -FLOOR * METERS, -(NORTH - (row + 0.5) * ROOM) * METERS);

/** A strong foot, a narrow shaft with grooves, and a head that gets wider in steps to carry the beams */
function pillar() {
  const steps = (from: number, to: number, bottom: number, height: number, count: number) =>
    Array.from({ length: count }, (_, step) => {
      const width = from + ((to - from) * (step + 0.5)) / count;
      return box(width, height / count + 0.05, width).translate(0, bottom + ((step + 0.5) * height) / count, 0);
    });
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  return wrapped(join(
    ...steps(5.6, 3.2, 0, 2, 5),
    box(3.5, 1.1, 3.5).translate(0, 2.5, 0),
    box(3, 0.5, 3).translate(0, 3.3, 0),
    box(1.9, LAMP_HEIGHT - 9, 1.9).translate(0, 3.5 + (LAMP_HEIGHT - 9) / 2, 0),
    ...corners.map(([x, z]) => box(0.55, LAMP_HEIGHT - 9, 0.55).translate(x, 3.5 + (LAMP_HEIGHT - 9) / 2, z)),
    ...steps(2.4, 5, LAMP_HEIGHT - 5.5, 5, 6),
  ));
}

/** One part of the outer walls: carved stone at the foot, then rows of blue and turquoise tiles between bands of blue and white. In meters from the top. */
const PANEL = { width: 14, pixels: 1024 };

function paintWall(): Texture[] {
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(PANEL.pixels, (PANEL.pixels * LAMP_HEIGHT) / PANEL.width).getContext("2d")!);
  const random = createRandom(77);
  const unit = PANEL.pixels / PANEL.width;
  const [half, foot] = [PANEL.width / 2, LAMP_HEIGHT];
  const carver = new Carver({ color, bump, random, x: PANEL.pixels / 2, y: 0, unit, radius: LAMP_HEIGHT });
  carver.cover("#3c2b22", 90);
  const rect = (x: number, y: number, width: number, height: number) => (context: Context) => context.rect(x, y, width, height);
  /** Rows of long tiles. Some are missing. */
  const tiles = (from: number, to: number, hues: number[]) => {
    const row = 0.31;
    for (let y = from; y < to - 0.05; y += row) {
      for (let x = -half - random(); x < half; ) {
        const length = 0.7 + random() * 1;
        const hue = hues[Math.floor(random() * hues.length)];
        if (random() > 0.045) carver.fill(rect(x + 0.02, y + 0.02, length - 0.04, row - 0.04), carver.tint(hue, hue > 200 ? 30 : 38, 34, 0.6), 150 + random() * 50);
        x += length;
      }
    }
  };
  const stripes = (from: number, height: number) => {
    const count = 34;
    for (let index = 0; index < count; index++) {
      const width = PANEL.width / count;
      carver.fill(rect(-half + index * width + 0.02, from, width - 0.04, height), index % 2 === 0 ? carver.tint(40, 16, 62, 0.25) : carver.tint(222, 34, 36, 0.4), 175);
    }
  };
  const diamonds = (from: number, height: number) => {
    carver.fill(rect(-half, from, PANEL.width, height), "#b8a88c", 185);
    const count = Math.round(PANEL.width / height);
    const width = PANEL.width / count;
    for (let index = 0; index < count; index++) {
      const [x, y] = [-half + (index + 0.5) * width, from + height / 2];
      carver.fill(lines([[x - width * 0.45, y], [x, y - height * 0.42], [x + width * 0.45, y], [x, y + height * 0.42]], true), carver.tint(index % 2 === 0 ? 226 : 196, 34, 34), 150);
    }
  };
  tiles(1.6, 9.6, [178, 184, 190, 214, 232]);
  diamonds(9.6, 0.6);
  tiles(10.2, 17.6, [176, 182, 206, 222, 236]);
  stripes(2.2, 2.4);
  stripes(17.6, 2.2);
  diamonds(17.3, 0.45);
  diamonds(1.7, 0.6);
  carver.fill(rect(-half, 0, PANEL.width, 1.7), "#9a8a6a", 200);
  /* scrolls along the foot */
  carver.fill(rect(-half, foot - 2.2, PANEL.width, 2.2), "#a8987a", 200);
  for (let index = 0; index < 14; index++) {
    const x = -half + index + 0.5;
    const turn = index % 2 === 0 ? 1 : -1;
    carver.line((context) => {
      context.moveTo(x - 0.5, foot - 1.1);
      context.bezierCurveTo(x - 0.3, foot - 1.1 - turn * 0.9, x + 0.4, foot - 1.1 - turn * 0.7, x + 0.2, foot - 1.1);
      context.arc(x, foot - 1.1, 0.2, 0, Math.PI * 1.5 * turn, turn < 0);
    }, 0.12, "#4e4232", 110);
  }
  carver.patches({ colors: ["#2b1d14", "#8a6a4a"], amount: 0.22, size: 1.6, soft: 0.5, strength: 0.6, grain: 0.2 });
  carver.finish();
  return [color, bump].map((context) => {
    const texture = new CanvasTexture(context.canvas);
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  });
}

function buildWalls(): Group {
  const [map, bumpMap] = paintWall();
  map.colorSpace = SRGBColorSpace;
  const tiles = hideFromBehind(addRelief(new MeshStandardMaterial({ map, bumpMap, bumpScale: 2.5, roughness: 0.75 }), { contrast: 0.3 }));
  const stone = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x8a7a5c, roughness: 0.9 }), { contrast: 0.7 }));
  const parts = Math.round(SIDE / PANEL.width);
  const width = SIDE / parts;
  const places = [0, 1, 2, 3].flatMap((side) =>
    Array.from({ length: COUNT * parts }, (_, index) => {
      const turn = new Quaternion().setFromAxisAngle(UP, (side * Math.PI) / 2);
      const place = new Vector3((index + 0.5) * width - (COUNT * SIDE) / 2, 0, (-COUNT * SIDE) / 2).applyQuaternion(turn).add(placeOf(1.5, 1.5));
      return new Matrix4().compose(place, turn, new Vector3(1, 1, 1));
    }));
  const cornice = join(box(width, 0.5, 1.3).translate(0, LAMP_HEIGHT - 0.3, 0.4), box(width, 0.4, 0.9).translate(0, LAMP_HEIGHT - 1.5, 0.25), box(width, 0.35, 0.6).translate(0, 0.17, 0.2));
  return new Group().add(repeat(new PlaneGeometry(width, LAMP_HEIGHT).translate(0, LAMP_HEIGHT / 2, 0), tiles, places), repeat(cornice, stone, places));
}

export function buildLabyrinth(): Parts {
  const planks = brickMaterial({ tint: [30, 15, 44], spread: 0.32, joint: "#33251b", length: [7, 14], row: 0.62, gap: 0.03, size: 13, isUpright: true, dirt: { colors: ["#4c382a", "#c9bba8"], amount: 0.4 } }, { contrast: 0.45, depth: 0.6 });
  const beams = addRelief(new MeshStandardMaterial({ color: 0x4a4048, roughness: 0.85 }), { contrast: 0.7 });
  const stone = clearNearby(addRelief(new MeshStandardMaterial({ color: 0x6e6450, roughness: 0.95 }), { contrast: 0.9 }), [9, 17]);
  const rooms = Array.from({ length: COUNT * COUNT }, (_, index) => placeOf(index % COUNT, Math.floor(index / COUNT)));
  const corners = Array.from({ length: (COUNT + 1) ** 2 }, (_, index) => placeOf((index % (COUNT + 1)) - 0.5, Math.floor(index / (COUNT + 1)) - 0.5));
  const standing = new Quaternion();
  const at = (places: Vector3[], height = 0) => places.map((place) => new Matrix4().compose(place.clone().setY(place.y + height), standing, new Vector3(1, 1, 1)));

  const floor = repeat(wrapped(new PlaneGeometry(SIDE, SIDE).rotateX(-Math.PI / 2)), planks, at(rooms));
  /* the ceiling can only be seen from below, so that it does not cover the rooms */
  const ceilingMaterial = brickMaterial({ tint: [22, 26, 34], spread: 0.35, joint: "#120b07", length: [6, 13], row: 0.7, gap: 0.05, size: 14 }, { contrast: 0.4 });
  ceilingMaterial.side = FrontSide;
  ceilingMaterial.emissive = new Color(0x2a0e04);
  const ceiling = repeat(wrapped(new PlaneGeometry(SIDE, SIDE).rotateX(Math.PI / 2)), ceilingMaterial, at(rooms, LAMP_HEIGHT));
  const long = COUNT * SIDE;
  const middle = placeOf(1.5, 1.5);
  const lies = [false, true].flatMap((isAcross) =>
    Array.from({ length: COUNT + 1 }, (_, index) => {
      const offset = (index - COUNT / 2) * SIDE;
      return new Matrix4().compose(middle.clone().add(new Vector3(isAcross ? offset : 0, 0, isAcross ? 0 : offset)), new Quaternion().setFromAxisAngle(UP, isAcross ? Math.PI / 2 : 0), new Vector3(1, 1, 1));
    }));
  const frame = join(box(long, 0.16, 0.5).translate(0, 0, -0.75), box(long, 0.16, 0.5).translate(0, 0, 0.75), box(long, 0.08, 1.2));
  const pillars = repeat(pillar(), stone, at(corners), true);
  /* below the ceiling, and like it only visible from there */
  const rafterMaterial = addRelief(new MeshStandardMaterial({ color: 0x4a3a34, roughness: 0.9, side: BackSide }), { contrast: 0.6 });
  const rafters = repeat(new PlaneGeometry(long, 1.6).rotateX(-Math.PI / 2).translate(0, LAMP_HEIGHT - 0.3, 0), rafterMaterial, lies);
  return still(floor, ceiling, repeat(frame, beams, lies), rafters, pillars, buildWalls());
}

/** Below the platforms, as a stage of its own */
export function planLamp(): StagePlan {
  const [east, south] = [WEST + COUNT * ROOM, NORTH - COUNT * ROOM];
  const blueprint = polygonBlueprint([[WEST, south], [east, south], [east, NORTH], [WEST, NORTH]]);
  const samples = blueprint.outlines[0].map(([x, y]): [number, number, number] => [x, y, FLOOR]);
  return { blueprint, surroundings: blueprint, theme: THEME, samples, rooms: [{ x: (WEST + east) / 2, y: (NORTH + south) / 2, radius: (ROOM * COUNT) / 2 }], buildGround: buildLabyrinth };
}
