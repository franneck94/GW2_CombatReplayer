/* The River of Souls: a band of water that flows through the air from the hall of Dhuum down to the platform of the Soulless Horror. The players walk up on it. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, NormalBlending, Quaternion, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Texture } from "three";
import { crag, soften } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS, toScene } from "../space.ts";
import { combineBlueprints, outlineBlueprint, roundBlueprint, type Outline } from "./blueprint.ts";
import type { FixtureStyle, Parts } from "./fixtures/parts.ts";
import { Floor, type Sample } from "./heights.ts";
import { buildPlatform } from "./platform.ts";
import type { Disc, StagePlan } from "./plans.ts";
import { scatter } from "./props.ts";
import { createRandom } from "./random.ts";
import { clearView, UP } from "./scenery/tools.ts";
import type { Theme } from "./theme.ts";

const PLATFORM: Disc & { z: number } = { x: -10613, y: 854, radius: 1521, z: -817 };
/** The middle of the water, in the game */
const COURSE: Sample[] = [
  [-9300, 597, -812], [-7781, 602, -945], [-6677, 573, -1228], [-5539, 699, -1610], [-4447, 1115, -1869], [-3747, 1241, -1973], [-3041, 1100, -2071], [-2399, 784, -2113], [-1886, 280, -2082], [-1503, -313, -1984],
  [-1236, -1022, -1814], [-1022, -1806, -1587], [-870, -2494, -1433], [-572, -3144, -1379], [-148, -3716, -1457], [439, -4143, -1679], [1170, -4297, -2146], [1897, -4128, -2628], [2506, -3705, -2964], [2987, -3077, -3224],
  [3357, -2392, -3546], [3559, -1673, -3859], [3702, -907, -4177], [3797, -145, -4520], [4155, 486, -4928], [4739, 933, -5302], [5516, 1141, -5551], [6267, 1167, -5727], [7078, 1167, -5765], [8000, 1158, -5773],
];
const HALF_WIDTH = 490;
/** The parts of the way that are shown one after another */
const ROOM_RADIUS = 1150;
const ROOM_STEP = 2300;
/** The height of the mist in the game, below everything */
const MIST = 20;
/** Half of the way is above this. */
const LEVEL = -2100;

const STEPS = 220;
/** Across the water, with how far each line is below the middle, in meters */
const PROFILE = [[-1, 1.3], [-0.9, 0.5], [-0.7, 0.1], [-0.35, 0], [0, 0], [0.35, 0], [0.7, 0.1], [0.9, 0.5], [1, 1.3]];

const points: Vector3[] = new CatmullRomCurve3(COURSE.map(([x, y, z]) => new Vector3(x, y, z))).getSpacedPoints(STEPS);
const length = (from: number, to: number) => Math.hypot(points[to].x - points[from].x, points[to].y - points[from].y);
/** Across the water at a step, to the left side of the way up */
const sides = points.map((_, index) => {
  const [from, to] = [Math.max(0, index - 1), Math.min(STEPS, index + 1)];
  const distance = length(from, to);
  return [-(points[to].y - points[from].y) / distance, (points[to].x - points[from].x) / distance];
});

/** The nearest place on the way, with the distance to it */
function nearest(x: number, y: number): { height: number; distance: number } {
  let best = { height: 0, distance: Infinity };
  for (let index = 0; index < STEPS; index++) {
    const [from, to] = [points[index], points[index + 1]];
    const [east, north] = [to.x - from.x, to.y - from.y];
    const part = Math.max(0, Math.min(1, ((x - from.x) * east + (y - from.y) * north) / (east ** 2 + north ** 2)));
    const distance = Math.hypot(x - from.x - east * part, y - from.y - north * part);
    if (distance < best.distance) best = { height: from.z + (to.z - from.z) * part, distance };
  }
  return best;
}

const onPlatform = (x: number, y: number) => Math.hypot(x - PLATFORM.x, y - PLATFORM.y) < PLATFORM.radius;

