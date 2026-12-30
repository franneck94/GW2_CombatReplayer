/* The hall of the Cosmic Observatory: a dome of stone with a round hole, open to all sides, with a gigantic globe in each opening but one. The rings of an armillary sphere are around it, and a giant planet hangs in the sky. Measured in the map of the game */
import { CanvasTexture, Color, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, ring, rod, sheet, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, facingCenter, hideFromAbove, hideFromBehind, placed, repeat, still } from "./tools.ts";

export interface Observatory {
  kind: "observatory";
  stone: number;
  /** Of the frames around the openings */
  trim: number;
  /** Of the rings outside */
  wood: number;
  planet: [light: string, dark: string];
}

const BRONZE = "#3f4536";
const GOLD = "#6e6238";
const SIDES = 8;
const EIGHTH = (Math.PI * 2) / SIDES;
/** The dome from its foot to the hole, as distance from the middle and height above the floor, in meters */
const DOME: [away: number, up: number][] = [[61.5, -3.6], [61.4, 6], [59, 16], [54.6, 26], [47.5, 35], [36.5, 45.2], [24.7, 53]];
/** Of the openings: half their angle, at the height where they are widest, and their top */
const OPENING = { half: 0.29, widest: 13, foot: 0.235, top: 34.5 };
/** Below the floor */
const GROUND = 3.6;
const GLOBE = { away: 61.7, up: 14.7, radius: 16.2 };
/** The opening in the southwest has none. */
const EMPTY = 3;
/** They stand in front of the walls between the openings and lean on the dome. */
const PILLAR = { away: 59.2, height: 46, lean: 0.2 };
/** So far from the middle the camera is when what stands on its side disappears, to let it see between the rest */
const NEAR = 44;
const RINGS = { radius: 92, width: 13, up: -3 };
const PLANET = { distance: 330, radius: 232, angle: -2.75, up: 0.42 };

/** How far away the dome is at this height */
function domeAt(up: number): number {
  const index = Math.max(1, DOME.findIndex(([, height]) => height >= up));
  const [[from, low], [to, high]] = [DOME[index - 1], DOME[index]];
  return from + ((to - from) * (up - low)) / (high - low);
}

/** Half the angle of an opening at this height */
function openingAt(up: number): number {
  const { half, widest, foot, top } = OPENING;
  if (up >= top) return 0;
  return up > widest ? half * Math.sqrt(1 - ((up - widest) / (top - widest)) ** 2) : half - (half - foot) * ((widest - up) / (widest + GROUND)) ** 2;
}

const on = (angle: number, away: number, up: number): [number, number, number] => [Math.cos(angle) * away, up, Math.sin(angle) * away];

/** Only its inside, so that the camera looks through it from above. Each eighth of it is a sheet with a middle that is an opening below and closed above. */
function dome(): BufferGeometry {
  const [columns, rows] = [12, 40];
  const [low, high] = [DOME[0][1], DOME.at(-1)![1]];
  return join(...Array.from({ length: SIDES * 2 }, (_, half) => {
    const [middle, side] = [Math.floor(half / 2) * EIGHTH, half % 2 ? 1 : -1];
    return sheet(columns, rows, (u, v) => {
      const up = v < 0.5 ? low + (OPENING.top - low) * Math.sin(v * Math.PI) : OPENING.top + (high - OPENING.top) * (v * 2 - 1);
      const [inner, outer] = [openingAt(up), EIGHTH / 2];
      /* always in the same direction around */
      const part = side > 0 ? u : 1 - u;
      return on(middle + side * (inner + (outer - inner) * part), domeAt(up), up);
    });
  }));
}

/** Around the hole */
const rim = () => join(turned([[24.3, 52.2], [24.3, 53.6], [26.2, 53.4], [27, 51.6], [26.2, 51.2], [24.3, 52.2]], 64), ring(29.6, 0.3).rotateX(Math.PI / 2).translate(0, 49.6, 0));

/** Around the openings */
function frames(): BufferGeometry {
  const { top } = OPENING;
  const line = Array.from({ length: 41 }, (_, index) => {
    const part = index / 20 - 1;
    const up = top - (top + GROUND) * (1 - Math.cos((part * Math.PI) / 2));
    return on(Math.sign(part) * openingAt(up), domeAt(up) - 0.2, up);
  });
  return join(...Array.from({ length: SIDES }, (_, index) => tube(line, [0.55, 0.55], 6).rotateY(-index * EIGHTH)));
}

