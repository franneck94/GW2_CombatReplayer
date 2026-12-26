/* A pillar of light from the floor into the sky, as at Dhuum while players collect souls above the arena */
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, RepeatWrapping, Vector3 } from "three";
import { METERS, toScene } from "../../space.ts";
import { buildStream } from "../streams.ts";
import { ease, stateOf, type FixtureBuilder } from "./parts.ts";

const [CORE, GLOW] = [0xdcfff6, 0x48d8c8];
const APPEAR_SECONDS = 0.8;
/** How fast it flows up, in repeats of the noise in a second */
const FLOW = 0.35;

export const buildPillars: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const pillars = fixtures.map((fixture) => {
    const [x, y, z] = fixture.path.points;
    const foot = toScene([x, y, z]);
    const height = toScene(fixture.to ?? [x, y, z]).y - foot.y;
    const radius = (fixture.radius ?? 100) * METERS;
    const noise = detail.clone();
    noise.wrapS = noise.wrapT = RepeatWrapping;
    noise.repeat.set(3, 1.5);
    const glow = (color: number, opacity: number, isFlowing: boolean) => new MeshBasicMaterial({ color, opacity, alphaMap: isFlowing ? noise : null, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
    const layers: [share: number, material: MeshBasicMaterial][] = [[0.14, glow(CORE, 0.3, false)], [0.45, glow(GLOW, 0.16, true)], [1, glow(GLOW, 0.22, true)]];
    const group = new Group();
    for (const [share, material] of layers) {
      const mesh = new Mesh(new CylinderGeometry(radius * share, radius * share, height, 32, 1, true).translate(0, height / 2, 0), material);
      mesh.renderOrder = 1;
      group.add(mesh);
    }
    /* light that shines around it */
    const halo = buildStream("light", GLOW, [0, 1, 2].map((index) => new Matrix4().makeRotationY((index * Math.PI) / 3).scale(new Vector3(radius * 3.6, height, 1))), detail);
    group.add(halo.mesh);
    group.position.copy(foot);
    object.add(group);
    return { fixture, group, noise, halo, materials: layers.map(([, material]) => ({ material, opacity: material.opacity })) };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, noise, halo, materials } of pillars) {
        const { name, since } = stateOf(fixture, time);
        /* it fades in, and out again */
        const strength = name === "on" ? ease(since / APPEAR_SECONDS) : name === "off" ? 1 - ease(since / APPEAR_SECONDS) : 0;
        group.visible = strength > 0;
        if (!group.visible) continue;
        noise.offset.y = -((time / 1000) * FLOW) % 1;
        halo.update(time / 1000);
        for (const { material, opacity } of materials) material.opacity = opacity * strength;
      }
    },
  };
};
