// What lies about in the streets: petals under the flame trees, dry leaves, paper bits from the bunting on the square,
// and sand blown over the promenade. Small flat pieces, put together by plots of the town and only drawn near you.
import * as THREE from "three";
import { rng } from "../kit";
import { inSquares } from "../squares";
import { sheetOnce } from "../thrift";
import { looseMaterial, type Tier } from "../materials";
import { PALMS, TREES } from "../plants";
import { CLIMBERS } from "./buildings";
import { hex } from "../street";
import { groundY, kerbLines, ROAD_Y } from "./ground";
import { LOTS, PARKED, STEPS } from "./plan";

const CELL = 24, PETAL = ["#c8321a", "#d8481f", "#b5241a", "#e0642a"], LEAF = ["#8a6a34", "#6e5a2c", "#a07a3a", "#7f7434", "#5e4a2a"], PAPER = ["#e4007c", "#f6a000", "#1f7fd1", "#2aa56c", "#f2e24a", "#7a3fb0", "#f4f0e6"];
interface Plot { p: number[]; n: number[]; c: number[]; x: number; z: number }

// The first row holds the sand at the beach and three oil stains. The other seven strips are for gutters.
function sweep(g: CanvasRenderingContext2D) {
  const r = rng(731);
  const dot = (x: number, y: number, w: number, d: number, a: number, colour: string) => {
    g.fillStyle = colour; g.beginPath(); g.ellipse(x, y, w, d, a, 0, 6.29); g.fill();
  };
  for (let j = 0; j < 3; j++) {
    g.save(); g.translate(192 + 128 * j, 64);
    for (let i = 0; i < 75; i++) {
      const t = r() * 6.28, d = r() ** 2 * 51, w = 1 + r() ** 3 * (12 - d * 0.21);
      dot(Math.cos(t) * d, Math.sin(t) * d, w, w * (0.53 + r() * 0.45), t, i % 4 ? "#221f2166" : "#41322b55");
    }
    g.restore();
  }
  for (let j = 1; j < 8; j++) {
    g.save(); g.translate(j % 2 * 512, Math.floor(j / 2) * 128);
    // Fine shingle at the back, bits of leaf washed a little further out.
    for (let i = 0; i < 380; i++) {
      const u = (r() - 0.5) * 2, x = 256 + u * 232, y = 17 + r() ** 2 * (86 - 65 * Math.abs(u));
      const w = 0.45 + r() ** 3 * 3.2;
      dot(x, y, w, w * 0.65, r() * 3, r() < 0.52 ? "#35261899" : "#c2a8838c");
    }
    for (let i = 0; i < 4 + j * 2; i++) {
      const x = 56 + (r() + r()) * 200, y = 29 + r() ** 2 * 62, l = 8 + r() * 12, w = l * (0.27 + r() * 0.26);
      g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 4.1);
      dot(1, 2, l * 1.08, w, 0, "#231a1078");
      g.fillStyle = ["#9b6b32", "#82603d", "#8d8a43", "#b4874b", "#714731", "#997537"][Math.floor(r() * 6)];
      g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.25, -w * 2.1, l, w * 0.21);
      g.quadraticCurveTo(-l * 0.11, w * 1.8, -l, 0); g.fill();
      g.fillStyle = "#34201665"; g.beginPath(); g.moveTo(-l, 0);
      g.quadraticCurveTo(-l * 0.11, w * 1.8, l, w * 0.21); g.fill();
      g.strokeStyle = "#d5b1709c"; g.beginPath(); g.moveTo(-l * 1.14, 0); g.lineTo(l * 0.77, w * 0.12); g.stroke();
      g.restore();
    }
    g.restore();
  }
}