/** A leaning slab that gets narrower to its top, with holes in it and round ornaments around them */
function pillar(): BufferGeometry {
  const { height, lean } = PILLAR;
  const shape = new Shape();
  shape.moveTo(-6.2, 0).lineTo(-5.4, 3).lineTo(-4.7, 7).lineTo(-3.9, 19).lineTo(-4.9, 24).lineTo(-4.6, 29).lineTo(-3.1, 33).lineTo(-2.9, 38).lineTo(-2.4, 43).lineTo(-1.6, height);
  shape.lineTo(1.6, height).lineTo(2.4, 43).lineTo(2.9, 38).lineTo(3.1, 33).lineTo(4.6, 29).lineTo(4.9, 24).lineTo(3.9, 19).lineTo(4.7, 7).lineTo(5.4, 3).lineTo(6.2, 0);
  const holes: [x: number, y: number, radius: number][] = [[0, 26, 2.7], [0, 37.5, 1.35]];
  for (const [x, y, radius] of holes) shape.holes.push(new Path().absarc(x, y, radius, 0, Math.PI * 2, true));
  const rings = [...holes, [-0.8, 17.6, 1.5], [1.7, 13.4, 1.15]].flatMap(([x, y, radius]) => [ring(radius + 0.35, 0.42).translate(x, y, 1.9), ring(radius + 1.15, 0.22).translate(x, y, 1.75)]);
  return join(
    new ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -1.8),
    ...rings, rod(1.1, 0.9, 0.5, 16).rotateX(Math.PI / 2).translate(-0.8, 17.6, 1.95), rod(0.8, 0.6, 0.5, 16).rotateX(Math.PI / 2).translate(1.7, 13.4, 1.95),
  ).rotateX(lean).translate(0, -GROUND, 0);
}

/** The block it stands on */
const foot = () => join(box(13.6, 1.4, 9).translate(0, 0.7, 1), box(12.2, 5.4, 6.4).rotateX(0.12).translate(0, 3.6, 0.6)).translate(0, -GROUND, 0);

/** Bronze plates with golden lines that turn at right angles */
function paintGlobe(): Texture {
  const random = createRandom(17);
  const [width, height, cell] = [1024, 512, 32];
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  context.fillStyle = BRONZE;
  context.fillRect(0, 0, width, height);
  for (let index = 0; index < 500; index++) {
    context.fillStyle = `rgba(${random() < 0.5 ? "20, 24, 18" : "130, 135, 100"}, ${random() * 0.12})`;
    context.fillRect(random() * width, random() * height, 20 + random() * 90, 8 + random() * 40);
  }
  context.strokeStyle = GOLD;
  context.lineJoin = "miter";
  for (let index = 0; index < 30; index++) {
    let [x, y] = [(index % 15) * 70 + 20, index < 15 ? 200 : 312];
    const up = index < 15 ? -1 : 1;
    context.lineWidth = 5 + random() * 4;
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 5; step++) {
      if (step % 2 === 0) y += up * cell * (0.7 + random());
      else x += (random() < 0.5 ? -1 : 1) * cell * (0.8 + random());
      context.lineTo(x, y);
    }
    context.stroke();
  }
  context.fillStyle = GOLD;
  for (const y of [206, 226, 280, 300]) context.fillRect(0, y, width, 7);
  for (let x = 0; x < width; x += 128) context.fillRect(x + 20, 196, 40, 122);
  const texture = new CanvasTexture(context.canvas);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** What sticks out of a globe with this radius */
function fittings(radius: number): BufferGeometry {
  const clasps = Array.from({ length: 10 }, (_, index) => box(1.5, 2.5, 0.7).translate(0, 0, radius).rotateY((index / 10) * Math.PI * 2));
  return join(ring(radius, 0.3).rotateX(Math.PI / 2).translate(0, 0.7, 0), ring(radius, 0.3).rotateX(Math.PI / 2).translate(0, -0.7, 0), rod(1.5, 1.3, 1.6, 14).translate(0, radius + 0.4, 0), ring(1.4, 0.3).rotateX(Math.PI / 2).translate(0, radius + 1.2, 0), ...clasps);
}

