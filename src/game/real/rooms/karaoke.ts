// The karaoke corner of Café La Ceiba: a low stage of boards, a painted wall with an arch of bulbs, two loudspeakers on legs, a stand
// with a microphone and the songbook. The stage lies where the game has it (karaoke/stage.ts); who sings, and what the lamps do
// meanwhile, is in games/karaoke.ts.
import type { Kit, RGB, V3 } from "../kit";
import { hex } from "./set";
import type { Draw, RoomSet } from "./set";
import { dish } from "./shapes2";
import { soft } from "./shapes";

const P = Math.PI, BLACK = hex("#17181a"), OAK: RGB = [0.74, 0.5, 0.29], TEAL = hex("#123c40");
/** The stage: its middle, its size, how high it is; the painted wall stands on its far edge. */
export const STAGE = { x: 5.82, z: 2.6, w: 2.42, d: 1.96, up: 0.08, wall: 6.99, high: 2.42 };
/** The bulbs round the arch, in the wall's own frame (x along it, y up from the boards). */
export const BULBS: [number, number][] = (() => { const w = 0.83, foot = 0.34, turn = 1.42, n = 8, o: [number, number][] = []; for (let i = 0; i < 5; i++) o.push([-w, foot + ((turn - foot) * i) / 5]); for (let i = 0; i <= n; i++) { const a = P - (i / n) * P; o.push([Math.cos(a) * w, turn + Math.sin(a) * w]); } for (let i = 4; i >= 0; i--) o.push([w, foot + ((turn - foot) * i) / 5]); return o; })();

