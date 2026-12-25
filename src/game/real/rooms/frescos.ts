// Agua fresca in hand-blown glass. The thick foot and the lip catch a strip of window even in shade.
import type { Kit, RGB, V3 } from "../kit";
import { hex, mul } from "./set";
import { rod, soft } from "./shapes";
import { roundShade } from "./years";

const GLASS = hex("#c7e5df"), BLUE = hex("#267687");
const clear = { tint: GLASS, lm: 0.4, noCast: true };

/** A dark heart, a lighter edge under the surface and a little liquid clinging to the wall. */
function drink(k: Kit, r: number, foot: number, top: number, c: RGB, ice: boolean, n: number) {
  const rim = r - 0.002, h = top - 0.004;
  const levels = [[foot, 0.009, 0.49], [foot, 0.014, 0.82], [rim, h, 1.15], [rim, top + 0.001, 1.5], [rim - 0.002, top, 0.73], [0, top, 0.94]];
  k.lathe("gloss", 0, 0, 0, levels.map(([a, b]) => [a, b]), n, { tint: c, lm: 8, cols: levels.flatMap(([, , s]) => Array(3 * (n + 1)).fill(s)) });
  if (ice) for (let i = 0; i < (r > 0.05 ? 5 : 2); i++) {
    const a = i * 2.45 + top * 110, d = (r - 0.02) * (i === 4 ? 0 : 1);
    k.at(d * Math.cos(a), top, d * Math.sin(a), a, () => {
      soft(k, "pane-vessel", 0, -0.014, 0, 0.022, 0.02, 0.022, { ...clear, e: 0.28, seg: 10, rows: 5, at: ([x, y, z]) => [x, y + z * 0.25, z] });
    });
  }
}

export function fresco(k: Kit, x: number, y: number, z: number, tint: RGB, level: number, ice = true) {
  k.at(x, y, z, 0, () => {
    roundShade(k, 0, 0, 0, 0.031, 0.78);
    k.lathe("pane-vessel", 0, 0, 0, [[0, 0], [0.029, 0], [0.032, 0.003], [0.032, 0.011], [0.038, 0.116], [0.037, 0.119], [0.035, 0.118], [0.035, 0.111]], 20, { ...clear, cols: Array(8 * 21 * 3).fill(1) });
    k.lathe("pane-vessel", 0, 0, 0, [[0.032, 0.005], [0.0324, 0.007], [0.032, 0.009]], 20, { ...clear, tint: BLUE });
    if (level) drink(k, 0.032 + 0.006 * level, 0.029, 0.011 + 0.105 * level, tint, ice, 20);
  });
}

export function pitcher(k: Kit, x: number, y: number, z: number, c: RGB, turn: number) {
  k.at(x, y, z, turn, () => {
    roundShade(k, 0, 0, 0, 0.085, 0.8);
    const neck = [[0, 0], [0.061, 0], [0.073, 0.004], [0.078, 0.015], [0.084, 0.103], [0.082, 0.15], [0.064, 0.208], [0.067, 0.238], [0.075, 0.255], [0.078, 0.258], [0.076, 0.261], [0.072, 0.258], [0.063, 0.238], [0.06, 0.208]];
    const rings = neck.map(([r, h]) => Array.from({ length: 41 }, (_, i): V3 => {
      const a = -Math.PI * i / 20, lip = Math.max(0, -Math.cos(a)) ** 24 * Math.max(0, h - 0.21);
      const R = r + lip * 0.56 + (h > 0.01 && h < 0.2 ? Math.cos(a * 20) * 0.0012 : 0);
      return [Math.cos(a) * R, h + lip * 0.22, Math.sin(a) * R];
    }));
    k.grid("pane", rings.slice(0, 9), { ...clear, cols: Array(9 * 41 * 3).fill(1) });
    k.grid("pane-vessel", rings.slice(8, 12), { ...clear, tint: BLUE });
    k.grid("pane", rings.slice(11), clear);
    k.lathe("pane-vessel", 0, 0, 0, [[0.074, 0.006], [0.077, 0.01], [0.078, 0.016]], 32, { ...clear, tint: BLUE });
    rod(k, "pane-vessel", [[0.065, 0.228, 0], [0.121, 0.239, 0], [0.14, 0.205, 0], [0.126, 0.131, 0], [0.082, 0.09, 0]], 0.009, { ...clear, tint: BLUE, seg: 10 });
    drink(k, 0.081, 0.069, 0.143, mul(c, 0.82), true, 32);
  });
}

/** Pith shows through the cut between the segments. */
export function lime(k: Kit, x: number, y: number, z: number, turn: number) {
  k.at(x, y, z, turn, () => {
    k.lathe("gloss", 0, 0, 0, [[0.006, 0], [0.015, 0.003], [0.021, 0.012], [0.022, 0.019], [0.02, 0.02]], 24, { tint: hex("#658425"), lm: 4 });
    k.lathe("gloss", 0, 0, 0, [[0.02, 0.02], [0, 0.02]], 24, { tint: hex("#e8eaaa"), lm: 3 });
    for (let i = 0; i < 8; i++) {
      k.grid("gloss", [0.018, 0.002].map((r, j) => [0.035, 0.5, 0.965].map((s): V3 => {
        const a = -(i + s) * Math.PI / 4;
        return [r * Math.cos(a), 0.0206 + 0.0004 * j, r * Math.sin(a)];
      })), { tint: hex(i % 3 ? "#bed75d" : "#c6d981"), lm: 1, noCast: true });
    }
  });
}
