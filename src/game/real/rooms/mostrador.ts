// The last customer left these things here. Each takes the light of the counter just below it.
import { rng, type Kit, type Piece, type RGB } from "../kit";
import { hex, type Draw, type RoomSet } from "./set";
import { curve } from "./shapes";
import { shade } from "./years";

export type Print = ReturnType<RoomSet["pic"]>;

/** The top under a point, in the same frame as the things to go on it. */
export function topOf(k: Kit, x: number, y: number, z: number) {
  const [X, Y, Z] = k.place([x, y, z]).p;
  for (let i = k.pieces.length - 1; i >= 0; i--) {
    const p = k.pieces[i], a = p.pos;
    if (p.o.gone || a.length !== 12 || p.nor[1] < 0.999 || Math.abs(a[1] - Y) > 0.0001) continue;
    const inside = (j: number) => {
      const u = a[j] - a[0], v = a[j + 2] - a[2], q = u * (X - a[0]) + v * (Z - a[2]);
      return q >= 0 && q <= u * u + v * v;
    };
    if (inside(3) && inside(6)) return p;
  }
  throw Error(`No counter at ${X}, ${Y}, ${Z}`);
}

/** Lay small things over a rectangular face, including one turned with the desk. */
export function lay(k: Kit, on: Piece, draw: () => void) {
  const at = k.pieces.length, a = on.pos;
  draw();
  const axis = (i: number) => {
    const x = a[i] - a[0], y = a[i + 1] - a[1], z = a[i + 2] - a[2], d = x * x + y * y + z * z;
    return (v: number[], j: number) => Math.min(1, Math.max(0, ((v[j] - a[0]) * x + (v[j + 1] - a[1]) * y + (v[j + 2] - a[2]) * z) / d));
  };
  const u = axis(3), v = axis(6);
  for (const p of k.pieces.splice(at)) {
    for (let i = 0, j = 0; i < p.pos.length; i += 3) {
      p.st[j++] = u(p.pos, i);
      p.st[j++] = v(p.pos, i);
    }
    // A flat counter sees more of the window than the sides of a packet do.
    if (p.pos.length === 12 && !p.mat.startsWith("pane") && p.mat !== "glow" && p.mat !== "pic-lit") {
      const t = 0.67 + 0.33 * Math.max(0, p.nor[1]) + 0.07 * p.nor[0];
      p.o.lift = [t, t, t];
    }
    p.ring = false;
    k.loose.push({ p, on });
  }
}

/** Keep the old spots on the light map when changing the small things on a shelf. */
export function putAway(k: Kit, old: () => void) {
  const at = k.pieces.length;
  old();
  for (let i = at; i < k.pieces.length; i++) k.pieces[i].o.gone = true;
}

/** Lacquer, a brass clip, a metal point and three rings cut into the grip. */
export function biro(k: Kit, x: number, y: number, z: number, turn: number, body = hex("#193956")) {
  k.at(x, y, z, turn, () => {
    shade(k, 0, 0, 0, 0.147, 0.012, 0, 0.48, 0.005);
    const brass: RGB = [0.83, 0.63, 0.31], h = 0.0055;
    const part = (a: number, b: number, r: number, s = r, m = "brass", t = brass) =>
      k.tube(m, [[a, h, 0], [b, h, 0]], v => r + (s - r) * v, 12, { tint: t });
    part(-0.055, 0.064, h, 0.005, "lacquer", body);
    part(-0.07, -0.055, 0.0008, h, "brushed", [0.78, 0.76, 0.68]);
    for (const a of [-0.054, -0.05, -0.046, 0.026, 0.062]) part(a, a + 0.0016, 0.00565);
    part(0.064, 0.069, 0.005, 0.003);
    part(0.069, 0.0696, 0.003, 0);
    k.box("brass", 0.062, 0.0105, 0, 0.0035, 0.003, 0.004, { tint: brass, bevel: 0.0006 });
    k.box("brass", 0.045, 0.012, 0, 0.036, 0.0016, 0.004, { tint: brass, bevel: 0.0006, skip: "" });
  });
}

