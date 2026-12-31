// Steam over pots and hot plates, smoke from the grill and El Muelle's chimney: soft puffs that rise, bend with the wind, grow, tear and fade. All of
// them are one drawing: a card each, its place worked out by the graphics card from its number and the time. Every puff has a shape of its own that
// goes on changing, is lit from the sun's side, glows when one looks through it towards the sun, and fades near the eye.
import * as THREE from "three";
import { SUN_COLOR, TOWN_SUN } from "../light";
import { AIRS } from "../town/parts";
import { GUST_GLSL } from "../wind";
import type { Tier } from "../materials";
import type { Now } from "./part";

/** `n`: puffs, `life`: seconds, `up`: how fast they rise (m/s), `from`, `to`: how large (m), `a`: how thick, `wide`: from how wide a place, `c`: colour, `far`: seen from how far (m) */
interface Kind { n: number; life: number; up: number; from: number; to: number; a: number; wide: number; c: [number, number, number]; far: number }
const KINDS: Record<string, Kind> = {
  chimney: { n: 26, life: 9, up: 1.15, from: 0.22, to: 2.3, a: 0.42, wide: 0.08, c: [0.62, 0.62, 0.64], far: 170 }, grill: { n: 16, life: 5, up: 0.75, from: 0.14, to: 1.15, a: 0.5, wide: 0.25, c: [0.6, 0.61, 0.64], far: 60 },
  pot: { n: 16, life: 2.8, up: 0.55, from: 0.10, to: 0.62, a: 0.6, wide: 0.13, c: [0.95, 0.96, 0.98], far: 30 }, plate: { n: 10, life: 2.0, up: 0.5, from: 0.09, to: 0.48, a: 0.42, wide: 0.16, c: [0.9, 0.91, 0.94], far: 26 }, flue: { n: 9, life: 4.5, up: 0.8, from: 0.16, to: 0.95, a: 0.26, wide: 0.05, c: [0.85, 0.86, 0.88], far: 60 },
};
export function makeSmoke(tier: Tier, time: { value: number }, field?: { map: THREE.Texture; at: THREE.Vector4; flat?: THREE.Texture }) {
  const L = AIRS.filter((a) => KINDS[a.is]), thin = tier === "pc" ? 1 : 0.7, at: number[] = [], how: number[] = [], size: number[] = [], tint: number[] = []; let total = 0;
  for (const [j, a] of L.entries()) { const K = KINDS[a.is], n = Math.max(4, Math.round(K.n * thin)); for (let i = 0; i < n; i++) { at.push(...a.p, K.wide * a.s); how.push((i + 0.37 * j) / n, K.life, K.up * (0.85 + 0.15 * a.s), K.far); size.push(K.from * a.s, K.to * a.s, tier === "pc" ? K.a * 0.55 : Math.min(0.8, K.a * 1.25), /* (phones mix colours as they are on the screen, computers as light: the same steam looks thinner there) */ (i * 0.618 + j * 0.31) % 1); tint.push(...K.c); } total += n; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("iAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("iHow", new THREE.InstancedBufferAttribute(new Float32Array(how), 4)); g.setAttribute("iSize", new THREE.InstancedBufferAttribute(new Float32Array(size), 4)); g.setAttribute("iTint", new THREE.InstancedBufferAttribute(new Float32Array(tint), 3)); g.instanceCount = total;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: time, uSun: { value: TOWN_SUN.clone().normalize() }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) }, uField: { value: field?.flat ?? field?.map ?? null }, uFieldAt: { value: field?.at ?? new THREE.Vector4() } },
    vertexShader: `${GUST_GLSL} attribute vec4 iAt, iHow, iSize; attribute vec3 iTint; uniform float uTime; uniform sampler2D uField; uniform vec4 uFieldAt; uniform vec3 uSun; varying vec2 vP; varying vec4 vS; varying vec3 vC, vSide, vAmb; varying float vGlow;
      #include <fog_pars_vertex>
      float h1(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        // (each time a puff begins again it is another one)
        float k = uTime / iHow.y + iHow.x, turn = floor(k), a = k - turn, id = iSize.w * 91.7 + turn * 17.31 + iAt.x; vec2 r = vec2(h1(id), h1(id + 3.7)) - .5; float r3 = h1(id + 9.1), T = a * iHow.y, born = uTime - T;
        // (how far the wind has carried it: what blew while it was on its way, not what blows now, so a gust runs through the plume and the plume never swings back)
        float gust = (gustAt(iAt.xz, born + T * .2) + gustAt(iAt.xz, born + T * .5) + gustAt(iAt.xz, born + T * .85)) / 3., high = smoothstep(0., 2.2, T * iHow.z), big = step(1.5, iSize.y);
        // slower and windier higher up
        vec3 p = iAt.xyz + vec3(r.x, 0., r.y) * iAt.w * 2.; p.y += iHow.z * T * (1.15 - .35 * a) * (.85 + .3 * r3); p.xz += vec2(.83, .55) * (.10 + 1.15 * gust * high) * T * mix(.6, 2.1, big); p.y -= big * gust * high * T * .28; p.xz += vec2(-.55, .83) * (r.y + r.x) * T * .16 * high * (.5 + gust);
        p += vec3(sin(born * 1.7 + T * 1.3 + r.x * 6.), .3 * sin(T * 2.1 + r3 * 6.), cos(born * 1.3 + T * 1.1 + r.y * 6.)) * .07 * (T * iHow.z) * (.6 + r3);
        float s = mix(iSize.x, iSize.y, pow(a, .75)) * (.8 + .45 * r3) * (1. + .5 * gust * a * big); vec3 to = cameraPosition - p; float d = length(to);
        float w = r3 * 6.283 + (r.x * 1.2) * T * .5; vec2 c = mat2(cos(w), sin(w), -sin(w), cos(w)) * position.xy; vP = position.xy; float fade = smoothstep(0., .10, a) * pow(1. - a, 1.5) * smoothstep(mix(s * .35 + .15, s * 1.1 + 2.5, big), mix(s * .8 + .7, s * 2. + 7., big), d) * (1. - smoothstep(iHow.w * .75, iHow.w, d));
        if (fade < .002) { gl_Position = vec4(2., 2., 2., 1.); return; } to /= d; vec3 x=to.xz==vec2(0.)?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),to)), y=cross(to,x);
        vS = vec4(r3 * 37., T, iSize.z * fade, a); vC = iTint; vec3 sd = vec3(dot(uSun, x), dot(uSun, y), dot(uSun, to)); vSide = vec3(mat2(cos(w), -sin(w), sin(w), cos(w)) * sd.xy, sd.z); vGlow = pow(max(0., -dot(to, uSun)), 5.);
        vec2 fu = clamp((iAt.xz - uFieldAt.xy) * uFieldAt.zw, 0., 1.); vec3 f = texture2D(uField, vec2(fu.x, .008 + fu.y * .484)).rgb; vAmb = pow(f * f * 9.42, vec3(.88));
        vec4 mvPosition = viewMatrix * vec4(p + (x * c.x + y * c.y) * s, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uSunC; varying vec2 vP; varying vec4 vS; varying vec3 vC, vSide, vAmb; varying float vGlow;
      #include <fog_pars_fragment>
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec2 q = vP * 1.25 + vS.x; float t = vS.y * .35; vec2 w = vec2(n2(q * 1.3 + t), n2(q * 1.3 + 7. - t)) - .5; float r = length(vP), f = n2(q * 1.6 + w * 1.5 - vec2(0., t)) * .55 + n2(q * 3.7 + w * 2.2 + t) * .3 + n2(q * 8.1 - t * 1.4) * .15;
        float thick = smoothstep(-1.,0.,-r) * smoothstep(.22 + .30 * vS.w, .75, f + .32 * (1. - r)); float a = vS.z * thick; if (a < .004) discard;
        // the side towards the sun is bright, the other one has the sky's light; thin edges glow against the light
        vec3 N = vec3(vP + w * .9, sqrt(max(.05, 1. - r * r))); float side = clamp(dot(normalize(N), vSide) * .5 + .5, 0., 1.); vec3 c = vC * (vAmb * .75 + uSunC * (.10 + .24 * side * side) + uSunC * vGlow * (1. - thick * .6) * .9);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = "life-smoke"; const near = new THREE.Vector3(); let on = true;
  return { group: mesh, update(n: Now) { on = L.some((a) => near.set(...a.p).distanceTo(n.eye) < KINDS[a.is].far); mesh.visible = on; }, dispose() { g.dispose(); m.dispose(); } };
}
