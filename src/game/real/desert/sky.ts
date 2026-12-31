// The desert's air: one sun that sinks from the hot afternoon to the ranges while the run lasts (the timer is the time of
// day, as in the game), and the sky, the haze and the light that follow from it. The sky is worked out as light really
// scatters in air and dust, into one small picture whenever the sun has moved; the dome, the haze over everything far off
// and the surroundings that things mirror all read it, so they always belong together.
import * as THREE from "three";
import { ROAD_LOOK } from "../../road/look";
import type { Tier } from "../materials";

const { lerp, clamp, degToRad } = THREE.MathUtils;
type N3 = [number, number, number];
/** How high the sun stands (degrees) and how wide the camera's eye opens, by the time of day (0 to 1). */
const DAY: { t: number; up: number; eye: number; dust: number }[] = [{ t: 0, up: 27, eye: 1.02, dust: 1.0 }, { t: 0.36, up: 15.5, eye: 1.14, dust: 1.15 }, { t: 0.7, up: 7.2, eye: 1.45, dust: 1.35 }, { t: 1, up: 2.2, eye: 2.1, dust: 1.6 }];
const at = (day: number) => { let i = 1; while (i < DAY.length - 1 && DAY[i].t < day) i++; const a = DAY[i - 1], b = DAY[i], k = clamp((day - a.t) / (b.t - a.t), 0, 1); return { up: lerp(a.up, b.up, k), eye: lerp(a.eye, b.eye, k), dust: lerp(a.dust, b.dust, k) }; };

// ---- the air itself (kilometres; the road lies 900 m high): what scatters by its own size, dust, ozone
const RG = 6360, RT = 6440, SEA = 0.9, BR: N3 = [5.8e-3, 13.5e-3, 33.1e-3], BO: N3 = [0.65e-3, 1.881e-3, 0.085e-3], BM = 5.4e-3, DUST: N3 = [1.0, 0.9, 0.74], SUN_E = 5.7, SKY_K = 1.75;
const v3 = (a: ArrayLike<number>, k = 1) => `vec3(${Array.from(a, (v) => (v * k).toFixed(6)).join(",")})`;
const AIR = `const float RG = ${RG}., RT = ${RT}.; const vec3 BR = ${v3(BR)}, BO = ${v3(BO)}, BM = ${v3(DUST, BM)}; uniform float uDust;
  vec3 thick(float h){ return vec3(exp(-h / 8.), exp(-h / 1.15) * uDust, max(0., 1. - abs(h - 25.) / 15.)); }
  vec3 taken(vec3 a){ return exp(-(BR * a.x + BM * 1.12 * a.y + BO * a.z)); }
  float edge(vec3 o, vec3 d, float R){ float b = dot(o, d); return -b + sqrt(max(0., b * b - dot(o, o) + R * R)); }
  vec3 toSun(vec3 p, vec3 s){ float L = edge(p, s, RT) / 8.; vec3 a = vec3(0.); for (int i = 0; i < 8; i++) a += thick(length(p + s * L * (float(i) + .5)) - RG) * L; return taken(a); }`;
/** The same on the processor: what is left of the sunlight at `h` km. */
function sunLeft(up: number, h: number, dust: number): N3 {
  const s = [Math.cos(up), Math.sin(up)], y0 = RG + h, b = y0 * s[1], L = (-b + Math.sqrt(b * b - y0 * y0 + RT * RT)) / 24, a = [0, 0, 0];
  for (let i = 0; i < 24; i++) { const t = L * (i + 0.5), q = Math.hypot(s[0] * t, y0 + s[1] * t) - RG; a[0] += Math.exp(-q / 8) * L; a[1] += Math.exp(-q / 1.15) * dust * L; a[2] += Math.max(0, 1 - Math.abs(q - 25) / 15) * L; }
  return [0, 1, 2].map((i) => Math.exp(-(BR[i] * a[0] + BM * DUST[i] * 1.12 * a[1] + BO[i] * a[2]))) as N3;
}

