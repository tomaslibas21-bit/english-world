// Puts the realistic taxi street together: surfaces, scenery with its light map, plants, taxis, sky, sun and its
// shadows, reflections, and (computers) the camera's film: glow, depth of field, a touch of grain. Used by the game's
// "cinematic" world style and by the sample page (sample/).
import * as THREE from "three";
import { Kit, type V3 } from "./kit";
import { FILM_GLSL, SUN, SUN_COLOR, installFilm, makeSky } from "./light";
import { SURFACES_USED, glassMaterial, looseMaterial, materials, readyWalker, type Look, type Tier } from "./materials";
import { buildPlants, buildTrunks } from "./plants";
import { PAINT_AREA, buildStreet, drawPaint } from "./street";
import { paintSurfaces } from "./surfaces";
import { makeTaxis } from "./taxi";

export const LIGHT_SCALE = 2.4;
export interface StageAssets { clouds: string; light: string | null; field?: string }
/** The light over the ground, for whoever walks there (tools/real/bake.py ... field): x from, z from, 1 / width, 1 / depth. */
export const FIELD_AT = new THREE.Vector4(98, -14, 1 / 36, 1 / 19);
export interface Stage { tier: Tier; group: THREE.Group; kit: Kit; sun: THREE.DirectionalLight; env: THREE.Texture | null; field: { map: THREE.Texture; at: THREE.Vector4 } | undefined; time: { value: number }; look: Look; update(dt: number): void; dispose(): void }

