// What the country beyond the town is drawn with: its houses' surface, the land seen from above in one picture (the meadow that begins where the town's ground
// ends, with the same grass and light, yards and paths of earth, fields, the airfield, beaches, the lagoon's mud), its roads, the woods, the hills and the shallow water.
// The shapes themselves are made beside the page: build.ts, ground.ts, green.ts.
import { loose } from "@/game/real/squeeze";
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import type { Look, Tier } from "@/game/real/materials";
import { meshOf, type Part } from "@/game/real/far/build";
import { APRON, FREE, HOTELS, IN, LAGOON, LOW, MILPAS, OUT, PLOTS, ROADS, RUNWAY, along, away, shoreAt, use } from "@/game/real/far/plan";
import { LIT, LIT_U, OUT as LAST } from "@/game/real/far/shade";
import { LAYER } from "@/game/real/far/sheets";

/** What everything built (build.ts) is drawn with. `cut`: pictures with holes. `move`: GLSL that puts the point `p` (normal `n`) elsewhere first. */
export function builtMaterial(tier: Tier, sheets: THREE.Texture, o: { cut?: boolean; head?: string; move?: string; uniforms?: Record<string, THREE.IUniform>; two?: boolean; /** GLSL that changes the colour `vC` afterwards */ tint?: string } = {}): THREE.ShaderMaterial {
  const g0 = LAYER.win0, g1 = LAYER.win5, pc = tier === "pc";
  return new THREE.ShaderMaterial({ name: "real-far", fog: true, side: o.cut || o.two ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: !!o.cut, uniforms: { ...LIT_U(), uSheet: { value: sheets }, ...o.uniforms },
    vertexShader: `attribute vec4 aC, aL; varying vec3 vW, vN; varying vec4 vC; varying vec2 vT; flat varying float vL; ${o.head ?? ""}
      void main(){ vec3 p = position, n = normal.xyz; ${o.move ?? ""} vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = mat3(modelMatrix) * n; vC = vec4(aC.rgb * aC.rgb * 2., aC.a); vT = uv; vL = aL.x; ${o.tint ?? ""} gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uSheet; varying vec3 vW, vN; varying vec4 vC; varying vec2 vT; flat varying float vL; ${LIT(tier)}
      void main(){ vec4 t = texture(uSheet, vec3(vT, vL)); ${o.cut ? "float al = clamp((t.a - .5) / max(fwidth(t.a), 1e-4) + .5, 0., 1.); al = mix(t.a, al, .5); if (al < .08) discard; t.rgb /= max(t.a, .1);" : ""}
        // Paint softens the difference between adjacent timbers. Keep the
        // shadows of the joints, which still matter at the edge of town.
        if (vL == ${LAYER.planks.toFixed(1)}) t.rgb = mix(t.rgb, vec3(.43,.36,.28), .76 * smoothstep(.042,.217,t.r));
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 a = t.rgb * vC.rgb; float v = max(a.r, max(a.g, a.b)); vec2 m = vec2(vW.x + vW.z, vW.y);
        ${pc ? "{ vec2 e = vec2(1. / 512., 0.); float near = 1. - smoothstep(14., 46., distance(vW, cameraPosition)); if (near > 0.) { float h = dot(t.rgb, vec3(.33)), hx = dot(texture(uSheet, vec3(vT + e.xy, vL)).rgb, vec3(.33)) - h, hy = dot(texture(uSheet, vec3(vT + e.yx, vL)).rgb, vec3(.33)) - h; vec3 T = normalize(vec3(n.z, 0., -n.x) + vec3(1e-4, 0., 0.)), B = cross(n, T); n = normalize(n - (T * hx + B * hy) * 1.5 * near); } }" : ""}
        // (walls: rain has run down them, dust lies on their feet)
        float wall = 1. - smoothstep(.2, .5, abs(n.y)); a *= mix(1., .93 + .1 * (cn(m * vec2(.5, .21)) * .5 + cn(m * vec2(1.7, .9) + 7.) * .3 + cn(m * vec2(5.3, 3.1)) * .2), wall); a *= 1. - wall * .2 * smoothstep(.62, .95, cn(vec2(m.x * 2.9, m.y * .23)) * .7 + cn(vec2(m.x * 9.1, m.y * .5)) * .3);
        { float ft = wall * smoothstep(.84, .56, vC.a) * smoothstep(.2, .7, cn(m * vec2(1.3, .7)) * .5 + cn(m * vec2(4.7, 2.)) * .35 + (.75 - vC.a) * .9); a = mix(a, a * vec3(.56, .48, .38) + vec3(.012, .009, .006), ft * .7); }
        vec3 c = lit(a, n, vC.a * (.8 + .2 * smoothstep(0., .4, v)), vW);
        ${o.cut ? "c += a * .31831 * uSunC * max(-dot(n, uSun), 0.) * .35;" : `if (vL > ${(g0 - 0.5).toFixed(1)} && vL < ${(LAYER.bay2 + 0.5).toFixed(1)} && v < .12) { // (glass: the sky in it)
          vec3 d = normalize(vW - cameraPosition), q = reflect(d, normalize(vN)); float f = .06 + .94 * pow(1. - max(dot(-d, normalize(vN)), 0.), 5.); q.y = abs(q.y); float gl = vL == ${LAYER.door0.toFixed(1)} ? 0. : smoothstep(.12, .05, v); c += gl * f * mix(vec3(.30, .32, .28), skyBase(q, uSun) * 1.1, smoothstep(.02, .22, q.y)); }`}
        gl_FragColor = vec4(hazed(c, vW), ${o.cut ? "al" : "1."}); ${LAST} }` });
  void g1;
}

