// El Faro. On the roller, the links rest in the hollows between two steel tubes.
import { rng, type V3 } from "../kit";
import { hex, type RoomSet } from "./set";
import { cover, lay, topOf } from "./mostrador";
import { shade } from "./years";
import { roller } from "./store";

const P = Math.PI;

function link(R: RoomSet, x: number, y: number, z: number, r: number, half: number, seed: number) {
  const rand = rng(seed * 982 + 83), q = Math.floor(seed / 2) % 4;
  const skin = R.pic(0.09, 0.18, (g, w, h) => {
    g.fillStyle = ["#9a3922", "#a73f1b", "#87301b", "#ad4e27"][q]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rand() > 0.4 ? "#5b1d0c3a" : "#ffd38044";
      g.fillRect(rand() * w, rand() * h, rand() * 2, rand() * 3);
    }
    for (let i = 0; i < 7; i++) {
      const yp = (i + 1 + rand() * 0.35) * h / 8.6;
      g.save(); g.translate(w * 0.75, yp); g.rotate(-0.2 - rand() * 0.32);
      for (let j = 0; j < 5; j++) {
        g.fillStyle = j ? "#41100b4f" : "#7020094a";
        g.beginPath(); g.ellipse(0, 0, w * (0.15 + rand() * 0.1), 4.7 - 0.86 * j, 0, 0, 7); g.fill();
      }
      g.restore();
    }
  }, 1360, "grill" + q);
  const a = half - r, n = seed === 50 ? 36 : 24;
  const rows = Array.from({ length: 15 }, (_, j) => {
    const v = Math.max(0, Math.abs(j - 7) - 2) * P / 10, m = Math.cos(v);
    const u = Math.max(-1, Math.min(1, (j - 7) / 2)) * (a + Math.sin(v) * r);
    return Array.from({ length: n + 1 }, (_, i): V3 => {
      const b = (i / n - 0.75) * 2 * P;
      return [x + u, y + m * r * Math.cos(b), z + m * r * Math.sin(b)];
    });
  });
  const cols = rows.flatMap((_, j) => Array.from({ length: n + 1 }, (_, i) => {
    const v = (0.81 + Math.cos((i / n - 0.75) * 2 * P) * 0.24) * (1 - 0.21 * (Math.abs(j - 7) / 7) ** 3);
    return [v, v, v];
  }).flat());
  R.k.grid("pic-gloss", rows, { pic: skin, cols });
}

