// The small things one is asked to find in the street. Metres, resting on y = 0.
// The rolling fruit turns about its middle instead. One coloured mesh per thing.
import * as THREE from "three";
import { hex, mul, type N3 } from "../life/wheel-kit";
import { Shapes } from "../sea/boats";

const ink = hex("#28323b"), brass = hex("#e4b451"), cream = hex("#f9efe0");
const rows = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const tau = Math.PI * 2;

function glove(s: Shapes) {
  const wool = hex("#bc3037"), rib = hex("#842432");
  // A soft flattened palm with four separate fingers and a splayed thumb.
  s.lathe([0, 0, 0], [[0, 0.045], [0.049, 0.04], [0.057, -0.035], [0.045, -0.054], [0, -0.057]], wool, 1, 14);
  s.parts[0].rotateX(-Math.PI / 2).scale(1, 0.27, 1).translate(0, 0.016, 0);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.026, z = [0.117, 0.129, 0.121, 0.099][i];
    s.tube([[x, 0.015, 0.03], [x * 1.05, 0.013, z * 0.75], [x * 1.21 - 0.004, 0.01, z]],
      t => 0.014 * Math.min(1, Math.sqrt(5 * (1 - t))), wool, 1, 8, 0, 6);
  }
  s.tube([[-0.036, 0.017, -0.02], [-0.072, 0.016, 0.004], [-0.086, 0.013, 0.043]],
    t => 0.019 * Math.min(1, Math.sqrt(5 * (1 - t))), wool, 1, 8, 0, 7);
  for (let i = 0; i < 6; i++) s.box(0, 0.015, -0.042 - i * 0.009, 0.095, 0.029, 0.009, i === 3 ? cream : i % 2 ? rib : wool);
}

function wallet(s: Shapes) {
  const leather = hex("#773e29"), edge = hex("#46241d"), cover = new Shapes();
  for (const y of [0.006, 0.021]) cover.box(0, y, 0, 0.136, 0.011, 0.096, leather, 0.5, 0.005);
  s.parts.push(...cover.parts);
  s.box(0, 0.014, -0.003, 0.125, 0.008, 0.083, edge);
  s.box(-0.006, 0.014, 0.035, 0.108, 0.003, 0.039, hex("#ded8b3"), 1, 0, [0, 0.08, 0]);
  s.box(0.054, 0.028, 0, 0.033, 0.005, 0.023, edge);
  s.lathe([0.048, 0.03, 0], [[0.006, 0], [0.005, 0.002], [0, 0.003]], brass, 0.28, 10);
  for (const z of [-0.041, 0.041]) for (let i = -6; i <= 6; i++)
    s.box(i * 0.009, 0.0266, z, 0.005, 0.0006, 0.001, hex("#d59557"));
}

function keys(s: Shapes) {
  const silver = hex("#c6d4df");
  s.tube(rows<N3>(10, i => [0.026 * Math.sin(i * tau / 10) - 0.033, 0.008, 0.026 * Math.cos(i * tau / 10)]), 0.003, silver, 0.25, 6, 0, 18, true);
  for (const sign of [-1, 1]) {
    const start = s.parts.length, c = sign > 0 ? brass : silver;
    s.lathe([0, 0, 0], [[0.007, -0.002], [0.017, -0.002], [0.017, 0.002], [0.007, 0.002], [0.007, -0.002]], c, 0.3, 12);
    s.box(0.043, 0, 0, 0.062, 0.005, 0.01, c);
    for (const x of [0.049, 0.064, 0.072]) s.box(x, 0, -0.008, 0.006, 0.004, x === 0.064 ? 0.009 : 0.015, c);
    for (const g of s.parts.slice(start)) g.rotateY(-sign * 0.34).translate(-0.006, 0.004, sign * 0.018);
  }
  s.box(-0.061, 0.006, 0.022, 0.032, 0.01, 0.055, hex("#ba222f"), 0.6, 0, [0, -0.4, 0]);
}

function hat(s: Shapes) {
  const felt = hex("#b57744");
  s.lathe([0, 0, 0], [[0, 0.006], [0.14, 0.004], [0.181, 0.017], [0.18, 0.023], [0.117, 0.013],
    [0.11, 0.028], [0.102, 0.108], [0.094, 0.122], [0.081, 0.126], [0.054, 0.104], [0, 0.095]], felt, 1, 22);
  s.lathe([0, 0, 0], [[0.113, 0.023], [0.109, 0.051]], ink, 0.8, 22);
  for (const g of s.parts) g.scale(0.87, 1, 1);
  s.box(-0.095, 0.038, 0, 0.017, 0.029, 0.055, ink);
}