/** What the wind and rain leave on the ground, all on the same sheet. */
function sand(tier: Tier): THREE.Mesh {
  const S = 128, cv = document.createElement("canvas"); cv.width = S * 8; cv.height = S * 4; const g = cv.getContext("2d")!, im = g.createImageData(S, S), r = rng(17), N = Array.from({ length: 18 * 18 }, () => r()), f = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m: number, n: number) => N[(((n % 16) + 16) % 16) * 18 + (((m % 16) + 16) % 16)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / (S - 1) * 2 - 1, v = y / (S - 1) * 2 - 1, d = Math.hypot(u, v), n = f(x / 16, y / 16) * 0.55 + f(x / 7 + 3, y / 7) * 0.3 + f(x / 3, y / 3) * 0.15, k = Math.min(1, Math.max(0, (1 - d) * 1.5 + (n - 0.5) * 1.5)), i = (y * S + x) * 4, w = 214 + (n - 0.5) * 60; im.data[i] = w; im.data[i + 1] = w; im.data[i + 2] = w; im.data[i + 3] = 205 * k * k * (3 - 2 * k) * Math.min(1, (1 - d) * 6 > 0 ? (1 - d) * 6 : 0); }
  g.putImageData(im, 0, 0); sweep(g);
  const t = sheetOnce(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = [], q = rng(5);
  const put = (x: number, z: number, w: number, d: number, a: number, slot = 0) => {
    const y = slot ? ROAD_Y + 0.0055 : groundY(x, z) + 0.007, i = p.length / 3, c = Math.cos(a), s = Math.sin(a);
    const left = slot > 0 ? (slot % 2) * 4 : -slot, top = slot > 0 ? Math.floor(slot / 2) : 0;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      p.push(x + (u * w * c + v * d * s) / 2, y, z + (-u * w * s + v * d * c) / 2);
      n.push(0, 1, 0);
      uv.push((left + (u + 1) * (slot > 0 ? 2 : 0.5)) / 8, 1 - (top + (slot ? v + 1 : 1 - v) / 2) / 4);
    }
    ix.push(i, i + 2, i + 1, i, i + 3, i + 2);
  };
  for (const [a, b] of STEPS) { const m = (a + b) / 2; for (let i = 0; i < 4; i++) put(m + (q() - 0.5) * 3.4, -65.15 + i * 0.62 + q() * 0.4, 3.2 - i * 0.45 + q(), 1.5 - i * 0.16, (q() - 0.5) * 0.5); } for (let x = -100; x < 108; x += 3.1) if (q() < 0.62) put(x + q() * 2, -65.72 + q() * 0.2, 2.2 + q() * 2.4, 0.62 + q() * 0.5, (q() - 0.5) * 0.12); for (let i = 0; i < 26; i++) put(-100 + q() * 205, -64 + q() * 2.6, 1 + q() * 1.5, 0.5 + q() * 0.6, (q() - 0.5) * 0.9);
  for (const line of kerbLines()) for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z, l = Math.hypot(dx, dz);
    if (l < 4) continue;
    for (let u = 1 + q() * 2; u < l - 1; u += 2.7 + q() * 4.8) {
      const X = x + (dx * u - dz * 0.165) / l, Z = z + (dz * u + dx * 0.165) / l;
      if (groundY(X, Z) === ROAD_Y) put(X, Z, 1.1 + q() * 0.76, 0.34, -Math.atan2(dz, dx), 1 + Math.floor(q() * 7));
    }
  }
  // The palms on the avenue stand just behind the kerb. Leaf tips break off here.
  for (const [x, z] of PALMS) if (z === -2.3 || z === -13.8) {
    const near = z === -2.3;
    put(x + q() * 0.6 - 0.3, near ? -3.171 : -12.829, 1.64, 0.344, near ? Math.PI : 0, 4 + Math.floor(q() * 4));
  }
  for (const [, x, z, rot] of PARKED) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 4; i++) {
      const a = 1.55 + q() * 1.18, b = q() * 1.36 - 0.68, X = x + c * a + s * b, Z = z - s * a + c * b;
      if (groundY(X, Z) === ROAD_Y) put(X, Z, 0.23 + q() * 0.34, 0.22 + q() * 0.34, q() * 6.28, -1 - Math.floor(q() * 3));
    }
  }
  const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); e.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); e.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(ix); const o = new THREE.Mesh(e, looseMaterial({ tier }, { map: t, color: "#ffe3b8", roughness: 1, envMapIntensity: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }, undefined, "sand")); o.receiveShadow = true; o.renderOrder = 1; o.name = "real-sand"; return inSquares(o, 24);
}

