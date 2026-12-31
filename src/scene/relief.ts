/* Fine structures of all surfaces, like stone, bark or metal. They change the color, and they catch the light like something that is not flat. */
import { Color, Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, type MeshStandardMaterial } from "three";
import { createSpaceNoise } from "./arena/random.ts";

/** Of the noise in each direction. It repeats after that. */
const SIZE = 64;
/** So that the steepest places still fit into a byte */
const STEEPNESS = 5;

export interface Relief {
  /** How much lighter and darker some places are, from 0 to about 1 */
  contrast?: number;
  /** How rough it looks in the light, 1 for stone */
  depth?: number;
  /** It moves with the surface, as it is a body. Otherwise it has its place in the scene. */
  isBody?: boolean;
  /** Something that lies or grows on what faces up, like moss, sand or snow. The amount is from 0 to 1, and the size is that of its patches in meters. */
  cover?: { color: number; amount: number; size?: number };
  /** Horizontal layers in another color, each as high as the size in meters */
  layers?: { color: number; size: number };
  /** Smaller numbers stretch everything in this direction, like the grain of wood. */
  grain?: [x: number, y: number, z: number];
}

let volume: Data3DTexture | undefined;

/** A block of noise with its slope in each direction as red, green and blue, and its height as alpha */
function reliefVolume(): Data3DTexture {
  if (volume) return volume;
  const soft = createSpaceNoise(5, 4, 4);
  const cracks = createSpaceNoise(9, 5, 3);
  const heights = new Float32Array(SIZE ** 3);
  for (let index = 0; index < heights.length; index++) {
    const [x, y, z] = [(index % SIZE) / SIZE, (Math.floor(index / SIZE) % SIZE) / SIZE, Math.floor(index / SIZE ** 2) / SIZE];
    /* thin and deep where the second noise is in its middle */
    const crack = Math.max(0, 1 - Math.abs(cracks(x, y, z) - 0.5) * 9);
    heights[index] = soft(x, y, z) - crack ** 2 * 0.17;
  }
  const at = (x: number, y: number, z: number) => heights[((z + SIZE) % SIZE) * SIZE ** 2 + ((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  const data = new Uint8Array(heights.length * 4);
  const toByte = (value: number) => Math.min(255, Math.max(0, Math.round(value * 255)));
  for (let index = 0; index < heights.length; index++) {
    const [x, y, z] = [index % SIZE, Math.floor(index / SIZE) % SIZE, Math.floor(index / SIZE ** 2)];
    const slopes = [at(x + 1, y, z) - at(x - 1, y, z), at(x, y + 1, z) - at(x, y - 1, z), at(x, y, z + 1) - at(x, y, z - 1)];
    slopes.forEach((slope, axis) => (data[index * 4 + axis] = toByte(slope * STEEPNESS * 0.5 + 0.5)));
    data[index * 4 + 3] = toByte((heights[index] - 0.5) * 1.9 + 0.5);
  }
  volume = new Data3DTexture(data, SIZE, SIZE, SIZE);
  volume.wrapS = volume.wrapT = volume.wrapR = RepeatWrapping;
  volume.magFilter = LinearFilter;
  volume.minFilter = LinearMipmapLinearFilter;
  volume.generateMipmaps = true;
  volume.needsUpdate = true;
  return volume;
}

/* On a body it has the place before bones move it, so that it does not slide over the skin. */
const VERTEX = /* glsl */ `
  #include <project_vertex>
  mat4 reliefMatrix = modelMatrix;
  #ifdef USE_INSTANCING
    reliefMatrix = modelMatrix * instanceMatrix;
  #endif
  vReliefPlace = mix((reliefMatrix * vec4(transformed, 1.0)).xyz, position * length(reliefMatrix[0].xyz), reliefOnBody);`;

const COMMON = /* glsl */ `
  #include <common>
  varying vec3 vReliefPlace;
  uniform highp sampler3D reliefMap;
  uniform float reliefContrast;
  uniform float reliefDepth;
  uniform float reliefOnBody;
  uniform vec3 coverColor;
  uniform float coverAmount;
  uniform float coverSize;
  uniform vec3 layerColor;
  uniform float layerSize;
  uniform vec3 reliefGrain;
  uniform mat3 normalMatrix;
  /* a floor cuts through the noise at an angle, so nobody can see that it repeats */
  const mat3 reliefTurn = mat3(0.3985, 0.8677, -0.2971, -0.3897, 0.4534, 0.8016, 0.8303, -0.2037, 0.5188);
  vec3 reliefToView(vec3 direction) {
    return reliefOnBody > 0.5 ? normalMatrix * direction / length(normalMatrix[0]) : mat3(viewMatrix) * direction;
  }`;

/** In several sizes, from cliffs to grains of sand. A slope is a direction, so it has to turn back again. */
const COLOR = /* glsl */ `
  #include <map_fragment>
  vec3 reliefPlace = reliefTurn * (vReliefPlace * reliefGrain);
  vec4 reliefHuge = texture(reliefMap, reliefPlace / 23.0);
  vec4 reliefLarge = texture(reliefMap, reliefPlace / 5.3 + 0.37);
  vec4 reliefMiddle = texture(reliefMap, reliefPlace / 1.37 + 0.71, -0.5);
  vec4 reliefFine = texture(reliefMap, reliefPlace / 0.41, -0.5);
  float reliefHeight = reliefHuge.a * 0.22 + reliefLarge.a * 0.3 + reliefMiddle.a * 0.28 + reliefFine.a * 0.2;
  vec3 reliefSlope = (reliefHuge.rgb * 0.5 + reliefLarge.rgb * 0.9 + reliefMiddle.rgb * 0.9 + reliefFine.rgb * 0.6 - 1.45) * reliefTurn * reliefGrain;
  if (layerSize > 0.0) {
    float layer = abs(fract(vReliefPlace.y / layerSize + reliefHuge.a * 1.6 + reliefLarge.a * 0.35) - 0.5) * 2.0;
    diffuseColor.rgb = mix(diffuseColor.rgb, layerColor, smoothstep(0.35, 0.75, layer + (reliefMiddle.a - 0.5) * 0.5) * 0.8);
  }
  diffuseColor.rgb *= 1.0 + (reliefHeight - 0.5) * reliefContrast * 2.4;`;

const NORMAL = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 slopeInView = reliefToView(reliefSlope);
  if (coverAmount > 0.0) {
    float facesUp = dot(normal, normalize(reliefToView(vec3(0.0, 1.0, 0.0))));
    float coverNoise = texture(reliefMap, reliefPlace / coverSize + 0.37).a + texture(reliefMap, reliefPlace / (coverSize * 0.26) + 0.71, -0.5).a - 1.0;
    float cover = smoothstep(0.0, 0.16, facesUp - 1.0 + coverAmount + coverNoise * 0.45);
    diffuseColor.rgb = mix(diffuseColor.rgb, coverColor * (0.72 + reliefFine.a * 0.56), cover);
    slopeInView *= 1.0 - cover * 0.5;
  }
  normal = normalize(normal - (slopeInView - normal * dot(slopeInView, normal)) * reliefDepth);`;

export function addRelief(material: MeshStandardMaterial, { contrast = 0.55, depth = 1, isBody = false, cover, layers, grain = [1, 1, 1] }: Relief = {}): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    /* not a part of the code, as materials with the same code share it */
    Object.assign(shader.uniforms, {
      reliefMap: { value: reliefVolume() },
      reliefContrast: { value: contrast },
      reliefDepth: { value: depth },
      reliefOnBody: { value: Number(isBody) },
      coverColor: { value: new Color(cover?.color ?? 0) },
      coverAmount: { value: cover?.amount ?? 0 },
      coverSize: { value: cover?.size ?? 5.3 },
      layerColor: { value: new Color(layers?.color ?? 0) },
      layerSize: { value: layers?.size ?? 0 },
      reliefGrain: { value: grain },
    });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vReliefPlace;\nuniform float reliefOnBody;").replace("#include <project_vertex>", VERTEX);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", COMMON).replace("#include <map_fragment>", COLOR).replace("#include <normal_fragment_maps>", NORMAL);
  };
  return material;
}
