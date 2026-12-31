// How everything beyond the town is lit: the town's sun and sky as plain numbers, one large picture of the shade out there
// (drawn once), and the haze: the town's own (light.ts), which stops growing far out, so hills still show as pale outlines a kilometre away.
import * as THREE from "three";
import { HAZE_GLSL, SKY_GLSL, SUN_COLOR, TOWN_SUN, hazeOf } from "../light";
import { bare, depths } from "../thrift";
import { CLOUDS, CLOUD_GLSL, EMPTY_SHADOW, type Tier } from "../materials";

/** (all light until the picture is drawn) */
export const SHADE = { map: { value: EMPTY_SHADOW as THREE.Texture | null }, m: { value: new THREE.Matrix4() }, r: { value: 0.0006 } };
export const LIT_U = () => ({ uSun: { value: TOWN_SUN }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) }, uShade: SHADE.map, uShadeM: SHADE.m, uShadeR: SHADE.r, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1 } });
/** `lit(colour, normal, how open it is to the sky (0 to 1), where)`, `hazed(colour, where)`. The light from the sky and from the ground are what the light bake found on the open meadow. */
export const LIT = (tier: Tier) => HAZE_GLSL + `
  uniform vec3 uSun, uSunC, fogColor; uniform float fogDensity, uShadeR; uniform sampler2DShadow uShade; uniform mat4 uShadeM; ${CLOUD_GLSL}
  ${SKY_GLSL.slice(0, SKY_GLSL.indexOf("vec3 skyFull"))}
  float shadeAt(vec3 w, vec3 n){ vec3 c = (uShadeM * vec4(w + n * .22 + uSun * .1, 1.)).xyz; if (c.x < .002 || c.y < .002 || c.x > .998 || c.y > .998 || c.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${tier === "pc" ? 6 : 3}; i++) { float r = sqrt((float(i) + .5) / ${tier === "pc" ? "6" : "3"}.), a = float(i) * 2.39996; s += texture(uShade, vec3(c.xy + vec2(cos(a), sin(a)) * r * uShadeR, c.z - .0006)); } return s / ${tier === "pc" ? "6" : "3"}.; }
  vec3 ambient(vec3 n){ return mix(vec3(.98, .84, .62), vec3(.76, 1.09, 1.82), clamp(n.y * .5 + .5, 0., 1.)); }
  vec3 lit(vec3 a, vec3 n, float open, vec3 w){ float s = max(dot(n, uSun), 0.); if (s > 0.) s *= shadeAt(w, n) * cloudSun(w.xz); return a * .31831 * (uSunC * s + ambient(n) * open); }
  vec3 hazed(vec3 c, vec3 w){ vec3 d = w - cameraPosition; float l = length(d); float a = fogDensity * l, f = 1. - exp(-a * a); if (fogDensity < .004) f = ${hazeOf("l")}; vec3 h = mix(HAZE_C, skyBase(normalize(vec3(d.x, l * .035, d.z)), uSun) * 1.04 + .02, smoothstep(180., 620., l)); return mix(c, h, f); }`;
export const noShade = (r?: THREE.WebGLRenderer) => { if (r) { const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; const t = new THREE.WebGLRenderTarget(4, 4, { depthTexture: d }), was = r.getRenderTarget(); r.setRenderTarget(t); r.clear(); r.setRenderTarget(was); SHADE.map.value = d; } else SHADE.map.value = EMPTY_SHADOW; SHADE.m.value.identity().setPosition(-9, 0, 0); };
export const OUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
/** Draws the shade picture: `group` holds what throws shade out there, `lo` and `hi` its corners. */
export function drawShade(r: THREE.WebGLRenderer, group: THREE.Object3D, S: number, lo: THREE.Vector3, hi: THREE.Vector3) {
  const cam = new THREE.OrthographicCamera(), c = lo.clone().add(hi).multiplyScalar(0.5), v = new THREE.Vector3(), b = new THREE.Box3(); cam.position.copy(c).addScaledVector(TOWN_SUN, 900); cam.lookAt(c); cam.updateMatrixWorld(true); for (const x of [lo.x, hi.x]) for (const y of [lo.y, hi.y]) for (const z of [lo.z, hi.z]) b.expandByPoint(v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse)); Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: -b.max.z - 40, far: -b.min.z + 40 }); cam.updateProjectionMatrix();
  const h = Math.round((S * (b.max.y - b.min.y)) / (b.max.x - b.min.x)), d = new THREE.DepthTexture(S, h, THREE.FloatType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const rt = depths(S, h, d), sc = new THREE.Scene(), up = group.parent, hid: THREE.Object3D[] = [];
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible && !o.castShadow) { o.visible = false; hid.push(o); } }); sc.add(group); sc.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); const t = r.getRenderTarget(), en = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(t); bare(r, rt); r.shadowMap.enabled = en; for (const o of hid) o.visible = true; sc.overrideMaterial.dispose(); sc.remove(group); up?.add(group);
  SHADE.map.value = d; SHADE.r.value = 1.3 / S; SHADE.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); return rt;
}