/** A transfer printed on the upper face of a card or a packet. */
export function label(k: Kit, pic: Print, x: number, y: number, z: number, w: number, d: number, gloss = false) {
  k.rect(gloss ? "pic-gloss" : "pic", [x - w / 2, y, z + d / 2], [w, 0, 0], [0, 0, -d], { pic, noCast: true });
}

export function code(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 0) {
  g.fillStyle = "#18202a";
  for (let i = 0; i < 80;) {
    const t = 1 + ((i * 13 + seed + i * i) % 4);
    g.fillRect(x + i * w / 80, y, t * w / 80, h);
    i += t + 1 + (i + seed) % 3;
  }
}

/** A sheet clipped to a pad, the spring bright at its worn edges. */
export function pad(R: RoomSet, x: number, y: number, z: number, rot: number, art: Draw, tint = hex("#234b48")) {
  const k = R.k;
  k.at(x, y, z, rot, () => {
    shade(k, 0, 0, 0, 0.24, 0.34, 0, 0.56, 0.013);
    k.box("lacquer", 0, 0, 0, 0.24, 0.006, 0.34, { bevel: 0.002, tint });
    k.box("paper", 0, 0.006, 0.006, 0.212, 0.004, 0.296, { tint: hex("#d3c8ac") });
    label(k, R.pic(0.21, 0.295, art, 1450), 0, 0.0104, 0.006, 0.21, 0.295);
    const t = { tint: hex("#c6c6bd"), bevel: 0.0013, skip: "" };
    k.box("brushed", 0, 0.006, -0.154, 0.083, 0.007, 0.021, t);
    k.tube("brushed", [[-0.037, 0.014, -0.15], [0.037, 0.014, -0.15]], 0.004, 12, t);
    k.box("brushed", 0, 0.0104, -0.137, 0.081, 0.003, 0.024, t);
    for (const s of [-1, 1]) k.box("rubber", 0.036 * s, 0.0104, -0.131, 0.012, 0.004, 0.013, { tint: hex("#202321"), bevel: 0.001 });
  });
}