/** The land seen from above. rgb: how much lighter or darker the grass is than the town's (128: the same), or, where `a` is up, the earth's own colour. (Bit by bit: turns.ts.) */
function* paintLand(tier: Tier, trees: Float64Array): Generator<void, THREE.DataTexture> {
  const W = tier === "pc" ? 2048 : 1024, k = W / (OUT.x1 - OUT.x0), h = Math.round((OUT.z1 - OUT.z0) * k), mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = h; const x = c.getContext("2d", { willReadFrequently: true })!; return x; }, A = mk(), B = mk(), scale = (on: boolean) => { for (const x of [A, B]) if (on) x.setTransform(k, 0, 0, k, -OUT.x0 * k, -OUT.z0 * k); else x.resetTransform(); }, r = rng(71), gr = (v: number) => `rgb(${v},${v},${v})`;
  const each = (f: (x: CanvasRenderingContext2D, b: boolean) => void) => { f(A, false); f(B, true); }, rect = (x: CanvasRenderingContext2D, cx: number, cz: number, rot: number, w: number, d: number) => { x.save(); x.translate(cx, cz); x.rotate(-rot); x.fillRect(-w / 2, -d / 2, w, d); x.restore(); }, path = (x: CanvasRenderingContext2D, p: { x: number; z: number }[]) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q.x, q.z) : x.moveTo(q.x, q.z))); x.stroke(); };
  /* (soft edges: what is drawn wide and small first, then large; the canvas' own blur is far too slow) */
  const wide = (f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"), q = 9 * k; c.width = Math.ceil(W / q); c.height = Math.ceil(h / q); const x = c.getContext("2d")!; x.drawImage(A.canvas, 0, 0, c.width, c.height); x.setTransform(k / q, 0, 0, k / q, (-OUT.x0 * k) / q, (-OUT.z0 * k) / q); f(x); A.save(); A.resetTransform(); A.imageSmoothingQuality = "high"; A.drawImage(c, 0, 0, W, h); A.restore(); };
  /* (a pause only while no scale is set: the browser rounds it once more when it goes on, and a few edges come out a shade different) */ function* rest(): Generator<void, void> { scale(false); yield; scale(true); }
  scale(true); A.fillStyle = "rgb(74,80,62)"; A.fillRect(OUT.x0, OUT.z0, 2000, 2000); B.fillStyle = "#000"; B.fillRect(OUT.x0, OUT.z0, 2000, 2000);
  // open land: round the town and along the roads
  wide((A) => { A.fillStyle = gr(128); A.fillRect(IN.x0 - 14, IN.z0 - 20, IN.x1 - IN.x0 + 30, IN.z1 - IN.z0 + 38); A.strokeStyle = gr(122); for (const q of ROADS) { A.lineWidth = q.w + q.walk * 2 + 22; path(A, along(q.p, 6)); } for (const p of PLOTS()) { A.fillStyle = gr(112 + r() * 20); rect(A, p.x, p.z, p.rot, p.w + 12, p.d + 16); }
  A.fillStyle = "rgb(150,146,112)"; A.fillRect(180, -28, 620, 60); });
  yield* rest(); for (let i = 0; i < 900; i++) { const x = OUT.x0 + r() * 1560, z = OUT.z0 + r() * 1100, s = 3 + r() * 16; A.fillStyle = r() < 0.5 ? "rgba(176,164,118,.16)" : "rgba(70,84,50,.16)"; A.beginPath(); A.ellipse(x, z, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7); A.fill(); }
  yield* rest(); // earth: beaches, the edge of the lagoon, streets and yards, fields
  const coast = (x0: number, x1: number) => { const p: { x: number; z: number }[] = []; for (let x = x0; x <= x1; x += 6) p.push({ x, z: shoreAt(x) }); return p; }; each((x, b) => { x.fillStyle = b ? "#fff" : "rgb(149,143,127)"; x.beginPath(); x.moveTo(OUT.x0, OUT.z0); for (const q of coast(OUT.x0, OUT.x1)) x.lineTo(q.x, q.z + 3); x.lineTo(OUT.x1, OUT.z0); x.fill(); });
  each((x, b) => { x.strokeStyle = b ? "#fff" : "rgb(208,190,158)"; x.lineWidth = 46; path(x, coast(433, 800)); x.lineWidth = 20; path(x, coast(176, 437)); x.lineWidth = 24; path(x, coast(-760, -184)); });
  each((x, b) => { x.strokeStyle = b ? "#ddd" : "rgb(116,104,74)"; x.lineWidth = 15; x.beginPath(); x.ellipse(LAGOON.x, LAGOON.z, LAGOON.rx * 1.03, LAGOON.rz * 1.05, 0, 0, 7); x.stroke(); });
  for (const q of ROADS) each((x, b) => { x.strokeStyle = b ? (q.walk ? "#e8e8e8" : "#9a9a9a") : "rgb(150,130,102)"; x.lineWidth = q.w + q.walk * 2 + (q.walk ? 3 : 2.4); path(x, along(q.p, 4)); }); for (const q of ROADS) if (q.earth) each((x, b) => { x.strokeStyle = b ? "#fff" : "rgb(168,144,110)"; x.lineWidth = q.w; path(x, along(q.p, 4)); });
  yield* rest(); for (const p of PLOTS()) { const v = 0.9 + r() * 0.2, a = r(); each((x, b) => { x.fillStyle = b ? gr(120 + a * 130) : `rgb(${156 * v},${136 * v},${108 * v})`; rect(x, p.x, p.z, p.rot, p.w + 3 + a * 5, p.d + 3 + a * 6); }); }
  for (let i = 0; i < 260; i++) { const x = -110 + r() * 440, z = 100 + r() * 170; if (use(x, z) !== FREE || away(x, z) < 6) continue; const s = 1.5 + r() * 4; each((q, b) => { q.fillStyle = b ? "rgba(255,255,255,.6)" : "rgba(152,132,102,.7)"; q.beginPath(); q.ellipse(x, z, s, s * 0.6, r() * 3, 0, 7); q.fill(); }); }
  for (const [x, z, w, d, a] of MILPAS) each((q, b) => { q.fillStyle = b ? "#ddd" : "rgb(122,104,70)"; rect(q, x, z, a, w, d); if (!b) { q.save(); q.translate(x, z); q.rotate(-a); q.fillStyle = "rgb(108,122,60)"; for (let i = -d / 2 + 0.5; i < d / 2; i += 1.6) q.fillRect(-w / 2, i, w, 0.8); q.restore(); } });
  for (const h of HOTELS) { A.fillStyle = "rgb(140,154,104)"; rect(A, h.x, h.z, h.rot, h.w + 22, h.d + 34); each((x, b) => { x.fillStyle = b ? "#fff" : "rgb(206,190,164)"; rect(x, h.x, h.z, h.rot, h.w + 4, h.d + 9); }); }
  yield* rest(); // the airfield: apron, the way to the runway, the runway
  each((x, b) => { x.fillStyle = b ? "#fff" : "rgb(152,148,140)"; x.fillRect(APRON[0], APRON[1], APRON[2] - APRON[0], APRON[3] - APRON[1]); x.fillStyle = b ? "#fff" : "rgb(104,102,99)"; x.fillRect(APRON[2] - 2, -11, RUNWAY[0] - APRON[2] + 4, 12); x.fillRect(RUNWAY[0], RUNWAY[1], RUNWAY[2] - RUNWAY[0], RUNWAY[3] - RUNWAY[1]); }); A.strokeStyle = "rgba(70,66,60,.5)"; A.lineWidth = 0.35; for (let x = APRON[0]; x <= APRON[2]; x += 7.25) path(A, [{ x, z: APRON[1] }, { x, z: APRON[3] }]); for (let z = APRON[1]; z <= APRON[3]; z += 7) path(A, [{ x: APRON[0], z }, { x: APRON[2], z }]); for (let i = 0; i < 60; i++) { A.fillStyle = `rgba(40,38,36,${r() * 0.14})`; A.fillRect(RUNWAY[0] + 20 + r() * 160, -5 + (r() - 0.5) * 9, 20 + r() * 60, 0.5 + r()); }
  yield* rest(); // shade that no sun picture knows: at the houses' feet, under trees
  A.globalCompositeOperation = "multiply"; for (const m of [2.6, 1.2]) { A.fillStyle = "rgb(176,173,176)"; for (const p of PLOTS()) if (p.kind !== "site") rect(A, p.x, p.z, p.rot, p.w + m, p.d + m); for (const q of HOTELS) rect(A, q.x, q.z, q.rot, q.w + m * 2, q.d + m * 2); }
  for (let i = 0; i < trees.length; i += 3) { const x = trees[i], z = trees[i + 1], s = trees[i + 2], g = A.createRadialGradient(x, z, 0, x, z, s); g.addColorStop(0, "rgba(58,60,62,.85)"); g.addColorStop(0.6, "rgba(84,86,88,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); A.fillStyle = g; A.fillRect(x - s, z - s, s * 2, s * 2); }
  const a = A.getImageData(0, 0, W, h).data; yield; const b = B.getImageData(0, 0, W, h).data, d = new Uint8Array(W * h * 4), w4 = W * 4;
  // (softened a little: each point with its neighbours, 1 2 1 across and 1 2 1 down)
  let up = new Uint16Array(w4), mid = new Uint16Array(w4), low = new Uint16Array(w4); const across = (j: number, to: Uint16Array) => { for (let i = j * w4 + 4, k = 4; k < w4 - 4; i++, k++) to[k] = a[i - 4] + a[i] * 2 + a[i + 4]; }; across(0, up); across(1, mid);
  for (let j = 1; j < h - 1; j++) { across(j + 1, low); for (let k = 4, i = j * w4 + 4; k < w4 - 4; k += 4, i += 4) { d[i] = (up[k] + mid[k] * 2 + low[k]) >> 4; d[i + 1] = (up[k + 1] + mid[k + 1] * 2 + low[k + 1]) >> 4; d[i + 2] = (up[k + 2] + mid[k + 2] * 2 + low[k + 2]) >> 4; d[i + 3] = (b[i] * 2 + b[i - 4] + b[i + 4] + b[i - w4] + b[i + w4] + 1) / 6; } [up, mid, low] = [mid, low, up]; if (j % 128 === 0) yield; }
  A.canvas.width = B.canvas.width = 1; /* (22 MB that nobody looks at again) */ const t = new THREE.DataTexture(d, W, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = tier === "pc" ? 8 : 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null as unknown as Uint8Array; }; loose(4, t); return t;
}

/** Where another place has its own ground (west/): x from, z from, x to, z to; nothing of this one's is drawn there. */
export const FAR_CUT = { value: new THREE.Vector4() };
const MACRO = "float mac(vec2 q){ return cn(q * .23) * .6 + cn(q * .9 + 7.) * .4; }";
/** `trees`: x, z and how wide the shade under each is. */
export function* landMaterial(L: Look, trees: Float64Array): Generator<void, THREE.ShaderMaterial> {
  const s = L.surfaces.grass, map = yield* paintLand(L.tier, trees); return new THREE.ShaderMaterial({ name: "real-far-land", fog: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 24, uniforms: { ...LIT_U(), uCut: FAR_CUT, uLand: { value: map }, uGrass: { value: s.map }, uRel: { value: s.normal }, uLow: { value: LOW.map((q) => new THREE.Vector4(...q)) }, uSoil: { value: L.surfaces.soil.map }, uOut: { value: new THREE.Vector4(OUT.x0, OUT.z0, 1 / (OUT.x1 - OUT.x0), 1 / (OUT.z1 - OUT.z0)) } },
    vertexShader: "varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D uLand, uGrass, uRel, uSoil; uniform vec4 uOut, uCut, uLow[${LOW.length}]; varying vec3 vW, vN; ${LIT(L.tier)} ${MACRO}
      void main(){ if (vW.x > uCut.x && vW.z > uCut.y && vW.x < uCut.z && vW.z < uCut.w) discard; for (int i = 0; i < ${LOW.length}; i++) if (vW.x > uLow[i].x && vW.z > uLow[i].y && vW.x < uLow[i].z && vW.z < uLow[i].w) discard;
        vec4 l = texture2D(uLand, (vW.xz - uOut.xy) * uOut.zw); vec2 q = vec2(vW.x, -vW.z); float d = distance(vW, cameraPosition), near = 1. - smoothstep(30., 110., d);
        vec4 g = texture2D(uGrass, q / ${s.s.toFixed(2)}); vec3 gc = g.rgb * g.rgb, ga = texture2D(uGrass, q / ${(s.s * 9.7).toFixed(2)}).rgb; float h = texture2D(uRel, q / ${s.s.toFixed(2)}).a;
        // (the town's own meadow: the same grass, colours and patches, so there is no edge)
        gc *= vec3(.95, .98, .9) * (.84 + mac(vW.xz) * .32); gc *= mix(.62 + 1.6 * dot(ga * ga, vec3(.4)) / .13 * .4, 1., near); vec3 gain = l.rgb * 1.992; gain *= gain; { /* (from afar: the shade of trees and dry places, or the meadow at a street's end is one bright strip) */ float sh = cn(vW.xz * .13) * .5 + cn(vW.xz * .47 + 7.) * .3 + cn(vW.xz * 1.7) * .2; gc *= mix(vec3(1.), mix(vec3(.52, .58, .50), vec3(1.10, 1.0, .82), smoothstep(.40, .60, sh)), smoothstep(12., 40., d) * .85); }
        vec4 so = texture2D(uSoil, q / ${L.surfaces.soil.s.toFixed(2)}); float sg = dot(so.rgb * so.rgb, vec3(.33)), e = l.a, wob = cn(vW.xz * .9) * .5 + cn(vW.xz * 3.1) * .3 + g.g * .5; e = smoothstep(.35, .65, e + (wob - .62) * .7 * step(.02, e) * step(e, .985));
        vec3 a = mix(gc * gain, l.rgb * l.rgb * (.72 + sg * 1.5 * near + .16 * (1. - near)) * (.86 + .28 * mac(vW.xz * 1.7)), e); a *= mix(vec3(1.), vec3(.44, .43, .40), smoothstep(.04, -.15, vW.y) * step(.5, l.a));
        float under = smoothstep(-.14, -.75, vW.y); a = mix(a, a * vec3(.28, .95, .95) + vec3(0., .02, .02), under);
        gl_FragColor = vec4(hazed(lit(a, normalize(vN), mix(.55, 1.08, smoothstep(0., .75, mix(h, .55, e))) , vW), vW), 1.); ${LAST} }` });
}

export function roadMaterial(L: Look): THREE.ShaderMaterial {
  const a = L.surfaces.asphalt, c = L.surfaces.concrete;
  return new THREE.ShaderMaterial({ name: "real-far-road", fog: true, uniforms: { ...LIT_U(), uA: { value: a.map }, uAr: { value: a.normal }, uB: { value: c.map }, uBr: { value: c.normal } }, vertexShader: "attribute vec3 aC; attribute float aK; varying vec3 vW, vN, vC; varying float vK; void main(){ vW = position; vN = normal; vC = aC; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D uA, uAr, uB, uBr; varying vec3 vW, vN, vC; varying float vK; ${LIT(L.tier)} ${MACRO}
      void main(){ vec2 q = abs(vN.y) > .5 ? vec2(vW.x, -vW.z) : vec2(vW.x + vW.z, vW.y); bool con = vK > .5 && vK < 1.5; vec4 t = con ? texture2D(uB, q / ${c.s.toFixed(2)}) : texture2D(uA, q / ${a.s.toFixed(2)}), n = con ? texture2D(uBr, q / ${c.s.toFixed(2)}) : texture2D(uAr, q / ${a.s.toFixed(2)}); vec3 al = t.rgb * t.rgb;
        vec3 nn = normalize(vN + vec3(n.x - .5, 0., .5 - n.y) * step(.5, abs(vN.y)) * 1.1); float mc = mac(vW.xz); al *= .84 + mc * .32; if (!con) al *= mix(vec3(.95, .925, .90), vec3(1.), smoothstep(0., 16., max(max(vW.x - ${IN.x1.toFixed(1)}, vW.z - ${IN.z1.toFixed(1)}), -143. - vW.x)));
        if (vK > 1.5) { float worn = cn(vW.xz * 1.9) * .55 + cn(vW.xz * 7.) * .3 + cn(vW.xz * 31.) * .28; al = mix(vC * .92 * (.78 + .3 * cn(vW.xz * 3.1)), al, smoothstep(.62, .9, worn + (1. - n.a) * .22)); } else { al *= vC; if (con && distance(vW, cameraPosition) < 90.) al *= 1. - .4 * (1. - smoothstep(.006, .02, abs(fract((abs(vN.y) > .5 ? vW.x + vW.z * .003 : q.x) / 2.4) - .5) * 2.4)); else if (!con) { al *= 1. - .22 * smoothstep(.55, .8, cn(vW.xz * .11 + 3.)); al = mix(al, al * 1.35 + .012, smoothstep(.6, .8, cn(vW.xz * vec2(.05, .4) + 11.)) * .4); } }
        gl_FragColor = vec4(hazed(lit(al, nn, mix(.55, 1.08, smoothstep(0., .75, n.a)), vW), vW), 1.); ${LAST} }` });
}

export function jungleMaterial(tier: Tier): THREE.ShaderMaterial {
  const pc = tier === "pc"; return new THREE.ShaderMaterial({ name: "real-far-jungle", fog: true, side: THREE.DoubleSide, uniforms: LIT_U(), vertexShader: "attribute float aK; varying vec3 vW, vN; varying float vK; void main(){ vW = position; vN = normal; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vW, vN; varying float vK; ${LIT(tier)}
      vec2 j2(vec2 p){ float n = ch(p); return vec2(n, ch(p + n + 7.13)); }
      // (crowns: the nearest of a scattered net of points; from it how far, which one, and the way to it)
      void main(){ if (vK < .5) { /* the hills, seen from the front: crowns lie over each other like tiles on a roof, each light above and dark below, small ones in between, gullies in the shade */
          float R = length(vW.xz - vec2(35., 10.)), A = atan(vW.z - 10., vW.x - 35.) * R; vec3 N = normalize(vN); float dist = distance(vW, cameraPosition), px = dist * .0011, col = 0., top = 0., big = 0.;
          for (int s = 0; s < ${pc ? 2 : 1}; s++) { float z = s == 0 ? 8.5 : 4.6; vec2 p = vec2(A + float(s) * 3.1, vW.y * 1.25 + float(s) * 1.7) / z; p += 1.7 * (vec2(cn(p * .37 + 3.), cn(p * .37 + 11.)) - .5); p = vec2(p.x * .94 + p.y * .34, p.y * .94 - p.x * .34); vec2 i = floor(p), f = fract(p); float b = 9., id = 0., u = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = f - g - .06 - .88 * j2(i + g + float(s) * 17.); float q = dot(c, c) * (.8 + .5 * ch(i + g + 9.1)); if (q < b) { b = q; id = ch(i + g + 3.7); u = c.y; } } float w = (s == 0 ? ${pc ? ".6" : ".9"} : .4) * (1. - smoothstep(z * .35, z * 1.1, px)); top += w * (smoothstep(-.55, .5, u) - .5); col += w * (id - .5); big += w; }
          float g1 = cn(vec2(A * .021, vW.y * .045)), g2 = cn(vec2(A * .021 + .35, vW.y * .045)), g3 = cn(vec2(A * .062 + 5., vW.y * .10)); vec3 side = normalize(vec3(-N.z, 0., N.x)), n = normalize(N + side * (g2 - g1) * 4.2 + vec3(0., top * .7, 0.) + side * col * .5);
          vec3 a = mix(vec3(.021, .055, .045), vec3(.145, .131, .036), clamp(.5 + col * 1.3, 0., 1.)); a = mix(a, vec3(.294, .064, .023), smoothstep(.57, .81, g3) * .84); a *= (.34 + .92 * g1) * (.74 + .52 * g3) * (1. + top * .8);
          vec3 c = lit(a, n, .72 + top * .5, vW) * 1.05; gl_FragColor = vec4(mix(c, hazed(c, vW), .86), 1.); ${LAST} return; }
        vec2 p = vW.xz / 7.2 + vec2(0., vW.y * .07); vec2 i = floor(p), f = fract(p), to = vec2(0.); float b = 9., id = 0., b2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = g + .12 + .76 * j2(i + g) - f; float d = dot(c, c); if (d < b) { b2 = b; b = d; to = c; id = ch(i + g + 3.7); } else b2 = min(b2, d); }
        float d = sqrt(b), gap = sqrt(b2) - d, px = max(length(dFdx(p)), length(dFdy(p))), k = 1. - smoothstep(.35, 1.2, px), dist = distance(vW, cameraPosition), rim = k * (1. - .92 * smoothstep(110., 330., dist)); /* (from the side crowns hide the gaps between them: no net of dark lines) */ vec3 N = normalize(vN); vec3 n = normalize(N + vec3(-to.x, 0., -to.y) * 1.15 * k + (vec3(cn(vW.xz * .9), .5, cn(vW.xz * .9 + 9.)) - .5) * .9 * k);
        vec3 a = mix(vec3(.019, .042, .036), vec3(.112, .133, .036), id); a = mix(a, vec3(.32, .182, .03), step(.78, fract(id * 7.3)) * .82); /* (dark, a little blue; on photographs the woods are the darkest thing under a high sun) */ { float q1 = cn(vW.xz * .055 + vW.y * .04), q2 = cn(vW.xz * .055 + vec2(.45, 0.) + vW.y * .04), q3 = cn(vW.xz * .055 + vec2(0., .45) + vW.y * .04); n = normalize(n + vec3(q1 - q2, 0., q1 - q3) * 1.5); a *= .72 + .56 * q1; float r1 = cn(vec2(vW.x * .021 + vW.z * .017, vW.y * .05)); a *= .8 + .4 * r1; } a = mix(a, vec3(.36, .07, .02), step(.86, fract(id * 13.7)) * .84 * k); a *= .7 + .6 * cn(vW.xz * .037 + 4.) ; a *= mix(1., .55 + .75 * smoothstep(0., .34, gap) , rim); a *= 1. + .55 * (k - rim) * clamp(dot(-to, normalize(cameraPosition.xz - vW.xz + .01)) * -1.1, -.8, .8); a *= mix(1., .80, smoothstep(150., 420., dist));
        vec3 c = lit(a, n, mix(.8, .3 + .7 * smoothstep(0., .35, gap), rim), vW) * 1.05; gl_FragColor = vec4(mix(c, hazed(c, vW), .95), 1.); ${LAST} }` });
}

/** Shallow, light water along the outer beaches with the foam that runs up on them (`shape`: green.ts), and the lagoon's still water. */
export function makeShallows(tier: Tier, time: { value: number }, shape: Part): THREE.Group {
  const G = new THREE.Group(), m = new THREE.ShaderMaterial({ name: "real-far-shallows", fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...LIT_U(), uTime: time }, vertexShader: "attribute vec3 aA; varying vec3 vW, vA; void main(){ vW = position; vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vW, vA; uniform float uTime; ${LIT(tier)}
      void main(){ float d = vA.x, x = vA.y, w = cn(vec2(x * .11, uTime * .08)) * 2.6, lap = d + 1.1 - w - .8 * sin(uTime * .5 + x * .06), l = cn(vec2(x * .9, d * 1.1 + uTime * .3)) * .6 + cn(vec2(x * 2.3, d * 2.9 - uTime * .4)) * .4;
        float foam = smoothstep(-.4, .1, lap) * (1. - smoothstep(.2, 2.2, lap)) * smoothstep(.25, .6, l + .25), ph = d * .42 - uTime * .9 + sin(x * .05) * 1.5; foam = max(foam, smoothstep(.86, 1., sin(ph)) * smoothstep(.45, .7, cn(vec2(x * .06, floor(ph / 6.283) + uTime * .05))) * step(1., d) * (1. - smoothstep(10., 22., d)));
        vec3 c = mix(vec3(.054, .115, .128), vec3(.012, .049, .074), smoothstep(0., 16., d)); float a = smoothstep(-.3, 1.5, lap) * mix(.7, 0., smoothstep(6., 62., d)); vec3 o = lit(mix(c, vec3(.9), foam), vec3(0., 1., 0.), 1., vW); gl_FragColor = vec4(hazed(o, vW), max(a, foam * .95) * vA.z); ${LAST} }` });
  const s = meshOf(shape, m); s.renderOrder = 3; G.add(s);
  const q = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), w = new THREE.Mesh(q, new THREE.ShaderMaterial({ name: "real-far-lagoon", fog: true, uniforms: { ...LIT_U(), uTime: time }, vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying vec3 vW; uniform float uTime; ${LIT(tier)} void main(){ vec3 d = normalize(vW - cameraPosition), n = normalize(vec3(cn(vW.xz * .6 + uTime * .2) - .5, 14., cn(vW.zx * .6 - uTime * .17) - .5)), q = reflect(d, n); q.y = abs(q.y); float f = .03 + .97 * pow(1. - max(dot(-d, n), 0.), 5.); vec3 c = lit(vec3(.026, .051, .059), n, 1., vW) + skyBase(q, uSun) * f * .9 * mix(.35, 1., smoothstep(.02, .16, q.y)); gl_FragColor = vec4(hazed(c, vW), 1.); ${LAST} }` })); w.scale.set(LAGOON.rx * 1.12, 1, LAGOON.rz * 1.12); w.position.set(LAGOON.x, -0.12, LAGOON.z); w.name = "real-far-lagoon"; G.add(w); return G;
}
