// The two shelves of La Ceiba. Every tray has its own sheet of paper, crumbs and grease from the last batch.
import { cover } from "./mostrador";
import { curves, roundRing } from "./curves";
import { rng, type Kit, type V3 } from "../kit";
import { hex, type RoomSet } from "./set";
import { soft } from "./shapes";
import { conchita, galleta, mantecada, slice } from "./food";

const TAU = Math.PI * 2, CREAM = hex("#ffe7be"), CHOC = hex("#542217");
type Place = [number, number, number, number, number]; // x, z, turn, size and kind

function tray(R: RoomSet, x: number, y: number, z: number, w: number, d: number, places: Place[], food: (k: Kit, i: number) => void) {
  const k = R.k, seed = Math.round(x * 226 + y * 137);
  k.at(x, y, z, 0, () => {
    const steel = { tint: hex("#96826a"), lm: 5 };
    // A single rolled edge all round the tray.
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    k.grid("brushed", [[0.008, 0], [0.003, 0.001], [0, 0.012], [0.001, 0.014], [0.004, 0.014], [0.006, 0.005]].map(([inset, h]) => {
      const row = corners.flatMap(([u, v], j) => Array.from({ length: 5 }, (_, i): V3 => {
        const f = (1 - j - i / 4) * Math.PI / 2, r = 0.013 - inset;
        return [u * (w / 2 - 0.013) + r * Math.cos(f), h, v * (d / 2 - 0.013) + r * Math.sin(f)];
      }));
      return [...row, row[0]];
    }), steel);
    k.box("brushed", 0, 0, 0, w - 0.014, 0.005, d - 0.014, { ...steel, skip: "t" });
    const a = w - 0.014, b = d - 0.014;
    k.rect("pic", [-a / 2, 0.005, b / 2], [a, 0, 0], [0, 0, -b], { lm: 12, pic: R.pic(a, b, (g, W, H) => {
      const r = rng(seed);
      g.fillStyle = "#ebdfc9"; g.fillRect(-2, -2, W + 4, H + 4);
      for (const [u, v, t, s, i] of places) {
        if (v < -0.07 && i % 2 === 0) continue;
        g.save(); g.translate((0.5 + u / a) * W, (0.5 + v / b) * H); g.rotate(-t);
        g.scale(W * 0.075 * s / a, H * 0.068 * s / b);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        q.addColorStop(0, "#59300f"); q.addColorStop(0.52, "#754223be"); q.addColorStop(0.8, "#95582042"); q.addColorStop(1, "#9d704100");
        g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
      }
      for (let i = 0; i < 140; i++) {
        g.fillStyle = i % 4 ? "#a665257e" : "#6b320cc0";
        g.fillRect(r() * W, r() * H, 0.5 + r() * 2, 0.6 + r());
      }
    }, 660), lift: [1.32, 1.28, 1.18] });
    for (const [u, v, t, s, i] of places) k.at(u, 0.005, v, t, () => k.with({ pc: v < -0.07 && i % 2 === 0 }, () => food(k, i)), s);
  });
}

/** A crescent with seven turns of puff pastry. Each fold toasts at the crown and is pale at the cut. */
function horn(k: Kit, i: number) {
  const rows: V3[][] = [], shade: number[] = [];
  for (let j = 0; j <= 28; j++) {
    const t = j / 28, a = 0.22 + 2.7 * t, f = j % 4;
    const r = j === 0 || j === 28 ? 0 : (0.0045 + 0.029 * Math.sin(Math.PI * t) ** 0.78) * [0.83, 1.04, 0.97, 0.89][f];
    shade.push((0.87 + i * 0.04) * [0.52, 1.21, 1.09, 0.86][f]);
    rows.push(Array.from({ length: 13 }, (_, b): V3 => {
      const u = TAU * b / 12, q = Math.sin(u), c = Math.cos(u);
      return [Math.cos(a) * (0.074 + r * c), Math.max(0, r * (0.7 + 0.92 * q)), (0.059 + r * c) * Math.sin(a) - 0.046];
    }));
  }
  k.grid("pan", rows[0].map((_, i) => rows.map(row => row[i])), { tint: hex("#ce7a29"), lm: 12, flip: true, shade });
}

