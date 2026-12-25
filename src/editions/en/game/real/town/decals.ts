// What is stuck on the shops' glass: painted words, a red "Rebajas", an open sign on its string, bands and dots so that nobody walks into a glass door,
// "Jale" and "Empuje" on the leaves. All on one sheet, one mesh, a few millimetres before the panes (street.ts PANES). The words are invented and
// ordinary Mexican shop Spanish; each stays inside one pane, never over a bar.
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { PANES } from "@/game/real/street";
import { sheetOnce } from "@/game/real/thrift";
import { LOTS } from "@/game/real/town/plan";

type G = CanvasRenderingContext2D;
type Draw = (g: G, w: number, h: number, r: () => number) => void;
const SCRIPT = "'Colibri Script', 'Brush Script MT', cursive", HAND = "'Colibri Hand', 'Segoe Print', cursive", TALL = "'Colibri Tall', 'Arial Narrow', sans-serif", SANS = "Nunito, 'Helvetica Neue', Arial, sans-serif";
const CREAM = "#f6eeda", WHITE = "#f7f6f0", RED = "#c8352b", /* (dark ones where the room behind is light) */ WINE = "#5a1420", PINE = "#0f4a33", PLUM = "#5b1440", FROST = "rgba(226,236,234,.62)";
const line = (g: G, t: string, x: number, y: number, w: number, px: number, font: string, c: string, wt = "") => { let q = px; do { g.font = `${wt} ${q}px ${font}`; q *= 0.96; } while (g.measureText(t).width > w && q > 6); g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y); };
/** a word, a thin line, a second one below */
const words = (t: string, sub: string | null, c = CREAM, font = SCRIPT): Draw => (g, w, h) => { line(g, t, w / 2, h * (sub ? 0.36 : 0.5), w * 0.96, h * (sub ? 0.52 : 0.72), font, c, font === SANS ? "800" : ""); if (sub) { g.strokeStyle = c; g.lineWidth = Math.max(1, h * 0.014); g.beginPath(); g.moveTo(w * 0.2, h * 0.68); g.lineTo(w * 0.8, h * 0.68); g.stroke(); line(g, sub, w / 2, h * 0.84, w * 0.94, h * 0.19, SANS, c, "700"); } };
/** a list of things, one under the other, by hand */
const list = (ts: string[], c = WHITE, font = HAND): Draw => (g, w, h) => ts.forEach((t, i) => line(g, t, w / 2, (h * (i + 0.5)) / ts.length, w * 0.96, (h / ts.length) * 0.86, font, c));
const sticker = (t: string, bg: string, c = WHITE, tilt = 0): Draw => (g, w, h, r) => { g.translate(w / 2, h / 2); g.rotate(tilt); g.scale(0.94, 0.94); g.translate(-w / 2, -h / 2); g.fillStyle = bg; g.beginPath(); g.roundRect(0, h * 0.08, w, h * 0.84, h * 0.1); g.fill(); line(g, t, w / 2, h * 0.52, w * 0.88, h * 0.6, SANS, c, "900"); g.globalAlpha = 0.12; g.fillStyle = "#fff"; for (let i = 0; i < 9; i++) g.fillRect(r() * w, h * 0.1, 1.5, h * 0.8 * r()); g.globalAlpha = 1; };
/** a little sign on a string from a sucker */
const hung = (t: string, bg: string): Draw => (g, w, h) => { g.strokeStyle = "#d8d2c2"; g.lineWidth = Math.max(1, h * 0.012); g.beginPath(); g.moveTo(w * 0.14, h * 0.5); g.lineTo(w / 2, h * 0.07); g.lineTo(w * 0.86, h * 0.5); g.stroke(); g.fillStyle = "rgba(235,240,240,.8)"; g.beginPath(); g.arc(w / 2, h * 0.07, h * 0.055, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(w * 0.03, h * 0.48, w * 0.94, h * 0.5, h * 0.05); g.fill(); g.strokeStyle = CREAM; g.lineWidth = h * 0.014; g.strokeRect(w * 0.08, h * 0.53, w * 0.84, h * 0.4); line(g, t, w / 2, h * 0.74, w * 0.76, h * 0.27, SANS, CREAM, "900"); };
/** a frosted band with leaves cut out of it */
const band = (leaves: boolean): Draw => (g, w, h, r) => { g.fillStyle = FROST; g.fillRect(0, h * 0.1, w, h * 0.8); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; if (leaves) for (let x = h * 0.3; x < w; x += h * 0.62) { g.save(); g.translate(x, h * (0.44 + r() * 0.12)); g.rotate((r() - 0.5) * 1.4 + 0.6); g.beginPath(); g.ellipse(0, 0, h * 0.27, h * 0.09, 0, 0, 7); g.fill(); g.restore(); } else for (const y of [0.24, 0.76]) g.fillRect(0, h * y - h * 0.035, w, h * 0.07); g.globalCompositeOperation = "source-over"; };
const dots: Draw = (g, w, h) => { g.fillStyle = "rgba(235,240,236,.8)"; for (let x = h * 0.5; x < w - h * 0.3; x += h * 1.9) { g.beginPath(); g.arc(x, h / 2, h * 0.36, 0, 7); g.fill(); } };
const cross = (c: string, t: string): Draw => (g, w, h) => { const q = h * 0.24, x = w / 2, y = h * 0.34; g.fillStyle = c; g.fillRect(x - q, y - q * 0.36, q * 2, q * 0.72); g.fillRect(x - q * 0.36, y - q, q * 0.72, q * 2); line(g, t, w / 2, h * 0.82, w * 0.96, h * 0.2, SANS, PINE, "800"); };
const ice: Draw = (g, w, h) => { g.fillStyle = "#1d6fa8"; g.beginPath(); g.roundRect(w * 0.02, h * 0.04, w * 0.96, h * 0.92, h * 0.08); g.fill(); line(g, "HIELO", w * 0.62, h * 0.54, w * 0.62, h * 0.6, SANS, WHITE, "900"); g.strokeStyle = WHITE; g.lineWidth = h * 0.045; g.lineCap = "round"; const x = w * 0.18, y = h * 0.5, q = h * 0.27; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * q, y + s * q); for (const b of [-0.6, 0.6]) { g.moveTo(x + c * q * 0.6, y + s * q * 0.6); g.lineTo(x + c * q * 0.6 + Math.cos(a + b) * q * 0.32, y + s * q * 0.6 + Math.sin(a + b) * q * 0.32); } g.stroke(); } };
/** a printed sheet stuck to the inside of the glass, a little crooked, its colours gone pale in the sun: a picture of our own above, two lines below */
const poster = (what: "sun" | "pills" | "heart" | "syringe" | "baby", a: string, b: string, ground: string, ink: string, tilt = 0): Draw => (g, w, h, r) => {
  g.translate(w / 2, h / 2); g.rotate(tilt); g.scale(0.95, 0.96); g.translate(-w / 2, -h / 2); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#f3eede"); s.addColorStop(0.5, ground); s.addColorStop(1, ground); g.fillStyle = s; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.36); g.scale(w / 2, w / 2);
  const disc = (x: number, y: number, q: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }, bar = (x: number, y: number, W: number, H: number, q: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, q); g.fill(); };
  if (what === "sun") { disc(0.36, -0.3, 0.3, "#f2b33a"); disc(0.36, -0.3, 0.22, "#f7cd62"); bar(-0.22, 0.12, 0.46, 0.92, 0.1, "#fbfaf2"); bar(-0.22, -0.42, 0.24, 0.2, 0.04, "#2a7f9c"); bar(-0.22, 0.2, 0.46, 0.36, 0, "#e98a2e"); line(g, "50+", -0.22, 0.2, 0.4, 0.26, SANS, WHITE, "900"); }
  else if (what === "pills") { bar(0.16, 0.2, 0.72, 0.42, 0.03, "#f8f7f0"); bar(0.16, 0.31, 0.72, 0.13, 0, ink); bar(-0.32, -0.02, 0.42, 0.74, 0.09, "#c98a2e"); bar(-0.32, -0.42, 0.46, 0.18, 0.04, "#f6f3e8"); bar(-0.32, 0.06, 0.42, 0.34, 0, "#f6f3e8"); for (const [x, y] of [[0.5, -0.24], [0.24, -0.34], [0.36, -0.06]]) disc(x, y, 0.085, "#f6f3e8"); }
  else if (what === "heart") { g.fillStyle = "#c8352b"; g.beginPath(); g.moveTo(0, 0.5); g.bezierCurveTo(-0.85, -0.05, -0.42, -0.68, 0, -0.26); g.bezierCurveTo(0.42, -0.68, 0.85, -0.05, 0, 0.5); g.fill(); g.strokeStyle = WHITE; g.lineWidth = 0.055; g.lineJoin = "round"; g.beginPath(); for (const [i, [x, y]] of [[-0.62, 0], [-0.2, 0], [-0.1, -0.2], [0.03, 0.22], [0.14, -0.04], [0.62, -0.04]].entries()) if (i) g.lineTo(x, y); else g.moveTo(x, y); g.stroke(); }
  else if (what === "syringe") { g.save(); g.rotate(-0.7); bar(0, 0, 0.86, 0.24, 0.03, "#f8fbfa"); bar(0.16, 0, 0.5, 0.17, 0.02, "#7cc4b4"); bar(-0.5, 0, 0.2, 0.07, 0, "#8a979a"); bar(-0.62, 0, 0.05, 0.3, 0.01, "#8a979a"); bar(0.62, 0, 0.42, 0.022, 0, "#8a979a"); g.restore(); disc(-0.42, 0.36, 0.13, "#c8352b"); }
  else { disc(0, -0.02, 0.46, "#f0c9a4"); disc(-0.16, -0.06, 0.05, "#3a2418"); disc(0.16, -0.06, 0.05, "#3a2418"); g.strokeStyle = "#3a2418"; g.lineWidth = 0.04; g.beginPath(); g.arc(0, 0.08, 0.16, 0.3, 2.84); g.stroke(); g.beginPath(); g.arc(0.03, -0.5, 0.12, 2, 6.2); g.stroke(); disc(-0.3, 0.12, 0.08, "#e9a58e"); disc(0.3, 0.12, 0.08, "#e9a58e"); }
  g.restore(); line(g, a, w / 2, h * 0.76, w * 0.88, h * 0.15, SANS, ink, "900"); line(g, b, w / 2, h * 0.89, w * 0.86, h * 0.075, SANS, ink, "700"); g.fillStyle = "rgba(240,236,222,.16)"; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); } };
