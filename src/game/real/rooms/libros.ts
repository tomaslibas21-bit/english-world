// The new arrivals under the library windows. The hummingbird from the mural appears again in the field guide.
import { rng, type V3 } from "../kit";
import { hex, type Draw, type RoomSet } from "./set";
import { hummer, leafShape } from "./art";
import { LABELS, labels } from "./goods";
import { fit, SERIF, TALL } from "./letters";
import { turned } from "./shapes";
import { shade } from "./years";

const OAK = hex("#a3643a"), IVORY = hex("#efe2cc"), GOLD = hex("#d0a15e");
const CATALOG = labels("cover").concat(labels("book"));

/** Two or three inks on uncoated stock. Keep the titles and credits of the shelf editions. */
export function jacket(id: number): Draw {
  const { bg, fg, name, sub, ac } = LABELS[id], n = CATALOG.indexOf(id);
  return (g, w, h) => {
    const r = rng(id + 177);
    g.scale(w / 240, h / 348);
    g.fillStyle = bg; g.fillRect(-3, -3, 246, 354);
    g.strokeStyle = ac; g.lineWidth = 2; g.strokeRect(11, 12, 218, 324);
    g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = fg;
    const words = name.split(" "), cut = Math.ceil(words.length / 2);
    const lines = name.length < 14 ? [name] : [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
    lines.forEach((s, j) => fit(g, s, 120, lines.length === 1 ? 61 : 40 + j * 35, 198, name.length < 8 ? 58 : 36, n < 8 ? TALL : SERIF, "700"));
    if (sub) fit(g, sub, 120, 310, 189, 19, SERIF);
    g.save(); g.beginPath(); g.rect(15, 103, 210, 183); g.clip();
    g.fillStyle = ac; g.beginPath(); g.arc(120, 189, 77, 0, Math.PI * 2); g.fill();
    if (n === 2 || n === 10) {
      for (let i = 0; i < 3; i++) {
        g.save(); g.translate(115 + (i - 1) * 36, 149); g.rotate((i - 1) * -0.5);
        g.fillStyle = i === 1 ? "#c12b14" : "#fcf0c9";
        g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-15, 64, 15, 97, 49, 108); g.bezierCurveTo(10, 70, 27, -27, -14, 0); g.fill();
        leafShape(g, 0, 0, 31, -1.32, 0.46, "#284d39"); g.restore();
      }
    } else if (n === 8 || n === 1 || n === 6 || n === 12) {
      for (let j = 0; j < 5; j++) {
        const x = 28 + r() * 188, y = 122 + r() * 64;
        g.strokeStyle = fg; g.lineWidth = 2.4;
        for (let i = 0; i < 7; i++) {
          const u = (i - 3) * 19;
          g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 28, y + 97, x + u, 208, x + u, 292); g.stroke();
          leafShape(g, x, y, 52 + r() * 33, i * 0.68 - 3.64, 0.42, i % 2 ? fg : bg, ac);
        }
      }
    } else {
      for (let j = 0; j < 19; j++) {
        g.beginPath();
        for (let i = 0; i < 240; i++) g.lineTo(i, 176 + 6.4 * j + 15 * Math.sin(i / 35 + j / 5));
        g.lineWidth = 5; g.strokeStyle = j % 4 === 1 ? bg : fg; g.stroke();
      }
      g.fillStyle = bg; g.beginPath(); g.moveTo(78, 162); g.lineTo(120, 119); g.lineTo(120, 162); g.fill();
    }
    g.restore();
    for (let j = 0; j < 2100; j++) { g.fillStyle = j % 2 ? "#2411092e" : "#fff3c723"; g.fillRect(r() * 240, r() * 348, 1, 1.4); }
    g.fillStyle = "#28120263"; g.fillRect(4, 0, 4, 348);
    g.fillStyle = "#ffffdf64"; g.fillRect(7, 0, 1.5, 348);
  };
}

