// The family has just brought the cochinita to the table. The banana leaf curls over the edge of the pot.
import { rng, type Kit, type V3 } from "../kit";
import { hex, mul, type RGB, type RoomSet } from "./set";
import { mat, salsa, tortillas, candle, cazuela } from "./eat";
import { plate, posy } from "./furniture";
import { curves, roundRing } from "./curves";
import { rod, soft } from "./shapes";
import { fresco, lime, pitcher } from "./frescos";
import { onTop, roundShade, shade } from "./years";

const BLUE = hex("#235681"), CREAM = hex("#f4e8d1"), RED = hex("#a64322"), JUICE = hex("#ac2341");
const circle = Math.PI * 2;

function pork(R: RoomSet) {
  const rand = rng(45), k = R.k;
  const leaf = R.pic(0.18, 0.1, (g, w, h) => {
    const r = rng(133);
    g.fillStyle = "#49531d"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = -10; i < w; i++) {
      g.strokeStyle = i % 11 ? "#a4ae4c55" : "#cbd39392";
      g.lineWidth = 0.4 + r() * 1.8;
      g.beginPath(); g.moveTo(i, 0); g.quadraticCurveTo(i + 11, h * 0.36, i + 5, h); g.stroke();
    }
  }, 1250);
  roundShade(k, 0, 0, 0, 0.145, 0.94);
  k.lathe("clay", 0, 0, 0, [[0.08, 0], [0.111, 0], [0.141, 0.016], [0.163, 0.048], [0.166, 0.063]], 42, { tint: RED, lm: 12 });
  k.lathe("gloss", 0, 0, 0, [[0.166, 0.063], [0.17, 0.066], [0.17, 0.071], [0.167, 0.074], [0.16, 0.074], [0.154, 0.049], [0.128, 0.017], [0, 0.01]], 42, { tint: hex("#6e2816"), lm: 12 });
  for (const s of [-1, 1]) rod(k, "gloss", [[s * 0.154, 0.061, -0.049], [s * 0.195, 0.068, -0.045], [s * 0.205, 0.074, 0], [s * 0.195, 0.068, 0.045], [s * 0.154, 0.061, 0.049]], 0.009, { tint: RED, seg: 8 });
  // Each pair of cuts leaves a flap which folds down at a different angle.
  for (let j = 0; j < 5; j++) {
    const rows = [0.085, 0.145, 0.159, 0.172, 0.185].map((r, t) => Array.from({ length: 10 }, (_, i): V3 => {
      const a = circle * (j + i / 9 * 0.985) / 5 + 0.18;
      const R = r + (t === 4 ? 0.008 * Math.cos(a * 5 + j) : 0);
      return [Math.cos(a) * R, [0.024, 0.055, 0.081, 0.086, 0.062 + j * 0.005][t] + 0.004 * Math.sin(8 * a) + 0.0015 * (i % 2), Math.sin(a) * R];
    }));
    k.grid("pic-gloss", rows, { pic: leaf, tint: mul(CREAM, j % 2 ? 0.94 : 0.75), lm: 9, shade: [0.6, 0.95, 1.15, 0.74, 0.93, 1.22, 0.91, 1.04, 0.7, 0.88] });
    k.grid("gloss", [rows[4], ...rows.slice().reverse().map(row => row.map(([x, y, z]): V3 => [x, y - 0.001, z]))], { tint: hex("#405022"), lm: 5, noCast: true });
  }
  // Folds of meat, darker with achiote in the creases. The onion follows the same slope.
  const height = (x: number, z: number) => 0.107 - 2.8 * (x * x + z * z) + 0.004 * Math.cos(98 * x + 47 * z) + 0.002 * Math.sin(223 * z - 131 * x);
  const rows: V3[][] = [], cols: number[] = [];
  for (let j = 0; j <= 17; j++) {
    const r = 0.144 * (1 - j / 17);
    rows.push(Array.from({ length: 57 }, (_, i): V3 => {
      const a = -circle * i / 56, x = r * Math.cos(a), z = r * Math.sin(a);
      const s = 0.53 + rand() * 0.86; cols.push(s, s * (0.66 + rand() * 0.56), s * 0.76);
      return [x, height(x, z), z];
    }));
  }
  // Lay the fibres across the dish. Running the picture around it would pinch
  // all the shreds together in the middle.
  const pic = R.pic(0.3, 0.3, (g, w, h) => {
    const r = rng(934);
    g.fillStyle = "#833b1c"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 2450; i++) {
      const x = w * r(), y = h * r(), n = r() * 45 + 6, d = (r() - 0.6) * n;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * 0.63 + 4, y + n * 0.4, x + d, y + n);
      g.lineWidth = 2.3 + r() * 6; g.strokeStyle = "#40130392"; g.stroke();
      g.lineWidth *= 0.59; g.strokeStyle = ["#aa481f", "#632611", "#b56734", "#a83911", "#ab5027"][i % 5]; g.stroke();
      g.lineWidth = 0.87; g.strokeStyle = i % 5 ? "#ffc99773" : "#6f1e0276"; g.stroke();
    }
  }, 1540);
  const [u, v, s, t] = pic;
  const uvs = rows.flatMap(row => row.flatMap(([x, , z]) => [u + (0.5 + x / 0.3) * (s - u), v + (0.5 - z / 0.3) * (t - v)]));
  k.grid("pic-gloss", rows, { pic, uvs, lm: 15, cols });
  const flesh = ["#9f3c1f", "#bf642a", "#652711", "#d78748", "#b84d20"];
  for (let i = 0; i < 114; i++) {
    const r = 0.123 * Math.sqrt(rand()), a = rand() * circle, angle = 0.55 + rand() * 1.6, len = 0.009 + rand() * 0.013;
    k.tube("gloss", [-1, -0.48, 0, 0.42, 1].map((t): V3 => {
      const x = r * Math.cos(a) + Math.cos(angle) * len * t, z = r * Math.sin(a) + Math.sin(angle) * len * t + 0.003 * Math.sin(t * 3);
      return [x, height(x, z) + 0.002 - 0.004 * t * t, z];
    }), (t) => 0.001 + Math.sin(t * Math.PI) * 0.0028, 5, { tint: hex(flesh[i % 5]), lm: 2, noCast: true, pc: i % 3 === 0 });
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, r = 0.023 * Math.sqrt(i), R = 0.014 + rand() * 0.014;
    k.tube("gloss", Array.from({ length: 12 }, (_, j): V3 => {
      const u = a + j * 0.44, x = r * Math.cos(a) + R * Math.cos(u), z = r * Math.sin(a) + R * Math.sin(u) * 0.78;
      return [x, height(x, z) + 0.005 + 0.004 * Math.sin(u * 3), z];
    }), 0.0026, 6, { tint: hex(i % 3 ? "#eb7192" : "#ffbcbb"), lm: 3, noCast: true });
  }
}

