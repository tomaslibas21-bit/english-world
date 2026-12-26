// Water in the air: what the wind tears off the lip, the burst where the lip lands, froth thrown up by the white water,
// the mist that hangs there; and what the board and the hands throw up. All of it flies in the shader: the wave's own
// table says where it starts, so it belongs to the wave wherever that is.
import * as THREE from "three";
import { HAZE_GLSL, SUN, SUN_COLOR } from "../light";
import type { Tier } from "../materials";
import type { SurfWater } from "./water";

const FRAG = HAZE_GLSL + `
  precision highp float; uniform sampler2D tFoam; uniform vec3 uSunC, uSun; uniform vec3 fogColor; uniform float fogDensity; varying vec4 vK; varying vec3 vL; varying vec2 vR;
  void main(){ vec2 c = gl_PointCoord * 2. - 1.; float r = dot(c, c); float a = 1. - r; vec2 u = gl_PointCoord * vR.x + vR.y; /* (a drop is drawn out along its way) */ vec4 f = texture2D(tFoam, u); if (r > 1. || vK.x <= 0.) discard;
    if (vK.w > .5) {
      // Only a small bead on the lens. One bright edge and a darker one opposite it.
      c.x *= 1.14 - .23 * c.y; c.y += .079 * sin(c.x * 5.2);
      float h = length(c);
      float rim = exp(-230. * (h - .78) * (h - .78));
      float glint = exp(-44. * dot(c + vec2(.32, .56), c + vec2(.32, .56)));
      gl_FragColor = vec4(mix(vec3(.12, .23, .28), vec3(.96, 1., 1.), smoothstep(-.3, .46, -c.y) + glint),
        vK.x * (.27 * rim + .62 * glint + .12*smoothstep(-.91,-.55,-h)));
      return;
    }
    /* vK: opacity, how much it is mist (1) or drops (0), distance, - */
    float grain = f.b * .8 + f.g * .55 + f.r * .35, torn = smoothstep(.02, .34, a * 1.05 - (1. - clamp(grain - .42, 0., 1.)) * 1.02), soft = a * a * smoothstep(.12, .72, a * .55 + f.b * .75 - .45) * (.35 + .65 * f.r), k = mix(torn, soft, vK.y) * vK.x;
    if (vK.y < .5) { /* (drops: never one round blob, a handful of small ones drawn out along the way they fly, each lit on top) */ float fine = mix(1., .36, smoothstep(.2, .34, vK.y)), dir = vK.w < 0. ? vK.w + .35 * sin(vR.y * 4.) : vR.y * 1.7, cs = cos(dir), sn = sin(dir), dk = 0.; for (int i = 0; i < 9; i++) { if (i > 3 && fine > .9) break; float n = float(i) + floor(vR.y * 37.); vec2 o = fract(sin(vec2(n * 12.99, n * 78.23)) * 43758.5) * 2. - 1.; float R = (.15 + .27 * pow(fract(sin(n * 39.35) * 24634.6), 2.)) * fine; vec2 d = c - o * (.92 - R); d = vec2(d.x * cs + d.y * sn, (d.y * cs - d.x * sn) * 1.9); dk = max(dk, smoothstep(-R,-(R*.45),-length(d))*(.6 + .4 * fract(n * .618))); } k = max(k * smoothstep(.12, .5, vK.y) * .10, dk * vK.x); if (k < .004) discard; } else if (k < .004) discard;
    float up = clamp(-c.y * .35 + .62 + (f.b - .5) * .5, 0., 1.); vec3 col = vL * mix(vec3(.62, .74, .82), vec3(1.), up); float fg = 1. - exp(-fogDensity * fogDensity * vK.z * vK.z); gl_FragColor = vec4(mix(col, HAZE_C, fg), k);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const LIGHT = `uniform vec3 uSkyA; vec3 lit(vec3 w){ vec3 V = normalize(cameraPosition - w); float g = pow(max(dot(-V, uSun), 0.), 5.); return vec3(1.18, 1.27, 1.36) * (uSunC * (.42 + .75 * g) + uSkyA) * .3183 * 1.25; }`;

export interface Spray { reset(): void; group: THREE.Group; /** its light, and where in the world the sheet lies when it moves along with a boat (`uAway`) */ uniforms: { uLens: { value: number }; uSunC: { value: THREE.Vector3 }; uSun: { value: THREE.Vector3 }; uSkyA: { value: THREE.Vector3 }; uAway: { value: THREE.Vector2 } }; /** something throws water up: where, how fast, how many, how big */ burst(p: THREE.Vector3, v: THREE.Vector3, n: number, o?: { spread?: number; size?: number; life?: number; mist?: number; box?: number }): void; update(dt: number, cam: THREE.PerspectiveCamera, h: number, force: number): void; dispose(): void }

export function makeSpray(tier: Tier, W: SurfWater): Spray {
  const pc = tier === "pc", N = pc ? 3400 : 1000, M = pc ? 3000 : 900, group = new THREE.Group(), T = W.profile, U = W.uniforms, shared = { ...U, uLens: { value: -1 }, uSunC: { value: new THREE.Vector3(...SUN_COLOR) }, uSun: { value: SUN }, uPx: { value: 500 }, uForce: { value: 1 }, uSkyA: { value: new THREE.Vector3(0.42, 0.55, 0.7) }, uAway: { value: new THREE.Vector2() } };
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // ---- the wave's own
  const g = new THREE.BufferGeometry(), a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = r(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("aR", new THREE.BufferAttribute(a, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, fragmentShader: FRAG, vertexShader: `
    precision highp float; precision highp sampler2D; precision highp int; attribute vec4 aR; varying vec4 vK; varying vec3 vL; varying vec2 vR; uniform sampler2D tA, tB; uniform float uPx, uForce; uniform vec3 uSunC, uSun; uniform vec4 uMesh; ${W.head} ${W.table} ${LIGHT}
    vec4 h4(float p){ vec4 q = fract(vec4(p) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
    void main(){ float kind = aR.x, life = kind < .34 ? .55 + .3 * aR.y : kind < .66 ? .55 + .5 * aR.y : kind < .9 ? .5 + .45 * aR.y : 1.7 + 1.3 * aR.y, ti = uT / life + aR.z * 7., id = floor(ti), age = fract(ti); vec4 q = h4(id * 1.37 + aR.w * 911.); float s = age * life, x, P; vec3 p, v; float size, k, mist = 0.;
      float C = ${(T.tip - 1).toFixed(1)}, X = uCurl.x - uO.x * 0.;
      if (kind < .34) { /* off the lip */ x = X + 1.65 - 4.65 * q.x * q.x - .76 * q.z; p = onWave(x, int(C) + 1); P = phaseOf(x, uCurl.x, uCurl.y); v = vec3(-1.8 + q.y, .72 + 1.86 * q.w, .42 - 2.8 * q.y);
        p += v * s + vec3(-.72, -3.2, -2.2) * s * s;
        size = .017 + .036 * q.z * q.z + (q.z > .75 ? .28 : .02) * age;
        k=smoothstep(-.48, .08, P) * smoothstep(-1.3,-.5,-P) * (q.z > .75 ? .46 : .97);
        mist = q.z > .75 ? .87 : .08; }
      else if (kind < .66) { /* where it lands */ x = X - 2.35 - 2.6 * q.x; P = phaseOf(x, uCurl.x, uCurl.y); p = onWave(x, int(C)); p.y = mix(p.y, .1, .7); p.z += .15 + .5 * (q.w - .5); v = vec3(-1.4 + 2.2 * (q.y - .5), 1.7 + 3.5 * q.z * q.z + q.w, 1.9 * (q.w - .25)); p += v * s; p.y -= 4.9 * s * s; size = q.y < .72 ? .016 + .044 * q.y * q.y : .09 + .20 * (q.y - .72) * 3. + .16 * age; k = smoothstep(.45, .66, P)*smoothstep(-1.6,-.9,-P) * .95; mist = q.y < .72 ? .04 : .36; }
      else if (kind < .9) { /* off the white water */ x = X - 4. - 9. * q.x; P = phaseOf(x, uCurl.x, uCurl.y); p = onWave(x, int(C) - int(9. * q.w)); v = vec3(-1. + 1.6 * (q.y - .5), .9 + 2.1 * q.z * q.z, 1.2 * (q.w - .2)); p += v * s; p.y -= 4.9 * s * s; size = q.y < .66 ? .014 + .044 * q.y * q.y : .08 + .17 * (q.y - .66) * 3. + .13 * age; k = smoothstep(.7, .95, P) * .9; mist = q.y < .66 ? .04 : .36; }
      else { /* mist */ x = X - 1.6 - 5.5 * q.x; P = phaseOf(x, uCurl.x, uCurl.y); p = onWave(x, int(C)); p.y = max(p.y, .25 + .5 * q.w); v = vec3(-1.1, .45 + .5 * q.z, .5 - 1.7 * q.y); p += v * s; v.z -= .8 * age; size = .22 + .34 * q.y + .60 * age; k = smoothstep(.25, .66, P) * .09; mist = 1.; if (q.w > .36) { /* (and what the wind takes off the crest beside it) */ x = X + .4 + 7. * q.x * q.x; P = phaseOf(x, uCurl.x, uCurl.y); p = onWave(x, int(C)); s *= .5; v = vec3(-.7 + .5 * q.y, .75 + .9 * q.z, -2.6 - 1.6 * q.y); p += v * s; p.y -= 1.5 * s * s; size = .024 + .042 * q.z * q.z + (q.z > .62 ? .32 : .02) * age; k = smoothstep(-.97, -.5, P) * (q.z > .62 ? .33 : .81) * smoothstep(.3, .7, sin(x * 1.7 + uT * 1.3) * .5 + .5); mist = q.z > .62 ? .95 : .1; } }
      { float big = clamp(highOf(x) / 1.7, .25, 1.15); size *= big; } k *= smoothstep(0., .06, age)*smoothstep(-1.,-.45,-age) * smoothstep(.55, 1.5, highOf(x)) * uForce; p.y += -.125 + swellAt(p.xz); vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; float px = size * uPx / max(.1, -e.z); k *= min(1., px / 1.6) * smoothstep(.6, 3.2, -e.z); gl_PointSize = clamp(px * 2., 1.6, 420.); vK = vec4(k, mist, length(e.xyz), 0.); vL = lit(p); vR = vec2(.16 + 1.5 * size + .5 * mist * smoothstep(.04, .2, size), q.x * 7.3 + aR.w); if (k <= .003) gl_Position = vec4(2., 2., 2., 1.); }` });
  const own = new THREE.Points(g, m); own.frustumCulled = false; own.renderOrder = 4; group.add(own);
  // ---- the learner's
  const B = new THREE.BufferGeometry(), P0 = new THREE.BufferAttribute(new Float32Array(M * 3), 3), V0 = new THREE.BufferAttribute(new Float32Array(M * 4), 4), S0 = new THREE.BufferAttribute(new Float32Array(M * 4).fill(-99), 4); for (const x of [P0, V0, S0]) x.setUsage(THREE.DynamicDrawUsage); B.setAttribute("position", P0); B.setAttribute("aV", V0); B.setAttribute("aB", S0); B.boundingSphere = g.boundingSphere;
  const mb = new THREE.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, fragmentShader: FRAG, vertexShader: `
    precision highp float; attribute vec4 aV, aB; varying vec4 vK; varying vec3 vL; varying vec2 vR; uniform float uPx, uT, uLens; uniform vec2 uAway; uniform vec3 uSunC, uSun; ${LIGHT}
    void main(){
      // Borrow two points for less than a second, just after the drop.
      if (gl_VertexID < 2 && uLens > 0. && uLens < .68) {
        float i = float(gl_VertexID), d = uLens - i * .07;
        gl_Position = vec4(-.72 + .112 * i, .29 - .17 * i - .23 * d * d, -.92, 1.);
        gl_PointSize = uPx * (.035 - .017 * i);
        vK = vec4(smoothstep(.0, .05, d) * (1. - smoothstep(.17, .58, d)), 0., 0., 1.);
        vL = vec3(1.); vR = vec2(0.);
        return;
      }
      float s = uT - aB.x, age = s / aB.y; if (age < 0. || age > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vK = vec4(0.); return; } float dr = .9 + 1.6 * aB.w; vec3 p = position - vec3(uAway.x, 0., uAway.y) + aV.xyz * (1. - exp(-dr * s)) / dr; p.y -= mix(4.9, 1.3, aB.w) * s * s; float size = aB.z * (1. + 1.7 * age * (.5 + aB.w)); vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; float px = size * uPx / max(.1, -e.z); gl_PointSize = clamp(px * 2., 1.6, 300.); vec2 fly = (mat3(viewMatrix) * (aV.xyz * exp(-dr * s) - vec3(0., 9.8 * s, 0.))).xy;
      vK = vec4(mix(.9, .17, aB.w)*smoothstep(-1.,-.5,-age) * min(1., px / 1.4), .15 + .75 * aB.w, length(e.xyz), atan(-fly.y, fly.x + .0001) - 6.2832); vL = lit(p); vR = vec2(.14 + .9 * size + .55 * aB.w, aV.w * 9.); }` });
  const thrown = new THREE.Points(B, mb); thrown.frustumCulled = false; thrown.renderOrder = 4; group.add(thrown); let at = 0, dirty = false;
  // A small view can be followed by a full one without a tick in between.
  // Size the same drops for the picture that will actually be drawn.
  const view = new THREE.Vector4();
  own.onBeforeRender = thrown.onBeforeRender = (r, _, cam) => {
    r.getCurrentViewport(view);
    shared.uPx.value = .5 * view.w * cam.projectionMatrix.elements[5];
  };
  return {
    group, uniforms: shared,
    reset() { at = 0; S0.array.fill(-99); dirty = true; },
    burst(p, v, n, { spread = 0.5, size = 0.05, life = 0.7, mist = 0.1, box = 0.1 } = {}) { const t = U.uT.value as number, away = shared.uAway.value; for (let i = 0; i < Math.round(pc ? n : n * 0.45); i++) { const f = 0.45 + 0.6 * r(), q = spread * v.length(), b = () => (r() + r() - 1); P0.setXYZ(at, p.x + b() * box + away.x, p.y + b() * box * 0.4, p.z + b() * box + away.y); V0.setXYZW(at, v.x * f + b() * q, v.y * f + Math.abs(b()) * q * 0.7, v.z * f + b() * q, r()); const z = r(); S0.setXYZW(at, t - r() * 0.02, life * (0.55 + 0.7 * r()), size * (0.35 + 1.3 * z * z), Math.min(1, mist * (0.4 + 1.2 * r()))); at = (at + 1) % M; } dirty = true; },
    update(_dt, cam, h, force) { shared.uPx.value = h / (2 * Math.tan((cam.fov * Math.PI) / 360)); shared.uForce.value = force; own.visible = force > 0.01; if (dirty) { P0.needsUpdate = V0.needsUpdate = S0.needsUpdate = true; dirty = false; } },
    dispose() { g.dispose(); m.dispose(); B.dispose(); mb.dispose(); },
  };
}