/** A book in its own coordinates, from the rear board to the face of the jacket. */
function volume(R: RoomSet, number: number, w: number, d: number, t: number, upright: boolean, show: boolean) {
  const k = R.k, id = CATALOG[number % CATALOG.length], tint = hex(LABELS[id].bg);
  const a = 0.29, c = Math.cos(a), s = Math.sin(a);
  const p = (x: number, y: number, z: number): V3 => upright ? [x, 0.016 + y * c + z * s, z * c - y * s] : [x, z, d / 2 - y];
  if (upright) {
    k.box("oak", 0, 0, -0.053, 0.137, 0.016, 0.206, { tint: OAK, bevel: 0.003, lm: 6 });
    for (const sign of [-1, 1]) k.tube("brass", [[sign * 0.05, 0.016, -0.139], p(sign * 0.05, d * 0.7, -0.004), p(sign * 0.05, 0, -0.004)], 0.0045, 8, { tint: GOLD, lm: 2 });
    k.box("brass", 0, 0.016, t + 0.001, 0.133, 0.021, 0.005, { tint: GOLD, lm: 3, bevel: 0.001 });
  }
  const cover = (z: number) => [[p(-w / 2, 0, z), p(w / 2, 0, z)], [p(-w / 2, d, z), p(w / 2, d, z)]];
  const edge = (inset: number, z: number) => {
    const b = w / 2 - inset;
    return [p(-b, inset, z), p(b, inset, z), p(b, d - inset, z), p(-b, d - inset, z), p(-b, inset, z)];
  };
  for (const z of [0, t - 0.003]) k.grid("linen", [edge(0, z), edge(0, z + 0.003)], { tint, lm: 4 });
  for (const z of [0.003, t - 0.003]) k.grid("linen", [edge(0, z), edge(0.003, z)], { tint, lm: 3, flip: z > t / 2 });
  const leaves = [0.003, t * 0.37, t * 0.4, t * 0.67, t * 0.7, t - 0.003];
  k.grid("paper", leaves.map(z => edge(0.003, z)), { tint: IVORY, lm: 5, cols: leaves.flatMap((_, i) => Array(15).fill([0.78, 1, 0.74, 1, 0.8, 0.92][i])) });
  const spine = (lo: number, hi: number, r: number) => [lo, hi].map(y => [0.003, t / 2, t - 0.003].map((z, i) => p(-w / 2 - (i === 1 ? 0.003 : 0) - r, y, z)));
  k.grid("linen", spine(0, d, 0), { tint, lm: 5 });
  for (const y of [0.024, d - 0.03]) k.grid("brass", spine(y, y + 0.003, 0.0007), { tint: GOLD, lm: 2 });
  if (upright) k.grid("linen", cover(0), { tint, flip: true, lm: 6 });
  if (show) k.grid("pic", cover(t), { pic: R.pic(0.24, 0.348, jacket(id), 1300, "jacket" + id), tint: upright ? undefined : [0.74, 0.72, 0.68], lm: 13 });
  else k.grid("linen", cover(t), { tint, lm: 6 });
}

