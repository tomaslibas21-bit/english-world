// Plants far off are pictures of themselves: every kind is photographed at the start from eight sides (colour, which way
// its surfaces look, how deep they lie, how open they are to the sky). A picture turns to the camera, shows the side one
// would see, and is lit by the sun, the shade and the haze of where it stands, like the plant itself.
import * as THREE from "three";
import type { Sheet } from "./leaves";
import { Atlas } from "./atlas";
import { looseMaterial } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { AMB_F, AMB_V, NEARER, OWN, PALE_SHINE, ambient, fadeGlsl, uniformsOf, type Light } from "./look";
import { CLOUD_GLSL } from "../materials";
import { GUST_GLSL } from "../wind";

/** what is photographed: `R` half its width, `y0` to `y1` its height (m, at size 1); `dull`: how much less light comes through it than through leaves of its colour (1: none, a cactus) */
export interface Subject { leaf: THREE.BufferGeometry | null; wood: THREE.BufferGeometry | null; bark: string; R: number; y0: number; y1: number; dull?: number }
const BLOCK = 2;
export class Pictures {
  subjects: Subject[] = []; readonly map: THREE.Texture; readonly look: THREE.Texture; private rt: THREE.WebGLRenderTarget; rows = 1;
  constructor(r: THREE.WebGLRenderer, subjects: Subject[], sheet: Sheet, barks: Record<string, SurfaceTextures>, readonly cell: number, readonly views: number) {
    this.subjects = subjects; const V = views, rows = (this.rows = Math.max(1, Math.ceil(subjects.length / BLOCK))), W = cell * V * BLOCK, H = cell * rows, A = new Atlas(r, W, H, cell * V, cell, 2); this.rt = A.rt; [this.map, this.look] = this.rt.textures;
    const HEAD = "precision highp float; uniform mat4 projectionMatrix, modelViewMatrix; uniform vec3 uTo; in vec3 position, normal; in vec4 aCol; in vec2 uv; out vec3 vN; out vec4 vC; out vec2 vT; out float vD;", MAIN = "void main(){ vN = normal; vC = vec4(aCol.rgb * aCol.rgb * 2., aCol.a); vT = uv; vD = dot(position, uTo); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
    const OUTPUT = "vec2 oct(vec3 n){ n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 q = n.y >= 0. ? n.xz : (1. - abs(n.zx)) * vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return q * .5 + .5; }", mk = (f: string, u: Record<string, THREE.IUniform>) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTo: { value: new THREE.Vector3() }, ...u }, vertexShader: HEAD + MAIN, fragmentShader: `precision highp float; in vec3 vN; in vec4 vC; in vec2 vT; in float vD; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform sampler2D t, q; ${OUTPUT} void main(){ ${f} }` });
    // Keep the pale blade treatment from look.ts in a palm's picture, without brightening its trunk.
    const leaf = mk("vec4 a = texture(t, vT, -1.4), b = texture(q, vT, -1.4); if (vT.x + vT.y < .0006) { a = vec4(1.); b = vec4(.5, .5, 1., 0.); } if (a.a < .38) discard; vec3 c = a.rgb / a.a; c = c * c * vC.rgb; if(vT.x>.875 && vT.y<.25) c *= 1.32; o0 = vec4(sqrt(clamp(c, 0., 1.)), 1.); o1 = vec4(oct(normalize(vN)), clamp(vD * .5 + .5, 0., 1.), vC.a * (.42 + .58 * b.z / a.a));", { t: { value: sheet.map }, q: { value: sheet.relief } });
    const wood = Object.fromEntries(Object.entries(barks).map(([n, b]) => [n, mk("vec3 c = texture(t, vT * vec2(16., 100.)).rgb; c = c * c * vC.rgb; o0 = vec4(sqrt(clamp(c, 0., 1.)), 1.); o1 = vec4(oct(normalize(vN)), clamp(vD * .5 + .5, 0., 1.), vC.a * .8);", { t: { value: b.map }, q: { value: b.map } })]));
    const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    subjects.forEach((s, k) => { const g = new THREE.Group(); if (s.leaf) g.add(new THREE.Mesh(s.leaf, leaf)); if (s.wood) g.add(new THREE.Mesh(s.wood, wood[s.bark])); for (const o of g.children) o.frustumCulled = false; sc.add(g); const m = 1.04, h = (s.y1 - s.y0) / 2; cam.left = -s.R * m; cam.right = s.R * m; cam.bottom = -h * m; cam.top = h * m; cam.updateProjectionMatrix(); A.begin();
      for (let v = 0; v < V; v++) { const a = (v / V) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); cam.position.set(dx * 60, s.y0 + h, dz * 60); cam.lookAt(0, s.y0 + h, 0); cam.updateMatrixWorld(true); for (const q of [leaf, ...Object.values(wood)]) (q.uniforms.uTo.value as THREE.Vector3).set(dx / s.R, 0, dz / s.R); A.draw(sc, cam, v * cell, 0, cell, cell); } A.end((k % BLOCK) * V * cell, Math.floor(k / BLOCK) * cell, k === subjects.length - 1); sc.remove(g); });
    leaf.dispose(); for (const w of Object.values(wood)) w.dispose();
  }
  dispose() { this.rt.dispose(); }
  /** One drawing for all of them: `n` places at most. */
  mesh(L: Light, n: number, name: string): Herd { return new Herd(this, L, n, name); }
  material(L: Light): THREE.Material {
    const pc = L.tier === "pc", V = this.views.toFixed(1);
    return looseMaterial(L, { side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.8, alphaTest: 0.4, alphaToCoverage: true }, (sh) => {
      Object.assign(sh.uniforms, uniformsOf(L), { uPic: { value: this.map }, uLook: { value: this.look }, uRows: { value: this.rows } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${GUST_GLSL} uniform float uTime; ${CLOUD_GLSL} ${OWN} attribute vec4 aP; varying vec4 vOwn; varying vec2 vPu; varying vec3 vTo; varying vec4 vRow; varying float vCloud, vPaint; ${AMB_V}`)
        .replace("#include <project_vertex>", `mat4 M = modelMatrix * instanceMatrix; vec3 foot = M[3].xyz, d = cameraPosition - foot; d.y = 0.; d = normalize(d + vec3(1e-5, 0., 0.)); vec3 lx = normalize(M[0].xyz), lz = normalize(M[2].xyz); float sx = length(M[0].xyz), h = mix(aP.z, aP.w, .5) + (aP.w - aP.z) * .52 * (position.y * 2. - 1.); vec3 mid = (M * vec4(0., h, 0., 1.)).xyz; vec3 rt = vec3(d.z, 0., -d.x);
          float g = gustAt(foot.xz, uTime); mid.xz += vec2(.75, .5) * pow(position.y, 1.7) * .07 * min(1., aP.w * .15) * g;
          vec4 wP = vec4(mid + rt * position.x * aP.y * 1.04 * sx, 1.); vPu = vec2(position.x * .5 + .5, position.y); vOwn = aI; vPaint = aI.y - (mid.y - foot.y); vRow = vec4(aP.x, atan(dot(d, lx), dot(d, lz)) / 6.2831853 * ${V}, atan(lz.x, lz.z), aP.y * sx); vTo = d; vFw = wP.xyz; ambientAt(wP.xyz + d * .3); vCloud = cloudSun(foot.xz); vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition; vViewPosition = -mvPosition.xyz;`)
        .replace(/vec4 fwP[\s\S]*?vFw = [^;]*;/, "");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uPic, uLook; uniform float uRows; varying vec4 vOwn; varying vec2 vPu; varying vec3 vTo; varying vec4 vRow; varying float vCloud, vPaint; ${AMB_F} vec2 cellOf(float v){ v = mod(v, ${V}); float k = floor(vRow.x + .5); return vec2((mod(k, ${BLOCK}.) * ${V} + v + vPu.x) / ${(this.views * BLOCK).toFixed(1)}, (floor(k / ${BLOCK}.) + vPu.y) / uRows); }
          float leafy_ = 0.; /* (1: leaves, 0: wood) */ float ph2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float pn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ph2(i), ph2(i + vec2(1., 0.)), f.x), mix(ph2(i + vec2(0., 1.)), ph2(i + 1.), f.x), f.y); }
          vec3 unoct(vec2 e){ e = e * 2. - 1.; vec3 n = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x >= 0. ? 1. : -1., n.z >= 0. ? 1. : -1.); return normalize(n); }`)
        .replace("#include <map_fragment>", `${fadeGlsl}
          float vf = fract(vRow.y), v0 = floor(vRow.y), vk = smoothstep(.42, .58, vf); /* (about six metres sideways at the phone's change to pictures) */ vec2 dx = dFdx(vPu) / vec2(${(this.views * BLOCK).toFixed(1)}, uRows), dy = dFdy(vPu) / vec2(${(this.views * BLOCK).toFixed(1)}, uRows);
          ${pc ? "vec4 tx = mix(textureGrad(uPic, cellOf(v0), dx, dy), textureGrad(uPic, cellOf(v0 + 1.), dx, dy), vk), lk = mix(textureGrad(uLook, cellOf(v0), dx, dy), textureGrad(uLook, cellOf(v0 + 1.), dx, dy), vk);" : "vec2 cu = cellOf(v0 + step(fract(dth * 7.31 + .13), vk)); vec4 tx = textureGrad(uPic, cu, dx, dy), lk = textureGrad(uLook, cu, dx, dy);"}
          { float cv = max(tx.a, .02); tx.rgb /= cv; lk /= cv; } vec3 pN = unoct(clamp(lk.xy, 0., 1.)); float cy = cos(vRow.z), sy = sin(vRow.z); pN = vec3(pN.x * cy + pN.z * sy, pN.y, -pN.x * sy + pN.z * cy); vec3 pW = vFw + vTo * (clamp(lk.z, 0., 1.) * 2. - 1.) * vRow.w; float ao = .20 + .80 * clamp(lk.w, 0., 1.);
          { vec2 q = dx * vec2(textureSize(uPic, 0)), w = dy * vec2(textureSize(uPic, 0)); diffuseColor.a = min(1., tx.a * (1. + .2 * max(0., .5 * log2(max(max(dot(q, q), dot(w, w)), 1e-20))))); } if (vPaint > 0. && vOwn.y > 0.) tx.rgb = mix(tx.rgb, vec3(.8, .79, .76), .85); diffuseColor.rgb = tx.rgb * tx.rgb * vOwn.z * vec3(1. + vOwn.w, 1., 1. - vOwn.w * .5);
          { /* (like a leaf on the tree. Give a crown light and dark patches of equal weight, fixed to the tree across changes of view.) */ vec3 c = diffuseColor.rgb;
            diffuseColor.rgb = max(vec3(0.), mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.17));
            leafy_ = smoothstep(.36, .6, 1. - min(c.r, min(c.g, c.b)) / max(max(c.r, c.g), .001)) * (1. - 4. * clamp(vRow.x - floor(vRow.x + .5), 0., .25)); /* (less for what is as green as a leaf and lets no light through: dull) */
            vec2 m = vPu * 2. * vRow.w + vRow.x * 3.7 + floor(vOwn.z * 977.);
            float lump = pn2(m * vec2(.95, 1.35)) * .55 + pn2(m * vec2(2.3, 3.1) + 9.) * .45;
            diffuseColor.rgb *= mix(vec3(1.), vec3(1.15, 1.10, 1.28) * (.54 + .92 * smoothstep(.20, .80, lump)) * mix(.8, 1.12, smoothstep(.28, .90, vPu.y)), leafy_); }`)
        .replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(pN, 0.)).xyz), nonPerturbedNormal = normal;").replace("farSun(vFw, vec3(0.))", `farSun(pW + ${NEARER}, vec3(0.))`).replace(/#if defined\( USE_SHADOWMAP \) && NUM_DIR_LIGHT_SHADOWS > 0\n  vec3 nc/, "#if 0\n  vec3 nc")
        .replace("#include <alphatest_fragment>", "")
        .replace("#include <lights_fragment_begin>", `${THREE.ShaderChunk.alphatest_fragment.replace("fwidth( diffuseColor.a )", "max(fwidth(diffuseColor.a), 1e-4)")}
          if (cutPlant) discard;
          #include <lights_fragment_begin>
          #if NUM_DIR_LIGHTS > 0
          { // (looking towards the sun one mostly sees leaves with the light behind them; wood lets none through)
            float rg = diffuseColor.g / max(diffuseColor.r, .001), gr = smoothstep(.9, 1.25, rg), lf = leafy_, sd = dot(normal, directLight.direction) * .75, s = smoothstep(-.1, .12, sd); float deep = mix(1., mix(.42, 1.1, smoothstep(.08, .5, lk.w)), lf); reflectedLight.directDiffuse = reflectedLight.directDiffuse * deep * mix(1., mix(.18, 1.12, s), lf) + directLight.color * lf * (1. - s) * (.72 + .78 * abs(sd)) * deep * diffuseColor.rgb * mix(vec3(1.05, .88, .82), vec3(1.12, 1.2, .42), gr) * RECIPROCAL_PI; reflectedLight.directDiffuse *= vCloud * (1. + (.55 * smoothstep(.56, 1.12, rg) - .12) * lf); reflectedLight.directSpecular *= .35 * vCloud; }
          #endif`)
        .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n${ambient("pN", "ao")}\niblIrradiance += vec3(.62, .72, .34) * leafy_ * (1. - ao) * mix(1., clamp(dot(vUp.rgb, vec3(.3)), .1, 1.), vUp.a); iblIrradiance *= mix(vec3(1.), vec3(1.04, 1., .6), leafy_); /* (trunks are lit by the sky, not green by leaves) */ radiance *= ao; { vec3 blue = radiance; ${PALE_SHINE} radiance = mix(blue, radiance, leafy_); }`);
    }, "picture" + this.views);
  }
}
/** Many pictures in one drawing. */
export class Herd {
  readonly o: THREE.InstancedMesh; private i: THREE.InstancedBufferAttribute; private q: THREE.InstancedBufferAttribute; n = 0; /** (who stands where already: only what is new goes to the card) */ private who: unknown[] = []; private f: number[] = []; private top = 0; private fresh = false;
  constructor(private P: Pictures, L: Light, max: number, name: string) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.i = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.q = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute("aI", this.i); g.setAttribute("aP", this.q); this.o = new THREE.InstancedMesh(g, P.material(L), max); this.o.frustumCulled = false; this.o.name = `real-pictures-${name}`; this.o.castShadow = false; this.o.receiveShadow = false; }
  add(m: THREE.Matrix4, own: ArrayLike<number>, fade: number, pic: number) { const n = this.n++; if (this.who[n] === m && this.f[n] === fade) return; this.who[n] = m; this.f[n] = fade; this.fresh = true; this.top = Math.max(this.top, n + 1); const s = this.P.subjects[pic]; this.o.setMatrixAt(n, m); this.i.setXYZW(n, fade, own[1], own[2], own[3]); this.q.setXYZW(n, pic + (s.dull ?? 0) * 0.25, s.R, s.y0, s.y1); }
  done() { const n = (this.o.count = this.n); this.o.visible = n > 0; if (this.fresh) for (const [a, k] of [[this.o.instanceMatrix, 16], [this.i, 4], [this.q, 4]] as [THREE.InstancedBufferAttribute, number][]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.top * k); a.needsUpdate = true; } this.fresh = false; this.n = 0; }
}
