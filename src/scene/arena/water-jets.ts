/* Jets of water that roll up at their upper end. They carry the platforms of the Twin Largos and throw players up to the next one. */
import { CatmullRomCurve3, CircleGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshStandardMaterial, ShaderMaterial, TubeGeometry, UniformsLib, UniformsUtils, Vector3, type BufferAttribute, type BufferGeometry, type Texture } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { join, ring, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";

type Point = [x: number, y: number, z: number];

const CARRIERS = 9;

const VERTEX = /* glsl */ `
  varying vec2 vFlow;
  varying vec3 vOwnNormal;
  varying float vSeed;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vFlow = uv;
    mat4 place = modelMatrix * instanceMatrix;
    vSeed = fract(dot(instanceMatrix[3].xz + instanceMatrix[0].xz * 3.0, vec2(0.137, 0.271)));
    vOwnNormal = normalize(mat3(place) * normal);
    vec4 mvPosition = viewMatrix * place * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** The flow is in meters along the jet, and from 0 to 1 around it. It gets white further up. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  uniform float reach;
  uniform vec3 deep;
  uniform vec3 foam;
  varying vec2 vFlow;
  varying vec3 vOwnNormal;
  varying float vSeed;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float up = clamp(vFlow.x / reach, 0.0, 1.0);
    float threads = texture2D(noise, vec2(vFlow.y * 1.6 + vSeed, vFlow.x * 0.035 - time * 0.42)).r * 0.6 + texture2D(noise, vec2(vFlow.y * 3.7 - vSeed, vFlow.x * 0.09 - time * 0.7)).r * 0.4;
    float light = 0.62 + 0.38 * max(0.0, dot(normalize(vOwnNormal) * (gl_FrontFacing ? 1.0 : -1.0), normalize(vec3(0.3, 1.0, 0.3))));
    float white = smoothstep(0.62 - up * 0.42, 0.8 - up * 0.3, threads);
    vec3 color = mix(deep, foam, white) * light;
    float alpha = (0.5 + white * 0.45 + up * 0.15) * smoothstep(0.0, 0.03, up) * smoothstep(0.18, 0.4, threads + up * 0.3);
    gl_FragColor = vec4(color, min(0.96, alpha));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** White water that spreads where a jet comes out */
const SPLASH = FRAGMENT.replace(/float up = [\s\S]*min\(0\.96, alpha\)\);/, `
    vec2 place = vFlow * 2.0 - 1.0;
    float away = length(place);
    float turn = atan(place.y, place.x) / 6.283185;
    float drops = texture2D(noise, vec2(turn * 4.0, away * 0.7 - time * 0.12 + vSeed)).r * 0.55 + texture2D(noise, place * 0.9 + time * 0.03).r * 0.45;
    gl_FragColor = vec4(foam * 0.85, smoothstep(0.52, 0.7, drops) * smoothstep(1.0, 0.45, away) * 0.8);`);

/** A tube with its own radius at each point. The first number of its flow is the way along it in meters. */
function jet(points: Point[], radii: number[], sides: number): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)), false, "centripetal");
  const steps = (points.length - 1) * 5;
  const geometry = new TubeGeometry(curve, steps, 1, sides);
  const { position, uv } = geometry.attributes;
  const [length, corner] = [curve.getLength(), new Vector3()];
  for (let step = 0; step <= steps; step++) {
    const place = curve.getPointAt(step / steps);
    const at = (step / steps) * (radii.length - 1);
    const radius = radii[Math.floor(at)] * (1 - (at % 1)) + radii[Math.ceil(at)] * (at % 1);
    for (let side = 0; side <= sides; side++) {
      const index = step * (sides + 1) + side;
      corner.fromBufferAttribute(position as BufferAttribute, index).sub(place).multiplyScalar(radius).add(place);
      position.setXYZ(index, corner.x, corner.y, corner.z);
      uv.setX(index, (step / steps) * length);
    }
  }
  return geometry;
}

/** The end of a jet: a spiral in the plane of the x axis and y axis, from a place on. It rolls outwards. */
function curl([x, y]: [number, number], size: number, turns = 1.15): Point[] {
  return Array.from({ length: 9 }, (_, index): Point => {
    const part = (index + 1) / 9;
    const [angle, radius] = [Math.PI - part * turns * Math.PI * 2, size * (1 - part * 0.72)];
    return [x + size + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 0];
  });
}

function waterMaterial(noise: Texture, fragment: string, reach: number, color = 0x2f5f98): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time: { value: 0 }, reach: { value: reach }, deep: { value: new Color(color) }, foam: { value: new Color(0xe2f2fb) } },
    vertexShader: VERTEX, fragmentShader: fragment, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
  });
}

export interface Jets {
  object: Group;
  /** In seconds */
  update(time: number): void;
}

function jets(shape: BufferGeometry, places: Matrix4[], splashes: Matrix4[], reach: number, noise: Texture, color?: number): Jets {
  const [water, splash] = [waterMaterial(noise, FRAGMENT, reach, color), waterMaterial(noise, SPLASH, 1)];
  const object = new Group();
  for (const [geometry, material, matrices] of [[shape, water, places], [new CircleGeometry(1, 24).rotateX(-Math.PI / 2), splash, splashes]] as const) {
    const mesh = new InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    object.add(mesh);
  }
  return { object, update: (time) => void (water.uniforms.time.value = splash.uniforms.time.value = time) };
}

/** Below a platform, whose underside is at the origin. They come out of the water, which is lower by the height. The radius is that of the platform. */
export function buildCarriers(radius: number, height: number, noise: Texture): Jets {
  const size = radius * 0.14;
  const [start, end]: [number, number][] = [[radius * 0.24, -height], [radius * 0.72, -size * 1.5]];
  const points: Point[] = [[start[0], start[1], 0], [radius * 0.27, -height * 0.68, 0], [radius * 0.36, -height * 0.34, 0], [radius * 0.54, -height * 0.11, 0], [end[0], end[1], 0], ...curl(end, size)];
  const shape = jet(points, [1.15, 1.05, 1.1, 1.3, 1.35, 1.2, 0.95, 0.6, 0.12], 9);
  const places = Array.from({ length: CARRIERS }, (_, index) => new Matrix4().makeRotationY(((index + 0.5) / CARRIERS) * Math.PI * 2));
  return jets(shape, places, [new Matrix4().makeScale(radius * 0.5, 1, radius * 0.5).setPosition(0, -height + 0.05, 0)], height, noise);
}

/** Water that falls out of something, along points with a radius for each. The foam is where it falls into other water. */
export function buildPours(points: Point[], radii: number[], places: Matrix4[], foam: Matrix4[], noise: Texture, color = 0x3f9aa2): Jets {
  const shape = jet(points, radii, 10);
  return jets(shape, places, foam, points.slice(1).reduce((sum, point, index) => sum + Math.hypot(...point.map((value, axis) => value - points[index][axis])), 0), noise, color);
}

/** Each one stands on a round plate that swims on the water. */
export function buildLifts(places: Vector3[], height: number, noise: Texture): Jets {
  const arm = (turn: number, from: number, lean: number, size: number) => {
    const top: [number, number] = [lean, height * from];
    return jet([[0, height * 0.12, 0], [0.12, height * from * 0.55, 0], [lean * 0.45, height * from * 0.86, 0], [top[0], top[1], 0], ...curl(top, size)], [0.4, 0.6, 0.95, 1.1, 0.95, 0.75, 0.5, 0.12], 8).rotateY(turn);
  };
  const shape = mergeGeometries([jet([[0, 0, 0], [0.05, height * 0.5, 0], [0, height * 0.82, 0.1]], [0.45, 0.75, 1.35, 1.1], 10), arm(0.3, 0.92, 0.6, 1.5), arm(2.5, 0.8, 0.5, 1.7), arm(4.4, 0.98, 0.4, 1.3), arm(5.6, 0.62, 0.5, 1.1)])!;
  const matrices = places.map(({ x, y, z }, index) => new Matrix4().makeRotationY(index * 1.9).setPosition(x, y, z));
  const result = jets(shape, matrices, places.map(({ x, y, z }) => new Matrix4().makeScale(3.4, 1, 3.4).setPosition(x, y + 0.06, z)), height, noise);
  const plate = join(rod(1.55, 1.65, 0.22, 24), ring(1.5, 0.12).rotateX(Math.PI / 2).translate(0, 0.14, 0), ring(0.95, 0.07).rotateX(Math.PI / 2).translate(0, 0.13, 0));
  const plates = new InstancedMesh(plate, addRelief(new MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.7, metalness: 0.2 })), places.length);
  places.forEach(({ x, y, z }, index) => plates.setMatrixAt(index, new Matrix4().setPosition(x, y + 0.08, z)));
  result.object.add(plates);
  return result;
}