/** The field guide is open to a colour plate, its cloth ribbon still in the gutter. */
function fieldGuide(R: RoomSet) {
  const k = R.k, D = 0.16, W = 0.23, INK = hex("#274f49");
  k.box("linen", 0, 0, 0, W * 2 + 0.013, 0.005, D * 2 + 0.011, { tint: INK, bevel: 0.002, lm: 8 });
  shade(k, 0, 0, 0, 0.47, 0.332, 0, 0.64, 0.025);
  for (const sign of [-1, 1]) {
    const pic = R.pic(W, D * 2, (g, w, h) => {
      const r = rng(sign + 6);
      g.scale(w / 230, h / 320); g.fillStyle = "#f2ead4"; g.fillRect(-2, -2, 234, 324);
      g.fillStyle = "#25413d"; g.textAlign = "center";
      fit(g, sign < 0 ? LABELS[CATALOG[12]].name : LABELS[CATALOG[7]].name, 115, 36, 193, 22, SERIF, "700");
      for (let i = 0; i < 2; i++) for (let j = 0; j < (sign < 0 ? 45 : 9); j++) {
        const y = (sign < 0 ? 55 : 248) + j * 5.2;
        for (let x = 0; x < (j % 9 === 8 ? 42 : 79); x += 2.4) g.fillRect(25 + i * 94 + x, y, 0.6 + r() * 2.6, 1.8 + r());
      }
      if (sign > 0) {
        for (let i = 0; i < 5; i++) leafShape(g, 196, 209, 47 + r() * 43, 3.02 + i * 0.49, 0.4, i % 2 ? "#6d8131" : "#284935", "#a9b663");
        hummer(g, 114, 132, 0.93);
        g.strokeStyle = "#846840"; g.strokeRect(19, 51, 192, 177);
      }
      g.fillStyle = "#655237"; fit(g, sign === 1 ? "87" : "86", 115, 308, 60, 9, SERIF);
    }, 1580);
    const page = (z: number, t: number) => Array.from({ length: 19 }, (_, j): V3 => {
      const u = sign === 1 ? j / 18 : 1 - j / 18;
      const h = 0.022 + 0.154 * u * Math.exp(-4.2 * u) - 0.006 * u * sign;
      return [sign * W * u, 0.005 + h * t, z];
    });
    k.grid("pic", [page(D, 1), page(-D, 1)], { pic, lm: 16, tint: sign > 0 ? [0.7, 0.68, 0.64] : [0.9, 0.88, 0.85] });
    for (const s of [-1, 1]) k.grid("paper", [0, 0.3, 0.62, 0.95, 1].map(t => page(s * D, t)), { tint: IVORY, lm: 5, flip: s < 0 });
    const v = sign === 1 ? 18 : 0;
    k.grid("paper", [0, 1].map(t => [page(D, t)[v], page(-D, t)[v]]), { tint: IVORY, lm: 4, flip: sign < 0 });
  }
  k.grid("linen", [[-D, 0.028, 0.004], [D, 0.028, 0.004], [D + 0.012, 0.023, 0.002], [D + 0.02, 0.0012, 0], [D + 0.098, 0.0007, 0]].map(([z, y, h]) =>
    [[-0.007, y + h, z], [0, y, z], [0.007, y + h, z]]), { tint: hex("#9d2b1d"), flip: true, lm: 5 });
  k.at(0.297, 0.0045, -0.005, -0.23, () => {
    const o = { lm: 3 };
    turned(k, "lacquer", [0, 0, -0.07], [0, 0, 0.069], [[0.0045, 0], [0.0045, 1]], 6, { ...o, tint: hex("#d6941c") });
    turned(k, "oak", [0, 0, 0.069], [0, 0, 0.083], [[0.0045, 0], [0.001, 1]], 6, { ...o, tint: IVORY });
    turned(k, "rubber", [0, 0, 0.083], [0, 0, 0.086], [[0.001, 0], [0, 1]], 6, o);
    turned(k, "brushed", [0, 0, -0.07], [0, 0, -0.082], [[0.0046, 0], [0.0046, 1], [0, 1]], 10, o);
  });
}

export function arrivals(R: RoomSet, X: number, T: number, Z: number) {
  const k = R.k, r = rng(94);
  for (let i = 0; i < 11; i++) {
    const x = X - 2.38 + i * 0.475, z = Z + (i % 2 ? 0.16 : -0.14);
    if (i % 3 === 1) {
      k.at(x, T, z - 0.06, [0.16, 0.32, -0.12, -0.31][(i - 1) / 3], () => volume(R, i * 2, 0.225, 0.324, 0.029, true, true));
    } else {
      const n = 2 + (i * 5) % 4, u = i === 5 ? X + 0.043 : x, v = i === 5 ? Z - 0.254 : z + 0.066 * r();
      let y = T;
      shade(k, u, T, v, 0.207, 0.281, 0, 0.64, 0.025);
      for (let j = 0; j < n; j++) {
        const t = 0.023 + r() * 0.013;
        k.at(u + r() * 0.016, y, v, (r() - 0.5) * 0.45, () => volume(R, 7 * i + 3 * j, 0.202 + r() * 0.012, 0.28, t, false, j === n - 1));
        y += t;
      }
    }
  }
  k.at(X, T, Z + 0.157, 0.134, () => fieldGuide(R));
}
