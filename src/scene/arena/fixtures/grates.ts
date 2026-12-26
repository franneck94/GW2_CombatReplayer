/* The floor of the Mursaat Overseer: light in the plates that belong to him, and spears that come out of their holes */
import { AdditiveBlending, CanvasTexture, Color, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { join, rod, turned } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import { holesOf, paintGrateLight } from "../grates.ts";
import { ease, follow, instances, stateOf, type FixtureBuilder } from "./parts.ts";

const LIGHT_SIZE = 1024;
const LIGHT_SECONDS = 0.7;
/** All of these are in meters. */
const SPEAR = 4.2;
const TIP = 0.42;
const HIGH = 3.7;

/** The state "on" lights it up. */
export const buildGrates: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const map = new CanvasTexture(paintGrateLight(LIGHT_SIZE));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const plates = fixtures.map((fixture) => {
    const size = (fixture.radius ?? 0) * 2 * METERS;
    const light = new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), light);
    follow(mesh, fixture, 0);
    mesh.position.y += 0.02;
    mesh.rotation.y = 0;
    object.add(mesh);
    return { fixture, mesh, light, phase: object.children.length * 1.7 };
  });
  const color = new Color();
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh, light, phase } of plates) {
        const { name, since } = stateOf(fixture, time);
        const change = ease(since / LIGHT_SECONDS);
        const strength = name === "on" ? change : name === "" ? 0 : 1 - change;
        mesh.visible = strength > 0.01;
        light.color.copy(color.setScalar(strength * (1.12 + Math.sin(time / 640 + phase) * 0.1)));
      }
    },
  };
};

/** At first only the tips are visible, as a warning. */
function heightOf(name: string, since: number): number {
  if (name === "areas") return ease(since / 0.3) * TIP;
  if (name === "impacts") return since < 0.6 ? TIP + ease(since / 0.14) * (HIGH - TIP) : HIGH * (1 - ease((since - 0.6) / 0.4));
  return 0;
}

export const buildSpikes: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const silver = new MeshStandardMaterial({ color: 0xb9bdc4, emissive: 0x3a3d44, metalness: 0.55, roughness: 0.38, flatShading: true });
  const spear = join(rod(0.04, 0.04, SPEAR - 0.6, 5).translate(0, -SPEAR + (SPEAR - 0.6) / 2, 0), turned([[0.04, -0.74], [0.085, -0.68], [0.05, -0.6], [0.06, -0.55], [0.14, -0.46], [0.075, -0.24], [0, 0]], 4));
  const fields = fixtures.map((fixture) => {
    const size = (fixture.radius ?? 0) * 2 * METERS;
    const mesh = instances(spear, silver, holesOf(size).map(({ x, y }, index) => new Matrix4().makeRotationY(index * 1.3).setPosition(x - size / 2, 0, y - size / 2)));
    mesh.castShadow = false;
    follow(mesh, fixture, 0);
    mesh.rotation.y = 0;
    object.add(mesh);
    return { fixture, mesh, floor: mesh.position.y };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh, floor } of fields) {
        const { name, since } = stateOf(fixture, time);
        const height = heightOf(name, since);
        mesh.visible = height > 0.01;
        mesh.position.y = floor + height;
      }
    },
  };
};