/** `pane`: which one of the house's shop windows, from the left as one stands before it; `cell`: which part of it between two bars; `x`: from that part's middle; `y`: its lower edge over the pane's foot */
interface Decal { lot: string; pane: number; cell: number; x?: number; y: number; w: number; h: number; draw: Draw }
const leafs = (lot: string, pane: number, a = 0, b = 1): Decal[] => [{ lot, pane, cell: a, x: 0.24, y: 1.02, w: 0.2, h: 0.085, draw: sticker("Jale", "#20303a") }, { lot, pane, cell: b, x: -0.24, y: 1.02, w: 0.2, h: 0.085, draw: sticker("Jale", "#20303a") }];
const strip = (lot: string, pane: number, n: number, w: number, y: number, h: number, draw: Draw): Decal[] => Array.from({ length: n }, (_, cell) => ({ lot, pane, cell, y, w, h, draw }));
// Gold leaf on the front glass, with a second, darker outline to catch the light.
const trattoria: Draw=(g,w,h)=>{
  g.save();
  g.shadowColor="#352414"; g.shadowOffsetY=h*.009; g.shadowBlur=h*.019;
  const c="#f1bf6d";
  line(g,"Lucia’s",w*.485,h*.272,w*.81,h*.507,"Georgia, serif",c,"italic");
  line(g,"Trattoria",w*.51,h*.663,w*.95,h*.467,"Georgia, serif",c,"italic");
  g.strokeStyle=c; g.lineWidth=h*.011;
  g.beginPath(); g.moveTo(w*.198,h*.911); g.bezierCurveTo(w*.414,h*.867,w*.491,h*.984,w*.798,h*.911); g.stroke();
  g.restore();
};
const DECALS: Decal[] = [
  ...[0,3].map(pane=>({ lot: "trattoria", pane, cell: 3, y: .833, w: 1.406, h: .855, draw: trattoria })),
  { lot: "cafe", pane: 1, cell: 0, y: .54, w: .22, h: .094, draw: sticker("OPEN", "#283f37", CREAM) },
  ...strip("office", 0, 4, 1.18, 0.86, 0.3, band(false)), ...strip("office", 2, 4, 1.18, 0.86, 0.3, band(false)), ...strip("office", 1, 4, 1.14, 1.3, 0.05, dots), ...leafs("office", 1, 1, 2),
  { lot: "rental", pane: 0, cell: 1, y: 1.35, w: 1.05, h: 0.55, draw: words("Autos por día", "o por semana", CREAM) }, { lot: "rental", pane: 0, cell: 3, y: 0.2, w: 0.95, h: 0.2, draw: sticker("Kilómetros libres", "#1f4e5f") }, ...strip("rental", 1, 2, 0.8, 1.3, 0.05, dots), ...leafs("rental", 1),
  { lot: "gas", pane: 0, cell: 1, y: 1.3, w: 0.95, h: 0.4, draw: ice }, ...strip("gas", 1, 2, 0.84, 1.3, 0.05, dots), ...leafs("gas", 1),
  ...strip("clinic", 0, 2, 1.04, 0.45, 0.36, band(true)), ...strip("clinic", 2, 2, 1.04, 0.45, 0.36, band(true)), { lot: "clinic", pane: 0, cell: 1, x: 0.22, y: 0.92, w: 0.46, h: 0.62, draw: poster("syringe", "Vacúnese", "sin cita, sin costo", "#cfe3dc", "#1b4f46", 0.015) }, { lot: "clinic", pane: 2, cell: 0, x: -0.2, y: 0.9, w: 0.46, h: 0.62, draw: poster("heart", "Su corazón", "chequeo gratis en enero", "#e9dccb", "#5a1420", -0.02) }, ...strip("clinic", 1, 2, 0.84, 1.3, 0.05, dots), ...leafs("clinic", 1),
  { lot: "gym", pane: 0, cell: 1, y: 1.3, w: 1.05, h: 0.62, draw: list(["PESAS", "BOX", "ZUMBA"], PLUM, TALL) }, { lot: "gym", pane: 0, cell: 3, y: 1.4, w: 1.05, h: 0.4, draw: sticker("Inscríbete hoy", "#7a1f4b", WHITE, -0.05) }, ...strip("gym", 1, 2, 0.8, 1.3, 0.05, dots), ...leafs("gym", 1),
  ...strip("station", 4, 4, 1.12, 1.32, 0.05, dots), ...leafs("station", 4, 1, 2), { lot: "station", pane: 3, cell: 1, y: 0.86, w: 0.9, h: 0.24, draw: words("Boletos", null, CREAM, SANS) }, { lot: "station", pane: 5, cell: 0, y: 0.86, w: 0.92, h: 0.24, draw: words("Sala de espera", null, CREAM, SANS) },
  ...strip("terminal", 2, 4, 1.02, 0.92, 0.34, band(true)), ...[0, 1, 3, 4].flatMap((p) => strip("terminal", p, 2, 1.28, 0.62, 0.34, band(true))),
  ...strip("sproutly", 1, 2, 1.32, 1.05, 0.34, band(true)),
];
/** One mesh with all of it. */
export function makeDecals(tier: Tier): THREE.Mesh {
  const pc = tier === "pc", S = pc ? 2048 : 1024, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], sheet = new Map<Draw, [number, number, number, number]>(); g.lineJoin = "round";
  const front = new Map(LOTS.map((b) => { const n = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], tx = n[1], tz = -n[0], q = PANES.filter((p) => p.shop && p.p[1] < 1.4 && Math.abs(Math.sin(p.rot) - n[0]) < 0.1 && Math.abs(Math.cos(p.rot) - n[1]) < 0.1 && Math.abs(p.p[0] - b.x) < b.w / 2 + 0.3 && Math.abs(p.p[2] - b.z) < b.d / 2 + 0.3); return [b.id, [...new Map(q.map((p) => [p.p.map((v) => v.toFixed(1)).join(), p])).values()].sort((u, v) => (u.p[0] - v.p[0]) * tx + (u.p[2] - v.p[2]) * tz)] as const; }));
  const D = DECALS.filter((d) => front.get(d.lot)?.[d.pane]), order = [...new Map(D.map((d) => [d.draw, d])).values()].sort((a, b) => b.h - a.h); let k = pc ? 420 : 210;
  for (; ; k *= 0.95) { let X = 3, Y = 3, row = 0, ok = true; for (const d of order) { const w = Math.round(d.w * k), h = Math.round(d.h * k); if (X + w + 5 > S) { X = 3; Y += row + 5; row = 0; } if (Y + h + 5 > S) { ok = false; break; } sheet.set(d.draw, [X, Y, w, h]); X += w + 5; row = Math.max(row, h); } if (ok) break; }
  const r = rng(29); for (const [draw, [X, Y, w, h]] of sheet) { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); draw(g, w, h, r); g.restore(); }
  for (const d of D) { const p = front.get(d.lot)![d.pane], [X, Y, w, h] = sheet.get(d.draw)!, C = Math.cos(p.rot), Sn = Math.sin(p.rot), x = -p.w / 2 + ((d.cell + 0.5) * p.w) / p.mx + (d.x ?? 0), b = pos.length / 3; for (const [a, e] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const q = x + a * d.w, face = d.lot==="trattoria" ? .446 : .004; pos.push(p.p[0] + q * C + face * Sn, p.p[1] + d.y + e * d.h, p.p[2] - q * Sn + face * C); nor.push(Sn, 0, C); uv.push((X + (a + 0.5) * w) / S, 1 - (Y + (1 - e) * h) / S); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = pc ? 8 : 4; sheetOnce(t); const m = new THREE.Mesh(o, looseMaterial({ tier }, { map: t, transparent: true, depthWrite: false, color: "#d9d6cf", roughness: 0.6, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 })); m.name = "real-decals"; m.receiveShadow = true; m.renderOrder = 2; return m;
}