/** What the customer sees of a desk screen. Vents above, leads under the hinge. */
export function screenBack(R: RoomSet, x: number, y: number, z: number, turn: number, w: number, up: number, airport = false) {
  const k = R.k, on = topOf(k, x, y, z), dark = hex("#25282b"), rim = hex("#4a4b4c"), port = hex("#141617");
  lay(k, on, () => k.at(x, y, z, turn, () => {
    const back = airport ? -0.034 : -0.03, h = airport ? 0.3 : w * 0.58, Y = up + h * 0.47;
    // The upper grille sits just proud of the curved back, with a bright edge above each slot.
    k.box("rubber", 0, up + h - 0.054, back - 0.002, w * 0.83, 0.032, 0.004, { tint: rim, bevel: 0.0015, skip: "s" });
    for (let i = 0; i < 38; i++) {
      const a = w * ((i - 18.5) * 0.021);
      k.rect("rubber", [a + 0.0027, up + h - 0.05, back - 0.0045], [-0.0054, 0, 0], [0, 0.023, 0], { tint: port });
    }
    const mass = airport ? -0.042 : -0.046;
    if (airport) k.box("lacquer", 0, up + 0.044, mass + 0.004, w * 0.53, 0.155, 0.008, { tint: dark, bevel: 0.003, skip: "s" });
    k.box("brushed", 0, Y - 0.056, mass - 0.014, 0.121, 0.112, 0.006, { tint: rim, bevel: 0.005, skip: "s" });
    for (const X of [-0.044, 0.044]) k.box("rubber", X, Y - 0.047, mass - 0.0055, 0.018, 0.094, 0.011, { tint: dark, skip: "ns" });
    for (const X of [-0.044, 0.044]) for (const H of [-0.039, 0.039]) {
      k.tube("brushed", [[X, Y + H, mass - 0.017], [X, Y + H, mass - 0.0195], [X, Y + H, mass - 0.02]], t => t === 1 ? 0 : 0.004, 10, { tint: hex("#a5a298") });
    }
    k.tube("brushed", [-0.043, -0.042, 0.042, 0.043].map(a => [a, Y, mass - 0.024]), t => t === 0 || t === 1 ? 0 : 0.012, 16, { tint: hex("#7e7d74") });
    const id = Math.round(500 + x * 41 - z * 3);
    const sticker = R.pic(0.071, 0.032, (g, a, b) => {
      g.fillStyle = "#dbd8cb"; g.fillRect(0, 0, a, b); code(g, 9, 8, a - 18, b * 0.43);
      g.font = "bold 12px monospace"; g.fillText("PC  " + id + "-14", 10, b - 6);
    }, 1560, "inventory" + id);
    k.rect("pic", [w * 0.45, up + 0.023, back - 0.0007], [-0.071, 0, 0], [0, 0.032, 0], { pic: sticker });
    for (const s of [-1, 1]) {
      k.box("rubber", s * 0.084, up + 0.022, (back + mass - 0.013) / 2, 0.02, 0.019, back - mass + 0.013, { tint: dark, bevel: 0.002, skip: "" });
      const lead: [number, number, number][] = [[s * 0.084, up + 0.022, mass - 0.006], [s * 0.084, up + 0.009, -0.049], [s * 0.078, up - 0.004, -0.051], [s * (0.051 + s * 0.009), up * 0.64, -0.059], [s * (0.046 + s * 0.009), 0.027, -0.091], [s * 0.05, 0.014, -0.119], [s * 0.057, 0.004, -0.135]];
      k.tube("rubber", curve(lead, 3), 0.003, 8, { tint: port });
      k.lathe("rubber", s * 0.057, 0, -0.135, [[0.014, 0], [0.013, 0.003], [0.009, 0.004], [0, 0.003]], 14, { tint: rim });
    }
  }));
}

/** A carbon copy. Pressed pencil marks show up in the sheet below. */
export function docket(title: string, place: string, rows: string[], number: string, ink: string): Draw {
  return (g, w, h) => {
    g.scale(w / 300, h / 420);
    g.fillStyle = "#fffcf0"; g.fillRect(0, 0, 300, 420);
    g.fillStyle = ink; g.fillRect(0, 0, 10, 420); g.fillRect(23, 24, 259, 4);
    g.font = "bold 12px sans-serif"; g.fillText(place, 24, 47, 184);
    g.font = "bold 14px monospace"; g.fillStyle = "#a3442d"; g.fillText(number, 218, 48, 65);
    g.font = "bold 23px sans-serif"; g.fillStyle = ink; g.fillText(title, 23, 83, 259);
    for (const [j, text] of rows.entries()) {
      const y = 114 + j * 41;
      g.fillStyle = "#63716c"; g.font = "bold 10px sans-serif"; g.fillText(text, 24, y);
      g.fillStyle = "#c5c6bc"; g.fillRect(24, y + 23, 256, 1.4);
      if (j === 0 || j === 2 || j === 3) {
        g.strokeStyle = "#31466c"; g.lineWidth = 1.4; g.beginPath();
        for (let i = 0; i < 80; i++) {
          const t = Math.sin(i * 0.53 + j) * Math.sin(i * 2.9) * (1 + Math.cos(i * 0.13));
          g.lineTo(32 + i * (1.45 + j * 0.38) + t * 3, y + 17 + 5.2 * t - 0.046 * i);
        }
        g.stroke();
      }
    }
    code(g, 26, 370, 97, 30, 7); g.font = "10px sans-serif";
    g.fillText("Copia", 249, 397);
  };
}

/** Change the print without changing the piece, including the curl of a receipt. */
export function cover(p: Piece, art: Print, mat = "pic") {
  p.mat = mat;
  p.o.pic = art;
  p.uv = p.st.map((v, i) => {
    const j = i % 2;
    return art[j] + v * (art[j + 2] - art[j]);
  });
}

