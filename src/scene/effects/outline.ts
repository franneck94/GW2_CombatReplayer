/* A red line around the body of the target, drawn over the finished picture */
import { AdditiveBlending, Color, DoubleSide, Mesh, MeshBasicMaterial, Plane, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Only what is on this layer is drawn into the mask. The map of the arena has the first one. */
const LAYER = 2;
/** In pixels of the screen */
const WIDTH = 2.2;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/* red where the body is not, but close by. The color is written as the screen shows it. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D mask;
  uniform vec2 reach;
  varying vec2 vUv;
  void main() {
    float body = texture2D(mask, vUv).a;
    if (body > 0.99) discard;
    float near = 0.0;
    for (int i = 0; i < 12; i++) {
      float angle = float(i) * 0.5235988;
      near = max(near, texture2D(mask, vUv + vec2(cos(angle), sin(angle)) * reach).a);
    }
    if (near < 0.01) discard;
    gl_FragColor = vec4(1.0, 0.1, 0.05, near * (1.0 - body));
  }`;

/** Flames and glows are not a part of the shape of a body. */
function isSolid(object: Object3D): boolean {
  return object instanceof Mesh && [object.material].flat().every((material) => !(material instanceof ShaderMaterial) && material.blending !== AdditiveBlending);
}

export class Outline {
  private readonly mask = new WebGLRenderTarget(1, 1, { samples: 4 });
  private readonly silhouette = new MeshBasicMaterial({ side: DoubleSide, fog: false });
  private readonly material = new ShaderMaterial({ uniforms: { mask: { value: this.mask.texture }, reach: { value: new Vector2() } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false });
  private readonly quad = new FullScreenQuad(this.material);
  private readonly size = new Vector2();
  private readonly clearColor = new Color();
  private readonly ground = new Plane(new Vector3(0, 1, 0));

  /** Is called after the picture of the scene is on the screen */
  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, body: Object3D): void {
    renderer.getDrawingBufferSize(this.size);
    this.mask.setSize(this.size.x, this.size.y);
    const width = WIDTH * renderer.getPixelRatio();
    (this.material.uniforms.reach.value as Vector2).set(width / this.size.x, width / this.size.y);
    this.drawMask(renderer, scene, camera, body);
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.setRenderTarget(null);
    this.quad.render(renderer);
    renderer.autoClear = autoClear;
  }

  dispose(): void {
    this.mask.dispose();
    this.silhouette.dispose();
    this.material.dispose();
    this.quad.dispose();
  }

  /** The body alone, as a shape without light and in front of nothing. Everything is put back afterwards. */
  private drawMask(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, body: Object3D): void {
    const { background, overrideMaterial, matrixWorldAutoUpdate } = scene;
    const { autoUpdate } = renderer.shadowMap;
    const layers = camera.layers.mask;
    renderer.getClearColor(this.clearColor);
    const clearAlpha = renderer.getClearAlpha();
    body.traverse((object) => {
      if (isSolid(object)) object.layers.enable(LAYER);
    });

    const { localClippingEnabled } = renderer;
    /* a body that sinks into the ground has its outline only above it */
    this.ground.constant = -body.position.y;
    this.silhouette.clippingPlanes = body.userData.isSunk ? [this.ground] : null;
    renderer.localClippingEnabled = true;
    scene.background = null;
    scene.overrideMaterial = this.silhouette;
    /* the picture before has moved everything and drawn the shadows */
    scene.matrixWorldAutoUpdate = false;
    renderer.shadowMap.autoUpdate = false;
    camera.layers.set(LAYER);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.mask);
    renderer.clear();
    renderer.render(scene, camera);

    scene.background = background;
    scene.overrideMaterial = overrideMaterial;
    scene.matrixWorldAutoUpdate = matrixWorldAutoUpdate;
    renderer.shadowMap.autoUpdate = autoUpdate;
    camera.layers.mask = layers;
    renderer.localClippingEnabled = localClippingEnabled;
    renderer.setClearColor(this.clearColor, clearAlpha);
    body.traverse((object) => object.layers.disable(LAYER));
  }
}