/** Glaze runs farther down in a few places. */
function ring(k: Kit, i: number) {
  const r = rng(65 + i), icing = [hex("#783628"), hex("#f59993"), CREAM][i % 3];
  const point = (a: number, t: number, dr: number): V3 => {
    const f = 0.019 + 0.0008 * Math.cos(a * 5 + i) + dr, b = 0.036 + Math.cos(t) * f;
    return [b * Math.cos(a), Math.max(0, 0.0158 + Math.sin(t) * f), b * Math.sin(a)];
  };
  for (const iced of [false, true]) {
    const n = 6;
    k.grid(iced ? "gloss" : "pan", Array.from({ length: n + 1 }, (_, j) => Array.from({ length: 25 }, (_, u) => {
      const a = -TAU * u / 24, start = 0.32 - 0.47 * Math.max(0, Math.sin(a * 7 + i)) ** 3;
      return point(a, iced ? start + (2.96 - start) * j / n : 2.96 + (TAU + start - 2.96) * j / n, iced && j && j < n ? 0.0016 : 0);
    })), { tint: iced ? icing : hex("#cc7938"), lm: 9 });
  }
  for (let j = 0; j < 12; j++) {
    const a = r() * TAU, t = 0.73 + r() * 1.52;
    k.tube("gloss", [point(a, t, 0.002), point(a + 0.08, t + (j % 2 ? 0.17 : -0.15), 0.002)], 0.0014, 4, { tint: [CREAM, CHOC, hex("#ee755c")][j % 3], lm: 1, noCast: true, pc: true });
  }
}

/** Blistered crust, a pale split and the odd toasted sesame seed. */
function crust(R: RoomSet) {
  return R.pic(0.38, 0.14, (g, w, h) => {
    const r = rng(527), band = g.createLinearGradient(0, 0, 0, h);
    for (const [i, c] of ["#e6a14e", "#c05f17", "#b55216", "#de7c2d", "#eda653", "#e9ab5f", "#b06532"].entries()) band.addColorStop(i / 6, c);
    g.fillStyle = band; g.fillRect(-2, -2, w + 4, h + 4);
    for (let j = 0; j < 3800; j++) {
      const x = r() * w, y = r() * h;
      g.fillStyle = j % 3 ? "#62280050" : "#ffda8b88"; g.fillRect(x, y, 0.5 + r() * 1.8, 0.5 + r() * 1.3);
      if (j % 26 === 0 && y > h * 0.1 && y < h * 0.43) {
        g.fillStyle = "#ffdd91"; g.beginPath(); g.ellipse(x, y, 1.9, 0.88, r() * Math.PI, 0, TAU); g.fill();
      }
    }
  }, 850, "bolillo");
}

