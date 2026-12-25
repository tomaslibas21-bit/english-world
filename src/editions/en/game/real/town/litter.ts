import { treeAt, trees } from "../maple/planting";
// What lies about in the streets: petals under the flame trees, dry leaves, paper bits from the bunting on the square,
// and sand blown over the promenade. Small flat pieces, put together by plots of the town and only drawn near you.
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { TREES } from "@/game/real/plants";
import { CLIMBERS } from "@/game/real/town/buildings";
import { hex } from "@/game/real/street";
import { groundY, kerbLines } from "@/game/real/town/ground";
import { LOTS, STEPS } from "@/game/real/town/plan";

const CELL = 24, PETAL = ["#c8321a", "#d8481f", "#b5241a", "#e0642a"], LEAF = ["#8a6a34", "#6e5a2c", "#a07a3a", "#7f7434", "#5e4a2a"], PAPER = ["#e4007c", "#f6a000", "#1f7fd1", "#2aa56c", "#f2e24a", "#7a3fb0", "#f4f0e6"];
interface Plot { p: number[]; n: number[]; c: number[]; x: number; z: number }

/** where the wind has carried sand to: soft-edged patches */
function sand(tier: Tier): THREE.Mesh {
  const S = 128, cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!, im = g.createImageData(S, S), r = rng(17), N = Array.from({ length: 18 * 18 }, () => r()), f = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m: number, n: number) => N[(((n % 16) + 16) % 16) * 18 + (((m % 16) + 16) % 16)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / (S - 1) * 2 - 1, v = y / (S - 1) * 2 - 1, d = Math.hypot(u, v), n = f(x / 16, y / 16) * 0.55 + f(x / 7 + 3, y / 7) * 0.3 + f(x / 3, y / 3) * 0.15, k = Math.min(1, Math.max(0, (1 - d) * 1.5 + (n - 0.5) * 1.5)), i = (y * S + x) * 4, w = 214 + (n - 0.5) * 60; im.data[i] = w; im.data[i + 1] = w; im.data[i + 2] = w; im.data[i + 3] = 205 * k * k * (3 - 2 * k) * Math.min(1, (1 - d) * 6 > 0 ? (1 - d) * 6 : 0); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = [], q = rng(5), put = (x: number, z: number, w: number, d: number, a: number) => { const y = groundY(x, z) + 0.007, i = p.length / 3, c = Math.cos(a), s = Math.sin(a); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + (u * w * c + v * d * s) / 2, y, z + (-u * w * s + v * d * c) / 2); n.push(0, 1, 0); uv.push(u / 2 + 0.5, v / 2 + 0.5); } ix.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  for (const [a, b] of STEPS) { const m = (a + b) / 2; for (let i = 0; i < 4; i++) put(m + (q() - 0.5) * 3.4, -65.15 + i * 0.62 + q() * 0.4, 3.2 - i * 0.45 + q(), 1.5 - i * 0.16, (q() - 0.5) * 0.5); } for (let x = -100; x < 108; x += 3.1) if (q() < 0.62) put(x + q() * 2, -65.72 + q() * 0.2, 2.2 + q() * 2.4, 0.62 + q() * 0.5, (q() - 0.5) * 0.12); for (let i = 0; i < 26; i++) put(-100 + q() * 205, -64 + q() * 2.6, 1 + q() * 1.5, 0.5 + q() * 0.6, (q() - 0.5) * 0.9);
  const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); e.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); e.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(ix); const o = new THREE.Mesh(e, looseMaterial({ tier }, { map: t, color: "#ffe3b8", roughness: 1, envMapIntensity: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }, undefined, "sand")); o.receiveShadow = true; o.renderOrder = 1; o.name = "real-sand"; return o;
}