/** Folded linen with a hem, and polished steel with an edge thin enough to catch the window. */
function silver(k: Kit, tint: RGB) {
  k.box("linen", 0, 0, 0, 0.093, 0.005, 0.202, { tint, lm: 9, bevel: 0.002 });
  for (const z of [-0.088, 0.086]) k.box("linen", 0, 0.005, z, 0.092, 0.0007, 0.004, { tint: tint === BLUE ? CREAM : BLUE, lm: 2, skip: "b" });
  const o = { tint: hex("#dce2e1"), lm: 2, noCast: true };
  for (const s of [-1, 1]) {
    const x = 0.02 * s;
    soft(k, "brushed", x, 0.0057, 0.032, 0.012, 0.005, 0.115, { ...o, seg: 10, rows: 4, e: 0.42, ev: 0.6, at: ([u, y, z]) => [x + (u - x) * (0.8 + z * 4), y, z] });
    if (s < 0) {
      k.box("chrome", x, 0.007, -0.037, 0.018, 0.003, 0.029, { ...o, bevel: 0.001 });
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 0.005;
        k.tube("chrome", [[u, 0.0085, -0.051], [u, 0.009, -0.065], [u, 0.013, -0.084]], t => 0.0016 - t * 0.001, 5, o);
      }
    } else k.grid("chrome", [[-0.023, 0.004], [-0.03, 0.012], [-0.083, 0.011], [-0.092, 0.003]].map(([z, b]) => [[x - b, 0.007, z], [x, 0.009, z], [x + 0.004, 0.008, z]]), o);
  }
  shade(k, 0, 0, 0, 0.092, 0.201, 0, 0.55, 0.016);
}

