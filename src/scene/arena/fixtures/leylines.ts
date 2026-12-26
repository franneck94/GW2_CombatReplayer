/* The ley lines between the towers of Xera: streams of energy that carry the gliders from one to the next */
import { AdditiveBlending, CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, QuadraticBezierCurve3, RepeatWrapping, TubeGeometry, Vector3, type Curve } from "three";
import { toScene } from "../../space.ts";
import { ease, stateOf, type FixtureBuilder } from "./parts.ts";

const [CORE, GLOW] = [0xd8f4ff, 0x7a8cff];
/** How far the middle of a line is above its ends, in meters */
const ARCH = 2;
const SEGMENTS = 64;
const APPEAR_SECONDS = 0.8;
/** In meters: how long one repeat of the noise is, and how fast it flows in a second */
const [REPEAT, SPEED] = [9, 14];
/** Of the two threads that wind around the middle */
const [WINDING, TURNS_EVERY] = [0.75, 8];

/** Around the middle of a line, half a turn apart from the other one */
function thread(middle: Curve<Vector3>, length: number, phase: number): CatmullRomCurve3 {
  const up = new Vector3(0, 1, 0);
  return new CatmullRomCurve3(
    Array.from({ length: SEGMENTS + 1 }, (_, index) => {
      const share = index / SEGMENTS;
      const side = middle.getTangentAt(share).cross(up).normalize();
      const angle = (share * length * Math.PI * 2) / TURNS_EVERY + phase;
      /* all of them start and end in one point */
      const reach = WINDING * Math.sin(share * Math.PI) ** 0.5;
      return middle.getPointAt(share).addScaledVector(side, Math.cos(angle) * reach).addScaledVector(up, Math.sin(angle) * reach);
    }),
  );
}

export const buildLeyLines: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const lines = fixtures.map((fixture) => {
    const [x, y, z] = fixture.path.points;
    const [from, to] = [toScene([x, y, z]), toScene(fixture.to ?? [x, y, z])];
    const middle = new QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).add(new Vector3(0, ARCH * 2, 0)), to);
    const length = middle.getLength();
    const noise = detail.clone();
    noise.wrapS = noise.wrapT = RepeatWrapping;
    noise.repeat.set(length / REPEAT, 1);
    const glow = (color: number, opacity: number, isFlowing: boolean) => new MeshBasicMaterial({ color, opacity, alphaMap: isFlowing ? noise : null, transparent: true, depthWrite: false, blending: AdditiveBlending });
    const layers: [Curve<Vector3>, number, MeshBasicMaterial][] = [
      [middle, 0.16, glow(CORE, 0.9, false)],
      [middle, 0.55, glow(GLOW, 0.45, false)],
      [middle, 1.3, glow(GLOW, 0.75, true)],
      [thread(middle, length, 0), 0.09, glow(CORE, 1, true)],
      [thread(middle, length, Math.PI), 0.09, glow(CORE, 1, true)],
    ];
    const group = new Group();
    for (const [curve, radius, material] of layers) {
      const mesh = new Mesh(new TubeGeometry(curve, SEGMENTS, radius, 8), material);
      mesh.renderOrder = 1;
      group.add(mesh);
    }
    object.add(group);
    return { fixture, group, noise, materials: layers.map(([, , material]) => ({ material, opacity: material.opacity })) };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, noise, materials } of lines) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on" || name === "back";
        if (!group.visible) continue;
        noise.offset.x = (((name === "on" ? -1 : 1) * time * SPEED) / (REPEAT * 1000)) % 1;
        for (const { material, opacity } of materials) material.opacity = opacity * ease(since / APPEAR_SECONDS);
      }
    },
  };
};