export function grill(R: RoomSet, x: number, y: number, z: number) {
  const k = R.k, at = k.pieces.length;
  roller(k, x, y, z, 0);
  const before = k.pieces.slice(at).filter(p => p.mat === "gloss");
  // The face of this appliance is satin aluminium. The worn steel is inside.
  const face = R.pic(0.54, 0.087, (g, w, h) => {
    const brushed = g.createLinearGradient(0, 0, w, h), rand = rng(762);
    for (const [t, c] of [[0, "#adb0ae"], [0.27, "#eeeade"], [0.63, "#c7c9c4"], [1, "#92989a"]] as const) brushed.addColorStop(t, c);
    g.fillStyle = brushed; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 380; j++) {
      g.fillStyle = rand() > 0.5 ? "#80776926" : "#fafaff3d";
      g.fillRect(rand() * w - 80, rand() * h, rand() * w / 2, 0.6);
    }
  }, 870);
  for (const p of k.pieces.slice(at)) if (p.mat === "steel" && p.pos.length === 12) {
    p.mat = "gloss";
    if (p.nor[2] > 0.99) { cover(p, face, "pic-gloss"); p.o.tint = [0.87, 0.88, 0.88]; }
  }
  const top = topOf(k, x, y + 0.13, z);
  // Each link has its own strip of light. Its seam used to run in the opposite direction.
  let index = 0;
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      if ((i * 2 + s) % 5 === 1) continue;
      const r = 0.0128 + 0.0007 * Math.cos(5 * i + s);
      link(R, x + s * 0.125 + Math.sin(4 * i + s) * 0.011, y + 0.145 + Math.sqrt((r + 0.014) ** 2 - 0.01875 ** 2), z - 0.13125 + i * 0.0375, r, 0.086 - (i % 3) * 0.004, i * 2 + s + 3);
      const p = k.pieces.pop()!, on = before[index++];
      on.o.gone = true;
      for (let u = 0; u < p.st.length; u += 2) p.st[u] = 1 - p.st[u];
      k.loose.push({ p, on });
  }
  lay(k, top, () => {
    // A lip where the glass meets the steel and two black dials on the front.
    for (const a of [-0.258, 0.258]) {
      k.box("brushed", x + a, y + 0.13, z, 0.012, 0.012, 0.35, { tint: hex("#999d98"), bevel: 0.002 });
      k.box("brushed", x + a, y + 0.142, z + 0.165, 0.009, 0.097, 0.01, { tint: hex("#c6c4ac"), bevel: 0.002 });
    }
    const dial = R.pic(0.074, 0.074, (g, w, h) => {
      g.translate(w / 2, h / 2); g.fillStyle = "#bfc0bd"; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = "#373838"; g.rotate(-2.2);
      for (let i = 0; i <= 20; i++) {
        g.fillRect(-1, -0.46 * h, 2, i % 4 ? 4 : 9);
        g.rotate(0.22);
      }
    }, 1400);
    for (const a of [-0.192, 0.192]) {
      const b = y + 0.081;
      k.poly("pic-gloss", [x + a, b, z + 0.19045], [1, 0, 0], [0, 1, 0], Array.from({ length: 36 }, (_, i): [number, number] => [0.037 * Math.cos(i * P / 18), 0.037 * Math.sin(i * P / 18)]), [], { pic: dial });
      k.tube("brushed", [[x + a, b, z + 0.1905], [x + a, b, z + 0.193], [x + a, b, z + 0.194]], t => t === 1 ? 0.024 : 0.027, 32, { tint: hex("#adaea7") });
      k.tube("rubber", [[x + a, b, z + 0.194], [x + a, b, z + 0.206], [x + a, b, z + 0.209], [x + a, b, z + 0.21]], t => t === 1 ? 0 : t > 0.6 ? 0.021 : 0.024, 24, { tint: hex("#343536") });
      k.box("linen", x + a, b + 0.006, z + 0.21, 0.002, 0.013, 0.001, { tint: hex("#ead195") });
    }
    k.box("glow", x, y + 0.073, z + 0.191, 0.029, 0.012, 0.002, { tint: [0.98, 0.1, 0.015] });
  });
  const on = topOf(k, -2.752, y, -2.594);
  lay(k, on, () => k.at(-2.744, y, -2.594, -0.145, () => serve(R)));
}

