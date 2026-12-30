// The painted boards of the whole town on one sheet: shop names, menus, street names. Drawn when the place loads.
import { inspection } from "../maple/s3-inspection";
import { fuelSign } from "../maple/s3-fuel";
import { bandName } from "../maple/s6-band";
import { cover } from "../maple/s6-news";
import { handbill } from "../maple/s6-notices";
import { coastalPrint } from "../maple/s7-prints";
import { librarySigns } from "../maple/library-sign";
import { townSigns } from "../maple/s6-words";
import { colors, flagCloth, paintFlag } from "../maple/s6-colors";
import * as THREE from "three";
import { sheetOnce } from "@/game/real/thrift";
import { rng } from "@/game/real/kit";
import { SEE, looseMaterial, type Tier } from "@/game/real/materials";
import { atOnce } from "@/game/real/turns";
import { SIGNS, foldAt, type Sign } from "@/game/real/town/parts";

const F = { sans: "'Nunito', 'Helvetica Neue', Arial, sans-serif", serif: "Georgia, 'Times New Roman', serif", script: "'Colibri Script', 'Brush Script MT', 'Snell Roundhand', 'Segoe Script', Georgia, cursive" };
/** An exhibition's banner: a picture of our own in flat colours, its title below. */
function banner(x: CanvasRenderingContext2D, s: Sign, w: number, h: number) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, s.bg); g.addColorStop(1, s.edge); x.fillStyle = g; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h * 0.36); x.scale(w / 2, w / 2); x.lineJoin = x.lineCap = "round"; const L = (c: string, l: number, p: number[]) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  if (s.art === "mask") { // a face laid in small green stones, with ear discs and a stepped crown
    const tile = ["#2f9a86", "#3fb39a", "#257c70", "#58c7a8", "#1f6b66"], inside = (a: number, b: number) => (a / 0.52) ** 2 + ((b - 0.05) / 0.72) ** 2 < 1; x.fillStyle = "#e9b23a"; for (let i = 0; i < 4; i++) x.fillRect(-0.62 + i * 0.13, -0.78 - i * 0.12, 1.24 - i * 0.26, 0.13); x.fillStyle = "#c8452f"; for (let i = 0; i < 5; i++) x.fillRect(-0.5 + i * 0.22, -0.74, 0.1, 0.06); x.fillStyle = "#0f3f3f"; x.beginPath(); x.ellipse(0, 0.05, 0.56, 0.76, 0, 0, 7); x.fill();
    for (let j = 0; j < 17; j++) for (let i = 0; i < 13; i++) { const a = -0.54 + i * 0.09 + (j % 2) * 0.045, b = -0.66 + j * 0.088; if (!inside(a, b)) continue; x.fillStyle = tile[(i * 7 + j * 11 + ((i * j) % 3)) % 5]; x.fillRect(a - 0.04, b - 0.039, 0.08, 0.078); }
    for (const q of [-1, 1]) { x.fillStyle = "#f6ead2"; x.beginPath(); x.ellipse(q * 0.21, -0.1, 0.145, 0.075, q * 0.08, 0, 7); x.fill(); x.fillStyle = "#2a1410"; x.beginPath(); x.arc(q * 0.2, -0.1, 0.06, 0, 7); x.fill(); x.fillStyle = "#e9b23a"; x.beginPath(); x.arc(q * 0.68, 0.12, 0.13, 0, 7); x.fill(); x.fillStyle = "#c8452f"; x.beginPath(); x.arc(q * 0.68, 0.12, 0.06, 0, 7); x.fill(); L("#0f3f3f", 0.035, [q * 0.07, -0.22, q * 0.22, -0.27, q * 0.38, -0.2]); } L("#0f3f3f", 0.03, [0.05, -0.2, 0.1, 0.18, 0, 0.23, -0.1, 0.18, -0.05, -0.2]); x.fillStyle = "#a8322a"; x.beginPath(); x.ellipse(0, 0.42, 0.2, 0.085, 0, 0, 7); x.fill(); x.fillStyle = "#f6ead2"; x.fillRect(-0.12, 0.395, 0.24, 0.035);
  } else { // a trader's canoe under the sun, its load of jars
    x.fillStyle = "#ffcf6a"; x.beginPath(); x.arc(0, -0.28, 0.42, 0, 7); x.fill(); x.fillStyle = "#e4694a"; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; x.save(); x.translate(Math.cos(a) * 0.56, -0.28 + Math.sin(a) * 0.56); x.rotate(a); x.fillRect(-0.05, -0.025, 0.12, 0.05); x.restore(); }
    for (let j = 0; j < 4; j++) { x.strokeStyle = ["#2aa6a0", "#1f7f92", "#48c0b0", "#1b5f7c"][j]; x.lineWidth = 0.07; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = -0.92 + (i / 40) * 1.84, b = 0.42 + j * 0.13 + Math.sin(i * 0.8 + j) * 0.03; if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke(); }
    x.fillStyle = "#6b2f1c"; x.beginPath(); x.moveTo(-0.86, 0.1); x.quadraticCurveTo(-0.6, 0.36, 0, 0.37); x.quadraticCurveTo(0.6, 0.36, 0.86, 0.08); x.quadraticCurveTo(0.5, 0.2, 0, 0.21); x.quadraticCurveTo(-0.5, 0.2, -0.86, 0.1); x.fill(); for (const [a, c, q] of [[-0.12, "#c8452f", 0.1], [0.12, "#f0a032", 0.12], [0.36, "#c8452f", 0.085]] as [number, string, number][]) { x.fillStyle = c; x.beginPath(); x.ellipse(a, 0.14, q, q * 1.1, 0, 0, 7); x.fill(); x.fillRect(a - q * 0.45, 0.14 - q * 1.45, q * 0.9, q * 0.5); } x.fillStyle = "#2a1410"; x.beginPath(); x.arc(-0.45, -0.2, 0.08, 0, 7); x.fill(); x.beginPath(); x.moveTo(-0.55, 0.2); x.lineTo(-0.52, -0.1); x.lineTo(-0.38, -0.1); x.lineTo(-0.34, 0.2); x.fill(); L("#2a1410", 0.045, [-0.42, -0.06, -0.62, 0.04, -0.72, -0.2]); L("#8a5a34", 0.035, [-0.76, -0.4, -0.62, 0.5]); }
  x.restore(); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = s.fg; const words = s.text.split("|"); words.forEach((t, i) => { let q = w * 0.2; do { x.font = `700 ${q}px ${F.serif}`; q *= 0.95; } while (x.measureText(t).width > w * 0.84 && q > 5); x.fillText(t, w / 2, h * (0.7 + i * 0.085)); }); if (s.sub) { let q = w * 0.085; do { x.font = `700 ${q}px ${F.sans}`; q *= 0.95; } while (x.measureText(s.sub).width > w * 0.84 && q > 4); x.fillText(s.sub, w / 2, h * 0.93); } x.fillRect(w * 0.3, h * 0.885, w * 0.4, Math.max(1, h * 0.003));
}
// Brush lettering on the old side sign. The downstrokes carry more paint.
function sunnyCup(x:CanvasRenderingContext2D,w:number,h:number) {
  x.save();
  x.scale(w/408,h/124);
  x.lineCap = x.lineJoin = "round";
  x.strokeStyle = "#f4deb2";
  const paint = (d:string, width=2.6) => {
    x.lineWidth=width;
    x.stroke(new Path2D(d));
  };
  const u="M0 55 Q5 48 10 46 C-5 84 9 84 30 46 C15 85 25 84 38 66";
  const n="M0 66 Q23 28 7 63 L1 77 C32 31 35 43 26 61 C16 83 28 81 39 66";
  const letter = (left:number, name:string, heavy:string) => {
    x.save(); x.translate(left,0); paint(name); paint(heavy,5.1); x.restore();
  };
  paint("M62 43 C100 21 55 14 42 36 C30 56 85 55 60 75 C40 92 11 76 31 64 Q41 58 51 64 M60 75 Q71 69 83 55");
  paint("M42 36 C32 54 81 54 63 72",5.5);
  letter(83,u,"M9 49 Q1 67 5 73 M29 48 L22 66");
  for(const left of [121,160]) letter(left,n,"M10 55 L2 75 M29 53 L23 69");
  paint("M199 66 Q202 59 213 47 C199 82 214 86 234 46 C217 97 202 108 194 98 Q188 91 215 82 Q231 76 243 64");
  paint("M212 50 Q204 70 210 74 M234 47 Q224 74 219 82",5.2);
  paint("M285 47 C325 15 278 16 257 48 C235 84 268 93 305 55");
  paint("M279 28 C255 42 244 73 260 77",5.7);
  letter(305,u,"M9 49 Q1 67 5 73 M29 48 L22 66");
  paint("M343 66 L357 45 L332 101 M351 59 C383 22 383 73 356 76 Q344 74 358 70 Q376 77 388 62");
  paint("M356 48 L334 98 M371 49 Q378 59 365 71",5.3);
  paint("M51 94 Q104 81 179 89 Q120 87 101 92",1.9);
  x.restore();
}
function draw(x: CanvasRenderingContext2D, s: Sign, w: number, h: number, r: () => number) {
  if(s.text===colors) return paintFlag(x,s,w,h);
  if(cover(x,s,w,h)) return;
  if(coastalPrint(x,s,w,h)) return;
  if(fuelSign(x,s,w,h)) return;
  if(inspection(x,s,w,h)) return;
  if(s.sub==="kWh") {
    // A black register, the unit and a small serial sticker.
    x.fillStyle=s.bg; x.fillRect(0,0,w,h);
    x.fillStyle=s.fg; x.fillRect(w*.04,h*.073,w*.92,h*.469);
    x.textAlign="center"; x.textBaseline="middle";
    x.fillStyle="#fcf9eb"; x.font="bold "+h*.395+"px monospace";
    x.fillText(s.text,w*.5,h*.318,w*.88);
    x.fillStyle=s.fg; x.font="bold "+h*.252+"px Arial, sans-serif";
    x.fillText(s.sub,w*.25,h*.755,w*.411);
    for(let i=0;i<9;i++) x.fillRect(w*(.528+.047*i),h*.655,w*(i%3?.016:.031),h*.203);
    return;
  }
  if(s.text==="STOP"){
    x.fillStyle=s.bg; x.fillRect(0,0,w,h);
    x.textAlign="center"; x.textBaseline="middle";
    x.fillStyle=s.fg; x.font=`bold ${h*.94}px Arial, sans-serif`; x.fillText("STOP",w*.5,h*.545,w*.975);
    return;
  }
  if (s.art === "clock") {
    x.translate(w / 2, h / 2); x.scale(w / 2, h / 2); x.fillStyle = s.edge; x.fillRect(-1, -1, 2, 2);
    x.fillStyle = s.bg; x.beginPath(); x.arc(0, 0, .925, 0, 2 * Math.PI); x.fill();
    x.fillStyle = s.fg; x.font = "bold 28px sans-serif"; x.textBaseline = "middle"; x.textAlign = "center";
    for (let i = 0; i < 60; i++) {
      const t = i * Math.PI / 30; x.save(); x.rotate(t);
      if (i % 5) x.fillRect(-.009, -.91, .018, .046);
      else x.fillRect(-.021, -.925, .042, .091);
      x.restore();
      if (!(i % 5)) { x.save(); x.scale(.01, .01); x.fillText(String(i / 5 || 12), 69 * Math.sin(t), -69 * Math.cos(t) + 1.5); x.restore(); }
    }
    for (const [m, l, d] of [[15 + 42 / 12, .54, .118], [42, .83, .069]]) {
      x.save(); x.rotate(m * Math.PI / 30); x.fillStyle = s.bg; x.fillRect(-d * .5 - .018, -l, d + .036, l + .145);
      x.fillStyle = s.fg; x.fillRect(-d / 2, -l, d, l + .13); x.restore();
    }
    x.beginPath(); x.arc(0, 0, .085, 0, 2 * Math.PI); x.fillStyle = "#b75622"; x.fill(); return;
  }
  if (s.art === "mask" || s.art === "canoe") return banner(x, s, w, h);
  x.fillStyle = s.bg; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(1, "rgba(0,0,0,.14)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const m = Math.min(w, h) * 0.07; x.strokeStyle = s.fg; x.globalAlpha = 0.55; x.lineWidth = Math.max(1, h * 0.018); x.strokeRect(m, m, w - 2 * m, h - 2 * m); x.globalAlpha = 1;
  if (handbill(x,s,w,h)) return;
  if (s.text==="Sunny Cup" && !s.sub) {
    x.fillStyle="rgba(46,27,19,.27)"; x.fillRect(0,0,w,h);
    x.strokeStyle="#b78e58"; x.lineWidth=Math.max(.65,h*.005);
    x.strokeRect(.57*m,.57*m,w-1.14*m,h-1.14*m);
    sunnyCup(x,w,h);
    const wear=rng(332);
    for(let i=0;i<w*h*.018;i++){
      x.fillStyle=wear()<.5?"rgba(230,197,143,.17)":"rgba(59,29,18,.28)";
      x.fillRect(w*wear(),h*wear(),1+wear()*w*.006,.6+wear()*1.7);
    }
    return;
  }
  let left = 0; if (s.art === "cross") { const q = h * 0.24; x.fillStyle = s.fg === "#ffffff" ? "#ffffff" : "#1a9a6a"; const cx = h * 0.62; x.fillRect(cx - q, h / 2 - q / 2.6, q * 2, q / 1.3); x.fillRect(cx - q / 2.6, h / 2 - q, q / 1.3, q * 2); left = h * 0.8; }
  if(s.text==="Rx") {
    // The pharmacist's mortar cut into a dark oak board.
    x.save(); x.scale(w,h); x.fillStyle=s.fg; x.strokeStyle=s.fg;
    x.lineWidth=.066; x.lineCap="round";
    x.beginPath(); x.moveTo(.54,.44); x.lineTo(.741,.181); x.stroke();
    x.beginPath(); x.ellipse(.5,.404,.269,.288,0,0,Math.PI); x.fill();
    x.fillRect(.209,.366,.582,.042); x.fillRect(.463,.626,.074,.125); x.fillRect(.369,.727,.262,.036);
    x.restore();
    x.fillStyle=s.fg; x.textAlign="center"; x.textBaseline="middle";
    x.font=`bold ${h*.102}px Georgia, serif`; x.fillText("PHARMACY",w*.5,h*.842,w*.83);
    return;
  }
  if (s.art === "flower") for (const cx of [h * 0.55, w - h * 0.55]) { x.save(); x.translate(cx, h / 2); for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.fillStyle = i % 2 ? "#ffb63c" : "#ff7f9c"; x.beginPath(); x.ellipse(0, -h * 0.16, h * 0.075, h * 0.13, 0, 0, 7); x.fill(); } x.fillStyle = "#fff2c0"; x.beginPath(); x.arc(0, 0, h * 0.07, 0, 7); x.fill(); x.restore(); left = h * 0.35; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = s.fg; const cx = w / 2 + (s.art === "cross" ? left / 2 : 0), room = w - 3.12 * m - (s.art === "flower" ? h * 1.7 : left), fam = F[s.font ?? "sans"], wt = s.font === "script" ? "400" : s.font === "serif" ? "700" : "800";
  const line = (t: string, y: number, size: number) => { let q = size; do { x.font = `${s.text==="Sunny Cup"?"italic 500":wt} ${q}px ${s.text==="Sunny Cup"?F.serif:fam}`; q *= 0.96; } while (x.measureText(t).width > room && q > 3); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowOffsetX = x.shadowOffsetY = Math.min(q * 0.04, h * 0.018); x.fillText(t, cx, y); x.shadowColor = "transparent"; };
  if (s.text.includes("|")) {
    const words=s.text.split("|");
    if (h>1.6*w) {
      words.forEach((word,i)=>line(word,h*(.42+.13*i),h*.122));
      x.fillRect(.18*w,.69*h,w*.64,h*.005);
      line("MAPLE HARBOR",h*.761,w*.089);
    } else {
      // A street plaque or a departure board is read from the other side of the road.
      const [title,detail]=words;
      line(title,.316*h,.391*h);
      x.fillRect(.209*w,.494*h,.582*w,Math.max(1,.01*h));
      line(detail.replace(/(\d+)\s*·\s*(\d+)/,"$1:$2"),.719*h,.354*h);
    }
    return;
  }
  if (s.text==="Brightline") line(s.text,h*.497,h*.784);
  else if (s.sub && w < h && s.sub.includes(" ")) {
    // On the little boards beside the doors, break the second line where the halves come out about even.
    line(s.text, h * 0.29, h * 0.28);
    x.fillRect(cx - room * 0.31, h * 0.465, room * 0.62, h * 0.007);
    x.font = `700 100px ${F.sans}`;
    let best = Infinity, at = 0;
    for (let i = 1; i < s.sub.length; i++) if (s.sub[i] === " ") {
      const wide = Math.max(x.measureText(s.sub.slice(0, i)).width, x.measureText(s.sub.slice(i + 1)).width);
      if (wide < best) { best = wide; at = i; }
    }
    const size = Math.min(room * 98 / best, h * 0.115);
    x.font = `700 ${size}px ${F.sans}`;
    x.fillText(s.sub.slice(0, at), cx, h * 0.61); x.fillText(s.sub.slice(at + 1), cx, h * 0.61 + size * 1.38);
  } else if (s.sub) { line(s.text, h * 0.38, h * 0.46); line(s.sub, h * 0.76, h * 0.2); } else line(s.text, h * 0.53, h * (s.font === "serif" ? 0.855 : s.font === "script" ? (s.text === "Maple Harbor" ? 0.59 : 0.701) : 0.62));
  // sun and rain have been at it
  for (let i = 0; i < w * h / 260; i++) { x.fillStyle = r() < 0.5 ? `rgba(255,250,235,${r() * 0.05})` : `rgba(80,60,35,${r() * 0.07})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 2 + r() * h * 0.3); }
}
/** `alone`: only `more`, on a sheet of this size (another place's boards). */
export const makeSigns = (...of: Parameters<typeof paintSigns>): THREE.Mesh => atOnce(paintSigns(...of));
/** The same board by board (turns.ts). */
export function* paintSigns(tier: Tier, more: Sign[] = [], alone = 0): Generator<void, THREE.Mesh> {
  if(!alone) bandName(tier);
  // The English terminal and taxi rank build their own boards at the kerb.
  // The shared stage also passes the three signs from the old airport.
  const extra = more.filter(s=>s.text!=="Aeropuerto de Puerto Colibrí" && !(s.text==="SITIO" && s.sub==="DE TAXIS"));
  const all = alone ? more : townSigns([...SIGNS, ...extra, ...librarySigns()]), S = alone || (tier === "pc" ? 4096 : 2048), c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, r = rng(17), /* (a board with two faces, or the same sheet on two walls, is drawn once) */ same = new Map<string, number>(), first = all.map((s, i) => { const k = [s.text, s.sub, s.bg, s.fg, s.edge, s.font, s.art, s.soft, s.w.toFixed(2), s.h.toFixed(2)].join("|"); if (!same.has(k)) same.set(k, i); return same.get(k)!; }), order = [...same.values()].sort((a, b) => all[b].h - all[a].h), at: [number, number, number, number][] = [];
  for (let k = tier === "pc" ? 300 : 150; ; k *= 0.96) { let X = 4, Y = 4, row = 0, ok = true; for (const i of order) { const s = all[i], q = s.art === "clock" ? 1.25 : (s.w * s.h > 8 ? 0.5 : s.w * s.h > 4 ? 0.64 : s.w > 6 ? 0.72 : s.sub==="kWh" ? 3.35 : s.w < 0.6 && s.sub ? 1.9 : 1) * (s.p[1] > 4.4 ? 0.7 : 1) /* (letters a metre high and whatever hangs far up need fewer points; small sheets with two lines are read from near by) */, w = Math.min(S - 8, Math.max(24, Math.round(s.w * k * q))), h = Math.max(20, Math.round(s.h * k * q)); if (X + w + 4 > S) { X = 4; Y += row + 4; row = 0; } if (Y + h + 4 > S) { ok = false; break; } at[i] = [X, Y, w, h]; X += w + 4; row = Math.max(row, h); } if (ok) break; }
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [i, s] of all.entries()) { const [X, Y, w, h] = at[first[i]]; if (first[i] === i) { yield; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); draw(x, s, w, h, r); x.restore(); } if (s.text === colors) { flagCloth(s, at[first[i]], S, pos, nor, uv, idx); continue; }
    const b = pos.length / 3, C = Math.cos(s.rot), Sn = Math.sin(s.rot); if (s.art === "clock") {
      for (let j = 0; j < 32; j++) {
        const a = .5 * Math.cos(j * Math.PI / 16), d = .5 * Math.sin(j * Math.PI / 16);
        pos.push(s.p[0] + a * s.w * C, s.p[1] + d * s.h, s.p[2] - a * s.w * Sn);
        nor.push(Sn, 0, C); uv.push((X + (a + .5) * w) / S, 1 - (Y + (.5 - d) * h) / S);
        if (j > 1) idx.push(b, b + j - 1, b + j);
      }
      continue;
    }
    if (s.soft) { const n = 14, m = 8; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, d = foldAt(u, v, s.soft), e = (foldAt(u + 0.02, v, s.soft) - foldAt(u - 0.02, v, s.soft)) / (0.04 * s.w), l = Math.hypot(1, e), a = (u - 0.5) * s.w; pos.push(s.p[0] + a * C + d * Sn, s.p[1] + (v - 0.5) * s.h, s.p[2] - a * Sn + d * C); nor.push((Sn - e * C) / l, 0, (C + e * Sn) / l); uv.push((X + u * w) / S, 1 - (Y + (1 - v) * h) / S); if (i < n && j < m) { const q = b + j * (n + 1) + i; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } continue; } for (const [a, d] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { pos.push(s.p[0] + a * s.w * C, s.p[1] + d * s.h, s.p[2] - a * s.w * Sn); nor.push(Sn, 0, C); uv.push((X + (a + 0.5) * w) / S, 1 - (Y + (0.5 - d) * h) / S); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sheetOnce(t); const m = new THREE.Mesh(g, looseMaterial({ tier }, { map: t, roughness: 0.55, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24 }, (sh) => { /* (painted boards under an awning: as light as on the photographs) */ sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\niblIrradiance *= vec3(1.62, 1.54, 1.38);"); /* (what stands across the way between the camera and the learner opens up, as its post does: materials.ts) */ sh.uniforms.uSeeA = SEE.a; sh.uniforms.uSeeB = SEE.b; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec4 uSeeA; uniform vec3 uSeeB;").replace("#include <opaque_fragment>", "if (uSeeA.w > 0.) { vec3 sl = uSeeB - uSeeA.xyz; float st = clamp(dot(vFw - uSeeA.xyz, sl) / max(dot(sl, sl), 1e-8), 0., 1.); if (st < .94 && distance(vFw, uSeeA.xyz + sl * st) < uSeeA.w * (.75 + .25 * fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453)) && abs(dot(normalize(cross(dFdx(vFw), dFdy(vFw))), normalize(sl))) > .3) discard; }\n#include <opaque_fragment>"); }, "sign")); m.name = "real-signs"; m.receiveShadow = true; return m;
}
