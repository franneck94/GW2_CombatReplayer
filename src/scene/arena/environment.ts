/* Sky, light, fog and floating dust. They change when the camera goes to another stage. */
import { BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, Points, ShaderMaterial, SphereGeometry, Vector2, Vector3, type Camera, type Scene, type Texture } from "three";
import type { Theme } from "./theme.ts";

const SHADOW_SIZE = 34;
const SHADOW_DISTANCE = 70;
const SKY_RADIUS = 380;
const PARTICLES = 420;
const PARTICLE_BOX = 46;
/** Up to this distance from what it looks at, the camera is as near as in the game. */
const NEAR_CAMERA = 18;

/** The layers of the horizon that one theme can have */
const HORIZONS = 3;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 bottom;
  uniform vec3 clouds;
  uniform float cloudiness;
  uniform vec3 fogColor;
  uniform vec3 sunColor;
  uniform vec3 sunDirection;
  uniform vec3 farColors[${HORIZONS}];
  /* the height, and whether they are flat on top */
  uniform vec2 farShapes[${HORIZONS}];
  uniform float stars;
  uniform vec3 filaments;
  uniform sampler2D noise;
  uniform float time;
  varying vec3 vDirection;

  float noiseAt(vec2 place) { return textureLod(noise, place, 0.0).r; }

  float cloudAt(vec2 place) {
    vec2 drift = time * vec2(0.0011, 0.0007);
    float broad = noiseAt(place * 0.065 + drift);
    vec2 bent = place + (broad - 0.5) * 1.4;
    return broad * 0.48 + noiseAt(bent * 0.17 - drift * 1.6) * 0.27 + noiseAt(bent * 0.43 + drift * 2.0) * 0.16 + noiseAt(bent * 1.13) * 0.09;
  }

  /* how high the land is in a direction, given as a part of a turn */
  float landAt(float turn, float layer, vec2 shape) {
    float row = 0.13 + layer * 0.31;
    float broad = noiseAt(vec2(turn * 2.0 + layer * 0.4, row)) * 0.6 + noiseAt(vec2(turn * 5.0, row + 0.11)) * 0.4;
    float fine = noiseAt(vec2(turn * 13.0, row + 0.23)) * 0.6 + noiseAt(vec2(turn * 41.0, row + 0.37)) * 0.4;
    float peaks = max(0.0, broad - 0.3) * 1.5 + (0.5 - abs(fine - 0.5)) * 0.28;
    float mesas = 0.16 + smoothstep(0.53, 0.57, broad) * (0.5 + fine * 0.12) + smoothstep(0.62, 0.65, broad) * 0.22 + fine * 0.1;
    return mix(peaks, mesas, shape.y) * shape.x;
  }

  void main() {
    vec3 direction = normalize(vDirection);
    float height = direction.y;
    vec3 color = height > 0.0 ? mix(horizon, top, pow(height, 0.55)) : mix(horizon, bottom, pow(-height, 0.4));
    if (stars > 0.0) {
      /* one in some of the cells of a grid on each side of a cube */
      vec3 size = abs(direction);
      float side = max(size.x, max(size.y, size.z));
      vec2 plane = ((side == size.y ? direction.xz : side == size.x ? direction.yz : direction.xy) / side + (side == size.y ? 0.0 : side == size.x ? 7.0 : 13.0)) * 34.0;
      vec2 cell = floor(plane);
      vec3 dice = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
      float distance = length(fract(plane) - 0.2 - dice.xy * 0.6);
      float glow = smoothstep(0.16, 0.0, distance) + smoothstep(0.045, 0.0, distance) * 2.0;
      color += vec3(0.55, 0.85, 1.0) * glow * step(0.8, dice.z) * (0.5 + 0.5 * sin(time * 1.3 + dice.x * 40.0));
    }
    float turn = atan(direction.z, direction.x) / 6.283185;
    if (filaments != vec3(0.0)) {
      vec2 place = vec2(turn * 3.0, height * 0.9 + 0.3);
      vec2 bent = place + (noiseAt(place * 2.0) - 0.5) * 0.14;
      float lines = exp(-abs(noiseAt(bent) - 0.5) * 90.0) + 0.7 * exp(-abs(noiseAt(bent * vec2(2.0, 1.7) + 0.31) - 0.47) * 70.0);
      color += filaments * lines * (0.35 + noiseAt(place * 3.0 + time * 0.004));
    }
    if (height > 0.01) {
      vec2 plane = direction.xz / (height + 0.2);
      float cloud = cloudAt(plane);
      /* thinner on the side of the sun, where the light comes in */
      float light = clamp((cloud - cloudAt(plane + sunDirection.xz * 0.35)) * 4.5 + 0.55, 0.0, 1.0);
      float density = smoothstep(0.62 - cloudiness * 0.3, 0.86 - cloudiness * 0.3, cloud) * smoothstep(0.01, 0.16, height);
      color = mix(color, clouds * (0.5 + light * 0.62), density * 0.9);
      color += sunColor * pow(max(0.0, dot(direction, sunDirection)), 40.0) * 0.12 * (1.0 - density * 0.7);
    }
    for (int index = ${HORIZONS - 1}; index >= 0; index--) {
      vec2 shape = farShapes[index];
      if (shape.x == 0.0) continue;
      float land = landAt(turn, float(index), shape);
      /* the side that faces the sun is brighter */
      float slope = clamp((land - landAt(turn + 0.0025, float(index), shape)) / shape.x * 9.0, -0.35, 0.35);
      float rough = noiseAt(vec2(turn * 19.0, height * 5.0 + float(index) * 0.3)) - 0.5;
      vec3 rock = farColors[index] * (1.0 + slope + rough * 0.5);
      color = mix(color, mix(rock, fogColor, clamp(0.9 - height / shape.x * 1.1, 0.12, 0.9)), smoothstep(0.003, -0.001, height - land));
    }
    /* the ground gets lost in the same fog */
    color = mix(color, fogColor, smoothstep(0.05, -0.01, height) * 0.92);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const PARTICLE_VERTEX = /* glsl */ `
  uniform float time;
  uniform float rise;
  uniform float size;
  uniform vec3 center;
  attribute float seed;
  varying float vAlpha;
  void main() {
    vec3 box = vec3(${PARTICLE_BOX.toFixed(1)});
    vec3 moved = position * box + vec3(sin(time * 0.3 + seed * 40.0), time * rise * (0.5 + seed), cos(time * 0.23 + seed * 70.0));
    /* they come back on the other side, so that they are always around the camera */
    vec3 place = center + mod(moved - center, box) - box * 0.5;
    vec4 view = viewMatrix * vec4(place, 1.0);
    vAlpha = (0.35 + 0.65 * abs(sin(time * (0.5 + seed) + seed * 90.0))) * smoothstep(23.0, 12.0, -view.z) * smoothstep(0.5, 3.0, -view.z);
    gl_Position = projectionMatrix * view;
    gl_PointSize = size * 900.0 / -view.z;
  }`;

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  varying float vAlpha;
  void main() {
    float distance = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(color, smoothstep(0.5, 0.0, distance) * vAlpha * 0.6);
  }`;

export class Environment {
  readonly group = new Group();
  readonly sunDirection = new Vector3();
  /** How much further away the fog starts in meters, so that it does not hide the arena when the camera is far away */
  clearView = 0;
  private readonly sun = new DirectionalLight();
  private readonly ambient = new HemisphereLight();
  readonly lights = [this.sun, this.ambient];
  private readonly sky: ShaderMaterial;
  private readonly skyMesh: Mesh;
  private readonly particles: ShaderMaterial;
  private readonly particlePoints: Points;
  private theme: Theme | undefined;
  private readonly clearAir = new Fog(0, 1e5, 2e5);

  constructor(
    private readonly scene: Scene,
    noise: Texture,
  ) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_SIZE, right: SHADOW_SIZE, top: SHADOW_SIZE, bottom: -SHADOW_SIZE, near: 1, far: SHADOW_DISTANCE * 2 });

    this.sky = new ShaderMaterial({
      uniforms: {
        top: { value: new Color() }, horizon: { value: new Color() }, bottom: { value: new Color() }, clouds: { value: new Color() }, cloudiness: { value: 0 }, fogColor: { value: new Color() }, sunColor: { value: new Color() },
        sunDirection: { value: this.sunDirection }, farColors: { value: Array.from({ length: HORIZONS }, () => new Color()) }, farShapes: { value: Array.from({ length: HORIZONS }, () => new Vector2()) },
        stars: { value: 0 }, filaments: { value: new Color() }, noise: { value: noise }, time: { value: 0 },
      },
      vertexShader: "varying vec3 vDirection; void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
    });
    this.skyMesh = new Mesh(new SphereGeometry(SKY_RADIUS, 32, 20), this.sky);
    this.skyMesh.renderOrder = -10;
    this.skyMesh.frustumCulled = false;

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(Float32Array.from({ length: PARTICLES * 3 }, Math.random), 3));
    geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: PARTICLES }, Math.random), 1));
    this.particles = new ShaderMaterial({
      uniforms: { time: { value: 0 }, rise: { value: 0 }, size: { value: 0 }, color: { value: new Color() }, center: { value: new Vector3() } },
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    this.particlePoints = new Points(geometry, this.particles);
    this.particlePoints.frustumCulled = false;

    this.group.add(this.sun, this.sun.target, this.ambient, this.skyMesh, this.particlePoints);
  }

  apply(theme: Theme): void {
    if (theme === this.theme) return;
    this.theme = theme;
    const { uniforms } = this.sky;
    [uniforms.top, uniforms.horizon, uniforms.bottom].forEach((uniform, index) => uniform.value.set(theme.sky[index]));
    if (theme.clouds === undefined) uniforms.clouds.value.copy(uniforms.horizon.value).multiplyScalar(1.35);
    else uniforms.clouds.value.set(theme.clouds);
    uniforms.cloudiness.value = theme.cloudiness ?? 0.5;
    uniforms.stars.value = theme.hasStars ? 1 : 0;
    uniforms.filaments.value.set(theme.filaments ?? 0);
    uniforms.fogColor.value.set(theme.fog.color);
    uniforms.sunColor.value.set(theme.sun.color);
    for (let index = 0; index < HORIZONS; index++) {
      const land = theme.far?.[index];
      uniforms.farColors.value[index].set(land?.color ?? 0);
      uniforms.farShapes.value[index].set(land?.height ?? 0, land?.isFlat ? 1 : 0);
    }
    this.scene.fog = new Fog(theme.fog.color, theme.fog.near, theme.fog.far);
    this.sun.color.set(theme.sun.color);
    this.sun.intensity = theme.sun.intensity;
    this.sunDirection.set(...theme.sun.direction).normalize();
    this.ambient.color.set(theme.ambient.sky);
    this.ambient.groundColor.set(theme.ambient.ground);
    this.ambient.intensity = theme.ambient.intensity;
    this.scene.environmentIntensity = theme.glimmer ?? 0.28;
    this.particlePoints.visible = theme.particles !== undefined;
    if (!theme.particles) return;
    this.particles.uniforms.color.value.set(theme.particles.color);
    this.particles.uniforms.size.value = theme.particles.size;
    this.particles.uniforms.rise.value = theme.particles.rise;
  }

  /** For a picture without fog and shadows, as both only fit to the usual camera */
  withClearAir(draw: () => void): void {
    const { fog } = this.scene;
    this.scene.fog = this.clearAir;
    this.sun.shadow.intensity = 0;
    draw();
    this.sun.shadow.intensity = 1;
    this.scene.fog = fog;
  }

  /** The shadows are only near the place that the camera looks at. The time is in seconds. */
  update(time: number, camera: Camera, focus: Vector3): void {
    this.clearView = Math.max(0, camera.position.distanceTo(focus) - NEAR_CAMERA);
    if (this.theme && this.scene.fog instanceof Fog) {
      this.scene.fog.near = this.theme.fog.near + this.clearView;
      this.scene.fog.far = this.theme.fog.far + this.clearView;
    }
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDirection, SHADOW_DISTANCE);
    this.skyMesh.position.copy(camera.position);
    this.sky.uniforms.time.value = time;
    this.particles.uniforms.time.value = time;
    this.particles.uniforms.center.value.copy(camera.position);
  }
}
