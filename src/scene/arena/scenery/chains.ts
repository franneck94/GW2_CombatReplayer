import { InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3 } from "three";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { still, UP } from "./tools.ts";

/** They hold the platform from above. */
export interface Chains {
  kind: "chains";
  color: number;
  count: number;
}

export function buildChains({ color, count }: Chains, site: Site): Parts {
  const length = 58;
  const step = 2.3;
  const links = Math.round(length / step);
  const link = new TorusGeometry(0.92, 0.3, 6, 10).scale(0.75, 1.55, 1);
  const mesh = new InstancedMesh(link, new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.55 }), count * links);
  for (let chain = 0; chain < count; chain++) {
    const angle = ((chain + 0.3) / count) * Math.PI * 2;
    const place = (index: number) => {
      const part = index / links;
      /* it hangs through a bit */
      return site.at(angle, -0.6 + part * length * 0.82, site.floor - 0.4 + part * length * 0.62 - Math.sin(part * Math.PI) * 3);
    };
    for (let index = 0; index < links; index++) {
      const [from, to] = [place(index), place(index + 1)];
      const rotation = new Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize());
      if (index % 2 === 1) rotation.multiply(new Quaternion().setFromAxisAngle(UP, Math.PI / 2));
      mesh.setMatrixAt(chain * links + index, new Matrix4().compose(from.lerp(to, 0.5), rotation, new Vector3(1, 1, 1)));
    }
  }
  mesh.castShadow = true;
  return still(mesh);
}
