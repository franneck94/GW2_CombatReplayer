/*
 * How bodies become see-through. Their surfaces have two sides, and three.js draws such a surface twice while it is see-through,
 * and looks for its shader again both times. With many clones and spirits this took a third of each frame.
 * So they are drawn once (forceSinglePass), and the shader has to be asked for when it is another one.
 */
import type { Material } from "three";

export function setSeeThrough(surface: Material, opacity: number, isSeeThrough = opacity < 1): void {
  /* three.js does not notice by itself that a surface needs another shader for this */
  if (surface.transparent !== isSeeThrough) surface.needsUpdate = true;
  surface.transparent = isSeeThrough;
  surface.opacity = opacity;
}