/** A sale on the customer display and a short roll of thermal paper. */
export function sale(R: RoomSet, start: number, x: number, y: number, z: number, number: string, total: string, shop: string, turn = 0) {
  const { k } = R;
  const fixed = k.pieces.slice(start);
  const oldLead = fixed.find(p => p.mat === "rubber" && p.wide === 6);
  if (oldLead) oldLead.o.gone = true;
  lay(k, topOf(k, x, y, z), () => k.at(x, y, z, turn, () => {
    // Power comes out below the vents and down through the counter.
    const dark = hex("#252529");
    for (let i = 0; i < 13; i++) k.rect("rubber", [-0.155 + i * 0.01, 0.033, 0.2006], [0.004, 0, 0], [0, 0.032, 0], { tint: dark });
    k.box("rubber", -0.087, 0.012, 0.206, 0.022, 0.018, 0.012, { bevel: 0.002, tint: dark });
    k.tube("rubber", curve([[-0.087, 0.021, 0.212], [-0.09, 0.018, 0.226], [-0.11, 0.006, 0.234], [-0.145, 0.004, 0.235], [-0.166, 0.004, 0.231]], 5), 0.0032, 8, { tint: dark });
    k.lathe("rubber", -0.167, 0, 0.231, [[0.013, 0], [0.013, 0.003], [0.009, 0.005], [0, 0.005]], 16, { tint: dark });
    for (const a of [-0.188, 0.188]) for (const b of [0.014, 0.081]) {
      k.tube("brushed", [[a, b, 0.2], [a, b, 0.201], [a, b, 0.202]], t => t === 1 ? 0 : 0.003, 10, { tint: hex("#aaa79c") });
    }
  }));
  bill(R, fixed, number, total, shop);
}

export function bill(R: RoomSet, fixed: Piece[], number: string, total: string, shop: string) {
  for (const p of fixed) {
    if (p.mat === "steel" && p.o.tint) p.mat = "lacquer";
    if (p.mat === "glow" && p.pos.length === 12) {
      const narrow = p.w < 0.1;
      const pic = R.pic(narrow ? 0.064 : 0.11, 0.03, (g, w, h) => {
        g.fillStyle = "#132b28"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#94ffd5"; g.font = "bold " + Math.floor(h * 0.62) + "px monospace"; g.textAlign = "center";
        g.fillText(narrow ? "TARJETA" : total, w * 0.5, h * 0.73, w * 0.87);
      }, 1760, narrow ? "tarjeta" : "total");
      cover(p, pic, "pic-lit"); p.o.tint = [0.35, 0.58, 0.43];
    }
    if (p.mat === "linen" && p.wide === 2 && p.pos.length === 18) {
      p.o.pc = false;
      cover(p, R.pic(0.056, 0.064, (g, w, h) => {
        g.fillStyle = "#f4f0e2"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#48403a"; g.font = "bold 12px monospace"; g.fillText(shop, 7, 17, w - 14);
        g.font = "11px monospace"; g.fillText(number, 7, 34); g.fillText(total, 7, 51);
        code(g, 9, 62, w - 18, h * 0.21, 13);
      }, 1660, "ticket" + number));
      p.o.tint = [1, 1, 1];
      // The paper used to be double sided. Give the print a plain back.
      const back = { ...p, mat: "plain", o: { tint: hex("#ede4d2"), noCast: true },
        pos: p.pos.map((v, i) => v - p.nor[i] * 0.00023),
        nor: p.nor.map(v => -v), idx: p.idx.slice().reverse() };
      R.k.loose.push({ p: back, on: p });
    }
  }
}

