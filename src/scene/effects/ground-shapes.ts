/* The areas on the ground: warnings before an attack, puddles, and the wells and symbols of players */
import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, NormalBlending, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type Texture } from "three";
import type { GroundShape } from "../../replay/model.ts";
import { doughnutAt, radiusAt, turnAt } from "../../replay/shapes.ts";
import { indexAt } from "../../replay/tracks.ts";
import type { Drape } from "../arena/drape.ts";
import { METERS } from "../space.ts";
import { VINE_LENGTH, VineWalls } from "./vine-walls.ts";

const MAX_SHAPES = 1024;
const UP = new Vector3(0, 1, 0);
/** Slightly above the ground, each one a bit higher than the one before */
const LIFT = 0.035;
const FADE = 180;
/** How many parts a shape has in each direction on an uneven floor, and how far it is above it */
const DRAPE_PARTS = 22;
const DRAPE_LIFT = 0.07;

const KINDS = { circle: 0, doughnut: 1, pie: 2, rectangle: 3, hexagon: 4, arrow: 5 } as const;
const STYLES = { default: 0, oil: 1, hands: 2, dome: 3, water: 4, energy: 5, storm: 6, lava: 7, cosmos: 8, sphere: 9, veins: 10, rift: 11, fire: 12, molten: 13, cracks: 14, shards: 16, spring: 17, burst: 18, petals: 23, shockwave: 28, portal: 20, border: 30, swirl: 24, vines: 0 } as const;