export function makeLitter(tier: Tier): { group: THREE.Group; update(x: number, z: number): void } {
  const pc = tier === "pc", reach = pc ? 34 : 20, r = rng(404), plots = new Map<string, Plot>(), group = new THREE.Group(), g2 = () => { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) * 0.86; }; group.name = "real-litter";
  /** a small sheet lying down: `l` long, `w` wide, a little bent along its middle */
  const lay = (x: number, z: number, l: number, w: number, bend: number, c: string) => { const key = Math.floor(x / CELL) + "," + Math.floor(z / CELL); let q = plots.get(key); if (!q) plots.set(key, (q = { p: [], n: [], c: [], x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL })); const y = groundY(x, z) + 0.009 + r() * 0.006, a = r() * 6.283, tip = (r() - 0.5) * 0.3, dx = Math.cos(a), dz = Math.sin(a), k = new THREE.Color(...(hex(c).map((v) => v * (0.7 + r() * 0.5)) as [number, number, number])), at = (u: number, v: number): [number, number, number] => [x + dx * u * l - dz * v * w, y + Math.abs(v) * bend * w + (u + 0.5) * Math.abs(tip) * l, z + dz * u * l + dx * v * w], A = at(-0.5, 0), B = at(0.5, 0), W = r() < 0.5 ? 0.16 : -0.1, L = at(-0.05 + W, -0.5), R = at(-0.05 + W, 0.5), L2 = at(0.34 + W * 0.4, -0.3), R2 = at(0.34 + W * 0.4, 0.3); for (const [t, s] of [[[A, L2, L], -1], [[A, B, L2], -1], [[A, R, R2], 1], [[A, R2, B], 1]] as [[number, number, number][], number][]) for (const v of t) { q.p.push(...v); const nx = -dz * -s * bend, nz = dx * -s * bend, m = 1 / Math.hypot(nx, 1, nz), e = 0.86 + 0.28 * (v === B || v === L2 || v === R2 ? 1 : 0); q.n.push(nx * m, m, nz * m); q.c.push(k.r * e, k.g * e, k.b * e); } };
  const pick = (a: string[]) => a[Math.floor(r() * a.length)], few = pc ? 1 : 0.45;
  // The wind sweeps whole leaves from the crown onto the grass, the walk and the gutter.
  for (const [x,z,f,s,mood] of trees) {
    if (f==="pine" || z< -66) continue;
    const c = mood==="green" ? LEAF : [f==="maple"?"#a32918":"#915320","#ba6424","#b49b46","#79341e","#b4852f"];
    for(let i=0;i<(pc?72:22)*s;i++){
      const l=.073+r()*.053;
      lay(x+g2()*2.2-.5,z+g2()*1.9,l,l*(f==="maple"?.85:.5),.18+.26*r(),pick(c));
    }
  }
  for (const [x, z, s, kind] of TREES) { if (treeAt(x,z) || z < -66) continue; const flame = kind === 0 || kind === 3, n = Math.round((flame ? 330 : kind === 2 || kind === 1 ? 120 : 60) * s * few); for (let i = 0; i < n; i++) { const px = x + g2() * 4.4 * s, pz = z + g2() * 4.4 * s; if (flame && r() < 0.86) lay(px, pz, 0.045 + r() * 0.035, 0.036 + r() * 0.022, 0.35 + r() * 0.5, kind === 3 ? pick(["#e8a21a", "#f0b838", "#d98a14"]) : pick(PETAL)); else lay(px, pz, 0.07 + r() * 0.06, 0.03 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); } }
  // (under every bougainvillea its papery bracts, thick at the foot, blown out to one side)
  for (const [x, , z, rot] of [...CLIMBERS, [126.6, 0, 4.62, -Math.PI / 2] as const]) { if (z < -66) continue; for (let i = 0; i < 190 * few; i++) { const far = Math.abs(g2()) * 1.5, side = g2() * 1.6 + 0.35 * far, X = x + Math.sin(rot) * (0.12 + far) + Math.cos(rot) * side, Z = z + Math.cos(rot) * (0.12 + far) - Math.sin(rot) * side; lay(X, Z, 0.034 + r() * 0.02, 0.028 + r() * 0.016, 0.4 + r() * 0.8, r() < 0.8 ? pick(["#c21a72", "#d63a8c", "#a81660", "#e06aa6"]) : pick(["#b98a8f", "#a07a5a"])); } }
  for (let i = 0; i < 900 * few; i++) { const a = r() * 6.283, d = 4.8 + Math.abs(g2()) * 10; lay(30 + Math.cos(a) * d * 1.15, -30 + Math.sin(a) * d * 0.9, 0.03 + r() * 0.022, 0.026 + r() * 0.018, r() * 0.5, pick(PAPER)); }
  // (what the wind leaves: leaves and paper in the gutters, thicker here and there; more of it in the corners between the houses)
  for (const L of kerbLines()) { let heap = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let t = 0; t < l; t += 0.5) { heap += (r() - heap) * 0.2; const m = Math.max(0, heap - 0.46) * 24 * few, n = Math.floor(m + r()); for (let j = 0; j < n; j++) { const o = 0.03 + Math.abs(g2()) * 0.16, u = t + r() * 0.5, x = a[0] + ux * u - uz * o, z = a[1] + uz * u + ux * o; if (x < -108 || x > 126 || z > 74) continue; if (r() < 0.93) lay(x, z, 0.05 + r() * 0.06, 0.025 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); else lay(x, z, 0.04 + r() * 0.05, 0.03 + r() * 0.04, r() * 0.7, pick(["#e9e4d6", "#d8d2c0", "#c9a36a"])); } } } }
  for (const q of LOTS) { if (q.id === "terminal" || q.id === "pier") continue; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = q.x + sx * (q.w / 2 + 0.12), cz = q.z + sz * (q.d / 2 + 0.12); for (let i = 0; i < 26 * few; i++) { const e = Math.abs(g2()) * 0.7, along = r() < 0.5; lay(cx + (along ? -sx * e : sx * Math.abs(g2()) * 0.12), cz + (along ? sz * Math.abs(g2()) * 0.12 : -sz * e), 0.05 + r() * 0.06, 0.026 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); } } }
  const mat = looseMaterial({ tier }, { vertexColors: true, roughness: 0.85, envMapIntensity: 0.62, side: THREE.DoubleSide }, (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ float d = length(vViewPosition), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (n < smoothstep(${(reach * 0.84).toFixed(1)}, ${reach.toFixed(1)}, d)) discard; }`); }, "litter"), list = [...plots.values()].map((q) => { const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); e.setAttribute("normal", new THREE.Float32BufferAttribute(q.n, 3)); e.setAttribute("color", new THREE.Float32BufferAttribute(q.c, 3)); const o = new THREE.Mesh(e, mat); o.receiveShadow = true; o.name = "real-litter"; group.add(o); return { o, x: q.x, z: q.z }; });
  group.add(sand(tier));
  return { group, update(x, z) { for (const q of list) q.o.visible = Math.hypot(Math.max(0, Math.abs(x - q.x) - CELL / 2), Math.max(0, Math.abs(z - q.z) - CELL / 2)) < reach; } };
}