/** A thick glazed rim. Only a narrow line of bubbles left on the coffee. */
export function coffee(R: RoomSet, x: number, y: number, z: number, turn: number, tint: RGB, saucer = false) {
  const { k } = R, b = saucer ? 0.008 : 0;
  lay(k, topOf(k, x, y, z), () => k.at(x, y, z, turn, () => {
    if (saucer) k.lathe("gloss", 0, 0, 0, [[0.033, 0], [0.038, 0.001], [0.055, 0.005], [0.073, 0.013], [0.074, 0.0145], [0.073, 0.016], [0.065, 0.014], [0.049, 0.009], [0.034, b], [0, b]], 40, { tint });
    k.lathe("gloss", 0, b, 0, [[0.021, 0], [0.023, 0.001], [0.023, 0.005], [0.029, 0.012], [0.035, 0.024], [0.039, 0.038], [0.042, 0.053], [0.043, 0.061], [0.0426, 0.0625], [0.041, 0.0632], [0.0397, 0.0626], [0.039, 0.061], [0.038, 0.052], [0.037, 0.048]], 40, { tint });
    k.tube("gloss", curve([[0.041, b + 0.05, 0], [0.057, b + 0.055, 0], [0.064, b + 0.048, 0], [0.062, b + 0.033, 0], [0.051, b + 0.023, 0], [0.034, b + 0.024, 0]], 5), u => 0.0044 + Math.pow(u * 2 - 1, 6) * 0.002, 12, { tint });
    const crema = R.pic(0.077, 0.077, (g, w, h) => {
      const r = rng(33);
      g.scale(w / 180, h / 180); g.translate(90, 90);
      const pool = g.createRadialGradient(0, 0, 0, 0, 0, 90);
      pool.addColorStop(0, "#552410"); pool.addColorStop(0.85, "#371307"); pool.addColorStop(0.97, "#d5893d"); pool.addColorStop(1, "#773416");
      g.fillStyle = pool; g.fillRect(-90, -90, 180, 180);
      for (let i = 0; i < 215; i++) {
        const a = i < 135 ? 2 * r() : 6.28 * r(), d = 86 - r() * r() * (i < 135 ? 19 : 6);
        g.fillStyle = "#ebac6099"; g.beginPath(); g.arc(d * Math.cos(a), d * Math.sin(a), r() * 2.4, 0, 7); g.fill();
      }
    }, 2180);
    k.poly("pic-gloss", [0, b + 0.05, 0], [1, 0, 0], [0, 0, -1], Array.from({ length: 40 }, (_, i): [number, number] => [0.0375 * Math.cos(i * Math.PI / 20), 0.0375 * Math.sin(i * Math.PI / 20)]), [], { pic: crema });
  }));
}

/** A pen on a long cord, capped with brass. */
export function deskPen(k: Kit, x: number, y: number, z: number, turn: number) {
  const dark = hex("#28303a");
  k.at(x, y, z, turn, () => {
    k.lathe("brass", 0, 0, 0, [[0.033, 0], [0.034, 0.003], [0.033, 0.006], [0.018, 0.012], [0.012, 0.016], [0.01, 0.034], [0.009, 0.036], [0, 0.036]], 22, { tint: hex("#c69749") });
    k.lathe("rubber", 0, 0.036, 0, [[0.007, 0], [0.006, 0.001], [0, 0.001]], 16, { tint: dark });
    biro(k, 0.175, 0, 0.078, -0.16, hex("#1d3454"));
    const cable = curve([[0, 0.036, 0], [0.006, 0.043, 0.002], [0.015, 0.044, 0.003], [0.036, 0.028, 0.009], [0.05, 0.01, 0.015], [0.065, 0.0016, 0.022], [0.094, 0.0016, 0.013], [0.144, 0.0016, 0.001], [0.203, 0.0016, 0.004], [0.253, 0.0016, 0.021], [0.27, 0.0016, 0.044], [0.269, 0.0016, 0.07], [0.257, 0.003, 0.085], [0.243, 0.0055, 0.089]], 4);
    for (const p of cable) p[1] = Math.max(0.0015, p[1]);
    k.tube("rubber", cable, 0.0015, 7, { tint: dark });
  });
}
