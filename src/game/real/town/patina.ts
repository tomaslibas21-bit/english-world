// (The ground's wear and the walls' general dirt: wear.ts and materials.ts. This is for single things in single places.)
// What years by the sea do to walls and pavements: damp feet, rain's streaks, bleached tops, repairs, fallen plaster, cracks, rust, old painted
// signs that show through, joints and spots in concrete. Thin sheets laid over the shapes that only make what is there darker or lighter (the picture
// times 0 to 2), worked out in the shader: no light map, nothing to download, one drawing. So they can be added without working out any light again.
//   wall(k, W, H, holes)   a whole wall (its foot along the local x, facing +z), left free where its openings are; shell(…, { wear: 1 }) does it for all four
//   spot(k, "patch", x, y, w, h, { tint, seed, k })   one thing on a wall, from its lower left corner; ground(k, "oil", x, z, w, d, { y }) one on the floor
import { sheetOnce } from "../thrift";
import * as THREE from "three";
import { rng, type Kit, type RGB, type V3 } from "../kit";
import type { Hole } from "../street";
import type { Tier } from "../materials";

const KINDS = ["wall", "streak", "rust", "patch", "flake", "crack", "hands", "joints", "spots", "tyre", "path", "ink", "soot"] as const;
export type Wear = (typeof KINDS)[number];
export interface WearOpts { /** what the surface's colour is multiplied by where the thing is thickest (0 to 2) */ tint?: RGB; seed?: number; /** how strong (1) */ k?: number; /** how far before the wall or over the floor (m) */ z?: number; y?: number; rot?: number; /** (ink: which of INKS; joints: metres from joint to joint) */ n?: number }
const S = { p: [] as number[], q: [] as number[], s: [] as number[], k: [] as number[], t: [] as number[] };
/** (the page can build the town twice) */
export const noPatina = () => { for (const a of Object.values(S)) a.length = 0; };
/** Old signs, painted on the wall long ago. */
export const INKS: [string, string][] = [["Hielo y Nieves", "La Costeña del Puerto"], ["Ferretería Cruz", "clavos · pintura · cal"], ["CINE COLIBRÍ", "permanencia voluntaria"], ["Tortillería Lupita", "maíz del día"], ["Se renta", "984 555 0148"], ["Refrescos Sol", "¡qué sabor!"]];
const TINT: Record<Wear, RGB> = { wall: [1, 1, 1], streak: [0.5, 0.47, 0.42], rust: [0.78, 0.5, 0.3], patch: [1.12, 1.1, 1.06], flake: [0.8, 0.8, 0.8], crack: [0.35, 0.33, 0.31], hands: [0.72, 0.67, 0.6], joints: [0.45, 0.43, 0.4], spots: [0.55, 0.53, 0.5], tyre: [0.62, 0.61, 0.6], path: [1.7, 1.12, 0.95], ink: [0.6, 0.55, 0.5], soot: [0.3, 0.28, 0.27] };

