/* The platforms of Qadim: they fly around the arena, burn, fall and come back. */
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, ShaderMaterial, Shape, ShapeGeometry, Vector2, type Texture } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { polygonBlueprint } from "../blueprint.ts";
import { Floor } from "../heights.ts";
import { buildPlatform } from "../platform.ts";
import { ease, follow, heightOf, stateOf, type FixtureStyle, type MovingGround, type Parts } from "./parts.ts";

/** From the middle to a corner, in inches. A bit less than in the game, so that there is a gap between them. */
const RADIUS = 1112;
const CORNERS = [0, 1, 2].map((corner): [number, number] => [Math.cos((corner * Math.PI * 2) / 3) * RADIUS, Math.sin((corner * Math.PI * 2) / 3) * RADIUS]);
const FALL_SECONDS = 2.2;
const RISE_SECONDS = 2;
/** In meters */
const FALL = 26;

const WARNING = 0xf0421a;
const FLAMES = 0xe0120e;

/** A burning platform is red like glass in front of a fire, so that its pattern can still be seen. Flames run along its edges. */
function createBlaze(noise: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { noise: { value: noise }, time: { value: 0 }, color: { value: new Color() }, strength: { value: 0 }, side: { value: (RADIUS / 2) * METERS } },
    vertexShader: /* glsl */ `
      varying vec2 vPlace;
      void main() {
        vPlace = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D noise;
      uniform float time;
      uniform vec3 color;
      uniform float strength;
      uniform float side;
      varying vec2 vPlace;
      void main() {
        float inside = side - max(-vPlace.x, max(dot(vPlace, vec2(0.5, 0.8660254)), dot(vPlace, vec2(0.5, -0.8660254))));
        float slow = texture2D(noise, vPlace * 0.03 + time * vec2(0.012, 0.008)).r;
        float quick = texture2D(noise, vPlace * 0.16 - time * vec2(0.07, 0.11)).r;
        float flames = smoothstep(1.7, 0.1, inside - (quick - 0.45) * 2.6);
        vec3 glow = mix(color * (0.75 + slow * 0.5), vec3(1.0, 0.72, 0.18), flames);
        gl_FragColor = vec4(glow, strength * mix(0.78, 0.95, flames));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

/** Whether it is there, how far below its place in meters, and how much it glows */
function poseOf(fixture: Fixture, time: number): { isThere: boolean; depth: number; glow: number; color: number } {
  const { name, since } = stateOf(fixture, time);
  switch (name) {
    case "warning":
      return { isThere: true, depth: 0, glow: Math.min(1, since * 2) * (0.55 + 0.3 * Math.sin(since * 6)), color: WARNING };
    case "danger":
      return { isThere: true, depth: 0, glow: Math.min(1, since * 2), color: FLAMES };
    case "destroy":
      return { isThere: since < FALL_SECONDS, depth: (since / FALL_SECONDS) ** 2 * FALL, glow: 0.8, color: WARNING };
    case "rebuild":
      return { isThere: true, depth: (1 - ease(since / RISE_SECONDS)) * FALL * 0.5, glow: 0, color: FLAMES };
    default:
      return { isThere: true, depth: 0, glow: 0, color: FLAMES };
  }
}

function groundOf(fixture: Fixture): MovingGround {
  const place = new Group();
  return {
    level: heightOf(fixture, 0),
    heightAt: (time) => heightOf(fixture, time) + poseOf(fixture, time).depth / METERS,
    contains: (x, y, time) => {
      if (!poseOf(fixture, time).isThere) return false;
      follow(place, fixture, time);
      const [east, north] = [x - place.position.x / METERS, y + place.position.z / METERS];
      /* inside of a triangle it is not far from the middle in the direction of any side */
      return [1, 3, 5].every((side) => {
        const direction = place.rotation.y + (side * Math.PI) / 3;
        return east * Math.cos(direction) + north * Math.sin(direction) < RADIUS / 2;
      });
    },
  };
}

export function buildTriangles(fixtures: Fixture[], { theme, detail }: FixtureStyle): Parts {
  const object = new Group();
  const blueprint = polygonBlueprint(CORNERS);
  const model = buildPlatform(blueprint, new Floor([[0, 0, 0]], blueprint, true), theme.platform);
  const surface = new ShapeGeometry(new Shape(CORNERS.map(([x, y]) => new Vector2(x * METERS, y * METERS)))).rotateX(-Math.PI / 2);
  /* from a low platform the higher ones can be seen from below */
  const bottom = surface.clone().scale(0.97, 1, 0.97).translate(0, -theme.platform.depth * METERS, 0);
  model.add(new Mesh(bottom, addRelief(new MeshStandardMaterial({ color: theme.platform.wall, roughness: 1, side: DoubleSide }), { contrast: 0.8 })));
  const glow = surface.translate(0, 0.06, 0);
  const platforms = fixtures.map((fixture) => {
    const heat = new Mesh(glow, createBlaze(detail));
    const group = new Group();
    group.add(model.clone(), heat);
    object.add(group);
    return { fixture, group, heat };
  });
  return {
    object,
    grounds: fixtures.map(groundOf),
    update: (time) => {
      for (const { fixture, group, heat } of platforms) {
        const { isThere, depth: sunk, glow: strength, color } = poseOf(fixture, time);
        group.visible = isThere;
        if (!isThere) continue;
        follow(group, fixture, time);
        group.position.y -= sunk;
        heat.visible = strength > 0;
        const { uniforms } = heat.material as ShaderMaterial;
        uniforms.time.value = time / 1000;
        uniforms.strength.value = strength;
        uniforms.color.value.set(color);
      }
    },
  };
}
