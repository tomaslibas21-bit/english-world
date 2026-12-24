// Things that turn and blink: the slow fans under El Muelle's roof, the barber's post, the pharmacy's green cross, the lamp of the lighthouse.
import * as THREE from "three";
import { looseMaterial, type Tier } from "../materials";
import { AIRS } from "../town/parts";
import type { Now } from "./part";

const at = (is: string) => AIRS.filter((a) => a.is === is);
/** Pieces put together into one shape. */
export function together(L: THREE.BufferGeometry[]) { const P: number[] = [], N: number[] = [], U: number[] = [], X: number[] = []; for (const g of L) { const b = P.length / 3, x = g.index; P.push(...g.getAttribute("position").array); N.push(...g.getAttribute("normal").array); U.push(...g.getAttribute("uv").array); if (x) for (let i = 0; i < x.count; i++) X.push(x.getX(i) + b); else for (let i = 0; i < g.getAttribute("position").count; i++) X.push(i + b); g.dispose(); } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); o.setIndex(X); return o; }

/** The lighthouse's lantern (town/buildings.ts), and how long its lamp takes once round (s). */
const LIGHT = new THREE.Vector3(104, 16.5, -88), ROUND = 9;
export function makeLamps(tier: Tier, time: { value: number }) {
  const group = new THREE.Group(), pc = tier === "pc", gone: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (gone.push(x), x), list: { o: THREE.Object3D; p: THREE.Vector3; far: number }[] = [], add = (o: THREE.Object3D, p: THREE.Vector3, far: number) => { group.add(o); list.push({ o, p, far }); return o; };
  // ---- fans: four blades with a little pitch, their irons
  const blade = () => { const L: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) { L.push(new THREE.BoxGeometry(0.74, 0.012, 0.135).rotateX(0.2).translate(0.5, 0, 0).rotateY((i * Math.PI) / 2), new THREE.BoxGeometry(0.16, 0.008, 0.035).translate(0.12, 0.008, 0).rotateY((i * Math.PI) / 2)); } return together(L); }, fg = keep(blade()), fm = keep(looseMaterial({ tier }, { color: "#8a5f3b", roughness: 0.55, envMapIntensity: 0.55 }, undefined, "fan"));
  const fans = at("fan").map((a, i) => { const o = new THREE.Mesh(fg, fm); o.position.set(...a.p); o.name = "life-fan"; add(o, o.position, 40); return { o, v: 4.4 + i * 0.7, a: i * 0.9 }; });
  // ---- the barber's post: stripes that climb round and round behind glass
  for (const a of at("barber")) {
    const m = keep(looseMaterial({ tier }, { color: "#ffffff", roughness: 0.16, envMapIntensity: 1 }, (sh) => { sh.uniforms.uTime = time; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = uv;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ; uniform float uTime;").replace("#include <color_fragment>", "#include <color_fragment>\n{ float s = fract(vQ.x * 2. + vQ.y * 1.7 - uTime * .42), w = fwidth(vQ.x * 2. + vQ.y * 1.7) + .004; float r = smoothstep(.0, w, s) * smoothstep(.22 + w, .22, s), b = smoothstep(.5 - w, .5, s) * smoothstep(.72 + w, .72, s); diffuseColor.rgb = mix(mix(vec3(.86, .85, .81), vec3(.56, .025, .05), r), vec3(.02, .09, .36), b); }"); }, "barber")), g = keep(new THREE.CylinderGeometry(0.0725, 0.0725, 0.52, pc ? 28 : 16, 1, true).translate(0, 0.26, 0)); const o = new THREE.Mesh(g, m); o.position.set(...a.p); o.name = "life-barber"; o.receiveShadow = true; add(o, o.position, 55); }
  // ---- the pharmacy's cross: rows of green lamps with a programme of their own
  for (const a of at("cross")) {
    const m = keep(new THREE.ShaderMaterial({ uniforms: { uTime: time }, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec2 v; uniform float uTime;
      void main(){ vec2 q = abs(v); if (min(q.x, q.y) > .135) discard; float e = max(min(q.x, q.y) - .12, max(q.x, q.y) - .405); if (e > 0.) discard;
        vec2 c = floor(v / .03) + .5, f = v - c * .03; float d = length(f), fw = fwidth(v.x) * .7, far = smoothstep(.004, .016, fw), dot_ = mix(smoothstep(.0098 + fw, .0098 - fw, d), .42, far); vec2 l = abs(c * .03); float r = max(l.x, l.y), rim = max(min(l.x, l.y) - .12, r - .405);
        float t = mod(uTime, 14.), on; if (t < 4.) on = step(r, mod(t, 2.) * .30) ; else if (t < 7.) on = step(-.031, rim) + step(.5, fract(t * 1.2)) * step(rim, -.031); else if (t < 11.) on = .25 + .75 * step(.62, fract(r * 5. - t * 1.3)); else on = step(.5, fract(t * 1.1 + .1));
        on = clamp(on, 0., 1.); vec3 col = mix(vec3(.004, .03, .014), vec3(.05, 2.6, .75), on) * dot_ + vec3(.006, .02, .012); gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })), g = keep(new THREE.PlaneGeometry(0.84, 0.84)); const o = new THREE.Mesh(g, m); o.position.set(a.p[0] + Math.sin(a.rot) * 0.0745, a.p[1], a.p[2] + Math.cos(a.rot) * 0.0745); o.rotation.y = a.rot; o.name = "life-cross"; add(o, o.position, 90); }
  // ---- the lighthouse: a lens that turns in its lantern and flashes when it looks at you
  const lens = new THREE.Mesh(keep(together([new THREE.CylinderGeometry(0.36, 0.36, 0.95, pc ? 24 : 14, 1), new THREE.CylinderGeometry(0.44, 0.44, 0.05, 20).translate(0, 0.5, 0), new THREE.CylinderGeometry(0.44, 0.44, 0.05, 20).translate(0, -0.5, 0), ...[0, 1].map((i) => new THREE.CylinderGeometry(0.33, 0.36, 0.12, 20).rotateX(Math.PI / 2).translate(0, 0, 0.38).rotateY(i * Math.PI)), new THREE.CylinderGeometry(0.09, 0.14, 0.5, 10).translate(0, -0.75, 0)])), keep(looseMaterial({ tier }, { color: "#d9c48a", roughness: 0.12, metalness: 0.35, envMapIntensity: 1.6 }, undefined, "lens"))); lens.position.copy(LIGHT); lens.name = "life-lens"; add(lens, LIGHT, 260);
  const fl = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: "varying vec2 v; void main(){ v = position.xy; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xyz += vec3(position.xy * max(1.5, -p.z * .035), 1.2); gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec2 v; uniform float k; void main(){ float r = length(v); float c = exp(-r * r * 34.) * 3. + exp(-r * 5.5) * .45 * smoothstep(1., .5, r) + exp(-abs(v.y) * 46.) * exp(-abs(v.x) * 3.6) * .5 * smoothstep(1., .6, abs(v.x)); gl_FragColor = vec4(vec3(1.5, 1.25, .85) * c * k, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" })), flash = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), fl); flash.position.copy(LIGHT); flash.renderOrder = 7; flash.frustumCulled = false; flash.name = "life-flash"; group.add(flash);
  return { group, update(n: Now) {
    for (const q of list) q.o.visible = q.p.distanceTo(n.eye) < q.far; for (const f of fans) if (f.o.visible) { f.a += f.v * n.dt; f.o.rotation.y = f.a; }
    const a = (n.t / ROUND) * Math.PI * 2; lens.rotation.y = a; const to = Math.atan2(n.eye.x - LIGHT.x, n.eye.z - LIGHT.z), c = Math.abs(Math.cos(a - to)), k = Math.pow(c, 220) * 1.0; flash.visible = k > 0.004; fl.uniforms.k.value = k;
  }, dispose() { for (const g of gone) g.dispose(); } };
}