function scarf(s: Shapes) {
  const red = hex("#d42e28"), stripe = hex("#ffc96b");
  const point = (i: number, j: number): N3 => {
    const t = i / 32, w = j / 6 - 0.5;
    return [t * 0.96 - 0.48, 0.015 + 0.009 * Math.cos(j * 2 + i * 0.4) + 0.065 * Math.exp(-((i - 10) ** 2) / 4),
      w * 0.17 + 0.105 * Math.sin(t * tau * 1.2)];
  };
  s.grid(rows(33, i => rows(7, j => point(i, j))), (i, j) => mul([2, 4, 28, 30].includes(i) || j === 0 ? stripe : red, j % 2 ? 0.82 : 1), 1);
  for (const i of [0, 32]) for (let j = 0; j < 11; j++) {
    const a = point(i, j * 0.6), end: N3 = [a[0] + (i ? 1 : -1) * (0.055 + 0.01 * Math.cos(j)), 0.005, a[2] + 0.02 * Math.sin(j)];
    s.tube([a, end], 0.004, j % 2 ? red : stripe, 1, 4, 0, 1);
  }
}

function paper(s: Shapes) {
  // A turned corner, a masthead rule, columns of print and a harbour photograph.
  s.box(0, 0.005, 0, 0.37, 0.008, 0.28, cream);
  s.grid(rows(7, i => rows<N3>(8, j => [j * 0.054 - 0.18, 0.011 + 0.072 * (i / 6 * j / 7) ** 6, i * 0.046 - 0.14])), cream, 1, true);
  s.box(0, 0.013, -0.105, 0.34, 0.001, 0.024, ink);
  s.box(-0.092, 0.013, -0.018, 0.15, 0.001, 0.092, hex("#5495b0"));
  s.box(-0.102, 0.014, 0.009, 0.11, 0.001, 0.014, ink);
  for (let j = 0; j < 4; j++) for (let i = j < 2 ? 7 : 0; i < (j === 3 ? 5 : 12); i++)
    s.box(j * 0.085 - 0.128, 0.014, i * 0.016 - 0.066, i % 5 ? 0.071 : 0.048, 0.001, 0.004, ink);
}

function fruit(s: Shapes, kind?: string) {
  const apple = kind === "apples", lemon = kind === "lemons";
  const c = hex(apple ? "#e63320" : lemon ? "#ffde28" : "#ff8615");
  s.grid(rows(11, i => rows<N3>(15, j => {
    const a = i * Math.PI / 10, h = j * tau / 14, r = Math.sin(a) * (0.048 + (apple ? Math.cos(a) * 0.006 : 0));
    const y = Math.cos(a) * (lemon ? 0.06 + 0.008 * Math.cos(a) ** 16 : apple ? 0.05 - 0.013 * Math.cos(a) ** 8 : 0.047);
    return [r * Math.sin(h), y, r * Math.cos(h)];
  })), (i, j) => mul(c, 0.96 + 0.12 * Math.cos(j * tau / 7) - i * 0.033), 0.6, true);
  if (!lemon) {
    s.tube([[0, 0.036, 0], [0.008, apple ? 0.061 : 0.05, 0]], 0.003, hex("#614026"), 1, 5, 0, 1);
    s.grid([[[0, 0.048, 0], [0.018, 0.055, -0.011], [0.036, 0.049, 0]], [[0, 0.048, 0], [0.021, 0.057, 0.013], [0.036, 0.049, 0]]], hex("#639638"));
  } else for (const g of s.parts) g.rotateZ(1.57);
}

function torn(s: Shapes) {
  const kraft = hex("#bd854b");
  // Paper bag on its side, ripped open along the seam.
  for (const sign of [-1, 1]) {
    s.box(0, 0.081, sign * 0.12, 0.31, 0.159, 0.004, kraft);
    s.grid(rows(4, i => rows<N3>(10, j => [0.103 * i - 0.155 + (i === 3 ? 0.04 * Math.sin(j * 16) : 0),
      0.082 + sign * (0.079 + 0.008 * Math.sin(j * 1.4) * i / 3), j * 0.027 - 0.12])), kraft, 1);
    s.tube([[0.15, 0.066, 0.06 * sign], [0.249, 0.012, 0.05 * sign], [0.15, 0.025, 0]], 0.006, kraft, 1, 5, 0, 6);
  }
  s.box(-0.155, 0.082, 0, 0.004, 0.16, 0.24, mul(kraft, 0.7));
}

const designs: Record<string, (s: Shapes, kind?: string) => void> = { glove, wallet, keys, hat, scarf, newspaper: paper, fruit, torn };
export function isFind(id: string) { return Object.hasOwn(designs, id); }
export function findShape(id: string, kind?: string) {
  const s = new Shapes(false);
  designs[id](s, kind);
  return s.merged(0);
}

// A soft four-point glimmer rather than a solid object above the dropped item.
export function glimmer() {
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const x = Math.abs(i % 64 - 31.5) / 32, y = Math.abs((i >> 6) - 31.5) / 32;
    const alpha = Math.exp(-9 * (x * x + y * y)) * 0.46 + Math.exp(-80 * x * y - 3 * (x * x + y * y)) * 1.4;
    pixels.set([255, 232, 150, Math.min(255, alpha * 255)], i * 4);
  }
  const map = new THREE.DataTexture(pixels, 64, 64);
  map.needsUpdate = true;
  return new THREE.SpriteMaterial({ map, depthWrite: false, blending: THREE.AdditiveBlending });
}
