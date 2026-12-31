// The picture that shiny things mirror (a look all round from one place), for phones: taken with one plain drawing for everything instead of each surface's own.
// Phones draw straight to the screen, so every material would have to be made ready a second time only for this one picture, which is blurred afterwards
// anyway: 70 of them in town, 20 in a room. (Computers draw into their film: there it is the same one, and they take the real thing.)
import * as THREE from "three";
import { SUN_COLOR, TOWN_SUN } from "./light";
import { FAR } from "./materials";
import { atOnce } from "./turns";

const white = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const PALETTE = /^real-(pasta|pastaflor|ajedrez|talavera)$/;
function plain(m: THREE.Material, g: THREE.BufferGeometry, sun: number): THREE.ShaderMaterial {
  const s = m as THREE.MeshStandardMaterial, own = /^real-/.test(m.name), lit = (m as THREE.MeshBasicMaterial).isMeshBasicMaterial, pal = PALETTE.test(m.name), map = pal ? null : s.map;
  const o = new THREE.ShaderMaterial({ side: m.side, uniforms: {
    uMap: { value: map ?? white }, uRepeat: { value: map ? map.repeat : new THREE.Vector2(1, 1) }, uOff: { value: map ? map.offset : new THREE.Vector2() }, uLight: { value: (!lit && s.lightMap) || white }, uFar: FAR.map, uFarM: FAR.m, uSun: { value: TOWN_SUN }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) },
    uCol: { value: s.color ? new THREE.Vector3(s.color.r, s.color.g, s.color.b).multiplyScalar(pal ? 0.55 : 1) : new THREE.Vector3(1, 1, 1) },
    // how the picture is kept (1: square roots, as the painted surfaces), the light map's strength (0: none, the sky lights it), whether it shines by itself, colours at the points, how much sun gets here
    uK: { value: new THREE.Vector4(own && map && map.colorSpace === THREE.NoColorSpace ? 1 : 0, !lit && s.lightMap ? s.lightMapIntensity : 0, lit ? 1 : 0, g.hasAttribute("color") ? 1 : 0) }, uS: { value: sun } },
    vertexShader: "attribute vec4 color; attribute vec2 uv1; varying vec2 vU, vL; varying vec3 vN, vW, vC; uniform vec2 uRepeat, uOff; uniform vec4 uK; void main(){ vU = uv * uRepeat + uOff; vL = uv1; vN = mat3(modelMatrix) * normal; vC = mix(vec3(1.), color.rgb, uK.w); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec2 vU, vL; varying vec3 vN, vW, vC; uniform sampler2D uMap, uLight; uniform highp sampler2DShadow uFar; uniform mat4 uFarM; uniform vec3 uSun, uSunC, uCol; uniform vec4 uK; uniform float uS;
      void main(){ vec4 t = texture2D(uMap, vU, 2.); if (t.a < .3 && uK.x < .5) discard; vec3 a = (uK.x > .5 ? t.rgb * t.rgb : t.rgb) * uCol * vC; if (uK.z > .5) { gl_FragColor = vec4(a, 1.); return; }
        vec3 n = normalize(gl_FrontFacing ? vN : -vN), l = texture2D(uLight, vL).rgb, li = uK.y > 0. ? l * l * uK.y : mix(vec3(.98, .84, .62), vec3(.76, 1.09, 1.82), n.y * .5 + .5); float s = max(0., dot(n, uSun)) * uS; if (s > 0.) { vec3 c = (uFarM * vec4(vW + n * .2, 1.)).xyz; if (min(c.x, c.y) > 0. && max(c.x, max(c.y, c.z)) < 1.) s *= texture(uFar, vec3(c.xy, c.z - .002)); }
        gl_FragColor = vec4(a * .31831 * (li + uSunC * s), 1.); }` }); o.name = "real-glance"; return o;
}
/** Phones draw straight to the screen: their programs end with the film's curve and with the screen's way of writing colours, and a picture of the light itself (what water mirrors) would need every one of them a second
 *  time. So `draw` is done here as if `rt` (floating-point numbers) were the screen, with a curve that undoes the writing: the same programs, and in `rt` lies the light itself. */
export function asLight(r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, scene: THREE.Scene, draw: () => void) {
  const q = rt as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }, was = { tone: r.toneMapping, ev: r.toneMappingExposure, space: rt.texture.colorSpace, xr: q.isXRRenderTarget };
  const haze = scene.fog?.color, own = haze as unknown as { getRGB?: THREE.Color["getRGB"] }; if (haze) own.getRGB = (t) => { t.r = haze.r; t.g = haze.g; t.b = haze.b; return t; }; /* (else its colour is handed over as the screen writes it) */
  q.isXRRenderTarget = true; /* (three.js's own word for "like the screen") */ rt.texture.colorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = -1;
  try { draw(); } finally { if (haze) delete own.getRGB; q.isXRRenderTarget = was.xr; rt.texture.colorSpace = was.space; r.toneMapping = was.tone; r.toneMappingExposure = was.ev; }
}
/** What a look round from the sea leaves as it is: the sky, the hills behind the town, the sails out there. */
export const FAR_OFF = (o: THREE.Object3D) => /^real-(sky|offing|far-jungle|far-land)$/.test(o.name);
let looking = false; const later: (() => void)[] = [];
/** Whatever wears something plain while it is looked at from all sides (the mirrors) changes back when that is over. */
export const afterwards = (f: () => void) => { if (looking) later.push(f); else queueMicrotask(f); };
/** `eye.update`, one side of its cube after the other, so that it can be done bit by bit (turns.ts): at each pause the renderer is as it was. `shade`: with the sun's shade or without it (left out: as it is just now). */
export function* lookRound(r: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.CubeCamera, shade?: boolean): Generator<void, void> {
  const own = eye as THREE.CubeCamera & { coordinateSystem: number; updateCoordinateSystem(): void }, rt = eye.renderTarget, T = rt.texture, small = T.generateMipmaps; if (!eye.parent) eye.updateMatrixWorld(); if (own.coordinateSystem !== r.coordinateSystem) { own.coordinateSystem = r.coordinateSystem; own.updateCoordinateSystem(); }
  try { for (const [i, side] of [...eye.children].entries()) {
    if (i) yield; looking = true; const t = r.getRenderTarget(), tone = r.toneMapping, { enabled, type } = r.shadowMap; T.generateMipmaps = small && i === 5; /* (its smaller copies are made of all six) */ r.toneMapping = THREE.NoToneMapping; if (shade !== undefined) r.shadowMap.enabled = shade; if (shade) r.shadowMap.type = THREE.PCFShadowMap;
    try { r.setRenderTarget(rt, i); r.render(scene, side as THREE.Camera); } finally { r.setRenderTarget(t); r.toneMapping = tone; Object.assign(r.shadowMap, { enabled, type }); T.generateMipmaps = small; looking = false; }
  } } finally { for (const f of later.splice(0)) f(); } (T as THREE.Texture & { needsPMREMUpdate: boolean }).needsPMREMUpdate = true;
}
/** Fills the cube of `eye` with what is in `scene`. `leave`: is this thing in it as it is (its own drawing)? Whatever is neither plain nor left is left out. `sun`: 1 where the town's far shade knows about it. */
export function glance(...how: Parameters<typeof glancing>) { atOnce(glancing(...how)); }
/** The same bit by bit, for a scene nobody sees yet: until it is done everything in it wears the plain drawing. */
export function* glancing(r: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.CubeCamera, leave: (o: THREE.Mesh) => boolean, sun = 0): Generator<void, void> {
  const was: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], hid: THREE.Object3D[] = [], made = new Map<string, THREE.ShaderMaterial>();
  scene.traverseVisible((o) => {
    const m = o as THREE.Mesh, q = m.material as THREE.Material; if (!m.isMesh && !(o as THREE.Line).isLine && !(o as THREE.Points).isPoints) return; if (m.isMesh && leave(m)) return;
    if (!m.isMesh || Array.isArray(q) || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (q.transparent && !/mark/.test(q.name)) || !q.visible || q.colorWrite === false || !((q as THREE.MeshStandardMaterial).isMeshStandardMaterial || (q as THREE.MeshBasicMaterial).isMeshBasicMaterial)) { hid.push(o); return; }
    const k = q.uuid + m.geometry.hasAttribute("color"); let p = made.get(k); if (!p) made.set(k, (p = plain(q, m.geometry, sun))); was.push([m, q]); m.material = p;
  });
  for (const o of hid) o.visible = false;
  try { yield* lookRound(r, scene, eye, false); } finally { for (const o of hid) o.visible = true; for (const [m, q] of was) m.material = q; for (const p of made.values()) p.dispose(); }
}
