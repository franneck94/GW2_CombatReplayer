/* The hexagons of Cardinal Adina: high columns of stone. They jump, become pillars, and fall away. Next to gaps their sides have cracks full of light. */
import { Color, InstancedBufferAttribute, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { createDetailTexture } from "../floor-texture.ts";
import type { Fixture } from "../../../replay/model.ts";
import { turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS, toScene } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, instances, stateOf, type Parts } from "./parts.ts";

/** In inches. The logged height is that of their bottom. */
const RADIUS = 64;
const HEIGHT = 431;
/** In meters */
const PILLAR = 5.4;
const FALL = 34;
const CENTER = [14_909, -1472];
const CENTER_RADIUS = 130;

const BASALT = new Color(0x7d4a33);
const MOSS = new Color(0x5e5c34);
const LIGHT_SECONDS = 0.4;
const UP = new Vector3(0, 1, 0);

/** Another stone for the sides than for the top. The height is that of the whole column. */
function withSides(material: MeshStandardMaterial, height: number): MeshStandardMaterial {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  const noise = createDetailTexture();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.sideNoise = { value: noise };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glow;\nvarying float vGlow;\nvarying vec3 vColumn;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;\nvColumn = vec3(position.xz + instanceMatrix[3].xz, position.y);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D sideNoise;\nvarying float vGlow;\nvarying vec3 vColumn;")
      .replace("#include <color_fragment>", `#include <color_fragment>
      float side = smoothstep(${(height - 0.05).toFixed(3)}, ${(height - 0.2).toFixed(3)}, vColumn.z);
      float broad = texture2D(sideNoise, vec2(vColumn.x + vColumn.y * 0.7, vColumn.z * 0.6) * 0.12).r;
      float fine = texture2D(sideNoise, vec2(vColumn.y - vColumn.x * 0.5, vColumn.z * 0.7) * 0.21 + 0.3).r;
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.72 + 0.6 * fine), vec3(0.052, 0.054, 0.063) * (0.4 + broad * 1.3), side);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      float crack = 1.0 - smoothstep(0.0, 0.045, abs(broad * 0.55 + fine * 0.45 - 0.5));
      totalEmissiveRadiance += vec3(1.0, 0.46, 0.02) * crack * side * vGlow * 1.7;`);
  };
  material.customProgramCacheKey = () => `with sides ${key}`;
  return material;
}

/** Its last animation says whether it is next to a gap. */
function glowOf(fixture: Fixture, time: number): number {
  const { name, since } = stateOf(fixture, time);
  const isLit = name.endsWith("gl") || name.endsWith("glow") || name === "up" || name.startsWith("damage");
  return isLit ? Math.min(1, since / LIGHT_SECONDS) : 0;
}

/** How far it is above its usual place in meters, and how bright it is */
function poseOf(fixture: Fixture, time: number): { rise: number; light: number } {
  const { name, since } = stateOf(fixture, time);
  switch (name) {
    case "autoattack":
    case "autoattackgl": {
      /* a shock wave runs through the tiles: the ones that it reaches jump and light up, so that it can be followed */
      const jump = Math.sin(Math.min(1, since / 0.7) * Math.PI);
      return { rise: jump, light: 1 + jump * 1.6 };
    }
    case "up":
      return { rise: ease(since / 0.45) * PILLAR, light: 1 };
    case "damagea":
      return { rise: PILLAR + Math.sin(since * 40) * 0.03, light: 1.15 };
    case "damageb":
      return { rise: (1 - ease(since / 0.8)) * PILLAR, light: 1.15 };
    case "offngone":
      return { rise: -((since / 1.6) ** 2) * FALL, light: 0.8 };
    case "restore":
    case "restoreglow":
      return { rise: -(1 - ease(since / 1.6)) * FALL * 0.4, light: 1 };
    default:
      return { rise: 0, light: 1 };
  }
}

export function buildTiles(fixtures: Fixture[]): Parts {
  const [radius, height] = [RADIUS * METERS, HEIGHT * METERS];
  const column = turned([[radius * 0.985, 0], [radius * 0.985, height - 0.12], [radius * 0.9, height], [0, height]], 6, Math.PI / 6);
  const material = withSides(addRelief(new MeshStandardMaterial({ roughness: 0.92, flatShading: true }), { contrast: 0.95 }), height);
  const random = createRandom(29);
  const tiles = fixtures.map((fixture) => {
    const [x, y, z] = fixture.path.points;
    const isCenter = Math.hypot(x - CENTER[0], y - CENTER[1]) < CENTER_RADIUS;
    return {
      fixture,
      place: toScene([x, y, z]),
      turn: new Quaternion().setFromAxisAngle(UP, fixture.facing.values[0] ?? 0),
      color: (isCenter ? MOSS : BASALT).clone().multiplyScalar(0.72 + random() * 0.6),
    };
  });
  const glow = new InstancedBufferAttribute(new Float32Array(tiles.length), 1);
  column.setAttribute("glow", glow);
  const object = instances(column, material, tiles.map(() => new Matrix4()));
  const [matrix, scale, place, color] = [new Matrix4(), new Vector3(1, 1, 1), new Vector3(), new Color()];
  return {
    object,
    update: (time) => {
      tiles.forEach((tile, index) => {
        const { rise, light } = poseOf(tile.fixture, time);
        const isGone = rise < -FALL;
        object.setMatrixAt(index, matrix.compose(place.copy(tile.place).setY(tile.place.y + rise), tile.turn, scale.setScalar(isGone ? 0 : 1)));
        object.setColorAt(index, color.copy(tile.color).multiplyScalar(light));
        glow.setX(index, glowOf(tile.fixture, time));
      });
      glow.needsUpdate = true;
      object.instanceMatrix.needsUpdate = true;
      if (object.instanceColor) object.instanceColor.needsUpdate = true;
    },
  };
}