export function comida(R: RoomSet, x: number, y: number, z: number) {
  const k = R.k, plates: number[] = [];
  k.at(x, y, z, 0, () => {
    for (const [i, [u, v, a]] of [[-0.64, 0.37, 0], [0.64, 0.37, 0], [-0.68, -0.37, Math.PI], [0.7, -0.37, Math.PI], [-1.08, 0, -Math.PI / 2], [1.08, 0, Math.PI / 2]].entries()) {
      k.at(u, 0, v, a, () => {
        mat(k, 0, 0, 0);
        plates.push(k.pieces.length);
        plate(k, 0, 0.0045, 0, 0.13, CREAM, { rim: BLUE });
        roundShade(k, 0, 0.0045, 0, 0.107, 0.8);
        k.at(0.223, 0, 0, 0.028 * (i - 2), () => silver(k, i % 3 ? BLUE : CREAM));
      });
    }
    for (const [u, v, t] of [[-0.83, 0.24, 0.23], [0.445, 0.245, 0.8], [-0.48, -0.24, 0.65], [0.894, -0.248, 0.49], [-1.024, -0.215, 0], [1.017, 0.205, 0.72]]) fresco(k, u, 0, v, JUICE, t);
    onTop(k, "ring", -0.29, 0, 0.36, 0.18, 0.16, -0.42, 0.55);
    onTop(k, "crumbs", 0.16, 0, 0.34, 0.33, 0.24, 0.2, 0.6);
    k.at(-0.02, 0.003, 0, -0.22, () => pork(R));
    tortillas(k, -0.39, 0.003, 0.039, BLUE, 2);
    roundShade(k, -0.39, 0.003, 0.039, 0.087);
    salsa(k, 0.27, 0.003, 0.093, hex("#e2791c"), { r: 0.049, tint: RED });
    salsa(k, 0.282, 0.003, -0.065, hex("#67962f"), { r: 0.046, tint: BLUE });
    for (const [u, v, t, radius] of [[0.27, 0.093, -0.81, 0.049], [0.282, -0.065, 2.2, 0.046]]) {
      k.at(u, 0.003 + radius * 0.8, v, t, () => {
        rod(k, "oak", [[0, -0.018, 0], [radius, 0.0026, 0], [0.105, 0.027, 0]], 0.0027, { tint: hex("#976132"), seg: 6 });
        soft(k, "oak", 0.003, -0.018, 0, 0.025, 0.007, 0.015, { e: 1, tint: hex("#976132"), lm: 3, at: ([x, y, z]) => [x, y + x * 0.42, z] });
      });
    }
    plates.push(k.pieces.length);
    plate(k, -0.255, 0.003, -0.109, 0.066, BLUE, { rim: CREAM });
    for (let i = 0; i < 3; i++) {
      const t = 0.74 + i * circle / 3;
      lime(k, -0.255 + Math.cos(t) * 0.027, 0.011, -0.109 + Math.sin(t) * 0.027, t);
    }
    cazuela(k, 0.48, 0.003, 0.03, 0.092, 0.05, { tint: RED, fill: hex("#442115"), at: 0.8 });
    roundShade(k, 0.48, 0.003, 0.03, 0.086);
    const r = rng(83);
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4 + (r() - 0.5) * 0.27, d = Math.sqrt(i) * 0.011 + r() * 0.005;
      soft(k, "gloss", 0.48 + Math.cos(a) * d, 0.04, 0.03 + Math.sin(a) * d, 0.013, 0.007, 0.009, { tint: mul(hex(i % 7 ? "#572215" : "#b17c42"), r() * 0.42 + 0.8), lm: 2, seg: 7, rows: 4 });
    }
    pitcher(k, 0.713, 0.003, 0.035, JUICE, 0.3);
    candle(k, -0.66, 0.003, -0.07, hex("#d98a3a"), 1.1); candle(k, -0.6, 0.003, 0.1, hex("#c9704c"), 0.95);
    posy(k, -0.46, 0.003, -0.112, BLUE, hex("#e9b23a"), 6, 1.5);
  });
  R.detail = function* (phone) {
    if (!phone) for (const i of plates) {
      roundRing(k, k.pieces[i]);
      roundRing(k, k.pieces[i + 2]);
    }
    yield* curves(k, phone);
  };
}
