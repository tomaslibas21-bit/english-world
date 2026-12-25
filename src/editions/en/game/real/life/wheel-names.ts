// What is painted on the machines: the bread man's name, the delivery box's, a number plate. All invented; one small sheet for all of them.
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import { SCRIPT, fit } from "@/game/real/rooms/letters";
import { sheetOnce } from "@/game/real/thrift";
import type { Tier } from "@/game/real/materials";
import type { N3 } from "@/game/real/life/wheel-kit";

const W = 1024, H = 512, HEAVY = "Nunito, 'Arial Rounded MT Bold', Arial, sans-serif";
/** where each lies on the sheet: x, y, width, height */
const AT = { side: [0, 0, 1024, 232], front: [0, 240, 660, 180], box: [672, 240, 352, 180], plate: [0, 428, 240, 84], boat: [256, 424, 420, 88] } as const;
export type Name = keyof typeof AT;
export function names(tier: Tier): THREE.CanvasTexture {
  const c = document.createElement("canvas"), k = tier === "pc" ? 1 : 0.5; c.width = W * k; c.height = H * k; const x = c.getContext("2d")!, r = rng(12); x.scale(k, k); x.textAlign = "center"; x.textBaseline = "middle";
  const text = (t: string, X: number, Y: number, w: number, px: number, f: string, col: string, wt = "", dark = "rgba(60,20,10,.75)") => { fit(x, t, -5000, 0, w, px, f, wt); x.fillStyle = dark; x.fillText(t, X + px * 0.035, Y + px * 0.045); x.fillStyle = col; x.fillText(t, X, Y); };
  const flower = (X: number, Y: number, s: number) => { x.save(); x.translate(X, Y); for (let i = 0; i < 14; i++) { x.rotate((Math.PI * 2) / 14); x.fillStyle = i % 2 ? "#f3b62a" : "#e79a1c"; x.beginPath(); x.ellipse(0, -s * 0.66, s * 0.17, s * 0.36, 0, 0, 7); x.fill(); } x.fillStyle = "#5a2f16"; x.beginPath(); x.arc(0, 0, s * 0.36, 0, 7); x.fill(); x.fillStyle = "#7d4a22"; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(i / 16) * s * 0.3; x.fillRect(Math.cos(a) * q, Math.sin(a) * q, s * 0.04, s * 0.04); } x.restore(); };
  text("Sunflower", 512, 92, 640, 150, SCRIPT, "#f8edcf"); text("BREAD · MUFFINS · DONUTS", 512, 196, 700, 42, HEAVY, "#f3b62a", "800", "rgba(40,20,10,.6)"); flower(112, 108, 92); flower(912, 108, 92);
  text("Fresh Bread", 330, 330, 440, 104, SCRIPT, "#f8edcf"); flower(62, 330, 56); flower(598, 330, 56);
  text("Lobster Rolls", 848, 292, 320, 80, HEAVY, "#7a2418", "900", "rgba(0,0,0,0)"); text("West Pier", 848, 372, 330, 92, SCRIPT, "#7a2418", "", "rgba(0,0,0,0)");
  text("Morning Lark", 466, 466, 390, 84, SCRIPT, "#f4eedd", "", "rgba(10,30,50,.6)");
  { const [a, b, w, h] = AT.plate; x.fillStyle = "#e9e8e0"; x.beginPath(); x.roundRect(a + 2, b + 2, w - 4, h - 4, 9); x.fill(); x.strokeStyle = "#1d5a45"; x.lineWidth = 4; x.stroke(); x.fillStyle = "#1d5a45"; x.font = `800 15px ${HEAVY}`; x.fillText("MAINE", a + w / 2, b + 15); x.fillStyle = "#1b1d20"; x.font = `900 48px ${HEAVY}`; x.fillText("K4M 7T", a + w / 2, b + 51); }
  // rubbed off a little where hands and rain have been
  x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; const s = 0.8 + r() * 2.4; x.fillRect(r() * W, r() * 420, s * (1 + r() * 2), s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return sheetOnce(t);
}
/** One of them on a flat place: its middle, which way it reads, how wide. */
export function decals(list: { n: Name; at: N3; right: N3; up: N3; w: number }[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], X: number[] = []; for (const d of list) { const [x, y, w, h] = AT[d.n], hh = (d.w * h) / w, r = new THREE.Vector3(...d.right).normalize(), u = new THREE.Vector3(...d.up).normalize(), n = r.clone().cross(u), b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(d.at[0] + (r.x * a * d.w + u.x * c * hh) / 2, d.at[1] + (r.y * a * d.w + u.y * c * hh) / 2, d.at[2] + (r.z * a * d.w + u.z * c * hh) / 2); N.push(n.x, n.y, n.z); U.push((x + (a > 0 ? w : 0)) / W, 1 - (y + (c > 0 ? 0 : h)) / H); } X.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3)); g.setAttribute("aR", new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 0 : 0.45)), 2)); g.setAttribute("aT", new THREE.Float32BufferAttribute(new Array(n).fill(0), 1)); g.setIndex(X); return g;
}