const FONT = "'Nunito', 'Helvetica Neue', Arial, sans-serif";
/** The painted boards: drawn on one sheet, each at its place (centre, width, height, turn; `dy` text rows). */
function signs(tier: Tier): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = c.height = 2048; const x = c.getContext("2d")!; x.textAlign = "center"; x.textBaseline = "middle";
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  const put = (sx: number, sy: number, sw: number, sh: number, p: V3, w: number, h: number, rot: number, paint: () => void) => {
    x.save(); x.beginPath(); x.rect(sx, sy, sw, sh); x.clip(); x.translate(sx, sy); paint(); x.restore();
    const b = pos.length / 3, C = Math.cos(rot), S = Math.sin(rot); for (const [a, d] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { pos.push(p[0] + a * w * C, p[1] + d * h, p[2] - a * w * S); nor.push(S, 0, C); uv.push((sx + (a + 0.5) * sw) / 2048, 1 - (sy + (0.5 - d) * sh) / 2048); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const board = (w: number, h: number, bg: string, edge: string, k = 10) => { x.fillStyle = edge; x.fillRect(0, 0, w, h); x.fillStyle = bg; x.fillRect(k, k, w - 2 * k, h - 2 * k); };
  put(0, 0, 2048, 250, [133.86, 7.08, -8], 9.4, 1.15, -Math.PI / 2, () => { board(2048, 250, "#f6ecd6", "#b5482f", 14); x.fillStyle = "#1f3d44"; x.font = `800 142px ${FONT}`; x.fillText("Aeropuerto de Puerto Colibrí", 1024, 132, 1900); });
  const sitio = () => { board(1024, 340, "#15704c", "#f4f1e8", 14); x.fillStyle = "#fff"; x.font = `900 122px ${FONT}`; x.fillText("SITIO", 512, 104, 900); x.font = `900 150px ${FONT}`; x.fillText("DE TAXIS", 512, 236, 930); };
  put(0, 260, 1024, 340, [125.926, 2.64, 0.95], 1.66, 0.52, -Math.PI / 2, sitio); put(1024, 260, 1024, 340, [125.974, 2.64, 0.95], 1.66, 0.52, Math.PI / 2, sitio);
  put(0, 620, 1400, 620, [111.6, 2.25, -19.3], 3.9, 1.72, 0, () => { board(1400, 620, "#fbf3df", "#d6356f", 22); x.fillStyle = "#d6356f"; x.font = `800 118px ${FONT}`; x.fillText("¡Bienvenidos a", 700, 170, 1250); x.fillStyle = "#1f5257"; x.font = `900 168px ${FONT}`; x.fillText("Puerto Colibrí!", 700, 330, 1290); x.fillStyle = "#c96a1f"; x.font = `700 72px ${FONT}`; x.fillText("Caribe Mexicano", 700, 492, 1200); });
  put(0, 1260, 1600, 150, [110.8, 4.02, 13.22], 11.6, 0.8, Math.PI, () => { x.fillStyle = "#15704c"; x.fillRect(0, 0, 1600, 150); x.fillStyle = "#fff"; x.font = `italic 800 104px Georgia, serif`; x.fillText("Gasolinera El Faro", 800, 80, 1500); });
  put(0, 1420, 1024, 130, [94.1, 3.42, 0.39], 5.6, 0.62, Math.PI, () => { board(1024, 130, "#17424a", "#f6ead2", 8); x.fillStyle = "#fff"; x.font = `800 74px ${FONT}`; x.fillText("Renta de Autos Colibrí", 512, 68, 960); });
  put(1024, 1420, 1024, 130, [83.2, 3.42, 0.39], 4.8, 0.56, Math.PI, () => { board(1024, 130, "#a65a1e", "#fbf3e2", 8); x.fillStyle = "#fff"; x.font = `800 80px ${FONT}`; x.fillText("Abarrotes Doña Licha", 512, 68, 960); });
  // (a little weather on all of them)
  x.globalCompositeOperation = "multiply"; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(120,95,60,${r() * 0.06})`; const a = r() * 2048, b = r() * 1560; x.fillRect(a, b, 2 + r() * 5, 8 + r() * 60); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(g, looseMaterial({ tier }, { map: t, roughness: 0.55, envMapIntensity: 0.6 })); m.name = "real-signs"; m.receiveShadow = true; return m;
}

/** The green edge of the land all round but for the sea: a painted band far off. */
function treeline(tier: Tier): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 128; const x = c.getContext("2d")!; let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let l = 0; l < 3; l++) for (let i = 0; i < 520; i++) { const a = r() * 2048, h = 30 + r() * 26 - l * 13, w = 10 + r() * 22, g = 58 + l * 9 + r() * 22; for (const o of [-2048, 0, 2048]) { const q = x.createLinearGradient(0, 128 - h - w * 0.6, 0, 128); q.addColorStop(0, `rgb(${g * 0.86 + 18},${g + 26},${g * 0.55})`); q.addColorStop(0.6, `rgb(${g * 0.5},${g * 0.72},${g * 0.4})`); x.fillStyle = q; x.beginPath(); x.ellipse(a + o, 128 - h, w, w * (0.5 + r() * 0.35), 0, 0, 7); x.fill(); x.fillRect(a + o - w * 0.8, 128 - h, w * 1.6, h); for (let j = 0; j < 26; j++) { const f = r() * 6.28, d = Math.sqrt(r()), px = a + o + Math.cos(f) * d * w, py = 128 - h + Math.sin(f) * d * w * 0.7, up = 0.75 - Math.sin(f) * d * 0.4 - Math.cos(f) * d * 0.16 + (r() - 0.5) * 0.45; x.fillStyle = `rgb(${(g * 0.82 + 12) * up},${(g + 20) * up},${g * 0.5 * up})`; x.beginPath(); x.ellipse(px, py, 0.8 + r() * 2.4, 0.6 + r() * 1.4, r() * 3, 0, 7); x.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); void tier;
  // (the sea lies to the north, -z: the band stops at the shore)
  const m = new THREE.Mesh(new THREE.CylinderGeometry(170, 170, 15, 64, 1, true, -Math.PI * 0.64, Math.PI * 1.28), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, color: new THREE.Color(1.05, 1.05, 1.0) })); m.position.set(100, 7.1, 0); m.name = "real-treeline"; return m;
}

const load = (url: string, linear = true) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; ok(t); }, undefined, no));
export const TAXIS: [number, number, number][] = [[120.6, -4.35, Math.PI], [114.0, -4.4, Math.PI]];

/** `scene` gets the lights and the surroundings' picture; everything to look at is in the stage's group. */
export async function createStage(renderer: THREE.WebGLRenderer, scene: THREE.Scene, tier: Tier, assets: StageAssets): Promise<Stage> {
  installFilm(); readyWalker(renderer);
  const pc = tier === "pc", time = { value: 0 };
  const [clouds, light, field] = await Promise.all([load(assets.clouds), assets.light ? load(assets.light) : Promise.resolve(null), assets.field ? load(assets.field) : Promise.resolve(null)]); if (field) { field.flipY = false; field.generateMipmaps = false; field.minFilter = THREE.LinearFilter; field.needsUpdate = true; }
  clouds.wrapS = THREE.RepeatWrapping; clouds.anisotropy = 4;
  if (light) { light.channel = 1; light.flipY = false; light.anisotropy = 4; light.needsUpdate = true; }
  const cv = document.createElement("canvas"); drawPaint(cv, pc ? 53 : 34); const paint = new THREE.CanvasTexture(cv); paint.anisotropy = 8; paint.premultiplyAlpha = true;
  const look: Look = { tier, surfaces: paintSurfaces(renderer, pc ? 1024 : 512, SURFACES_USED), lightMap: light, lightScale: LIGHT_SCALE * 1.25, time, paint, paintAt: new THREE.Vector4(PAINT_AREA.x, PAINT_AREA.z, 1 / PAINT_AREA.w, 1 / PAINT_AREA.d) };
  const kit = new Kit(); buildStreet(kit); buildTrunks(kit);
  kit.markFar((x, z) => x < 99 || z < -32 || z > 18 || x > 137); kit.pack(2048);
  const mats = materials(look), glass = glassMaterial(look), group = new THREE.Group(); group.name = "real-stage";
  group.add(kit.build((n) => (n === "glass" ? glass : mats(n))));
  group.add(buildPlants(tier, time), makeTaxis(tier, TAXIS), signs(tier));
  const sky = makeSky(clouds); group.add(sky);
  // the sea past the beach
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 500, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#0b5f6c", roughness: 0.18, envMapIntensity: 1 })); sea.position.set(100, -0.05, -324); group.add(sea);
  scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.0021);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(900, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#5d6b3a", roughness: 1, envMapIntensity: 0.3 })); land.position.set(100, -0.12, 76); group.add(land);
  group.add(treeline(tier));
  scene.add(group);
  // ---- the sun: its shadows are drawn once (nothing that throws them moves far)
  const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1), at = new THREE.Vector3(118, 0, -6); sun.position.copy(at).addScaledVector(SUN, 90); sun.target.position.copy(at);
  sun.castShadow = true; const s = sun.shadow; s.mapSize.set(pc ? 4096 : 2048, pc ? 3072 : 1536); Object.assign(s.camera, { left: -30, right: 30, top: 25, bottom: -17, near: 20, far: 150 }); s.bias = -0.0004; s.normalBias = 0.03; s.radius = pc ? 2.6 : 1.5; s.autoUpdate = false; s.needsUpdate = true;
  scene.add(sun, sun.target);
  // ---- what shines mirrors the street: first the sky alone, then a look round from the stand
  const pmrem = new THREE.PMREMGenerator(renderer), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  const only = new THREE.Scene(), s2 = makeSky(clouds); only.add(s2); const first = pmrem.fromScene(only, 0, 0.1, 100, { size: 128 }); scene.environment = first.texture;
  const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 400, cube); eye.position.set(121.6, 1.35, -1.9);
  const taxis = group.children.find((o) => o.children.some((c) => c.name.startsWith("taxi-"))); if (taxis) taxis.visible = false;
  scene.add(eye); eye.update(renderer, scene); scene.remove(eye); if (taxis) taxis.visible = true; s.needsUpdate = true;
  const env = pmrem.fromCubemap(cube.texture); scene.environment = env.texture; cube.dispose(); first.dispose(); pmrem.dispose(); s2.geometry.dispose(); renderer.toneMapping = tone;
  return { tier, group, kit, sun, env: env.texture, field: field ? { map: field, at: FIELD_AT } : undefined, time, look, update(dt) { time.value += dt; (sky.material as THREE.ShaderMaterial).uniforms.drift.value += dt * 0.00012; }, dispose() { scene.fog = null; scene.remove(group, sun, sun.target); scene.environment = null; env.dispose(); } };
}

/** The computer's film: the picture with its glow, its depth of field and its curve. `focus` = metres (0 = all sharp). */
export class Film {
  focus = 0; aperture = 0.022; private rt: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private blur: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private m: Record<"down" | "dof" | "out", THREE.ShaderMaterial>;
  constructor(private r: THREE.WebGLRenderer, w: number, h: number, samples = 4) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h);
    for (let i = 0; i < 5; i++) this.down.push(new THREE.WebGLRenderTarget(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)), o)); this.blur = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", mk = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    const coc = "uniform sampler2D z; uniform vec4 q; float depth(vec2 p){ float d = texture2D(z, p).r * 2. - 1.; return 2. * q.x * q.y / (q.y + q.x - d * (q.y - q.x)); } float coc(vec2 p){ float d = depth(p); return clamp((d - q.z) / d, -1., 1.) * q.w; }";
    this.m = {
      down: mk("varying vec2 v; uniform sampler2D t; uniform vec2 e; uniform float k; void main(){ vec3 c = texture2D(t, v).rgb * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); c += texture2D(t, v + o * e).rgb * .1875; } c = min(c, vec3(24.)); if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.1, 3.2, l); } gl_FragColor = vec4(c, 1.); }", { t: { value: null }, e: { value: new THREE.Vector2() }, k: { value: 0 } }),
      dof: mk(`varying vec2 v; uniform sampler2D t; uniform float a; ${coc} void main(){ vec3 s = vec3(0.); float w = 0.; float c0 = abs(coc(v)); for (int i = 0; i < 44; i++) { float r = sqrt((float(i) + .5) / 44.), g = float(i) * 2.39996; vec2 p = v + vec2(cos(g), sin(g) * a) * r * q.w; float c = coc(p); float k = c > 0. ? smoothstep(r * q.w * .9, r * q.w * 1.1 + 1e-5, c) : step(r * q.w, -c); k = max(k, .0004); vec3 x = min(texture2D(t, p).rgb, vec3(9.)); s += x * k; w += k; } gl_FragColor = vec4(s / w, c0); }`, { t: { value: null }, z: { value: this.rt.depthTexture }, q: { value: new THREE.Vector4() }, a: { value: 1 } }),
      out: mk(`varying vec2 v; uniform sampler2D t, d, b0, b1, b2, b3, b4; uniform float n, on; ${coc} uniform float toneMappingExposure; ${FILM_GLSL}
        void main(){ vec3 c = texture2D(t, v).rgb; if (on > 0.) { float k = coc(v); vec4 b = texture2D(d, v); c = mix(c, b.rgb, smoothstep(.0011, .0032, k > 0. ? k : max(-k, 0.))); }
          vec3 g = texture2D(b0, v).rgb * .24 + texture2D(b1, v).rgb * .24 + texture2D(b2, v).rgb * .22 + texture2D(b3, v).rgb * .17 + texture2D(b4, v).rgb * .13; c += g * .16;
          vec2 p = v - .5; c *= 1. - dot(p, p) * .42; c = filmCurve(c); float gr = fract(sin(dot(gl_FragCoord.xy + n * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb += gr * .018; }`, { t: { value: null }, d: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, n: { value: 0 }, on: { value: 0 }, toneMappingExposure: { value: 1 }, z: { value: this.rt.depthTexture }, q: { value: new THREE.Vector4() } }),
    };
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, to: THREE.WebGLRenderTarget | null = null) {
    const r = this.r, tone = r.toneMapping, ac = r.autoClear, { down, dof, out } = this.m; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    let src: THREE.Texture = this.rt.texture, w = this.rt.width, h = this.rt.height; this.down.forEach((t, i) => { down.uniforms.t.value = src; down.uniforms.e.value.set(1 / w, 1 / h); down.uniforms.k.value = i ? 0 : 1; this.pass(down, t); src = t.texture; w = t.width; h = t.height; });
    const q = out.uniforms.q.value as THREE.Vector4; q.set(cam.near, cam.far, this.focus || 1, this.aperture); dof.uniforms.q.value.copy(q); dof.uniforms.a.value = this.rt.width / this.rt.height;
    if (this.focus) { dof.uniforms.t.value = this.rt.texture; this.pass(dof, this.blur); }
    out.uniforms.on.value = this.focus ? 1 : 0; out.uniforms.t.value = this.rt.texture; out.uniforms.d.value = this.blur.texture; this.down.forEach((t, i) => (out.uniforms["b" + i].value = t.texture)); out.uniforms.toneMappingExposure.value = r.toneMappingExposure; out.uniforms.n.value = (out.uniforms.n.value + 1) % 61;
    this.pass(out, to); r.toneMapping = tone; r.autoClear = ac;
  }
  size(w: number, h: number) { this.rt.setSize(w, h); this.down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.blur.setSize(w >> 1, h >> 1); }
}