/** What every shader of the desert knows of the air. `skyAt`: the sky's light from a direction; `hazed`: a colour seen through the air, `w` = from the eye to the point (m). */
export const AIR_U = { uSkyMap: { value: null as THREE.Texture | null }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Vector4(2.1e-4, 1 / 420, 0, 0) }, uGround: { value: new THREE.Vector3() } };
export const AIR_GLSL = `uniform sampler2D uSkyMap; uniform vec3 uSunD, uSunC, uGround; uniform vec4 uHaze;
  vec3 skyAt(vec3 d){ float el = asin(clamp(d.y, -1., 1.)), az = acos(clamp(dot(normalize(d.xz + vec2(1e-6)), normalize(uSunD.xz)), -1., 1.)); return textureLod(uSkyMap,vec2(sqrt(az*.31830989),.5+.5*sign(el)*sqrt(abs(el)*.63661977)),0.).rgb; }
  vec3 hazed(vec3 c, vec3 w){ float L = length(w); vec3 d = w / max(L, 1e-3); float k = w.y * uHaze.y, m = abs(k) < 1e-3 ? 1. : (1. - exp(-k)) / k; float t = uHaze.x * L * m; vec3 e = exp(-t * vec3(.72, 1., 1.42));
    float mu = max(dot(d, uSunD), 0.); vec3 a = skyAt(normalize(vec3(d.x, max(d.y, .0) + .035, d.z))); a += uSunC * (pow(mu, 9.) * .035 + pow(mu, 48.) * .05); return c * e + a * (1. - e); }`;