/** The platform is flat, and the water is as high as its middle everywhere. */
class RiverFloor extends Floor {
  constructor() {
    super([[0, 0, LEVEL]], { rect: [0, 0, 1, 1], outlines: [] }, true);
  }

  override at(x: number, y: number): number {
    return onPlatform(x, y) ? PLATFORM.z : nearest(x, y).height;
  }
}

const VERTEX = /* glsl */ `
  attribute vec3 place;     /* meters along the way, from -1 to 1 across it, and how much of it there is */
  varying vec3 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = place;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** The souls flow down, so against the direction of the way. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  varying vec3 vPlace;
  #include <fog_pars_fragment>
  void main() {
    float along = vPlace.x + time * 3.2;
    float across = vPlace.y * 12.5;
    float bend = texture2D(noise, vec2(along * 0.008, across * 0.03)).r;
    float broad = texture2D(noise, vec2(along * 0.013, across * 0.085 + bend * 0.35)).r;
    float fine = texture2D(noise, vec2(along * 0.027 + time * 0.03, across * 0.31 + bend * 0.8)).r;
    float streaks = smoothstep(0.5, 0.72, broad * 0.45 + fine * 0.55);
    float glints = smoothstep(0.6, 0.76, fine) * smoothstep(0.5, 0.68, broad);
    float side = abs(vPlace.y);
    #ifdef IS_VEIL
      gl_FragColor = vec4(vec3(0.16, 0.42, 0.56) * (0.35 + streaks * 1.1), (0.08 + streaks * 0.5) * vPlace.z);
    #else
      float rim = smoothstep(0.62, 0.97, side + (broad - 0.5) * 0.5);
      vec3 water = mix(vec3(0.018, 0.045, 0.085), vec3(0.04, 0.12, 0.18), smoothstep(0.32, 0.7, broad));
      water += vec3(0.1, 0.38, 0.52) * streaks * (0.15 + rim * 0.7) + vec3(0.6, 0.78, 0.85) * glints * 0.42 + vec3(0.03, 0.17, 0.24) * rim;
      float ragged = side + (fine - 0.5) * 0.16;
      gl_FragColor = vec4(water, (0.9 + glints * 0.1) * smoothstep(1.0, 0.93, ragged));
    #endif
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function band(rows: (index: number) => { position: Vector3; across: number; share: number }[]): BufferGeometry {
  const [positions, places, indices]: number[][] = [[], [], []];
  let along = 0;
  points.forEach((_, index) => {
    if (index > 0) along += length(index - 1, index) * METERS;
    const row = rows(index);
    for (const { position, across, share } of row) {
      positions.push(...position.toArray());
      places.push(along, across, share);
    }
    if (index === STEPS) return;
    for (let column = 0; column < row.length - 1; column++) {
      const start = index * row.length + column;
      indices.push(start, start + 1, start + row.length, start + 1, start + row.length + 1, start + row.length);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("place", new BufferAttribute(new Float32Array(places), 3));
  geometry.setIndex(indices);
  return geometry;
}

/** A place in the scene, some inches to the side of the middle and some meters below it */
function beside(index: number, distance: number, down: number): Vector3 {
  const { x, y, z } = points[index];
  const [east, north] = sides[index];
  return toScene([x + east * distance, y + north * distance, z]).add(new Vector3(0, -down, 0));
}

function buildWater(noise: Texture): Parts {
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time: { value: 0 } };
  const material = (isVeil: boolean) => {
    const own = new ShaderMaterial({ uniforms: UniformsUtils.clone(UniformsLib.fog), defines: isVeil ? { IS_VEIL: "" } : {}, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: !isVeil, side: DoubleSide, fog: true, blending: isVeil ? AdditiveBlending : NormalBlending });
    Object.assign(own.uniforms, { noise: uniforms.noise, time: uniforms.time });
    return own;
  };
  const object = new Group();
  const water = new Mesh(band((index) => PROFILE.map(([across, down]) => ({ position: beside(index, across * HALF_WIDTH, down), across, share: 1 }))), material(false));
  water.renderOrder = -1;
  object.add(water);
  /* some of it falls down at both sides */
  const veil = material(true);
  for (const side of [-1, 1]) {
    object.add(new Mesh(band((index) => [0, 0.35, 0.7, 1].map((part) => ({ position: beside(index, side * (HALF_WIDTH * (0.93 + part * 0.09)), 0.6 + part * (6 + 3.5 * Math.sin(index * 0.37 + side))), across: side * (0.8 + part * 0.9), share: (1 - part) * 0.9 }))), veil));
  }
  return { object, update: (time) => void (uniforms.time.value = time / 1000) };
}

/** Rocks that stand alone between the bends: the place in the game, how wide they are and how far they are above the mist, in meters */
const PEAKS: [x: number, y: number, width: number, height: number][] = [[1050, 1900, 46, 118], [2300, 2300, 34, 96], [-3600, -4700, 44, 88], [-4700, -5600, 30, 62], [-7100, 3600, 30, 70], [900, 3300, 30, 82]];

/** Stones at both sides of the way. High ones are far away from it, and those that are near do not reach up to it. */
function planRocks(): { place: Vector3; size: Vector3; isPeak: boolean; hasTree: boolean }[] {
  const random = createRandom(77);
  const ground = -MIST * METERS;
  const rocks = PEAKS.flatMap(([x, y, width, height]) => {
    const middle = toScene([x, y, 0]);
    return [1, 0.62, 0.5, 0.4].map((part, index) => {
      const angle = index * 2.2 + x;
      const away = index === 0 ? 0 : width * 0.42;
      return { place: new Vector3(middle.x + Math.cos(angle) * away, ground, middle.z + Math.sin(angle) * away), size: new Vector3(width * part, height * (index === 0 ? 1 : part * 1.1), width * part), isPeak: index < 2, hasTree: index > 1 };
    });
  });
  for (const [from, to, step, low, high] of [[27, 42, 5, -26, -5], [52, 84, 7, 4, 46]]) {
    for (let index = 0; index <= STEPS; index += step) {
      for (const side of [-1, 1]) {
        const away = from + random() * (to - from);
        const place = beside(index, (side * (HALF_WIDTH * METERS + away)) / METERS, 0);
        const [x, y] = [place.x / METERS, -place.z / METERS];
        const width = 15 + random() * 17 + (low > 0 ? 9 : 0);
        const height = place.y + low + random() * (high - low) - ground;
        const isFree = nearest(x, y).distance * METERS > HALF_WIDTH * METERS + from * 0.8 + width * 0.2 && Math.hypot(x - PLATFORM.x, y - PLATFORM.y) * METERS > PLATFORM.radius * METERS + 12 + width / 2;
        if (!isFree || height < 8) continue;
        rocks.push({ place: place.setY(ground), size: new Vector3(width, height, width * (0.7 + random() * 0.5)), isPeak: random() < 0.12, hasTree: low < 0 && random() < 0.55 });
      }
    }
  }
  /* the cave at the end leads to the hall of Dhuum */
  const last = beside(STEPS - 8, 0, 0);
  for (const [across, up, width, height] of [[-17, -40, 20, 62], [17, -40, 21, 66], [0, 8.5, 34, 22], [-30, -50, 30, 96], [30, -50, 30, 104], [-8, 18, 28, 34], [12, 20, 26, 38]]) rocks.push({ place: new Vector3(last.x + 6, last.y + up, last.z + across), size: new Vector3(24, height, width), isPeak: false, hasTree: false });
  return rocks;
}

const SHAPES = 5;

function buildRocks(rooms: Disc[]): Group {
  const group = new Group();
  const random = createRandom(5);
  const rocks = planRocks().map((rock) => ({ ...rock, shape: Math.floor(random() * SHAPES), turn: random() * Math.PI * 2, tint: 0.8 + random() * 0.4 }));
  const shapes = Array.from({ length: SHAPES }, (_, index) => soften(crag(1, 1, 1, 40 + index * 3, 12 + index, 9)).translate(0, 0.42, 0));
  const roomOf = ({ x, z }: Vector3) => rooms.reduce((best, room) => (Math.hypot(room.x * METERS - x, -room.y * METERS - z) < Math.hypot(best.x * METERS - x, -best.y * METERS - z) ? room : best));
  const trees: Matrix4[] = [];
  /* a rock disappears where the camera looks through it at the way */
  for (const room of rooms) {
    const middle = toScene([room.x, room.y, 0]);
    const slate = clearView(addRelief(new MeshStandardMaterial({ color: 0x34434d, roughness: 1 }), { contrast: 0.95, depth: 1.4, grain: [1, 0.22, 1], cover: { color: 0x35401f, amount: 0.34, size: 6 } }), middle);
    const pale = clearView(addRelief(new MeshStandardMaterial({ color: 0x685b52, roughness: 1 }), { contrast: 0.9, depth: 1.4, grain: [1, 0.3, 1], cover: { color: 0xb9c8d0, amount: 0.3, size: 9 } }), middle);
    for (const isPeak of [false, true]) {
      shapes.forEach((geometry, shape) => {
        const own = rocks.filter((rock) => rock.isPeak === isPeak && rock.shape === shape && roomOf(rock.place) === room);
        if (own.length === 0) return;
        const mesh = new InstancedMesh(geometry, isPeak ? pale : slate, own.length);
        own.forEach(({ place, size, turn, tint }, index) => {
          mesh.setMatrixAt(index, new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, turn), size));
          mesh.setColorAt(index, new Color().setScalar(tint));
        });
        mesh.receiveShadow = true;
        group.add(mesh);
      });
    }
  }
  for (const { place, size, hasTree, turn } of rocks) if (hasTree) trees.push(new Matrix4().compose(place.clone().add(new Vector3(0, size.y * 0.83, 0)), new Quaternion().setFromAxisAngle(UP, turn), new Vector3().setScalar(3.2 + (turn % 1) * 2.4)));
  for (const mesh of scatter("deadTrees", 0xa8977a, trees, new Vector3(1e5, 0, 1e5), random)) group.add(mesh);
  return group;
}

/** Everything that is around the river, so that the cliffs do not go through its bends */
function valley(): Outline {
  return Array.from({ length: 120 }, (_, index) => {
    const angle = (index / 120) * Math.PI * 2;
    return [-2100 + Math.cos(angle) * 11_800, -900 + Math.sin(angle) * 6900];
  });
}

export function planRiver(theme: Theme): StagePlan {
  const step = Math.round((ROOM_STEP * STEPS) / points.reduce((sum, _, index) => sum + (index > 0 ? length(index - 1, index) : 0), 0));
  const rooms: Disc[] = [PLATFORM, ...points.filter((_, index) => index % step === Math.round(step * 0.55)).map(({ x, y }) => ({ x, y, radius: ROOM_RADIUS }))];
  const left = points.map(({ x, y }, index): [number, number] => [x + sides[index][0] * HALF_WIDTH, y + sides[index][1] * HALF_WIDTH]);
  const right = points.map(({ x, y }, index): [number, number] => [x - sides[index][0] * HALF_WIDTH, y - sides[index][1] * HALF_WIDTH]);
  const platform = roundBlueprint(PLATFORM.x, PLATFORM.y, PLATFORM.radius);
  return {
    blueprint: combineBlueprints([platform, outlineBlueprint([...right, ...left.reverse()])]),
    surroundings: outlineBlueprint(valley()),
    theme,
    floor: new RiverFloor(),
    samples: points.map(({ x, y, z }) => [x, y, z]),
    rooms,
    isWay: true,
    buildGround: (_, style: FixtureStyle) => {
      const water = buildWater(style.detail);
      const object = new Group();
      object.add(water.object, buildPlatform(platform, new Floor([[PLATFORM.x, PLATFORM.y, PLATFORM.z]], platform, true), theme.platform), buildRocks(rooms));
      return { object, update: water.update };
    },
  };
}