function sandwich(R: RoomSet, i: number) {
  const k = R.k;
  soft(k, "pan", 0, 0, 0, 0.152, 0.024, 0.092, { tint: hex("#d69245"), e: 0.81, ev: 0.38, seg: 20, rows: 6, lm: 9 });
  // A leaf folded under the ham with the outer edge free to curl.
  const greens = [0.57, 0.95, 1.055].map((r, j) => Array.from({ length: 41 }, (_, n): V3 => {
    const a = -n * TAU / 40, t = Math.sin(12 * a + i), q = Math.sin(7 * a + i * 4);
    const s = r + (0.087 * q + 0.035 * t) * j / 2;
    return [s * 0.077 * Math.cos(a), [0.024, 0.026 + 0.004 * q, 0.024 + 0.008 * t + 0.005 * q][j], s * 0.049 * Math.sin(a)];
  }));
  k.grid("leafy", greens, { tint: hex("#77a127"), lm: 5, shade: greens[0].map((_, j) => 0.95 + 0.31 * Math.sin(j * 3 * TAU / 8)) });
  for (const [j, tint] of [hex("#dc7f68"), hex("#ac2008")].entries()) {
    k.grid("gloss", [0.9, 1, 1, 0.78, 0].map((s, b) => Array.from({ length: 21 }, (_, n): V3 => {
      const a = -n * TAU / 20, r = s * (1.036 + Math.sin(a * 6 + i) * 0.06);
      return [Math.cos(a) * r * 0.074, 0.026 + j * 0.008 + [0, 0, 0.007, 0.008, 0.008][b] + 0.003 * Math.sin(4 * a + i) * s, Math.sin(a) * r * 0.047];
    })), { lm: 5, tint });
  }
  soft(k, "pic", 0, 0.038, 0, 0.157, 0.047, 0.101, { pic: crust(R), e: 0.9, seg: 20, rows: 8, ev: 0.74, lm: 11,
    at: ([x, y, z], u) => [x + 0.004 * Math.sin(i * 4), y + x * 0.036 * Math.cos(i * 3) + 0.0014 * Math.sin(u * TAU * 5 + i) - (y > 0.07 ? 0.004 * Math.exp(-((z * 148) ** 2)) : 0), z] });
  soft(k, "azucar", 0, 0.077, 0, 0.082, 0.006, 0.009, { e: 1, tint: CREAM, lm: 6, rows: 4, seg: 14 });
}

