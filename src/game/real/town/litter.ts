import { trees } from "../maple/planting";
import { leafFloor } from "../maple/s5-walks";
// Windblown leaves in corners and gutters, and sand from the beach.
// Keep the pieces in small plots and draw only the nearest ones.
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import { inSquares } from "@/game/real/squares";
import { sheetOnce } from "@/game/real/thrift";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { CLIMBERS } from "@/game/real/town/buildings";
import { hex } from "@/game/real/street";
import { groundY, kerbLines, ROAD_Y } from "@/game/real/town/ground";
import { LOTS, PARKED, STEPS } from "@/game/real/town/plan";

const CELL = 24, LEAF = ["#8a6a34","#6e5a2c","#a07a3a","#7f7434","#5e4a2a"];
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
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / (S - 1) * 2 - 1, v = y / (S - 1) * 2 - 1, d = Math.hypot(u, v), n = f(x / 16, y / 16) * 0.55 + f(x / 7 + 3, y / 7) * 0.3 + f(x / 3, y / 3) * 0.15, k = Math.min(1, Math.max(0, (1 - d) * 1.5 + (n - 0.5) * 1.5)), i = (y * S + x) * 4, w = 214 + (n - 0.5) * 60; im.data[i] = w; im.data[i + 1] = w; im.data[i + 2] = w; im.data[i + 3] = 96 * k * k * (3 - 2 * k) * Math.min(1, (1 - d) * 6 > 0 ? (1 - d) * 6 : 0); }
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
  for (const [a, b] of STEPS) { const m = (a + b) / 2; for (let i = 0; i < 4; i++) put(m + (q() - 0.5) * 3.4, -65.15 + i * 0.62 + q() * 0.4, 2.96 - i * 0.49 + q(), .94 - i * .12, (q() - 0.5) * 0.5); } for (let x = -100; x < 108; x += 3.1) if (q() < 0.62) put(x + q() * 2, -65.72 + q() * 0.2, 2.2 + q() * 2.4, .38 + q() * .33, (q() - 0.5) * 0.12); for (let i = 0; i < 26; i++) put(-100 + q() * 205, -64 + q() * 2.6, .88 + q() * 1.33, .29 + q() * .39, (q() - 0.5) * 0.9);
  for (const line of kerbLines()) for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z, l = Math.hypot(dx, dz);
    if (l < 4) continue;
    for (let u = 1 + q() * 2; u < l - 1; u += 2.7 + q() * 4.8) {
      const X = x + (dx * u - dz * 0.165) / l, Z = z + (dz * u + dx * 0.165) / l;
      if (groundY(X, Z) === ROAD_Y) put(X, Z, 1.1 + q() * 0.76, 0.34, -Math.atan2(dz, dx), 1 + Math.floor(q() * 7));
    }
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
  const lay = (x: number, z: number, l: number, w: number, bend: number, c: string, maple=false) => {
    const v=(z+36)/4.15;
    if(Math.hypot((x-106-1.04*v)/6.45,v)<1.17) return;
    const key = Math.floor(x / CELL) + "," + Math.floor(z / CELL); let q = plots.get(key); if (!q) plots.set(key, (q = { p: [], n: [], c: [], x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL })); const y = leafFloor(x,z,groundY(x,z)) + .002 + r() * .002, a = r() * 6.283, tip = (r() - 0.5) * .17, dx = Math.cos(a), dz = Math.sin(a), k = new THREE.Color(...(hex(c).map((v) => v * (0.7 + r() * 0.5)) as [number, number, number])), at = (u: number, v: number): [number, number, number] => [x + dx * u * l - dz * v * w, y + Math.abs(v) * bend * w + (u + 0.5) * Math.abs(tip) * l, z + dz * u * l + dx * v * w], A = at(-0.5, 0), B = at(0.5, 0), W = r() < 0.5 ? 0.16 : -0.1, L = at(-0.05 + W, -0.5), R = at(-0.05 + W, 0.5), L2 = at(0.34 + W * 0.4, -0.3), R2 = at(0.34 + W * 0.4, 0.3);
    // Five pointed lobes with a crease along the midrib.
    const faces:[number,number,number][][]=[];
    if(maple){
      const o=at(-.13,0);
      for(const sign of [-1,1]) {
        const half=[A,at(-.28,.335*sign),at(-.11,.26*sign),at(.16,.54*sign),
          at(.14,.164*sign),B];
        for(let i=1;i<half.length;i++) faces.push([o,half[i-1],half[i]]);
      }
    } else faces.push([A,L2,L],[A,B,L2],[A,R,R2],[A,R2,B]);
    for(const [i,t] of faces.entries()) {
      const s=i<faces.length/2?-1:1;
      for (const v of t) { q.p.push(...v); const nx = -dz * -s * bend, nz = dx * -s * bend, m = 1 / Math.hypot(nx, 1, nz), e = 0.86 + 0.28 * (v === B || v === L2 || v === R2 ? 1 : 0); q.n.push(nx * m, m, nz * m); q.c.push(k.r * e, k.g * e, k.b * e); }
    }
  };
  const pick = (a: string[]) => a[Math.floor(r() * a.length)], few = pc ? 1 : 0.45;
  // The wind sweeps whole leaves from the crown onto the grass, the walk and the gutter.
  for (const [x,z,f,s,mood] of trees) {
    if (f==="pine" || z< -66) continue;
    yield;
    const c = mood==="green" ? LEAF : [f==="maple"?"#942618":"#86491d","#a65a25","#9f8035","#73371f","#995f24"];
    for(let i=0;i<(pc?59:18)*s;i++){
      const l=.066+r()*.044;
      lay(x+g2()*2.2-.5,z+g2()*1.9,l,l*(f==="maple"?.82:.5),.11+.15*r(),pick(c),f==="maple" && i%(pc?2:6)===0);
    }
  }
  for (const [x,,z,rot] of CLIMBERS) {
    yield;
    for(let i=0;i<60*few;i++) {
      const far=.12+Math.abs(g2())*1.3,side=g2()*1.04+.27*far;
      lay(x+Math.sin(rot)*far+Math.cos(rot)*side,z+Math.cos(rot)*far-Math.sin(rot)*side,
        .049+r()*.041,.031+r()*.025,.28,pick(["#922b1e","#784123","#b0682f"]));
    }
  }
  // The wind gathers them along the kerbs and in the corners of the square.
  for (const L of kerbLines()) { yield; let heap = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let t = 0; t < l; t += 0.5) { heap += (r() - heap) * 0.2; const m = Math.max(0, heap - 0.46) * 24 * few, n = Math.floor(m + r()); for (let j = 0; j < n; j++) { const o = 0.066 + Math.abs(g2()) * 0.14, u = t + r() * 0.5, x = a[0] + ux * u - uz * o, z = a[1] + uz * u + ux * o; if (x < -108 || x > 126 || z > 74) continue; if (r() < 0.93) lay(x, z, 0.05 + r() * 0.06, 0.025 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); else lay(x, z, 0.04 + r() * 0.05, 0.03 + r() * 0.04, r() * 0.7, pick(["#e9e4d6", "#d8d2c0", "#c9a36a"])); } } } }
  for (const q of LOTS) { if (q.id === "terminal" || q.id === "pier") continue; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = q.x + sx * (q.w / 2 + 0.12), cz = q.z + sz * (q.d / 2 + 0.12); for (let i = 0; i < 26 * few; i++) { const e = Math.abs(g2()) * 0.7, along = r() < 0.5; lay(cx + (along ? -sx * e : sx * Math.abs(g2()) * 0.12), cz + (along ? sz * Math.abs(g2()) * 0.12 : -sz * e), 0.05 + r() * 0.06, 0.026 + r() * 0.03, 0.3 + r() * 0.6, pick(LEAF)); } } }
  const mat = looseMaterial({ tier }, { vertexColors: true, roughness: 0.85, envMapIntensity: 0.62, side: THREE.DoubleSide }, (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ float d = length(vViewPosition), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (n < smoothstep(${(reach * 0.84).toFixed(1)}, ${reach.toFixed(1)}, d)) discard; }`); }, "litter"), list = [...plots.values()].map((q) => { const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); e.setAttribute("normal", new THREE.Float32BufferAttribute(q.n, 3)); e.setAttribute("color", new THREE.Float32BufferAttribute(q.c, 3)); const o = new THREE.Mesh(e, mat); o.receiveShadow = true; o.name = "real-litter"; group.add(o); return { o, x: q.x, z: q.z }; });
  plots.clear(); /* (`update` keeps everything beside it alive: these lists of numbers would stay in the page for good, 30 MB) */ yield; group.add(sand(tier));
  return { group, update(x, z) { for (const q of list) q.o.visible = Math.hypot(Math.max(0, Math.abs(x - q.x) - CELL / 2), Math.max(0, Math.abs(z - q.z) - CELL / 2)) < reach; } };
}