/** Bands of clouds that are drawn out by the wind */
function paintPlanet([light, dark]: Observatory["planet"]): Texture {
  const [width, height] = [512, 256];
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  const noise = createCloudNoise(33, 5, 4);
  const picture = context.createImageData(width, height);
  const [from, to] = [new Color(dark), new Color(light)].map((color) => color.convertLinearToSRGB());
  for (let index = 0; index < width * height; index++) {
    const [u, v] = [(index % width) / width, Math.floor(index / width) / height];
    const bend = noise(u, v * 0.6);
    const band = noise(u * 0.2 + bend * 0.1, v * 3 + bend * 0.2);
    const part = Math.min(1, Math.max(0, (band - 0.5) * 3.4 + 0.55));
    [from.r + (to.r - from.r) * part, from.g + (to.g - from.g) * part, from.b + (to.b - from.b) * part, 1].forEach((value, channel) => (picture.data[index * 4 + channel] = value * 255));
  }
  context.putImageData(picture, 0, 0);
  const texture = new CanvasTexture(context.canvas);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The steps around the disc, in four directions and to the opening without a globe */
const stairs = (radius: number) => join(...Array.from({ length: 6 }, (_, step) => box(13, GROUND * (1 - step / 6), 0.62).translate(0, -GROUND + (GROUND * (1 - step / 6)) / 2 - 0.05, radius + step * 0.6)));

export function buildObservatory({ stone, trim, wood, planet }: Observatory, site: Site): Parts {
  const { center, radius, floor } = site;
  const around = (shift: number) => Array.from({ length: SIDES }, (_, index) => {
    const angle = (index + shift) * EIGHTH;
    return placed(new Vector3(center.x + Math.cos(angle) * NEAR, floor, center.z + Math.sin(angle) * NEAR), facingCenter(angle));
  });
  const [pillars, globes] = [around(0.5), around(0).filter((_, index) => index !== EMPTY)];
  const back = (geometry: BufferGeometry, { away, up = 0 }: { away: number; up?: number }) => geometry.translate(0, up, NEAR - away);
  const rough = (color: number, contrast = 0.9) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast });
  const middle = (geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(center);
    mesh.receiveShadow = true;
    return mesh;
  };
  const wall = hideFromBehind(rough(stone));
  const hoop = () => turned([[RINGS.radius, -2.8], [RINGS.radius + 3, -2.8], [RINGS.radius + 3, 2.8], [RINGS.radius, 2.8], [RINGS.radius, -2.8]], 96);
  const giant = new Mesh(new SphereGeometry(PLANET.radius, 64, 40).rotateZ(0.3), new MeshBasicMaterial({ map: paintPlanet(planet), fog: false }));
  giant.position.set(center.x + Math.cos(PLANET.angle) * Math.cos(PLANET.up) * PLANET.distance, floor + Math.sin(PLANET.up) * PLANET.distance, center.z + Math.sin(PLANET.angle) * Math.cos(PLANET.up) * PLANET.distance);
  return still(
    middle(dome(), rough(stone)), middle(frames(), clearView(rough(trim, 0.6), center)), middle(rim(), hideFromAbove(rough(trim, 0.6))),
    repeat(back(pillar(), PILLAR), wall, pillars), repeat(back(foot(), PILLAR), hideFromBehind(rough(trim, 0.7)), pillars),
    repeat(back(new SphereGeometry(GLOBE.radius, 48, 32), GLOBE), hideFromBehind(new MeshStandardMaterial({ map: paintGlobe(), roughness: 0.6, metalness: 0.3 })), globes),
    repeat(back(fittings(GLOBE.radius), GLOBE), hideFromBehind(new MeshStandardMaterial({ color: GOLD, roughness: 0.55, metalness: 0.4 })), globes),
    repeat(stairs(radius), rough(trim, 0.6), [0, 2, 4, 6, EMPTY].map((index) => placed(center, facingCenter(index * EIGHTH + Math.PI)))),
    middle(join(turned([[RINGS.radius - RINGS.width / 2, 0], [RINGS.radius - RINGS.width / 2, 1.6], [RINGS.radius + RINGS.width / 2, 0.4], [RINGS.radius + RINGS.width / 2, 0]], 96).translate(0, RINGS.up, 0), ...[0.5, 1.9].map((turn) => hoop().rotateX(Math.PI / 2).rotateY(turn))), clearView(addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.85, side: 2 }), { contrast: 0.9, grain: [1, 0.3, 1] }), center)),
    giant,
  );
}
