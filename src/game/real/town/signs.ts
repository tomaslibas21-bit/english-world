// The painted boards of the whole town on one sheet: shop names, menus, street names. Drawn when the place loads.
import * as THREE from "three";
import { sheetOnce } from "../thrift";
import { rng } from "../kit";
import { looseMaterial, type Tier } from "../materials";
import { SIGNS, type Sign } from "./parts";

const F = { sans: "'Nunito', 'Helvetica Neue', Arial, sans-serif", serif: "Georgia, 'Times New Roman', serif", script: "'Colibri Script', 'Brush Script MT', 'Snell Roundhand', 'Segoe Script', Georgia, cursive" };
function draw(x: CanvasRenderingContext2D, s: Sign, w: number, h: number, r: () => number) {
  x.fillStyle = s.bg; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(1, "rgba(0,0,0,.14)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const m = Math.min(w, h) * 0.07; x.strokeStyle = s.fg; x.globalAlpha = 0.55; x.lineWidth = Math.max(1, h * 0.018); x.strokeRect(m, m, w - 2 * m, h - 2 * m); x.globalAlpha = 1;
  let left = 0; if (s.art === "cross") { const q = h * 0.24; x.fillStyle = s.fg === "#ffffff" ? "#ffffff" : "#1a9a6a"; const cx = h * 0.62; x.fillRect(cx - q, h / 2 - q / 2.6, q * 2, q / 1.3); x.fillRect(cx - q / 2.6, h / 2 - q, q / 1.3, q * 2); left = h * 0.8; }
  if (s.art === "flower") for (const cx of [h * 0.55, w - h * 0.55]) { x.save(); x.translate(cx, h / 2); for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.fillStyle = i % 2 ? "#ffb63c" : "#ff7f9c"; x.beginPath(); x.ellipse(0, -h * 0.16, h * 0.075, h * 0.13, 0, 0, 7); x.fill(); } x.fillStyle = "#fff2c0"; x.beginPath(); x.arc(0, 0, h * 0.07, 0, 7); x.fill(); x.restore(); left = h * 0.35; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = s.fg; const cx = w / 2 + (s.art === "cross" ? left / 2 : 0), room = w - 2.6 * m - (s.art === "flower" ? h * 1.7 : left), fam = F[s.font ?? "sans"], wt = s.font === "script" ? "400" : s.font === "serif" ? "700" : "800";
  const line = (t: string, y: number, size: number) => { let q = size; do { x.font = `${wt} ${q}px ${fam}`; q *= 0.96; } while (x.measureText(t).width > room && q > 6); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowOffsetX = x.shadowOffsetY = h * 0.018; x.fillText(t, cx, y); x.shadowColor = "transparent"; };
  if (s.sub) { line(s.text, h * 0.38, h * 0.46); line(s.sub, h * 0.76, h * 0.2); } else line(s.text, h * 0.53, h * (s.font === "script" ? 0.66 : 0.56));
  // sun and rain have been at it
  for (let i = 0; i < w * h / 260; i++) { x.fillStyle = r() < 0.5 ? `rgba(255,250,235,${r() * 0.05})` : `rgba(80,60,35,${r() * 0.07})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 2 + r() * h * 0.3); }
}
/** `alone`: only `more`, on a sheet of this size (another place's boards). */
export function makeSigns(tier: Tier, more: Sign[] = [], alone = 0): THREE.Mesh {
  const all = alone ? more : [...SIGNS, ...more], S = alone || (tier === "pc" ? 4096 : 2048), c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, r = rng(17), order = all.map((_, i) => i).sort((a, b) => all[b].h - all[a].h), at: [number, number, number, number][] = [];
  for (let k = tier === "pc" ? 300 : 150; ; k *= 0.94) { let X = 4, Y = 4, row = 0, ok = true; for (const i of order) { const s = all[i], q = s.w > 6 ? 0.72 : 1, w = Math.min(S - 8, Math.max(24, Math.round(s.w * k * q))), h = Math.max(20, Math.round(s.h * k * q)); if (X + w + 4 > S) { X = 4; Y += row + 4; row = 0; } if (Y + h + 4 > S) { ok = false; break; } at[i] = [X, Y, w, h]; X += w + 4; row = Math.max(row, h); } if (ok) break; }
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  all.forEach((s, i) => { const [X, Y, w, h] = at[i]; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); draw(x, s, w, h, r); x.restore(); const b = pos.length / 3, C = Math.cos(s.rot), Sn = Math.sin(s.rot); for (const [a, d] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { pos.push(s.p[0] + a * s.w * C, s.p[1] + d * s.h, s.p[2] - a * s.w * Sn); nor.push(Sn, 0, C); uv.push((X + (a + 0.5) * w) / S, 1 - (Y + (0.5 - d) * h) / S); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sheetOnce(t); const m = new THREE.Mesh(g, looseMaterial({ tier }, { map: t, roughness: 0.55, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24 })); m.name = "real-signs"; m.receiveShadow = true; return m;
}