/** A split roll in a paper boat. The pale cut in the top follows the sausage. */
function serve(R: RoomSet) {
  const { k } = R, rand = rng(703);
  const print = R.pic(0.22, 0.124, (g, w, h) => {
    g.fillStyle = "#ffefd2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c05542";
    for (let j = 0; j < 11; j++) for (let i = j % 2; i < 19; i += 2) g.fillRect(i * w / 19, j * h / 11, w / 19, h / 11);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = "#9761241e"; g.beginPath(); g.arc(rand() * w, rand() * h, 11 * rand(), 0, 7); g.fill();
    }
  }, 1150);
  shade(k, 0, 0, 0, 0.2, 0.097, 0, 0.76, 0.012);
  k.box("paper", 0, 0, 0, 0.2, 0.002, 0.095, { tint: hex("#e1c59c") });
  k.grid("pic", [[-0.062, 0.021], [-0.0475, 0.0024], [0.0475, 0.0024], [0.062, 0.021]].map(([z, h]) =>
    Array.from({ length: 13 }, (_, j): V3 => [(j - 6) / 60, h + (h > 0.01 ? Math.sin(j * 3.5 + z * 5) * 0.002 : 0), z])), { flip: true, pic: print });
  for (const s of [-1, 1]) {
    const edge = (j: number, h: number): V3 => [(j - 6) / 60, h, s * (h > 0.01 ? 0.0623 : 0.0478)];
    k.grid("paper", [0.002, 0.021].map(h => Array.from({ length: 13 }, (_, j) =>
      edge(j, h + (h > 0.01 ? Math.sin(j * 3.5 + s * 0.31) * 0.002 : 0)))), { tint: hex("#edd8b8"), flip: s < 0 });
  }
  for (const s of [-1, 1]) {
    const j = s > 0 ? 12 : 0;
    const edge = (u: number) => 0.021 + Math.sin(j * 3.5 + u * 0.31) * 0.002;
    k.grid("paper", [[-0.0478, 0.0478].map((z): V3 => [0.1 * s, 0.002, z]),
      [-1, 1].map((u): V3 => [0.1 * s, edge(u), u * 0.0623]),
      [-1, 1].map((u): V3 => [0.0996 * s, edge(u), u * 0.062]),
      [-0.0475, 0.0475].map((z): V3 => [0.0996 * s, 0.0024, z])], { tint: hex("#ecd8b5"), flip: s > 0 });
  }
  const bread = R.pic(0.21, 0.17, (g, w, h) => {
    const toast = g.createLinearGradient(0, 0, w, 0);
    for (const [t, c] of [[0, "#ffe8bf"], [0.12, "#ffa34d"], [0.2, "#f9c37d"], [0.27, "#ffd793"], [0.4, "#b06032"], [0.5, "#a45129"], [0.7, "#f5b858"], [0.88, "#e69040"], [1, "#ffe8bf"]] as const) toast.addColorStop(t, c);
    g.fillStyle = toast; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rand() > 0.55 ? "#6534164a" : "#fffcde87";
      g.fillRect(rand() * w, rand() * h, rand() * 3, 0.6 + rand() * 2.4);
    }
  }, 1140);
  const cols: number[] = [];
  k.grid("pic", Array.from({ length: 29 }, (_, j) => {
    const a = Math.max(0, Math.abs(j - 14) - 6) * P / 16, m = Math.cos(a);
    const x = Math.max(-1, Math.min(1, (j - 14) / 6)) * (0.061 + 0.022 * Math.sin(a));
    return Array.from({ length: 53 }, (_, i): V3 => {
      const t = 2 * P * i / 52, z = 0.038 * Math.sin(t), q = Math.abs(z);
      const toast = Math.max(0, Math.cos(t)) * Math.min(1, q / 0.018) * (0.75 + 0.15 * Math.cos(165 * x + 3 * t));
      const dark = (0.65 + Math.cos(t) * 0.34) * (1 - 0.22 * Math.sin(a) ** 2);
      cols.push(dark * (1.13 - 0.3 * toast), dark * (0.8 - 0.61 * toast), dark * (0.36 - 0.3 * toast));
      const h = Math.cos(t) > 0 && q < 0.018 ? 0.041 - Math.sqrt(Math.max(0, 0.0141 ** 2 - q * q)) : 0.025 + 0.025 * Math.cos(t);
      return [x, 0.0024 + 0.025 + m * (h - 0.025), z * m];
    });
  }), { pic: bread, cols });
  // The seeds sit on the two baked shoulders, clear of the cut.
  for (let i = 0; i < 36; i++) {
    const a = (0.64 + rand() * 0.55) * (i % 2 ? -1 : 1);
    const x = rand() * 0.117 - 0.0585, z = 0.038 * Math.sin(a), t = 0.4 + rand() * 2.4;
    const p = (s: number): V3 => {
      const Z = z + Math.sin(t) * s;
      return [x + Math.cos(t) * s, 0.02765 + 0.025 * Math.sqrt(1 - (Z / 0.038) ** 2), Z];
    };
    k.tube("paper", [-0.00185, -0.0007, 0.00065, 0.0018].map(p), u => u === 0 || u === 1 ? 0 : u < 0.5 ? 0.00082 : 0.00055, 6, { tint: hex(i % 3 ? "#ffdfa6" : "#e4b66e"), pc: true });
  }
  link(R, 0, 0.0433, 0, 0.014, 0.094, 50);
  for (const s of [-1, 1]) {
    const sauce = Array.from({ length: 79 }, (_, j): V3 => {
      const x = (j - 39) * 0.002, z = 0.0046 * s + 0.0065 * Math.sin(271 * x + 0.2 * s + 0.38 * Math.sin(x * 92));
      return [x, 0.0445 + Math.sqrt(0.014 ** 2 - z * z), z];
    });
    k.tube("gloss", sauce, t => 0.0006 + 0.00105 * Math.min(1, t * 22, (1 - t) * 22), 10, { tint: hex(s > 0 ? "#ffc42d" : "#b82716") });
  }
}