/** The wall's picture: dusk over the bay behind an arch, palms, flowers from both corners, the word in its sky. */
const mural: Draw = (g, w, h) => {
  const s = w / 1.9, X = (x: number) => w / 2 + x * s, Yy = (y: number) => h - y * s; let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = "#113438"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "255,240,210" : "0,10,12"},${0.012 + r() * 0.03})`; g.lineWidth = s * (0.002 + r() * 0.006); const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * s * 0.02, y + s * (0.05 + r() * 0.3)); g.stroke(); }
  const arch = (k: number) => { g.beginPath(); g.moveTo(X(-k), Yy(0.10)); g.lineTo(X(-k), Yy(1.42)); g.arc(X(0), Yy(1.42), k * s, P, 0); g.lineTo(X(k), Yy(0.10)); g.closePath(); };
  g.save(); arch(0.74); g.clip(); const sky = g.createLinearGradient(0, Yy(2.2), 0, Yy(0.72)); for (const [t, c] of [[0, "#2b2a52"], [0.26, "#54366a"], [0.46, "#a1475f"], [0.66, "#dc6a3f"], [0.85, "#f09a45"], [1, "#fbc873"]] as [number, string][]) sky.addColorStop(t, c); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  { const a = g.createRadialGradient(X(0.16), Yy(0.86), 0, X(0.16), Yy(0.86), s * 0.62); a.addColorStop(0, "rgba(255,236,190,.95)"); a.addColorStop(0.22, "rgba(255,214,150,.5)"); a.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = "#fff0cf"; g.beginPath(); g.arc(X(0.16), Yy(0.86), s * 0.115, 0, 7); g.fill(); }
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${i % 2 ? "255,190,130" : "120,50,92"},${0.10 + r() * 0.12})`; g.beginPath(); g.ellipse(X(-0.6 + r() * 1.2), Yy(1.02 + i * 0.12), s * (0.2 + r() * 0.26), s * (0.012 + r() * 0.02), 0, 0, 7); g.fill(); }
  /* (long strokes of a broad brush: bands of cloud, one over the other, lit from below) */ for (let i = 0; i < 150; i++) { const y = 0.80 + r() * 1.25, x = -0.9 + r() * 1.7, l = 0.10 + r() * 0.42, w2 = 0.003 + r() * 0.010; g.fillStyle = `rgba(${y < 1.15 ? (r() < 0.6 ? "255,214,130" : "205,70,50") : y < 1.55 ? (r() < 0.5 ? "245,130,80" : "110,40,90") : r() < 0.35 ? "190,90,120" : "40,34,84"},${0.07 + r() * 0.13})`; g.beginPath(); g.ellipse(X(x + l / 2), Yy(y + 0.02 * Math.sin(x * 5)), s * l / 2, s * w2, 0, 0, 7); g.fill(); }
  const sea = g.createLinearGradient(0, Yy(0.74), 0, Yy(0.1)); sea.addColorStop(0, "#e58c55"); sea.addColorStop(0.16, "#7d6a78"); sea.addColorStop(0.42, "#2f6480"); sea.addColorStop(1, "#0f3a4e"); g.fillStyle = sea; g.fillRect(0, Yy(0.74), w, h); for (let i = 0; i < 70; i++) { const d = r(), y = 0.73 - d * d * 0.5; g.fillStyle = `rgba(255,220,170,${(0.55 - d * 0.42) * (1 - Math.min(1, Math.abs(r() - 0.5) * 1.2))})`; const c = 0.16 + (r() - 0.5) * (0.12 + d * 0.6), l = 0.02 + d * 0.09; g.fillRect(X(c - l), Yy(y), s * l * 2, s * (0.003 + d * 0.006)); }
  g.fillStyle = "#1b3540"; g.beginPath(); g.moveTo(X(-0.8), Yy(0.74)); for (let i = 0; i <= 20; i++) g.lineTo(X(-0.8 + i * 0.034), Yy(0.745 + 0.07 * Math.sin((i / 20) * P) * (1 + 0.3 * Math.sin(i * 1.7)))); g.closePath(); g.fill();
  // two palms against the light: slender trunks, thicker at the foot, fronds that rise and fall in a bow, leaflets on both sides that hang towards the tip
  for (const [x, y, foot, k] of [[-0.40, 1.40, -0.56, 1], [-0.14, 1.12, -0.30, 0.8]]) {
    g.fillStyle = "#171f26"; const T = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [u * u * foot + 2 * u * t * (foot + 0.02) + t * t * x, u * u * 0.05 + 2 * u * t * (0.05 + (y - 0.05) * 0.62) + t * t * y, (0.021 - 0.010 * t + 0.010 * u ** 8 + (i % 2) * 0.0012) * k]; }); g.beginPath(); T.forEach(([a, b, l], i) => (i ? g.lineTo(X(a - l), Yy(b)) : g.moveTo(X(a - l), Yy(b)))); [...T].reverse().forEach(([a, b, l]) => g.lineTo(X(a + l), Yy(b))); g.closePath(); g.fill();
    for (let i = 0; i < 13; i++) { const m = i % 2 ? 1 : -1, up = 1 - (i >> 1) / 6, L = (0.40 + r() * 0.07) * k, a = 0.10 + up * 1.25 + (r() - 0.5) * 0.14, dx = Math.cos(a) * m, dy = Math.sin(a), fall = L * (0.62 - 0.12 * up), at = (t: number): [number, number] => [x + dx * L * t, y + dy * L * t * (1 - 0.25 * t) - fall * t * t], n = 38; g.lineCap = "round"; g.strokeStyle = i % 5 === 2 ? "#2a2c36" : "#171f26";
      g.lineWidth = s * 0.0050 * k; g.beginPath(); g.moveTo(X(x), Yy(y)); for (let j = 1; j <= n; j++) { const p = at(j / n); g.lineTo(X(p[0]), Yy(p[1])); } g.stroke();
      for (let j = 2; j <= n; j++) { const t = j / n, p = at(t), o = at(t - 0.02), l0 = Math.hypot(p[0] - o[0], p[1] - o[1]), tx = (p[0] - o[0]) / l0, ty = (p[1] - o[1]) / l0, l = 0.088 * k * Math.sin(Math.min(1, 0.22 + t * 0.95) * P * 0.86) * (0.85 + r() * 0.3); for (const e of [-1, 1]) { const nx = -ty * e, ny = tx * e, sw = 0.75, ex = p[0] + (tx * sw + nx * 0.62) * l, ey = p[1] + (ty * sw + ny * 0.62) * l - l * 0.42; g.lineWidth = s * 0.0034 * k * (1 - 0.35 * t); g.beginPath(); g.moveTo(X(p[0]), Yy(p[1])); g.quadraticCurveTo(X((p[0] + ex) / 2 + tx * l * 0.1), Yy((p[1] + ey) / 2 + l * 0.10), X(ex), Yy(ey)); g.stroke(); } } }
    for (const [a, b] of [[-0.016, -0.02], [0.014, -0.024], [0.0, -0.036]]) { g.fillStyle = "#1d2229"; g.beginPath(); g.arc(X(x + a * k), Yy(y + b * k), s * 0.017 * k, 0, 7); g.fill(); }
  }
  g.restore(); for (const [k, l, c] of [[0.74, 0.012, "#e2b96f"], [0.785, 0.004, "#b98f4f"], [0.875, 0.006, "#e2b96f"]] as [number, number, string][]) { arch(k); g.strokeStyle = c; g.lineWidth = s * l; g.stroke(); }
  // leaves and flowers out of both lower corners, over the arch's feet
  const leaf = (x: number, y: number, a: number, L: number, W: number, c: string, v: string) => { g.save(); g.translate(X(x), Yy(y)); g.rotate(-a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * s * 0.3, -W * s, L * s * 0.75, -W * s * 0.8, L * s, 0); g.bezierCurveTo(L * s * 0.75, W * s * 0.8, L * s * 0.3, W * s, 0, 0); g.fill(); g.strokeStyle = v; g.lineWidth = s * 0.0035; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * s * 0.96, 0); for (let i = 1; i < 8; i++) { const t = i / 8, u = W * s * 0.72 * Math.sin(t * P) ; g.moveTo(L * s * t * 0.86, 0); g.lineTo(L * s * (t * 0.86 + 0.09), -u); g.moveTo(L * s * t * 0.86, 0); g.lineTo(L * s * (t * 0.86 + 0.09), u); } g.stroke(); g.restore(); };
  const bloom = (x: number, y: number, R: number, c: string, d: string) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * P + 0.4 + x; g.save(); g.translate(X(x), Yy(y)); g.rotate(a); const p = g.createRadialGradient(0, 0, 0, 0, -R * s * 0.6, R * s); p.addColorStop(0, d); p.addColorStop(0.45, c); p.addColorStop(1, "#fbe3cf"); g.fillStyle = p; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-R * s * 0.75, -R * s * 0.45, -R * s * 0.45, -R * s * 1.1, 0, -R * s); g.bezierCurveTo(R * s * 0.45, -R * s * 1.1, R * s * 0.75, -R * s * 0.45, 0, 0); g.fill(); g.restore(); } g.strokeStyle = "#f3cf6a"; g.lineWidth = R * s * 0.09; g.beginPath(); g.moveTo(X(x), Yy(y)); g.lineTo(X(x + R * 0.42), Yy(y + R * 0.52)); g.stroke(); g.fillStyle = "#f3cf6a"; g.beginPath(); g.arc(X(x + R * 0.44), Yy(y + R * 0.55), R * s * 0.1, 0, 7); g.fill(); };
  for (const m of [-1, 1]) { for (let i = 0; i < 15; i++) { const a = P / 2 - m * (-0.35 + (i / 14) * 1.65) , L = 0.34 + r() * 0.36, G = ["#1f5a44", "#2d7650", "#174a45", "#4d8a52", "#0f3f3c"][i % 5]; leaf(m * (0.93 - r() * 0.12), 0.02 + r() * 0.16, m > 0 ? a + 0.35 : a - 0.35, L, L * 0.17, G, "rgba(220,235,190,.32)"); } bloom(m * 0.76, 0.36, 0.105, "#e2574a", "#8d1f33"); bloom(m * 0.60, 0.16, 0.085, "#f0a64b", "#b5442a"); if (m > 0) bloom(0.88, 0.60, 0.075, "#e98a9a", "#a32b4b"); else bloom(-0.89, 0.66, 0.07, "#f2d9c0", "#c45a4a"); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${s * 0.245}px 'Colibri Script', Georgia, serif`; g.save(); g.translate(X(0), Yy(1.93)); g.rotate(-0.05); g.shadowColor = "rgba(255,170,70,.9)"; g.shadowBlur = s * 0.13; g.fillStyle = "#fff0c4"; g.fillText("Karaoke", 0, 0); g.fillText("Karaoke", 0, 0); g.fillText("Karaoke", 0, 0); g.shadowBlur = 0; g.fillText("Karaoke", 0, 0); g.restore();
};

/** A loudspeaker on a leg with three feet, looking to +z of its own place. */
function speaker(k: Kit, x: number, z: number, rot: number) {
  k.at(x, STAGE.up, z, rot, () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * P + 0.5; k.tube("steel", [[0, 0.42, 0], [Math.sin(a) * 0.20, 0.0038, Math.cos(a) * 0.20]], 0.009, 6, { tint: BLACK, lm: 2 }); } k.tube("steel", [[0, 0.24, 0], [0, 1.30, 0]], 0.0155, 8, { tint: BLACK, lm: 3 }); k.box("lacquer", 0, 1.28, 0, 0.27, 0.44, 0.24, { tint: BLACK, lm: 9, bevel: 0.014, skip: "" }); k.rect("tule", [-0.118, 1.295, 0.1215], [0.236, 0, 0], [0, 0.41, 0], { tint: [0.02, 0.021, 0.022], lm: 8 }); dish(k, "lacquer", 0, 1.41, 0.1225, [[0.092, 0], [0.088, 0.004], [0.078, 0.001], [0.03, -0.0005], [0.022, 0.004], [0, 0.006]], 24, { tint: [0.03, 0.03, 0.032], lm: 4 }); dish(k, "lacquer", 0, 1.60, 0.1225, [[0.045, 0], [0.042, 0.004], [0.022, 0.001], [0.016, 0.005], [0, 0.007]], 20, { tint: [0.05, 0.05, 0.052], lm: 4 }); k.rect("glow", [0.09, 1.315, 0.1225], [0.008, 0, 0], [0, 0.008, 0], { tint: [0.3, 1.6, 0.7], lm: 0.3, noCast: true }); });
}
/** A stage microphone, its handle's foot at `a`, its head at `b`. */
export function mic(k: Kit, a: V3, b: V3) { const at = (t: number): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as V3, d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); k.tube("lacquer", [at(0), at(0.03), at(0.55), at(0.74)], (t) => 0.0115 + 0.0065 * t, 14, { tint: [0.035, 0.036, 0.04], lm: 2 }); k.tube("steel", [at(0.735), at(0.77)], 0.0215, 16, { tint: [0.62, 0.62, 0.63], lm: 1 }); const c = at(0.885); soft(k, "steel", c[0], c[1] - 0.026, c[2], 0.052, 0.052, 0.052, { tint: [0.30, 0.30, 0.31], lm: 1, e: 1, seg: 16, rows: 10 }); void d; }

export function karaokeCorner(R: RoomSet) {
  const k = R.k, S = STAGE, Y = S.up, x0 = S.x - S.w / 2, x1 = S.x + S.w / 2, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2;
  // ---- the stage: boards on a dark foot, a brass edge, a line of light under it
  k.box("rubber", S.x + 0.02, 0, S.z, S.w - 0.10, 0.045, S.d - 0.08, { tint: [0.03, 0.03, 0.03], lm: 6, skip: "tb" }); k.box("boards", S.x, 0.042, S.z, S.w, Y - 0.042, S.d, { tint: [0.60, 0.37, 0.20], lm: 26, bevel: 0.005, skip: "" }); for (const [cx, cz, w, d] of [[x0 - 0.002, S.z, 0.008, S.d + 0.01], [S.x, z0 - 0.002, S.w, 0.008], [S.x, z1 + 0.002, S.w, 0.008]]) k.box("brass", cx, Y - 0.016, cz, w, 0.018, d, { tint: [0.82, 0.62, 0.32], lm: 5, skip: "" });
  for (const [a, b] of [[[x0 + 0.045, 0.030, z0 + 0.04], [x0 + 0.045, 0.030, z1 - 0.04]], [[x0 + 0.045, 0.030, z0 + 0.035], [x1 - 0.1, 0.030, z0 + 0.035]], [[x0 + 0.045, 0.030, z1 - 0.035], [x1 - 0.1, 0.030, z1 - 0.035]]] as [V3, V3][]) k.tube("glow", [a, b], 0.006, 5, { tint: [4.4, 2.7, 1.3], lm: 0.4, noCast: true }); for (const z of [2.0, 2.6, 3.2]) R.lamp([x0 - 0.07, 0.035, z], 0.7, [1, 0.70, 0.42], 0.03);
  k.rect("petate", [5.02, Y + 0.004, 3.24], [1.30, 0, 0], [0, 0, -1.28], { lm: 18, tint: [0.70, 0.49, 0.27], noCast: true });
  // ---- the painted wall: a frame of oak, the picture, an arch of bulbs before it
  k.at(S.wall, Y, S.z, -P / 2, () => {
    const W = 1.9, H = S.high - Y; k.box("oak", 0, 0, -0.035, W + 0.07, H + 0.035, 0.05, { tint: OAK, lm: 10, bevel: 0.008, skip: "b" }); k.rect("pic", [-W / 2, 0, -0.0085], [W, 0, 0], [0, H, 0], { pic: R.pic(W, H, mural, 460), lm: 22 }); for (const [x, w, h, y] of [[-W / 2 - 0.018, 0.036, H, 0], [W / 2 + 0.018, 0.036, H, 0], [0, W + 0.072, 0.036, H]] as [number, number, number, number][]) k.box("oak", x, y, -0.005, w, h, 0.045, { tint: OAK, lm: 8, bevel: 0.006, skip: "n" });
    for (const [x, y] of BULBS) { dish(k, "brass", x, y, -0.006, [[0.021, 0], [0.021, 0.010], [0.014, 0.016]], 12, { tint: [0.80, 0.60, 0.32], lm: 1 }); soft(k, "glow", x, y - 0.021, 0.030, 0.042, 0.042, 0.046, { tint: [6.2, 4.0, 1.9], lm: 0.3, e: 1, seg: 10, rows: 7, noCast: true }); } for (let i = 1; i < BULBS.length; i += 3) R.lamp([BULBS[i][0], BULBS[i][1], 0.085], 1.5, [1, 0.72, 0.42], 0.04);
    // The braces land on the cafe floor behind the raised boards.
    for (const s of [-1, 1]) k.tube("steel", [[s * 0.8, 0.9, -0.06], [s * 0.8, 0.0045 - Y, -0.42]], 0.014, 7, { tint: BLACK, lm: 2 });
  });
  speaker(k, 6.72, 1.83, -P / 2 - 0.42); speaker(k, 6.72, 3.37, -P / 2 + 0.42);
  // ---- a stand with the second microphone; its cable goes over the boards to the wall
  k.lathe("steel", 6.28, Y, 1.96, [[0.135, 0], [0.135, 0.010], [0.12, 0.018], [0.02, 0.026], [0.014, 0.04]], 28, { tint: BLACK, lm: 5 }); k.tube("steel", [[6.28, Y + 0.03, 1.96], [6.28, Y + 0.86, 1.96]], 0.0125, 8, { tint: BLACK, lm: 2 }); k.tube("chrome", [[6.28, Y + 0.84, 1.96], [6.28, Y + 1.33, 1.96]], 0.008, 8, { tint: [0.7, 0.7, 0.72], lm: 2 }); k.tube("lacquer", [[6.28, Y + 1.32, 1.96], [6.24, Y + 1.35, 1.975]], 0.013, 7, { tint: BLACK, lm: 1 }); mic(k, [6.34, Y + 1.325, 1.938], [6.16, Y + 1.40, 2.004]);
  {
    // Loop round the foot and behind the oak. Stop the bend dipping through the boards.
    const floor = Y + 0.0038, c: V3[] = [
      [6.34, Y + 1.325, 1.938], [6.40, Y + 1.10, 1.91], [6.35, Y + 0.6, 1.89], [6.24, Y + 0.12, 1.80],
      [6.10, floor, 1.79], [6.00, floor, 1.85], [5.87, floor, 1.80], [6.16, floor, 1.69],
      [6.46, floor, 1.80], [6.68, floor, 2.10], [S.wall + 0.015, floor, 2.15],
    ];
    k.tube("rubber", c.flatMap((p, i): V3[] => i ? [0.25, 0.5, 0.75, 1].map((t): V3 => {
      const a = c[Math.max(0, i - 2)], b = c[i - 1], e = c[Math.min(c.length - 1, i + 1)];
      const point = [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (p[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * p[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * p[j] + e[j]) * t ** 3)) as V3;
      point[1] = Math.max(floor, point[1]);
      return point;
    }) : [p]), 0.0038, 5, { tint: [0.03, 0.03, 0.03], lm: 1 });
  }
  // ---- the songbook on its stand, beside the step
  k.at(4.98, Y, 3.30, P / 2 + P + 0.25, () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * P; k.tube("steel", [[0, 0.20, 0], [Math.sin(a) * 0.22, i === 2 ? 0.010 : 0.006, Math.cos(a) * 0.22]], 0.008, 6, { tint: BLACK, lm: 1.5 }); } k.tube("steel", [[0, 0.12, 0], [0, 1.025, 0]], 0.011, 7, { tint: BLACK, lm: 2 }); const c = Math.cos(1.05), s = Math.sin(1.05), at = (u: number, v: number, n = 0): V3 => [u, 0.94 + v * s + n * c, -v * c + n * s + 0.06], sheet = (m: string, u0: number, u1: number, v0: number, v1: number, n: number, o: object) => { const a = at(u0, v0, n), b = at(u1, v0, n), d = at(u0, v1, n); k.rect(m, a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]], { lm: 8, ...o }); };
    sheet("lacquer", -0.23, 0.23, 0, 0.30, 0, { tint: BLACK }); sheet("lacquer", 0.23, -0.23, 0, 0.30, -0.004, { tint: BLACK }); const l = at(0, 0.006, 0.018); k.box("lacquer", l[0], l[1] - 0.012, l[2], 0.44, 0.012, 0.04, { tint: BLACK, lm: 3, skip: "" });
    const page = R.pic(0.36, 0.25, (g, w, h) => {
      const paper = g.createLinearGradient(0, 0, w, 0);
      for (const [t, ink] of [[0, "#eee1c5"], [0.43, "#fff6df"], [0.5, "#b3a68e"], [0.56, "#fff6df"], [1, "#f5e8ca"]] as const) paper.addColorStop(t, ink);
      g.fillStyle = paper; g.fillRect(0, 0, w, h);
      for (const side of [0, 1]) {
        const x = w * (0.04 + side * 0.5), ink = side ? "#146058" : "#97372c";
        g.fillStyle = ink; g.font = `italic 700 ${h * 0.105}px Georgia, serif`;
        g.fillText(side ? "La Ceiba" : "Cancionero", x, 0.15 * h, 0.41 * w);
        g.fillRect(x, 0.19 * h, 0.41 * w, 0.016 * h);
        const genres = side ? ["Salsa", "Merengue", "Bachata", "Son", "Danzón"] : ["Bolero", "Cumbia", "Ranchera", "Balada", "Pop"];
        genres.forEach((genre, i) => {
          const y = (0.33 + i * 0.14) * h;
          g.fillStyle = ink; g.font = `700 ${h * 0.063}px sans-serif`; g.fillText(String(i + 1 + side * 5).padStart(2, "0"), x, y);
          g.fillStyle = "#392e25"; g.font = `700 ${h * 0.078}px Georgia, serif`; g.fillText(genre, x + 0.09 * w, y, 0.32 * w);
          g.fillStyle = "#c9b698"; g.fillRect(x, y + 0.035 * h, 0.41 * w, 0.006 * h);
        });
      }
    }, 700);
    sheet("pic", -0.18, 0.18, 0.016, 0.266, 0.0012, { pic: page, lm: 10 });
  });
  void TEAL; R.solids.push([x0, z0, x1, z1]);
}
