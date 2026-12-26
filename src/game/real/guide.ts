// The game's guide lights (the way to the next task and the beams over it) in the realistic look's pictures: the beam as a slim shaft of
// warm light with soft edges, the stone over it cut and shining, the ring on the ground without a hard edge; as bright in a room as
// in the street (a room's film is opened further); far off it gets wider, so that one still sees it. A beam one stands at, or that the camera is near, is left
// out, and one a few steps away is thin and faint: it shows the way from afar, and never lies across the picture.
import * as THREE from "three";
import { groundY } from "./town/ground";

const p = new THREE.Vector3(), HEAD = "varying vec3 vP; varying vec3 vV; varying vec2 vU;", TAIL = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}";
const mat = (frag: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uE: { value: 1 }, uT: { value: 0 }, uK: { value: 1 } }, vertexShader: `${HEAD} void main() { vP = position; vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vV = q.xyz; gl_Position = projectionMatrix * q; }`, fragmentShader: `${HEAD} uniform float uE; uniform float uT; uniform float uK; void main() { ${frag} ${TAIL}`, ...more });
/** The shaft: brightest where one looks through its middle, fading upwards. (Its normal comes from the pixel's neighbours: a tube without any detail.) */
const shaft = mat("vec3 n = normalize(vec3(vP.x, 0., vP.z)); vec3 v = normalize((vec4(-vV, 0.) * viewMatrix).xyz); v = normalize(vec3(v.x, 0., v.z)); float c = abs(dot(n, v)), a = pow(c, 2.6) * pow(1. - vU.y, 1.3) * smoothstep(0., .012, vU.y); gl_FragColor = vec4(vec3(1., .72, .3) * uE * uK * a * (.27 + .04 * sin(uT * 2.)), 1.);", { blending: THREE.AdditiveBlending, side: THREE.FrontSide });
const ring = mat("float r = length(vP.xz), d=(r-.93)/.045, a=exp(-d*d) + .3 * smoothstep(.8, .93, r)*smoothstep(-1.05,-.93,-r); gl_FragColor = vec4(vec3(1., .74, .34) * uE * 1.15, clamp(a, 0., 1.) * .85);");
const gem = mat("vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), l = max(0., dot(n, normalize(vec3(.35, .8, .45)))); gl_FragColor = vec4(uE * (mix(vec3(.75, .3, .03), vec3(1., .72, .24), l) * (.55 + .9 * l) + vec3(1., .85, .6) * (f * f) * .7 + vec3(1.) * pow(l, 24.) * 1.4), 1.);", { transparent: false, depthWrite: true });

/** Draws with the guide lights as they should be seen from `cam` with the learner at `me`; `slim`: how thick the beam is (1: the game's own). */
export function withGuide(guide: THREE.Object3D, cam: THREE.Vector3, me: THREE.Vector3, draw: () => void, exposure = 1, slim = 0.42) {
  const back: (() => void)[] = []; for (const m of [shaft, ring, gem]) { m.uniforms.uE.value = 1.25 / exposure; m.uniforms.uT.value = performance.now() / 1000; }
  guide.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; const was = m.material, s = m.scale.clone(), put = (q: THREE.Material, k: THREE.Vector3 | null) => { m.material = q; if (k) m.scale.copy(k); back.push(() => { m.material = was; m.scale.copy(s); }); }, t = m.geometry.type;
    // A tap is already a thin ring. The beacon shader expects a radius of 0.93 m and would erase it.
    if (m.name === "tap") return;
    if (m.name === "town-tap") {
      const p = m.position, y = p.y;
      p.y = Math.max(0, groundY(p.x, p.z)) + y - guide.position.y;
      back.push(() => { p.y = y; });
      return;
    }
    if (t === "CylinderGeometry") { m.getWorldPosition(p); const d = Math.hypot(p.x - cam.x, p.z - cam.z), k = THREE.MathUtils.smoothstep(d, 4, 24); /* (from near their name is enough: a bright column before the sky covers whom it is for) */ if (d < 5 || Math.hypot(p.x - me.x, p.z - me.z) < 2.2) { m.visible = false; back.push(() => { m.visible = true; }); } else { const w = slim * Math.min(3, Math.max(1, d / 25)) * Math.min(1, Math.max(0.3, d / 9)), had = m.onBeforeRender; put(shaft, new THREE.Vector3(s.x * w, s.y, s.z * w)); m.onBeforeRender = () => { shaft.uniforms.uK.value = k; shaft.uniformsNeedUpdate = true; }; back.push(() => { m.onBeforeRender = had; }); } }
    else if (t === "OctahedronGeometry") put(gem, new THREE.Vector3(s.x * 0.42, s.y * 0.62, s.z * 0.42)); else if (t === "RingGeometry") { /* (one who stands in it has found it) */ m.getWorldPosition(p); if (Math.hypot(p.x - me.x, p.z - me.z) < 0.9 * s.x + 0.35) { m.visible = false; back.push(() => { m.visible = true; }); } else put(ring, null); }
    else { const u = (was as THREE.ShaderMaterial).uniforms, e = u?.uEdge?.value as THREE.Color | undefined, f = u?.uFill?.value as THREE.Color | undefined; if (e && f) { const e0 = e.clone(), f0 = f.clone(); e.multiplyScalar(1 / exposure); f.multiplyScalar(1.1 / exposure); back.push(() => { e.copy(e0); f.copy(f0); }); } } });
  guide.updateMatrixWorld(true); try { draw(); } finally { for (const f of back.reverse()) f(); guide.updateMatrixWorld(true); }
}
