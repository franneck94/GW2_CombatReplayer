// @ts-nocheck
/* #id-or-look/wide/aim/animation : front, half, side, back of an actor */
import { ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FigureModel } from "./src/scene/figure/figure.ts";
import { buildBody } from "./src/scene/actors/looks.ts";
const [id, wide = "1", aim = "0.5", act = ""] = location.hash.slice(1).split("/");
const model = await FigureModel.load("models/mannequin.glb");
const actor = { kind: "npc", speciesId: Number(id) || 0, look: Number(id) ? undefined : id, master: -1, side: "enemy", name: "", hitboxWidth: 48, profession: "", role: "boss" };
let { body } = Number(id) || !["woman", "man"].includes(id) ? buildBody(actor, model) : { body: undefined };
if (!body) { const { bodies } = await import("./zzbody.ts"); const { dress } = await import("./src/scene/actors/costume.ts"); body = dress(model, { colors: { body: 0, joints: 0, armor: 0, cloth: 0, accent: 0 }, parts: [], skins: bodies[id], upright: 0.8, openHands: 0.6 }, 1); }
const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1600, 900); renderer.toneMapping = ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; document.body.append(renderer.domElement);
const scene = new Scene(); scene.background = new Color(0x30333b); scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.28;
const H = body.height; const sun = new DirectionalLight(0xfff2e0, 2.6); sun.position.set(-H * 1.2, H * 2.2, H * 2); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -H, right: H, top: H * 1.4, bottom: -H, near: 0.1, far: H * 8 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03;
scene.add(sun, new HemisphereLight(0xc8d4ff, 0x4a4038, 0.9), body.root);
const pose = { speed: act === "walk" ? 1.6 : act === "run" ? 5 : 0, moveAngle: 0, life: "alive", lifeTime: 5, isFighting: act === "fight", isFalling: false, isGliding: false, ...((act === "swing" || act === "spell") && { action: { progress: 0.42, kind: act } }) };
for (let n = 0; n < 40; n++) body.update(pose, 0.033);
const camera = new PerspectiveCamera(18, 400 / 900, 0.05, 400); renderer.setScissorTest(true);
[0, 0.7, Math.PI / 2, Math.PI].forEach((turn, n) => { const d = H * Number(wide) * 3.6; const y = H * Number(aim); camera.position.set(Math.sin(turn) * d, y + d * 0.04, Math.cos(turn) * d); camera.lookAt(new Vector3(0, y, 0)); renderer.setViewport(n * 400, 0, 400, 900); renderer.setScissor(n * 400, 0, 400, 900); renderer.render(scene, camera); });
console.log(id, "height", H.toFixed(2), "triangles", renderer.info.render.triangles);
document.title = "done";