/** One sheet from `o`, along `u` (w metres) and `v` (h metres); `at`: which part of the thing it shows (m), `full`: how large the thing is. */
function sheet(k: Kit, kind: Wear, o: V3, u: V3, v: V3, w: number, h: number, at: [number, number], full: [number, number], c: WearOpts) {
  const t = c.tint ?? TINT[kind], n = KINDS.indexOf(kind), P = (a: number, b: number) => k.place([o[0] + u[0] * a * w + v[0] * b * h, o[1] + u[1] * a * w + v[1] * b * h, o[2] + u[2] * a * w + v[2] * b * h]).p;
  for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { S.p.push(...P(a, b)); S.q.push(at[0] + a * w, at[1] + b * h); S.s.push(full[0], full[1]); S.k.push(n, ((c.seed ?? 1) * 7.31) % 97, c.k ?? 1, c.n ?? 0); S.t.push(...t); }
}
export const spot = (k: Kit, kind: Wear, x: number, y: number, w: number, h: number, o: WearOpts = {}) => sheet(k, kind, [x, y, o.z ?? 0.005], [1, 0, 0], [0, 1, 0], w, h, [0, 0], [w, h], o);
/** On the floor, its middle at x, z; `rot`: turned about it. */
export const ground = (k: Kit, kind: Wear, x: number, z: number, w: number, d: number, o: WearOpts = {}) => k.at(x, 0, z, o.rot ?? 0, () => sheet(k, kind, [-w / 2, o.y ?? 0.157, d / 2], [1, 0, 0], [0, 0, -1], w, d, [0, 0], [w, d], o));
/** A whole wall with its openings left free, streaks under what sticks out. `low`: the plinth's height (it stands 5 cm proud). */
export function wall(k: Kit, W: number, H: number, holes: Hole[], o: WearOpts & { low?: number; /** the wall's edges are rounded by so much */ inset?: number } = {}) {
  const box = holes.map((h) => { const m = h.surround ? 0.15 : 0; return [h.x - h.w / 2 - m, h.y - (h.sill !== false && h.surround ? 0.11 : 0), h.x + h.w / 2 + m, h.y + h.h + m]; }), low = o.low ?? 0, cuts = (i: number, a: number, b: number) => [...new Set([a, b, ...box.flatMap((q) => [q[i], q[i + 2]]).filter((v) => v > a + 0.01 && v < b - 0.01)])].sort((p, q) => p - q), r = rng(Math.round((o.seed ?? 1) * 100 + W * 7));
  for (const [y0, y1, z] of low ? [[0, low, 0.056], [low, H, 0.006]] : [[0, H, 0.006]]) for (let j = 0, Y = cuts(1, y0, y1); j < Y.length - 1; j++) { const my = (Y[j] + Y[j + 1]) / 2; let from: number | null = null; for (let i = 0, X = cuts(0, y0 < low - 0.01 ? 0 : o.inset ?? 0, y0 < low - 0.01 ? W : W - (o.inset ?? 0)); i < X.length; i++) { const mx = i < X.length - 1 ? (X[i] + X[i + 1]) / 2 : 1e9, open = i < X.length - 1 && !box.some((q) => mx > q[0] && mx < q[2] && my > q[1] && my < q[3]); if (open && from === null) from = X[i]; if (!open && from !== null) { sheet(k, "wall", [from, Y[j], z], [1, 0, 0], [0, 1, 0], X[i] - from, Y[j + 1] - Y[j], [from, Y[j]], [W, H], o); from = null; } } }
  // (rain runs off a sill at its two ends)
  for (const h of holes) if (h.y > 0.5 && h.kind !== "arcade" && !h.balcony) { const e = h.surround && h.sill !== false ? 0.25 : 0; for (const s of [-1, 1]) { const w = 0.16 + r() * 0.22, l = Math.min(h.y - (h.y > low + 0.4 ? low : 0), 0.5 + r() * 1.1); if (r() < 0.78) spot(k, "streak", h.x + s * (h.w / 2 + e) - w / 2 - s * 0.05, h.y - (e ? 0.1 : 0) - l, w, l, { seed: r() * 90, k: 0.45 + r() * 0.5, z: h.y - l < low - 0.01 ? 0.058 : 0.008 }); } }
}