export function bakery(R: RoomSet, x: number, y: number, z: number) {
  const first = R.k.pieces.length;
  const low = y + 0.03, high = y + 0.215;
  const line = (n: number, pitch: number, v: number, seed: number, start = 0): Place[] => {
    const r = rng(seed);
    return Array.from({ length: n }, (_, j) => [(j - (n - 1) / 2) * pitch + (r() - 0.5) * 0.009, v + (r() - 0.5) * 0.017, (r() - 0.5) * 0.44, 0.92 + 0.1 * r(), start + j]);
  };
  tray(R, x - 0.657, low, z + 0.02, 0.436, 0.494, [...line(3, 0.134, -0.146, 8), ...line(2, 0.15, 0.005, 7, 2), ...line(3, 0.137, 0.149, 3, 1)],
    (k, i) => conchita(k, 0, 0, 0, [CREAM, hex("#f7958d"), CHOC][i % 3], 1, i * 2));
  tray(R, x - 0.237, low, z + 0.016, 0.384, 0.484, [...line(2, 0.18, -0.135, 4), ...line(2, 0.174, -0.006, 6, 2), [0.051, 0.129, -0.44, 1.08, 3]], horn);
  tray(R, x + 0.179, low, z + 0.025, 0.405, 0.478, [...line(3, 0.123, -0.13, 23), ...line(2, 0.151, 0, 14, 2), ...line(3, 0.125, 0.14, 6, 1)], ring);
  tray(R, x + 0.507, low, z + 0.02, 0.216, 0.463, [...line(2, 0.095, -0.141, 2), ...line(2, 0.099, -0.013, 8, 2), [0.03, 0.134, 0.32, 1.12, 3]],
    (k, i) => mantecada(k, 0, 0, 0, 1, { top: i === 2 ? CHOC : hex("#dc8632"), paper: i % 2 ? CREAM : hex("#883a23") }));
  tray(R, x + 0.754, low, z + 0.02, 0.235, 0.48, [...line(2, 0.106, -0.142, 1), ...line(2, 0.107, -0.02, 2, 3), ...line(2, 0.105, 0.118, 22, 6)],
    (k, i) => {
      galleta(k, 0, 0, 0, 1, { seed: i, tint: i % 2 ? hex("#bb6e38") : hex("#e1a355") });
      const crumbs = rng(492 + i);
      for (let j = 0; j < 8; j++) {
        const a = i + j * 2.4 + crumbs() * 0.51, r = (0.027 + crumbs() * 0.006) * Math.sqrt(j / 7);
        k.lathe("gloss", r * Math.cos(a), 0.01, r * Math.sin(a), [[0.004 + crumbs() * 0.0015, 0], [0.0038, 0.005], [0, 0.0065]], 6, { tint: CHOC, lm: 2, noCast: true });
      }
    });
  tray(R, x - 0.609, high, z - 0.049, 0.544, 0.374, [[-0.194, 0.077, 2.55, 1.22, 1], [-0.015, 0.09, 2.73, 1.21, 2], [0.154, 0.102, 3.44, 1.2, 0]],
    (k, i) => {
      slice(k, 0, 0, 0, [CHOC, hex("#dfad56"), hex("#98271e")][i], CREAM);
      for (const j of [-2, -1, 1, 2]) soft(k, "gloss", j * 0.014, 0.065, 0.087, 0.013, 0.012, 0.014, { tint: CREAM, e: 0.73, seg: 8, rows: 4, lm: 3, pc: true });
    });
  tray(R, x - 0.017, high, z - 0.047, 0.598, 0.367, [...line(3, 0.19, -0.083, 14), [-0.14, 0.069, -0.34, 1, 3], [0.101, 0.08, 0.22, 1, 5]], (k, i) => {
    if (i !== 5) { horn(k, i); return; }
    for (let n = 0; n < 4; n++) k.at(0, 0.012, (n - 1.5) * 0.029, 0.012 * n, () => {
      k.grid("pan", [-1, -0.96, -0.9, 0.91, 0.97, 1].map(t => Array.from({ length: 17 }, (_, j): V3 => {
        const a = j * TAU / 16, r = (j % 2 ? 0.009 : 0.012) * (Math.abs(t) === 1 ? 0 : 1);
        return [t * (0.092 - n * 0.004), Math.cos(a) * r, Math.sin(a) * r];
      })), { tint: hex("#d8923e"), shade: Array.from({ length: 17 }, (_, i) => i % 2 ? 0.5 : 1.25), lm: 7 });
    });
  });
  tray(R, x + 0.59, high, z - 0.05, 0.58, 0.377, [...line(3, 0.18, -0.084, 46), [-0.162, 0.066, -0.28, 1.02, 3], [0.059, 0.079, 0.31, 1.06, 4]], (_, i) => sandwich(R, i));
  const food = R.k.pieces.slice(first);
  const muffins = food.filter(p => p.mat === "pan" && p.wide === 19 && p.pos.length === 19 * 8 * 3);
  const top = R.pic(0.25, 0.095, (g, w, h) => {
    const r = rng(33), grad = g.createLinearGradient(0, 0, 0, h);
    ["#fff0c3", "#f7ca98", "#c08b68", "#e7ae6a", "#b98142"].forEach((colour, i) => grad.addColorStop(i / 4, colour));
    g.fillStyle = grad; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = i % 4 ? "#5d281345" : "#fff3c69d";
      g.fillRect(w * r(), h * r(), r() * 3, 0.6 + r());
    }
  }, 1160);
  for (const p of muffins) cover(p, top);
  R.detail = function* (phone) {
    const k = R.k;
    for (const p of food) {
      if (!p.wide || (phone && p.o.pc)) continue;
      const n = p.wide - 1;
      if (p.mat === "linen") p.o.lift = [2.4, 2.15, 1.97];
      if (p.mat === "leafy") p.o.lift = [2.4, 3.2, 1.9];
      // Several points meet at the crown. Keep the crinkle below it.
      if (muffins.includes(p) || (p.mat === "pic" && n === 20)) {
        const row = (n + 1) * 3;
        for (const a of [0, p.pos.length - row]) for (let i = a + 3; i < a + row; i += 3) p.pos[i + 1] = p.pos[a + 1];
      }
      if (p.mat === "pan" || p.mat === "gloss" || muffins.includes(p) || (p.mat === "pic" && n === 20)) {
        p.o.lift = muffins.includes(p) ? [2.78, 3.2, 2.7] : [1.47, 1.42, 1.33];
        if (p.o.shade || p.o.cols || ![18, 20, 24].includes(n)) continue;
        if (!phone) roundRing(k, p, n !== 20 || p.mat !== "gloss");
        else if (p.pos[2] > z - 0.068 || n === 20) p.o.cols = new Array(p.pos.length).fill(1);
      }
    }
    yield* curves(k, phone);
  };
}