/** (bit by bit) */
export function* makeLitter(tier: Tier): Generator<void, { group: THREE.Group; update(x: number, z: number): void }> {
  const pc = tier === "pc", reach = pc ? 34 : 20, r = rng(404), plots = new Map<string, Plot>(), group = new THREE.Group(), g2 = () => { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) * 0.86; }; group.name = "real-litter";
  /** a small sheet lying down: `l` long, `w` wide, a little bent along its middle */
  const lay = (x: number, z: number, l: number, w: number, bend: number, c: string) => { const key = Math.floor(x / CELL) + "," + Math.floor(z / CELL); let q = plots.get(key); if (!q) plots.set(key, (q = { p: [], n: [], c: [], x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL })); const y = groundY(x, z) + 0.0065 + r() * 0.002, a = r() * 6.283, tip = (r() - 0.5) * 0.16, dx = Math.cos(a), dz = Math.sin(a), k = new THREE.Color(...(hex(c).map((v) => v * (0.7 + r() * 0.5)) as [number, number, number])), at = (u: number, v: number): [number, number, number] => [x + dx * u * l - dz * v * w, y + Math.abs(v) * bend * w + (u + 0.5) * Math.abs(tip) * l, z + dz * u * l + dx * v * w], A = at(-0.5, 0), B = at(0.5, 0), W = r() < 0.5 ? 0.16 : -0.1, L = at(-0.05 + W, -0.5), R = at(-0.05 + W, 0.5), L2 = at(0.34 + W * 0.4, -0.3), R2 = at(0.34 + W * 0.4, 0.3); for (const [t, s] of [[[A, L2, L], -1], [[A, B, L2], -1], [[A, R, R2], 1], [[A, R2, B], 1]] as [[number, number, number][], number][]) for (const v of t) { q.p.push(...v); const nx = -dz * -s * bend, nz = dx * -s * bend, m = 1 / Math.hypot(nx, 1, nz), e = 0.86 + 0.28 * (v === B || v === L2 || v === R2 ? 1 : 0); q.n.push(nx * m, m, nz * m); q.c.push(k.r * e, k.g * e, k.b * e); } };
  const pick = (a: string[]) => a[Math.floor(r() * a.length)], few = pc ? 1 : 0.45;
  for (const [x, z, s, kind] of TREES) { if (z < -66) continue; yield; const flame = kind === 0 || kind === 3, n = Math.round((flame ? 330 : kind === 2 || kind === 1 ? 120 : 60) * s * few); for (let i = 0; i < n; i++) { const px = x + g2() * 4.4 * s, pz = z + g2() * 4.4 * s; if (flame && r() < 0.86) lay(px, pz, 0.045 + r() * 0.035, 0.036 + r() * 0.022, 0.35 + r() * 0.5, kind === 3 ? pick(["#e8a21a", "#f0b838", "#d98a14"]) : pick(PETAL)); else lay(px, pz, 0.07 + r() * 0.06, 0.03 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); } }
  // (under every bougainvillea its papery bracts, thick at the foot, blown out to one side)
  for (const [x, , z, rot] of [...CLIMBERS, [126.6, 0, 4.62, -Math.PI / 2] as const]) { if (z < -66) continue; yield; for (let i = 0; i < 226 * few; i++) { const far = Math.abs(g2()) * 1.21, side = g2() * 1.6 + 0.35 * far, X = x + Math.sin(rot) * (0.12 + far) + Math.cos(rot) * side, Z = z + Math.cos(rot) * (0.12 + far) - Math.sin(rot) * side; lay(X, Z, .043 + r() * .026, .035 + r() * .019, .56 + r() * .88, r() < .83 ? pick(["#c21a54", "#e34882", "#9a1440", "#f186a6"]) : pick(["#b98a8f", "#a07a5a"])); } }
  for (let i = 0; i < 900 * few; i++) { const a = r() * 6.283, d = 4.8 + Math.abs(g2()) * 10; lay(30 + Math.cos(a) * d * 1.15, -30 + Math.sin(a) * d * 0.9, 0.03 + r() * 0.022, 0.026 + r() * 0.018, r() * 0.5, pick(PAPER)); }
  // (what the wind leaves: leaves and paper in the gutters, thicker here and there; more of it in the corners between the houses)
  for (const L of kerbLines()) { yield; let heap = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let t = 0; t < l; t += 0.5) { heap += (r() - heap) * 0.2; const m = Math.max(0, heap - 0.46) * 24 * few, n = Math.floor(m + r()); for (let j = 0; j < n; j++) { const o = 0.066 + Math.abs(g2()) * 0.14, u = t + r() * 0.5, x = a[0] + ux * u - uz * o, z = a[1] + uz * u + ux * o; if (x < -108 || x > 126 || z > 74) continue; if (r() < 0.93) lay(x, z, 0.05 + r() * 0.06, 0.025 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); else lay(x, z, 0.04 + r() * 0.05, 0.03 + r() * 0.04, r() * 0.7, pick(["#e9e4d6", "#d8d2c0", "#c9a36a"])); } } } }
  for (const q of LOTS) { if (q.id === "terminal" || q.id === "pier") continue; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = q.x + sx * (q.w / 2 + 0.12), cz = q.z + sz * (q.d / 2 + 0.12); for (let i = 0; i < 26 * few; i++) { const e = Math.abs(g2()) * 0.7, along = r() < 0.5; lay(cx + (along ? -sx * e : sx * Math.abs(g2()) * 0.12), cz + (along ? sz * Math.abs(g2()) * 0.12 : -sz * e), 0.05 + r() * 0.06, 0.026 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); } } }
  const mat = looseMaterial({ tier }, { vertexColors: true, roughness: 0.85, envMapIntensity: 0.62, side: THREE.DoubleSide }, (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ float d = length(vViewPosition), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (n < smoothstep(${(reach * 0.84).toFixed(1)}, ${reach.toFixed(1)}, d)) discard; }`); }, "litter"), list = [...plots.values()].map((q) => { const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); e.setAttribute("normal", new THREE.Float32BufferAttribute(q.n, 3)); e.setAttribute("color", new THREE.Float32BufferAttribute(q.c, 3)); const o = new THREE.Mesh(e, mat); o.receiveShadow = true; o.name = "real-litter"; group.add(o); return { o, x: q.x, z: q.z }; });
  plots.clear(); /* (`update` keeps everything beside it alive: these lists of numbers would stay in the page for good, 30 MB) */ yield; group.add(sand(tier));
  return { group, update(x, z) { for (const q of list) q.o.visible = Math.hypot(Math.max(0, Math.abs(x - q.x) - CELL / 2), Math.max(0, Math.abs(z - q.z) - CELL / 2)) < reach; } };
}