const GLSL = `varying vec2 q; varying vec2 s; varying vec4 k; varying vec3 t; varying vec3 w; uniform sampler2D ink;
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
  float ln(float d, float r, float a){ return (1. - smoothstep(r, r + a, abs(d))) * min(1., r / a * 1.6); } // (a thin line never gets thinner than a point of the picture: it gets fainter)
  void main(){
    float d = distance(w, cameraPosition), sd = k.y, m = 0.; int n = int(k.x + .5); vec2 e = q + sd * 3.7; vec3 c = vec3(1.); float px = max(length(fwidth(q)), 1e-4);
    float go = n == 0 || n == 11 ? 1. - smoothstep(90., 190., d) : n == 7 || n == 10 ? 1. - smoothstep(45., 110., d) : 1. - smoothstep(32., 62., d); if (go <= 0.) discard;
    if (n == 0) { float hi = q.y / s.y, big = no(e * .31) * .6 + no(e * .83 + 9.) * .4;
      c *= 1. + (big - .5) * .11; // the paint of different years
      c *= 1. + .08 * smoothstep(.35, 1., hi) * (.35 + .9 * no(e * vec2(.5, .7) + 31.));
      float edge = .16 + .62 * no(vec2(e.x * .55, 3.)) + .16 * no(vec2(e.x * 2.9, 5.)), wet = 1. - smoothstep(edge - .22, edge, q.y), salt = ln(q.y - edge, .018, .05) * step(.45, no(vec2(e.x * 1.3, 8.)));
      c *= mix(vec3(1.), vec3(.76, .75, .70), wet * (.55 + .45 * no(e * 2.3))); c *= 1. + .22 * salt;
      float top = s.y - q.y, col = no(vec2(e.x * 5.3, 1.)) * .6 + no(vec2(e.x * 14., 2.)) * .4, len = .25 + 2.6 * pow(no(vec2(e.x * 1.9, 4.)), 2.); c *= 1. - .30 * smoothstep(.52, .86, col) * (1. - smoothstep(0., len, top)) * smoothstep(.0, .12, top);
      float cr = abs(no(e * .9 + no(e * 2.7) * .55) - .5), on = smoothstep(.60, .72, no(e * .27 + 50.)); c *= 1. - .45 * on * (1. - smoothstep(.002, .004 + px * .9, cr)) * min(1., .004 / px); m = 1.; }
    else if (n == 1 || n == 2) { float x = q.x / s.x, y = 1. - q.y / s.y, a = no(vec2(e.x * 21., y * .8)) * .55 + no(vec2(e.x * 55., y * 1.7 + 4.)) * .45; m = smoothstep(.0, .22, x) * smoothstep(1., .78, x) * pow(max(0., 1. - y), 1.25) * smoothstep(.26, .72, a + .22 * (1. - y)) * smoothstep(0., .02, y); c = t; }
    else if (n == 3 || n == 4) { vec2 o = (no(e * 1.7) - .5) * vec2(.34, .2) + (vec2(no(e * 5.), no(e * 5. + 20.)) - .5) * .12, g = abs(q + o - s * .5) - s * .5 + .16; float f = min(max(g.x, g.y), 0.) + length(max(g, 0.)) - .06;
      if (n == 3) { m = 1. - smoothstep(-.012, .012 + px, f); float tr = no(vec2(dot(e, vec2(.8, .6)) * 3., dot(e, vec2(-.6, .8)) * 26.)); c = t * (.93 + .14 * tr) * (1. - .16 * ln(f, .006, .012 + px)); m *= .9; m = max(m, ln(f, .006, .012 + px)); }
      else { m = 1. - smoothstep(-.004, .004 + px, f); vec2 b = vec2(q.x / .40, q.y / .20); b.x += .5 * mod(floor(b.y), 2.); vec2 fb = abs(fract(b) - .5); float j = max(smoothstep(.5 - .025 - px * 2., .5 - .012, fb.x), smoothstep(.5 - .05 - px * 4., .5 - .025, fb.y)); c = t * (.88 + .24 * h1(floor(b))) * (.86 + .28 * no(e * 40.)) * mix(1., .72, j);
        vec2 lo = q + o + vec2(.03, -.035), g2 = abs(lo - s * .5) - s * .5 + .16; float f2 = min(max(g2.x, g2.y), 0.) + length(max(g2, 0.)) - .06; c *= mix(1., .55, smoothstep(-.02, .015, f2)); float rim = ln(f - .012, .008, .012 + px); c = mix(c, vec3(1.22), rim * (1. - m)); m = max(m, rim); } }
    else if (n == 5) { float x = q.x / s.x, y = q.y / s.y, path = .5 + (no(vec2(y * 3. + sd, sd)) - .5) * .7 + (no(vec2(y * 13. + sd, 2.)) - .5) * .16; float f = (x - path) * s.x; m = ln(f, .0035 * (.4 + y), .004 + px) * smoothstep(0., .1, y) * smoothstep(1., .9, y); float b2 = path + (y - .45) * .8 * step(.45, y); m = max(m, ln((x - b2) * s.x, .002, .003 + px) * step(.45, y) * smoothstep(1., .7, y)); c = t; }
    else if (n == 6 || n == 12) { vec2 g = (q / s - .5) * 2.; m = max(0., 1. - dot(g, g)); m *= m * (.55 + .7 * no(e * 9.)); c = t; }
    else if (n == 7) { float a = k.w; vec2 g = q / a, f = abs(fract(g + .5) - .5) * a; float jo = max(ln(f.x, .007, .006 + px), ln(f.y, .007, .006 + px)); vec2 id = floor(g); float tone = 1. + (h1(id + sd) - .5) * .17, chip = smoothstep(.62, .8, no(e * 11.)) * (1. - smoothstep(.0, .07, min(f.x, f.y)));
      vec2 u = fract(g) * a; float dirt = 1. - .24 * (1. - smoothstep(.0, .16, min(f.x, f.y))) * no(e * 3.1); float cr = abs(no(e * .8 + no(e * 2.1) * .7) - .5), on = step(.78, h1(id + sd + 4.)); float crack = on * (1. - smoothstep(.004, .007 + px, cr)) * min(1., .007 / px); float sp = no(e * 1.6) * .5 + no(e * 4.7) * .5; dirt *= 1. - .16 * smoothstep(.56, .8, sp); c = vec3(tone * dirt) * mix(vec3(1.), t, max(jo, max(crack * .8, chip * .45))); vec2 eg = min(q, s - q); m = smoothstep(0., .05, min(eg.x, eg.y)); }
    else if (n == 8) { vec2 g = (q / s - .5) * 2.; float f = no(e * 1.1) * .5 + no(e * 3.3) * .3 + no(e * 9.) * .2; m = smoothstep(.42, .72, f + .42 * (1. - dot(g, g))) * smoothstep(1., .55, dot(g, g)) * .85; vec2 b = e * 3.1; float dot1 = step(.86, h1(floor(b))) * (1. - smoothstep(.10, .16, length(fract(b) - .5) * (1. + .5 * no(e * 20.)))); m = max(m * .75, dot1 * smoothstep(1., .8, max(abs(g.x), abs(g.y)))); c = t; }
    else if (n == 9) { float y = (q.y / s.y - .5) * 2., x = q.x / s.x; m = (1. - y * y) * smoothstep(0., .12, x) * smoothstep(1., .88, x) * (.45 + .55 * no(vec2(e.x * .5, q.y * 22.))) * (.6 + .4 * no(e * .4)); c = t; }
    else if (n == 10) { vec2 g = (q / s - .5) * 2.; float f = max(1. - abs(g.y), 0.) * smoothstep(1., .9, abs(g.x)) + (no(e * .9) - .5) * .7 + (no(e * 3.) - .5) * .4 + (no(e * 13.) - .5) * .25; m = smoothstep(.22, .62, f) * step(abs(g.y), 1.); c = t * (.85 + .3 * no(e * 6.)); }
    else { vec2 u = q / s; u = vec2((u.x + mod(k.w, 2.)) * .5, 1. - (1. - u.y + floor(k.w / 2.)) / 3.); float i = texture2D(ink, u).r, fl = no(e * 1.9) * .4 + no(e * 7.) * .35 + no(e * 31.) * .25; m = i * smoothstep(.62, .36, fl) * .9; c = t; }
    m *= k.z * go; if (m < .004) discard; gl_FragColor = vec4(mix(vec3(1.), min(c, vec3(1.95)), m) * .5, 1.); }`;
