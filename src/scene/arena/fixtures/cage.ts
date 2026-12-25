/* The start of Deimos: a prisoner in a cage above the platform, held by chains that break one after another */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { boulder, box, cone, join, ring, rod } from "../../figure/geometry.ts";
import { toScene } from "../../space.ts";
import { addDetail } from "../platform.ts";
import { instances, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const LINK = 0.62;
const CAGE_HEIGHT = 5.2;
const FALL_SECONDS = 1.6;
const GRAVITY = 9.8;
const UP = new Vector3(0, 1, 0);

/** For how many seconds it is broken, or undefined */
function brokenFor(fixture: Fixture, time: number): number | undefined {
  const { name, since } = stateOf(fixture, time);
  return name === "" ? undefined : since;
}

function cageBars() {
  const bars = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2;
    return join(rod(0.07, 0.07, 3.5, 5), rod(0.07, 0.05, 1.5, 5).rotateZ(-0.95).translate(-0.58, 2.1, 0), cone(0.1, 0.7, 5).rotateZ(-1.9).translate(0.4, -1.1 + (index % 2) * 2, 0)).translate(1.35, 0, 0).rotateY(angle);
  });
  const hoops = [-1.7, -0.1, 1.7].map((y) => ring(1.36, 0.1).rotateX(Math.PI / 2).translate(0, y, 0));
  const spikes = Array.from({ length: 8 }, (_, index) => cone(0.12, 1.3, 5).rotateX(Math.PI).translate(0.95, -2.2, 0).rotateY((index / 8) * Math.PI * 2));
  return join(...bars, ...hoops, ...spikes, rod(1.4, 1.4, 0.16, 14).translate(0, -1.74, 0), rod(0.2, 0.34, 0.6, 8).translate(0, 2.7, 0), ring(0.42, 0.1).translate(0, 3.2, 0), cone(0.4, 1.5, 7).rotateX(Math.PI).translate(0, -2.4, 0));
}

/** Somebody who kneels, with the arms pulled up */
function prisoner() {
  return join(
    boulder(0.72, 0.95, 0.5, 3).rotateX(0.35).translate(0, -0.45, 0), boulder(0.4, 0.44, 0.42, 5).translate(0, 0.16, 0.24), boulder(0.85, 0.5, 0.9, 7).translate(0, -1.2, 0.1),
    ...[-1, 1].flatMap((side) => [rod(0.12, 0.09, 1, 6).rotateZ(-side * 0.75).translate(side * 0.68, 0.28, 0), rod(0.06, 0.06, 1.1, 5).rotateZ(-side * 0.2).translate(side * 1.1, 1.1, 0)]),
    ...[-0.24, 0, 0.24].map((x) => cone(0.07, 0.5, 5).rotateX(-0.7).translate(x, 0.1, -0.25)),
  );
}

export const buildCage: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const iron = addDetail(new MeshStandardMaterial({ color: 0x4a3f36, metalness: 0.55, roughness: 0.6 }), detail, 0.8);
  const skin = new MeshStandardMaterial({ color: 0x3a1d1a, emissive: 0xff3a10, emissiveIntensity: 0.12, roughness: 0.9, flatShading: true });
  const [bars, person] = [new Mesh(cageBars(), iron), new Mesh(prisoner(), skin)];
  bars.castShadow = person.castShadow = true;
  object.add(bars, person);
  const [x, y, z] = fixtures[0].path.points;
  const place = toScene([x, y, z]).add(new Vector3(0, CAGE_HEIGHT - 2.5, 0));
  return {
    object,
    update: (time) => {
      const broken = brokenFor(fixtures[0], time);
      object.visible = broken === undefined || broken < FALL_SECONDS;
      const swing = time / 1000;
      object.position.copy(place).y -= broken ? Math.min(CAGE_HEIGHT - 2, (GRAVITY / 2) * broken ** 2) : 0;
      object.rotation.set(Math.sin(swing * 0.7) * 0.03, swing * 0.02, Math.cos(swing * 0.9) * 0.03);
    },
  };
};

export const buildChains: FixtureBuilder = (fixtures) => {
  const glow = new MeshStandardMaterial({ color: 0x2f7f8c, emissive: 0x46e8ff, emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.4 });
  const link = new TorusGeometry(0.26, 0.085, 6, 12).scale(0.8, 1.5, 1);
  const links = fixtures.flatMap((fixture) => {
    const [x, y, z] = fixture.path.points;
    const from = toScene(fixture.to ?? [x, y, z]).add(new Vector3(0, CAGE_HEIGHT - 1.5, 0));
    const to = toScene([x, y, z]);
    const count = Math.round(from.distanceTo(to) / LINK);
    /* it hangs through a bit */
    const at = (index: number) => from.clone().lerp(to, index / count).add(new Vector3(0, -Math.sin((index / count) * Math.PI) * 1.4, 0));
    return Array.from({ length: count }, (_, index) => {
      const [start, end] = [at(index), at(index + 1)];
      const turn = new Quaternion().setFromUnitVectors(UP, end.clone().sub(start).normalize()).multiply(new Quaternion().setFromAxisAngle(UP, (index % 2) * (Math.PI / 2)));
      return { fixture, turn, place: start.lerp(end, 0.5), floor: to.y + 0.12 };
    });
  });
  const anchors = join(...fixtures.map(({ path: { points } }) => join(rod(0.75, 0.5, 0.9, 7).translate(0, 0.2, 0), box(0.3, 1.3, 0.3).translate(0, 0.6, 0)).translate(...toScene([points[0], points[1], points[2]]).toArray())));
  const object = new Group();
  const mesh = instances(link, glow, links.map(() => new Matrix4()));
  object.add(mesh, new Mesh(anchors, new MeshStandardMaterial({ color: 0x3b3a38, metalness: 0.5, roughness: 0.6 })));
  const [matrix, place, scale] = [new Matrix4(), new Vector3(), new Vector3()];
  return {
    object,
    update: (time) => {
      links.forEach((entry, index) => {
        const broken = brokenFor(entry.fixture, time);
        place.copy(entry.place);
        if (broken) place.y = Math.max(entry.floor, place.y - (GRAVITY / 2) * broken ** 2);
        const size = broken === undefined ? 1 : Math.max(0, 1 - Math.max(0, broken - FALL_SECONDS));
        mesh.setMatrixAt(index, matrix.compose(place, entry.turn, scale.setScalar(size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};