const VERTEX = /* glsl */ `
  attribute vec3 center;
  attribute vec4 size;      /* half width, half height, inner radius, half angle */
  attribute vec4 tint;      /* color, and how far it is faded in */
  attribute vec4 look;      /* kind, style, progress or -1, rotation */
  attribute float fill;     /* the opacity inside of the edge */
  attribute vec3 limit;     /* the middle and the radius of the floor where it ends, or 0 */
  attribute vec2 slope;     /* how much the ground rises to the east and to the south */
  varying vec2 vPlace;
  varying vec2 vGround;     /* the place in the scene */
  varying vec4 vSize;
  varying vec4 vTint;
  varying vec4 vLook;
  varying float vFill;
  varying vec3 vLimit;
  #ifdef DRAPE
    uniform sampler2D heights;
    uniform vec4 drape;     /* left, top, width, depth */
    uniform float drapeBase;
    float floorAt(vec2 place) {
      return drapeBase + texture2D(heights, (place - drape.xy) / drape.zw).r;
    }
  #endif
  void main() {
    vLimit = limit;
    vSize = size;
    vTint = tint;
    vLook = look;
    vFill = fill;
    vec2 place = position.xy * (size.xy + 0.15);
    vPlace = place;
    float s = sin(look.w);
    float c = cos(look.w);
    /* x to the east and y to the north, as in the game */
    vec2 turned = vec2(place.x * c - place.y * s, place.x * s + place.y * c);
    vGround = vec2(center.x + turned.x, center.z - turned.y);
    float height = center.y;
    #ifdef DRAPE
      /* what is far above the floor stays flat */
      float above = abs(center.y - floorAt(center.xz));
      height = mix(floorAt(vGround) + DRAPE + fract(center.y * 7.0) * 0.02, height, smoothstep(2.5, 3.5, above));
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(vGround.x, height + dot(vec2(turned.x, -turned.y), slope), vGround.y, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  varying vec2 vPlace;
  varying vec2 vGround;
  varying vec4 vSize;
  varying vec4 vTint;
  varying vec4 vLook;
  varying float vFill;
  varying vec3 vLimit;

  /* the distance to the edge, negative inside */
  float edgeDistance(vec2 p) {
    float kind = vLook.x;
    if (kind > 4.5) {
      /* arrow: a shaft, and a head with barbs that ends at the front */
      float half_ = vSize.x;
      float wide = vSize.y;
      float thin = wide * 0.4;
      float head = min(wide * 2.4, half_);
      vec2 corners[7];
      corners[0] = vec2(-half_, thin);
      corners[1] = vec2(half_ - head * 0.72, thin);
      corners[2] = vec2(half_ - head, wide);
      corners[3] = vec2(half_, 0.0);
      corners[4] = vec2(half_ - head, -wide);
      corners[5] = vec2(half_ - head * 0.72, -thin);
      corners[6] = vec2(-half_, -thin);
      float nearest = dot(p - corners[0], p - corners[0]);
      float side = 1.0;
      for (int i = 0; i < 7; i++) {
        int j = i == 0 ? 6 : i - 1;
        vec2 along = corners[j] - corners[i];
        vec2 from = p - corners[i];
        vec2 away = from - along * clamp(dot(from, along) / dot(along, along), 0.0, 1.0);
        nearest = min(nearest, dot(away, away));
        bvec3 crossed = bvec3(p.y >= corners[i].y, p.y < corners[j].y, along.x * from.y > along.y * from.x);
        if (all(crossed) || all(not(crossed))) side = -side;
      }
      return side * sqrt(nearest);
    }
    if (kind > 3.5) return max(abs(p.y), abs(p.x) * 0.866 + abs(p.y) * 0.5) - vSize.x * 0.866;
    if (kind > 2.5) {
      vec2 d = abs(p) - vSize.xy;
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }
    float radius = length(p);
    float d = radius - vSize.x;
    if (vSize.z > 0.0) d = max(d, vSize.z - radius);
    if (kind > 1.5) {
      float angle = abs(atan(p.y, p.x));
      d = max(d, (angle - vSize.w) * radius);
    }
    return d;
  }

  void main() {
    float d = edgeDistance(vPlace);
    if (vLimit.z > 0.0) d = max(d, distance(vGround, vLimit.xy) - vLimit.z);
    else if (vLimit.z < 0.0) {
      vec2 away = abs(vGround - vLimit.xy);
      d = max(d, max(away.y, away.x * 0.866 + away.y * 0.5) + vLimit.z * 0.866);
    }
    float soft = max(fwidth(d), 0.01);
    float inside = 1.0 - smoothstep(-soft, soft, d);
    if (inside < 0.01) discard;
    float width = clamp(vSize.x * 0.035, 0.05, 0.14);
    float border = smoothstep(-width - soft, -width + soft, d);
    float glow = exp(d * 2.2 / max(0.3, vSize.x * 0.35));
    float clouds = texture2D(noise, vPlace * 0.11 + time * vec2(0.03, -0.02)).r * 0.6 + texture2D(noise, vPlace * 0.31 - time * vec2(0.04, 0.03)).r * 0.4;
    vec3 color = vTint.rgb;
    float alpha;

    if (vLook.y > 29.5) {
      /* border: the hitbox of a boss, a bright line between two dark ones with four notches, so that it differs from the areas of attacks */
      float thin = max(0.11, soft * 1.8);
      float notch = smoothstep(thin * 0.75 + soft, thin * 0.75, min(abs(vPlace.x), abs(vPlace.y))) * step(-thin * 6.0, d);
      float line = max(smoothstep(-thin - soft, -thin + soft, d), notch);
      float edge = smoothstep(-thin * 2.0 - soft, -thin * 2.0 + soft, d);
      color = mix(vec3(0.015), color, line);
      alpha = max(line, edge * 0.7);
    } else if (vLook.y > 19.5 && vLook.y < 20.5) {
      /* portal: a bright ring around a dark pool that turns, much stronger once it leads somewhere */
      float away = length(vPlace) / vSize.x;
      float open = smoothstep(0.24, 0.38, vFill);
      float turn = atan(vPlace.y, vPlace.x) + away * 5.5 - time * (0.9 + open * 1.8);
      float arms = smoothstep(0.5, 1.0, sin(turn * 3.0 + (clouds - 0.5) * 2.5) * 0.5 + 0.5) * smoothstep(0.7, 0.45, away) * smoothstep(0.03, 0.2, away);
      float rim = smoothstep(-0.24 - soft, -0.24 + soft, d);
      float ring = exp(-abs(away - 0.68) * 34.0);
      color = mix(vTint.rgb * 0.18, vTint.rgb * (0.8 + open * 0.5), max(arms, ring * 0.7));
      color = mix(color, mix(vTint.rgb, vec3(1.0), 0.18 + open * 0.2) * (1.0 + open * 0.25), rim);
      alpha = max(rim * (0.8 + open * 0.17), 0.45 + open * 0.2 + arms * 0.4 + ring * 0.35);
    } else if (vLook.y > 0.5 && vLook.y < 1.5) {
      /* oil: black and thick, with a ragged edge that is a bit red */
      float ragged = d / vSize.x + (clouds - 0.5) * 0.34 + (texture2D(noise, vGround * 0.9).r - 0.5) * 0.1;
      color = mix(vec3(0.006, 0.003, 0.006), vec3(0.075, 0.014, 0.02), smoothstep(0.5, 0.8, clouds));
      color = mix(color, vec3(0.62, 0.05, 0.07), max(smoothstep(-0.11, -0.05, ragged) * 0.8, border * 0.75));
      alpha = max(smoothstep(0.0, -0.05, ragged) * 0.93, border * 0.3);
    } else if (vLook.y > 1.5 && vLook.y < 2.5) {
      /* hands: something bright shines through a wound in the ground, where they reach out */
      float ragged = d / vSize.x + (clouds - 0.5) * 0.9 + (texture2D(noise, vGround * 0.8).r - 0.5) * 0.3;
      float web = exp(-abs(texture2D(noise, vPlace * 0.42 + 0.2).r - 0.5) * 26.0);
      float core = smoothstep(-0.42, -0.98, ragged);
      color = mix(color, vec3(1.0, 0.62, 0.68), core * (0.55 + clouds * 0.5)) * (1.0 - web * (1.0 - core * 0.6) * 0.75);
      alpha = smoothstep(0.02, -0.14, ragged) * 0.92;
    } else if (vLook.y > 3.5 && vLook.y < 4.5) {
      /* water: foam that turns around the middle of a pool */
      float radius = length(vPlace);
      float turn = radius * 0.34 - time * 0.35;
      vec2 turned = vec2(vPlace.x * cos(turn) - vPlace.y * sin(turn), vPlace.x * sin(turn) + vPlace.y * cos(turn));
      float foam = texture2D(noise, turned * vec2(0.1, 0.24)).r * 0.6 + texture2D(noise, turned * 0.45 + time * 0.02).r * 0.4;
      float white = smoothstep(0.44, 0.66, foam + smoothstep(-1.6, 0.0, d) * 0.12);
      color = mix(color * 0.5, vec3(0.8, 0.94, 1.0), white * 0.85);
      alpha = 0.42 + white * 0.46 + border * 0.35;
    } else if (vLook.y > 16.5 && vLook.y < 17.5) {
      /* spring: hot water, blue in the middle, then green, with a yellow and a brown rim */
      float angle = atan(vPlace.y, vPlace.x);
      float away = length(vPlace) / vSize.x + (clouds - 0.5) * 0.22 + 0.05 * sin(angle * 3.0 + 1.0);
      float ripples = 0.5 + 0.5 * sin(length(vPlace) * 5.0 - time * 3.0 + clouds * 7.0);
      color = mix(vec3(0.01, 0.075, 0.36), vec3(0.01, 0.3, 0.36), smoothstep(0.2, 0.48, away));
      color = mix(color, vec3(0.12, 0.42, 0.12), smoothstep(0.45, 0.62, away));
      color = mix(color, vec3(0.85, 0.55, 0.06), smoothstep(0.6, 0.74, away));
      color = mix(color, vec3(0.42, 0.14, 0.03), smoothstep(0.76, 0.92, away));
      color += vec3(0.25, 0.4, 0.42) * smoothstep(0.75, 1.0, ripples) * smoothstep(0.7, 0.3, away) * 0.5;
      alpha = smoothstep(1.0, 0.8, away) * 0.92;
    } else if (vLook.y > 27.5 && vLook.y < 28.5) {
      /* shockwave: flames that run away over the ground, with a glow behind them */
      float behind = -d + (texture2D(noise, normalize(vPlace + 0.001) * 2.3 + time * 0.25).r - 0.5) * 1.6;
      float front = smoothstep(1.7, 0.5, behind) * smoothstep(-0.35, 0.25, behind);
      float trail = exp(-max(0.0, behind) * 0.42) * (0.25 + clouds * 0.5);
      color = mix(color, vec3(1.0, 0.86, 0.5) * 1.25, front * 0.75);
      alpha = max(front * 0.95, trail * 0.55);
    } else if (vLook.y > 23.5 && vLook.y < 24.5) {
      /* swirl: thick curls of light over a dark tile, the blue tiles of the Mursaat Overseer */
      vec2 bent = vGround * 0.16 + (vec2(texture2D(noise, vGround * 0.09 + time * 0.02).r, texture2D(noise, vGround * 0.09 - time * 0.017 + 0.5).r) - 0.5) * 1.3;
      float curls = exp(-abs(texture2D(noise, bent).r - 0.5) * 15.0);
      color = mix(color * 0.12, color, curls);
      alpha = 0.78 + curls * 0.2 + border * 0.2;
    } else if (vLook.y > 22.5 && vLook.y < 23.5) {
      /* petals: something dark that turns like the petals of a flower, with glowing edges */
      float radius = length(vPlace) / vSize.x;
      float turn = atan(vPlace.y, vPlace.x) + radius * 1.6 - time * 0.25;
      float bent = (texture2D(noise, vGround * 0.13).r - 0.5) * 2.6;
      float petal = abs(sin(turn * 5.0 + bent * 1.5)) * 0.6 + abs(sin(turn * 9.0 - radius * 4.0 + bent * 2.0)) * 0.4;
      float edge = smoothstep(0.55, 0.98, petal) * smoothstep(0.12, 0.45, radius);
      float ragged = radius + (texture2D(noise, vGround * 0.5 + time * 0.01).r - 0.5) * 0.24 + petal * 0.05;
      color = mix(vec3(0.05, 0.016, 0.014) + color * 0.16 * clouds, mix(color, vec3(1.0, 0.72, 0.6), 0.35) * 0.85, edge * (0.45 + clouds * 0.6));
      color = mix(color, vTint.rgb, border * 0.8);
      alpha = max(smoothstep(1.02, 0.92, ragged) * 0.9, border * 0.6);
    } else if (vLook.y > 17.5 && vLook.y < 18.5) {
      /* burst: white light from the middle with black splinters that fly to the outside */
      float radius = length(vPlace);
      vec2 way = vPlace / max(0.1, radius);
      float rays = texture2D(noise, way * 1.3 + 0.37).r * 0.6 + texture2D(noise, way * 3.1 - 0.2).r * 0.4;
      float splinters = smoothstep(0.56, 0.62, texture2D(noise, way * 2.2 + vec2(radius * 0.012 - time * 0.3)).r) * smoothstep(0.15, 0.35, radius / vSize.x);
      float bright = exp(-radius / vSize.x * 2.2) + smoothstep(0.45, 0.7, rays) * 0.6;
      color = mix(color, vec3(1.0, 0.95, 0.93) * 1.5, clamp(bright, 0.0, 1.0));
      color = mix(color, vec3(0.03, 0.006, 0.01), splinters);
      alpha = clamp(0.3 + bright * 0.7 + splinters + smoothstep(-1.6, 0.0, d) * 0.6, 0.0, 0.97) * smoothstep(1.0, 0.94, radius / vSize.x - (rays - 0.5) * 0.12);
    } else if (vLook.y > 15.5 && vLook.y < 16.5) {
      /* shards: pale blades break out of the ground, away from the middle, with cold light between them */
      float radius = length(vPlace);
      float turn = atan(vPlace.y, vPlace.x);
      /* the picture repeats, so that whole numbers fit together where the circle closes */
      float wide = texture2D(noise, vec2(turn / 6.2831853 * 5.0, radius * 0.035)).r;
      float thin = texture2D(noise, vec2(turn / 6.2831853 * 13.0 + 0.3, radius * 0.06)).r;
      float blade = smoothstep(0.53, 0.6, wide * 0.45 + thin * 0.55);
      color = mix(color * (0.2 + clouds * 0.5), vec3(0.9, 0.96, 1.0) * 1.15, blade);
      alpha = max(vFill * (0.5 + clouds * 0.6), blade * 0.92) + border * 0.8;
    } else if (vLook.y > 13.5) {
      /* cracks: the ground becomes black and breaks into pieces, with cold light between them that gets brighter */
      vec2 cell = vGround * 0.42 + (texture2D(noise, vGround * 0.09).rg - 0.5) * 1.8;
      vec2 corner = floor(cell);
      float nearest = 9.0;
      float second = 9.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 at = corner + vec2(float(i), float(j));
        float own = length(at + fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5453) - cell);
        second = own < nearest ? nearest : min(second, own);
        nearest = min(nearest, own);
      }
      float gap = second - nearest;
      float power = 0.5 + 0.5 * max(vLook.z, 0.0);
      float light = (exp(-gap * 26.0) + exp(-gap * 5.0) * 0.22) * power * (0.4 + clouds);
      color = mix(vec3(0.008, 0.014, 0.02), vTint.rgb, min(1.0, light + border)) + vTint.rgb * smoothstep(0.7, 1.2, light) * 0.4;
      alpha = 0.82 + min(0.18, light);
    } else if (vLook.y > 12.5) {
      /* molten: the ground glows red, with thick yellow lines of light around it */
      float bend = texture2D(noise, vGround * 0.045 + time * 0.012).r - 0.5;
      float curls = texture2D(noise, vGround * 0.11 - time * vec2(0.02, 0.014)).r;
      float rim = d + bend * 5.0;
      float near = smoothstep(-7.0, -0.5, rim);
      float lines = exp(-abs(curls - 0.5) * mix(60.0, 9.0, near)) * near;
      color = mix(vTint.rgb * (0.55 + curls * 0.5), vec3(1.0, 0.82, 0.05) * 1.7, clamp(lines * 1.25, 0.0, 1.0));
      alpha = (0.12 + 0.5 * smoothstep(-20.0, -2.0, d) + lines * 0.6) * smoothstep(0.3, -0.3, d);
    } else if (vLook.y > 11.5) {
      /* fire: bright flames that lick over the ground, with thin dark lines between them */
      vec2 bent = vGround * 0.2 + (texture2D(noise, vGround * 0.07 + time * 0.03).rg - 0.5) * 0.5;
      float first = texture2D(noise, bent + vec2(time * 0.035, -time * 0.05)).r;
      float second = texture2D(noise, bent * 2.3 + vec2(-time * 0.07, time * 0.045)).r;
      float heat = first * 0.6 + second * 0.4;
      float lines = max(exp(-abs(first - 0.5) * 30.0), exp(-abs(second - 0.5) * 22.0) * 0.8);
      float ragged = d / vSize.x + (heat - 0.5) * 0.22;
      color = mix(vTint.rgb * 0.75, vec3(1.0, 0.56, 0.06), smoothstep(0.34, 0.62, heat));
      color = mix(color, vec3(0.3, 0.035, 0.0), lines * 0.72);
      alpha = smoothstep(0.03, -0.05, ragged) * 0.97;
    } else if (vLook.y > 10.5) {
      /* rift: broken black stones with lightning between them, and bright lines at both sides. A long one consists of several pieces, so it has none at its ends. */
      float side = vLook.x > 2.5 ? abs(vPlace.y) - vSize.y : d;
      vec2 cell = vGround * 0.85 + (texture2D(noise, vGround * 0.11).rg - 0.5) * 1.6;
      vec2 corner = floor(cell);
      float nearest = 9.0;
      float second = 9.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 at = corner + vec2(float(i), float(j));
        float own = length(at + fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5453) - cell);
        second = own < nearest ? nearest : min(second, own);
        nearest = min(nearest, own);
      }
      float gaps = smoothstep(0.13, 0.0, second - nearest);
      float moment = floor(time * 8.0) * 0.31;
      float bolts = exp(-abs(texture2D(noise, vGround * 0.13 + moment).r - 0.5) * 60.0);
      float line = exp(-abs(side + 0.16) * 13.0) + exp(-abs(side + 0.52) * 11.0) * 0.55;
      vec3 stones = mix(vec3(0.012, 0.01, 0.016), vec3(0.16, 0.15, 0.17), texture2D(noise, vGround * 0.4).r * smoothstep(0.1, 0.5, second - nearest));
      color = mix(stones, vec3(0.92, 0.86, 1.0), min(1.0, gaps * (0.3 + bolts) + bolts * 0.75));
      color = mix(color, mix(color, vTint.rgb, 0.45) + vTint.rgb * 0.7, min(1.0, line));
      alpha = 0.93;
    } else if (vLook.y > 9.5) {
      /* veins: they cover the whole ground like a net, with dark spots where they meet */
      vec2 bent = vGround + (texture2D(noise, vGround * 0.05).r - 0.5) * 5.0;
      float net = 0.0;
      net = max(net, exp(-abs(texture2D(noise, bent * 0.052 + 0.13).r - 0.5) * 24.0));
      net = max(net, exp(-abs(texture2D(noise, bent.yx * 0.061 + 0.57).r - 0.52) * 27.0));
      net = max(net, exp(-abs(texture2D(noise, bent * 0.083 - 0.31).r - 0.47) * 32.0) * 0.8);
      float spots = smoothstep(0.57, 0.68, texture2D(noise, vGround * 0.15 + 0.71).r);
      float pulse = 0.8 + 0.2 * sin(time * 5.0 + length(vPlace) * 0.6);
      color = mix(color * (0.55 + net * 0.75), vec3(0.055, 0.008, 0.1), spots * (1.0 - net * 0.55));
      alpha = min(0.95, net * 1.1 + spots * 0.9) * pulse * smoothstep(0.0, -0.6, d);
    } else if (vLook.y > 7.5 && vLook.y < 8.5) {
      /* cosmos: a ragged hole in the ground with the night sky in it, which is the same one in all of them */
      float ragged = d / vSize.x + (clouds - 0.5) * 1.1 + (texture2D(noise, vGround * 0.7).r - 0.5) * 0.35;
      vec2 bent = vGround + (clouds - 0.5) * 2.0;
      float streaks = smoothstep(0.03, 0.0, abs(texture2D(noise, vec2(bent.x * 0.045 + bent.y * 0.02, bent.y * 0.16 - bent.x * 0.05 + time * 0.008)).r - 0.62)) * smoothstep(0.5, 0.7, texture2D(noise, vGround * 0.21 + 0.4).r);
      float sparks = smoothstep(0.86, 0.93, texture2D(noise, vGround * 0.37 - time * 0.01).r);
      color = mix(vec3(0.003, 0.003, 0.02), color * 0.8, smoothstep(0.35, 0.8, clouds)) + vec3(0.4, 0.9, 1.0) * (streaks * 0.9 + sparks * 0.7) * smoothstep(0.0, -0.3, ragged);
      alpha = smoothstep(-0.02, -0.16, ragged) * 0.94;
    } else if (vLook.y > 6.5 && vLook.y < 7.5) {
      /* lava: the ground breaks open, and in a ring also along eight lines */
      float cracks = 1.0 - smoothstep(0.0, 0.045, abs(clouds - 0.5));
      float radius = length(vPlace);
      float turn = 0.7853982;
      float line = vLook.x > 0.5 && vLook.x < 1.5 ? exp(-abs(sin(mod(atan(vPlace.y, vPlace.x) + turn * 0.5, turn) - turn * 0.5)) * radius * 5.0) : 0.0;
      float edge = exp(d * 0.9) + line;
      color = mix(mix(vec3(0.02, 0.004, 0.004), color * 0.55, smoothstep(0.35, 0.7, clouds)), color * 1.3, cracks * 0.7);
      color = mix(color, vec3(1.0, 0.62, 0.08) * 1.4, min(1.0, edge));
      alpha = min(1.0, 0.62 + cracks * 0.3 + edge);
    } else if (vLook.y > 5.5 && vLook.y < 6.5) {
      /* storm: white lightning over a dark disc with a red border */
      float moment = floor(time * 9.0) * 0.37;
      float field = texture2D(noise, vPlace * 0.16 + moment).r * 0.65 + texture2D(noise, vPlace * 0.47 - moment).r * 0.35;
      float bolts = exp(-abs(field - 0.5) * 70.0) + 0.7 * exp(-abs(field - 0.41) * 90.0);
      float rim = smoothstep(-0.17, -0.13, d / vSize.x);
      color = mix(color * (0.25 + clouds * 0.9) + vec3(0.9, 0.88, 1.0) * bolts * 1.5, vec3(0.9, 0.05, 0.14) * (0.8 + border), rim);
      color += vec3(1.0, 0.7, 0.25) * exp(-abs(d / vSize.x + 0.19) * 60.0);
      alpha = mix(0.82, 0.6 + border * 0.3, rim);
    } else if (vLook.y > 4.5 && vLook.y < 5.5) {
      /* energy: the whole area shines, with bright veins in it */
      float veins = 1.0 - smoothstep(0.0, 0.07, abs(clouds - 0.5));
      color = mix(color, vec3(1.0), veins * 0.55 + border * 0.3);
      alpha = vFill * (0.75 + clouds * 0.7) + veins * 0.3 + border * 0.9;
    } else {
      alpha = vFill * (0.35 + 0.65 * glow) * (0.65 + clouds * 0.7) + border * 0.95;
      if (vLook.z >= 0.0) {
        /* the warning fills up from the middle until it hits */
        float reach = vLook.x > 2.5 ? max(abs(vPlace.x) / vSize.x, abs(vPlace.y) / vSize.y) : (length(vPlace) - vSize.z) / (vSize.x - vSize.z);
        float filled = 1.0 - smoothstep(vLook.z - 0.015, vLook.z + 0.015, reach);
        alpha += filled * vFill * 0.6 + (1.0 - smoothstep(0.0, 0.035, abs(reach - vLook.z))) * 0.5;
      }
      /* an arrow has a second line inside of its edge, as in the game */
      if (vLook.x > 4.5) alpha += exp(-abs(d + 0.34) * 11.0) * 0.45;
      color = mix(color, vec3(1.0), border * 0.28);
    }
    gl_FragColor = vec4(color, min(1.0, alpha) * inside * vTint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class GroundShapes {
  readonly mesh: Mesh;
  /** What stands on the areas that are walls of vines */
  readonly vines = new VineWalls();
  private readonly times: Int32Array;
  /** The longest shape, so that older ones do not have to be looked at */
  private readonly maxDuration: number;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly center = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 3), 3);
  private readonly size = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly look = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly fill = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES), 1);
  private readonly limit = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 3), 3);
  private readonly slope = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 2), 2);
  private readonly material: ShaderMaterial;
  private readonly colors = new Map<string, Color>();
  private readonly position = new Vector3();
  private readonly turn = new Quaternion();
  private readonly stretch = new Vector3();
  private readonly matrix = new Matrix4();
  /** The height of the ground below each shape at a time, in the scene */
  private readonly heights: ((time: number) => number)[];

  constructor(
    private readonly shapes: GroundShape[],
    noise: Texture,
    /** For something at a point of the game that starts at a time */
    groundAt: (point: [number, number, number], start: number) => (time: number) => number,
    /** At a place in the scene */
    private readonly slopeAt: (x: number, z: number) => [east: number, south: number],
    /** The height of the ground below somebody, for the shapes that go with an actor */
    private readonly standingAt: (position: Vector3) => number,
    drape?: Drape,
  ) {
    this.times = Int32Array.from(shapes, (shape) => shape.start);
    this.heights = shapes.map((shape) => (shape.anchor >= 0 ? () => 0 : groundAt(shape.point, shape.start)));
    this.maxDuration = shapes.reduce((longest, shape) => Math.max(longest, shape.end - shape.start), 0);
    const parts = drape ? DRAPE_PARTS : 1;
    const plane = new PlaneGeometry(2, 2, parts, parts);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ center: this.center, size: this.size, tint: this.tint, look: this.look, fill: this.fill, limit: this.limit, slope: this.slope })) this.geometry.setAttribute(name, attribute);
    this.material = new ShaderMaterial({ uniforms: { noise: { value: noise }, time: { value: 0 }, heights: { value: drape?.heights }, drape: { value: drape?.rect }, drapeBase: { value: drape?.base } }, defines: drape ? { DRAPE: DRAPE_LIFT.toFixed(3) } : {}, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: NormalBlending });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  /**
   * Shows the shapes of this moment, and `extra` which is not of the fight and moves with its anchor.
   * Returns those that also need something that stands on them: a dome, a sphere or a portal.
   */
  update(time: number, anchorOf: (actor: number) => { position: Vector3; facing: number } | undefined, showsPlayerSkills: boolean, isHidden: (shape: GroundShape) => boolean, extra?: GroundShape): GroundShape[] {
    this.material.uniforms.time.value = time / 1000;
    const domes: GroundShape[] = [];
    let count = 0;
    this.vines.begin();
    for (let index = indexAt(this.times, time); index >= 0 && this.times[index] >= time - this.maxDuration && count < MAX_SHAPES; index--) {
      const shape = this.shapes[index];
      if (time > shape.end || shape.isOnlyOnMap || (shape.isPlayerSkill && !showsPlayerSkills) || isHidden(shape)) continue;
      const anchor = shape.anchor >= 0 ? anchorOf(shape.anchor) : undefined;
      if (shape.anchor >= 0 && !anchor) continue;
      if (shape.style === "dome" || shape.style === "sphere" || shape.style === "portal") domes.push(shape);
      this.write(count++, shape, time, anchor, this.heights[index](time));
      if (shape.style === "vines") this.addVines(count - 1, shape, time);
    }
    this.vines.end();
    const extraAnchor = extra && anchorOf(extra.anchor);
    if (extra && extraAnchor && count < MAX_SHAPES) this.write(count++, extra, time, extraAnchor, 0);
    this.geometry.instanceCount = count;
    for (const attribute of [this.center, this.size, this.tint, this.look, this.fill, this.limit, this.slope]) attribute.needsUpdate = true;
    return domes;
  }

  /** On the area that was written last. They grow out of the ground, and sink back at the end. */
  private addVines(index: number, shape: GroundShape, time: number): void {
    const grown = Math.max(0.05, Math.min(1, (time - shape.start) / 500, (shape.end - time) / 400));
    this.position.fromBufferAttribute(this.center, index);
    this.turn.setFromAxisAngle(UP, this.look.getW(index));
    this.stretch.set((shape.size[0] * METERS) / VINE_LENGTH, grown, 1);
    this.vines.add(this.matrix.compose(this.position, this.turn, this.stretch));
  }

  private colorOf(name: string): Color {
    let color = this.colors.get(name);
    if (!color) this.colors.set(name, (color = new Color(name)));
    return color;
  }

  private write(index: number, shape: GroundShape, time: number, anchor: { position: Vector3; facing: number } | undefined, height: number): void {
    const [first, second = 0] = shape.size;
    const lift = LIFT + (index % 40) * 0.0012;
    const ahead = (shape.ahead ?? 0) * METERS;
    const rotation = shape.rotation === "facing" ? (anchor?.facing ?? 0) : turnAt(shape, time);
    const [x, z] = anchor ? [anchor.position.x, anchor.position.z] : [shape.point[0] * METERS, -shape.point[1] * METERS];
    this.slope.setXY(index, ...this.slopeAt(x, z));
    this.center.setXYZ(index, x + Math.cos(rotation) * ahead, (anchor ? this.standingAt(anchor.position) : height) + lift, z - Math.sin(rotation) * ahead);

    const isRound = shape.kind === "circle" || shape.kind === "pie" || shape.kind === "hexagon";
    const progress = (time - shape.start) / Math.max(1, shape.end - shape.start);
    const [hole, edge] = shape.kind === "doughnut" ? doughnutAt(shape, time) : [0, 0];
    const isLong = shape.kind === "rectangle" || shape.kind === "arrow";
    const outer = (isLong ? first / 2 : isRound ? radiusAt(shape, time) : edge) * METERS;
    const halfHeight = isLong ? (second / 2) * METERS : outer;
    const inner = (shape.kind === "pie" ? (shape.size[2] ?? 0) : hole) * METERS;
    this.size.setXYZW(index, outer, halfHeight, inner, shape.kind === "pie" ? (second * Math.PI) / 360 : 0);

    const color = this.colorOf(shape.color);
    const fade = Math.min(1, (time - shape.start) / FADE + 0.15, (shape.end - time) / FADE);
    this.tint.setXYZW(index, color.r, color.g, color.b, Math.max(0, fade) * (shape.dim ?? 1));
    this.look.setXYZW(index, KINDS[shape.kind], STYLES[shape.style ?? "default"], shape.isGrowing ? progress : -1, rotation);
    const [middleX, middleY, reach] = shape.limit ?? [0, 0, 0];
    this.limit.setXYZ(index, middleX * METERS, -middleY * METERS, reach * METERS);
    this.fill.setX(index, shape.isOutline ? 0.02 : 0.07 + shape.opacity * 0.42);
  }
}