/** All of it as one drawing (after the town is built). */
export function makePatina(tier: Tier): THREE.Mesh {
  const n = S.p.length / 3, idx: number[] = []; for (let i = 0; i < n; i += 4) idx.push(i, i + 1, i + 2, i, i + 2, i + 3); const g = new THREE.BufferGeometry(), put = (name: string, a: number[], c: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, c)); put("position", S.p, 3); put("aq", S.q, 2); put("as", S.s, 2); put("ak", S.k, 4); put("at", S.t, 3); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); noPatina();
  const pc = tier === "pc", c = document.createElement("canvas"); c.width = pc ? 1024 : 512; c.height = c.width * 0.75; const x = c.getContext("2d")!; x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.scale(c.width / 1024, c.width / 1024); x.textAlign = "center"; x.textBaseline = "middle";
  INKS.forEach(([a, b], i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 256; x.save(); x.beginPath(); x.rect(X + 4, Y + 4, 504, 248); x.clip(); x.strokeStyle = "#8a8a8a"; x.lineWidth = 7; x.strokeRect(X + 14, Y + 14, 484, 228); const line = (t: string, y: number, q: number, f: string) => { do { x.font = f.replace("#", String(q)); q *= 0.95; } while (x.measureText(t).width > 440); x.fillText(t, X + 256, Y + y); }; x.fillStyle = "#fff"; line(a, 112, 104, i % 3 === 0 ? "400 #px 'Colibri Script', 'Brush Script MT', cursive" : "900 #px 'Nunito', 'Helvetica Neue', Arial, sans-serif"); line(b, 194, 40, "700 #px 'Nunito', Arial, sans-serif"); x.restore(); });
  const ink = sheetOnce(new THREE.CanvasTexture(c)); ink.anisotropy = 4;
  const m = new THREE.ShaderMaterial({ uniforms: { ink: { value: ink } }, vertexShader: "attribute vec2 aq, as; attribute vec4 ak; attribute vec3 at; varying vec2 q, s; varying vec4 k; varying vec3 t, w; void main(){ q = aq; s = as; k = ak; t = at; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }", fragmentShader: GLSL, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), o = new THREE.Mesh(g, m); m.name = o.name = "real-patina"; o.frustumCulled = false; o.renderOrder = -1; o.castShadow = o.receiveShadow = false; return o;
}