/** Lets a material of three.js be seen through the desert's air (before the film curve). */
export function airy<T extends THREE.Material>(m: T): T {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); Object.assign(sh.uniforms, AIR_U); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${AIR_GLSL}`).replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb = hazed(gl_FragColor.rgb, -(vec4(vViewPosition, 0.) * viewMatrix).xyz);"); };
  m.customProgramCacheKey = () => "airy:" + key(); return m;
}

export class Sky {
  readonly sun = new THREE.Vector3(); readonly sunColor = new THREE.Color(); eye = 1; day = -1;
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; env: THREE.Texture | null = null; private envRt: THREE.WebGLRenderTarget | null = null; private pmrem: THREE.PMREMGenerator; private around = new THREE.Scene(); private around2: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private envDay = -1;
  private map = new THREE.WebGLRenderTarget(192, 128, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); private air: THREE.ShaderMaterial; private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private clouds: THREE.WebGLRenderTarget; private high = new THREE.Vector3();
  private startUp = DAY[0].up;
  private az: number; private clear: number;
  /** `o`: another place than the desert (the open sea): where the sun goes down, and how much of the dust there is */
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, strips: THREE.Texture, o: { azimuth?: number; dust?: number } = {}) {
    this.az = o.azimuth ?? ROAD_LOOK.sunAzimuth; this.clear = o.dust ?? 1;
    this.quad.frustumCulled = false; this.sc.add(this.quad); this.pmrem = new THREE.PMREMGenerator(r); const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", flat = { depthTest: false, depthWrite: false, toneMapped: false };
    this.air = new THREE.ShaderMaterial({ ...flat, vertexShader: V, uniforms: { uS: { value: new THREE.Vector2() }, uDust: { value: 1 } }, fragmentShader: `varying vec2 v; uniform vec2 uS; ${AIR}
      void main(){ float az = v.x * v.x * 3.14159265, q = v.y * 2. - 1., el = sign(q) * q * q * 1.5707963; vec3 d = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az)), s = vec3(uS.x, uS.y, 0.), o = vec3(0., RG + ${SEA}, 0.); if (el < 0.) d = normalize(vec3(d.x, max(d.y, -.02) * .1, d.z));
        float mu = dot(d, s), L = min(edge(o, d, RT), 420.), pr = .0596831 * (1. + mu * mu), g = .74, pm = .0795775 * ((1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .72 + .28 * (1. + .4 * mu)); vec3 a = vec3(0.), c = vec3(0.); float was = 0.;
        for (int i = 0; i < 30; i++) { float u = (float(i) + 1.) / 30., t = L * u * u * u, dt = t - was, m = was + dt * .5; was = t; vec3 p = o + d * m, k = thick(length(p) - RG) * dt; a += k * .5; vec3 T = taken(a), S = toSun(p, s); a += k * .5;
          c += T * (S * (BR * k.x * pr + BM * k.y * pm) + (S * .55 + .02) * (BR * k.x + BM * k.y) * .055); }
        gl_FragColor = vec4(c * ${(SUN_E * SKY_K).toFixed(4)}, 1.); }` });
    // (the clouds' four grey strips become one picture: cover, the afternoon's light, the dusk's, ice)
    const pc = tier === "pc"; this.clouds = new THREE.WebGLRenderTarget(pc ? 2048 : 1024, pc ? 512 : 256, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 4 });
    const pack = new THREE.ShaderMaterial({ ...flat, vertexShader: V, uniforms: { t: { value: strips } }, fragmentShader: "varying vec2 v; uniform sampler2D t; float s(float i){ return texture2D(t, vec2(v.x, (3. - i + clamp(v.y, .003, .997)) * .25)).r; } void main(){ gl_FragColor = vec4(s(0.), s(1.), s(2.), s(3.)); }" }); this.pass(pack, this.clouds); pack.dispose();
    const dome = (env: boolean) => { const m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...AIR_U, clouds: { value: this.clouds.texture }, uHigh: { value: this.high }, uDusk: { value: 0 }, uTurn: { value: (0.22 - this.az) / 6.2831853 }, uDrift: { value: 0 }, uFlash: { value: 0 } },
      vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }",
      fragmentShader: `varying vec3 vD; uniform sampler2D clouds; uniform vec3 uHigh; uniform float uDusk, uTurn, uDrift, uFlash; ${AIR_GLSL}
        void main(){ vec3 d = normalize(vD), c = skyAt(vec3(d.x, max(d.y, .0), d.z)); float mu = max(dot(d, uSunD), 0.), el = asin(clamp(d.y, 0., 1.)) / 1.2217305;
          float u=(d.xz==vec2(0.)?0.:atan(d.x,-d.z))*.15915494+uTurn, w=pow(el,.625); vec2 du=dFdx(vec2(u,w)), dv=dFdy(vec2(u,w)); du.x-=round(du.x); dv.x-=round(dv.x); if (d.y>0. && el<1.) {
            vec4 t = textureGrad(clouds, vec2(u, w), du, dv), i2 = textureGrad(clouds, vec2(u + uDrift, w), du, dv); vec3 up = skyAt(normalize(vec3(d.x, .9, d.z))), side = skyAt(normalize(vec3(d.x, .12, d.z)));
            float ice = i2.a * (1. - smoothstep(.72, 1., el)); vec3 ic = uHigh * (.13 + .30 * pow(mu, 3.) + .9 * pow(mu, 22.)) * (1. + uDusk * .5) + up * .55; c = mix(c, ic, ice * mix(.62, .85, uDusk));
            float l = mix(t.g, t.b, uDusk); l = l * l * 1.9; vec3 cc = uHigh * l * mix(.34, .42, uDusk) + up * .55 + side * .25; float far = exp(-max(0., .22 - el) * 4.5); cc = mix(side, cc, far); c = mix(c, cc, t.r * smoothstep(.0, .05, el)); }
          c += uSunC * (pow(mu, 400.) * .55 + pow(mu, 3000.) * 2.2) * (1. + uFlash); ${env ? "c = min(c, vec3(9.)); c = mix(c, uGround, smoothstep(0., .03, -d.y));" : "c += uSunC * 26. * smoothstep(.99992, .99996, mu);"}
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); m.frustumCulled = false; m.renderOrder = 1000; return m; };
    this.dome = dome(false); this.dome.name = "desert-sky"; this.around2 = dome(true); this.around2.renderOrder = -1; this.around.add(this.around2);
  }
  private pass(m: THREE.Material, to: THREE.WebGLRenderTarget) { const r = this.r, was = r.getRenderTarget(), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; this.quad.material = m as THREE.MeshBasicMaterial; r.setRenderTarget(to); r.render(this.sc, this.cam); r.setRenderTarget(was); r.toneMapping = tone; }
  /** What else the surroundings show to things that mirror them (the ranges). */
  mirror(o: THREE.Object3D) { this.around.add(o); }
  /** Carry the afternoon sun through the turn into road coordinates.
   * Also rotate the cloud map and invalidate the cached reflection. */
  depart(sun: THREE.Vector3) {
    this.az = Math.atan2(sun.x, -sun.z);
    this.startUp = THREE.MathUtils.radToDeg(Math.asin(sun.y));
    for (const sky of [this.dome, this.around2]) sky.material.uniforms.uTurn.value = (0.22 - this.az) / (2 * Math.PI);
    this.day = this.envDay = -1;
  }
  /** The light as it is at `day`; `far`: also the surroundings' picture when the sun has moved enough. */
  set(day: number, dt = 0) {
    const D = at(day);
    D.up += (this.startUp - DAY[0].up) * (1 - THREE.MathUtils.smoothstep(day, 0, DAY[1].t));
    D.dust *= this.clear; const u = this.dome.material.uniforms; u.uDrift.value += dt * 0.00035; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 1.6); if (Math.abs(day - this.day) < 0.0015) return; this.day = day; const up = degToRad(D.up), az = this.az;
    this.sun.set(Math.sin(az) * Math.cos(up), Math.sin(up), -Math.cos(az) * Math.cos(up)); AIR_U.uSunD.value.copy(this.sun); const T = sunLeft(up, SEA, D.dust), H = sunLeft(up, 6, D.dust * 0.6); this.sunColor.setRGB(T[0] * SUN_E, T[1] * SUN_E, T[2] * SUN_E); AIR_U.uSunC.value.set(...T).multiplyScalar(SUN_E); this.high.set(...H).multiplyScalar(SUN_E); this.eye = D.eye;
    AIR_U.uHaze.value.x = 1.5e-4 * D.dust; this.air.uniforms.uS.value.set(Math.cos(up), Math.sin(up)); this.air.uniforms.uDust.value = D.dust; this.pass(this.air, this.map); AIR_U.uSkyMap.value = this.map.texture; const dusk = THREE.MathUtils.smoothstep(day, 0.3, 0.95); u.uDusk.value = this.around2.material.uniforms.uDusk.value = dusk;
    // (the ground's own light, for whatever mirrors it from above: earth in the sun and under the sky)
    const lit = Math.sin(up) * 0.31, sky = 0.33 * SKY_K; AIR_U.uGround.value.set(0.40 * (T[0] * SUN_E * lit + 0.42 * sky), 0.245 * (T[1] * SUN_E * lit + 0.5 * sky), 0.15 * (T[2] * SUN_E * lit + 0.62 * sky));
  }
  /** True: it is another picture now. (Once there is one, the later ones are copied into it, in the picture after: with a new one three.js asks every material again whether its shader still fits, a hundred of them, fifty milliseconds on a busy computer.) */
  surround(force = false) { if (this.newer) { this.r.copyTextureToTexture(this.newer.texture, this.envRt!.texture); this.newer.dispose(); this.newer = null; return false; } if (!force && Math.abs(this.day - this.envDay) < 0.045) return false; this.envDay = this.day; const r = this.r, tone = r.toneMapping, was = r.getRenderTarget(); r.toneMapping = THREE.NoToneMapping; const e = this.pmrem.fromScene(this.around, 0, 0.1, 9000, { size: this.tier === "pc" ? 256 : 128 }); r.toneMapping = tone; r.setRenderTarget(was); if (this.envRt && !force) { this.newer = e; return false; } this.envRt?.dispose(); this.envRt = e; this.env = e.texture; return true; }
  private newer: THREE.WebGLRenderTarget | null = null;
  /** A moment of joy: the sun flares. */
  flash() { this.dome.material.uniforms.uFlash.value = 1; }
  dispose() { this.map.dispose(); this.clouds.dispose(); this.envRt?.dispose(); this.newer?.dispose(); this.pmrem.dispose(); this.air.dispose(); this.quad.geometry.dispose(); for (const o of [this.dome, this.around2]) { o.geometry.dispose(); o.material.dispose(); } AIR_U.uSkyMap.value = null; }
}
