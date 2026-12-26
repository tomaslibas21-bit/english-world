// The six tilted crates nearest the customer. Each kind has a skin, a profile and a way of lying on the pile.
import { rng, type V3 } from "../kit";
import { hex, type RoomSet } from "./set";

const TAU = 2 * Math.PI;
const kinds = ["avocado", "tomato", "lime", "onion", "potato", "mango"] as const;
export type Crop = typeof kinds[number];
const skins = [
  ["#324527", "#708239", "#27251c"], ["#b61f10", "#ff5920", "#8c2914"],
  ["#477512", "#adc43d", "#61731a"], ["#dfbf81", "#ffedc7", "#814c22"],
  ["#b78755", "#e7b670", "#5a3926"], ["#f29611", "#f7cd37", "#c23c1a"],
];

function skin(R: RoomSet, kind: number, version: number) {
  return R.pic(0.26, 0.146, (g, w, h) => {
    const r = rng(478 + version * 14 + kind * 213), [deep, light, spot] = skins[kind];
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, kind === 3 ? spot : deep); base.addColorStop(0.22, light);
    base.addColorStop(0.59, deep); base.addColorStop(1, spot);
    g.fillStyle = base; g.fillRect(-2, -2, w + 4, h + 4);
    if (kind === 3) {
      // The dry outer skin has narrow translucent ribs and a few darker tears.
      for (let i = 0; i < 232; i++) {
        const x = r() * w;
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + 4, h * 0.34, x - 5, h * 0.6, x + 1, h);
        g.strokeStyle = i % 2 ? "#83411a32" : "#fffbd340"; g.lineWidth = r() * 2.2; g.stroke();
      }
    } else {
      for (let i = 0; i < 15; i++) {
        const rad = (0.03 + 0.19 * r()) * w, u = rad + (w - rad * 2) * r(), v = r() * h;
        const blush = g.createRadialGradient(u, v, 0, u, v, rad);
        blush.addColorStop(0, (kind === 5 && i < 10 ? spot : i % 2 ? deep : light) + "bc");
        blush.addColorStop(1, deep + "00");
        g.fillStyle = blush; g.fillRect(u - rad, v - rad, rad * 2, rad * 2);
      }
    }
    for (let j = 0; j < 1850; j++) {
      const u = r() * w, v = r() * h, a = kind === 0 ? 2.1 : 0.9;
      g.fillStyle = j % 3 ? "#32150839" : "#ffeab050";
      g.fillRect(u, v, a * r() + 0.75, a * r() + 0.52);
      if (kind === 4 && j < 38) {
        g.fillStyle = "#ffda8b83"; g.fillRect(u - 1, v, 4, 3);
        g.fillStyle = "#613611c3"; g.fillRect(u, v - 1, r() * 3, 1 + r() * 2);
      }
    }
  }, 720, "skin" + kind + version);
}

interface Fruit { x: number; z: number; r: number }

/** Push neighbours apart, leaving the space for the price stick. */
function* fill(n: number, size: number, random: () => number) {
  const all: Fruit[] = Array.from({ length: n }, () => ({
    x: (random() - 0.5) * 0.67, z: (random() - 0.5) * 0.4, r: size * (0.84 + 0.28 * random()),
  }));
  const stick = { x: 0.2, z: -0.126, r: 0.006 };
  function separate(a: Fruit, b: Fruit, share: number) {
    const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz, gap = a.r + b.r;
    if (d2 >= gap * gap) return;
    const f = gap / Math.sqrt(d2) - 1;
    a.x += dx * f * share; a.z += dz * f * share;
    b.x -= dx * f * (1 - share); b.z -= dz * f * (1 - share);
  }
  for (let step = 0; step < 92; step++) {
    if (!(step % 16)) yield;
    for (let i = 0; i < n; i++) {
      const fruit = all[i];
      for (let j = 0; j < i; j++) separate(fruit, all[j], 0.5);
      separate(fruit, stick, 1);
      const w = 0.368 - fruit.r, d = 0.238 - fruit.r;
      fruit.x = Math.min(w, Math.max(-w, fruit.x));
      fruit.z = Math.min(d, Math.max(-d, fruit.z));
    }
  }
  return all;
}

type Mesh = V3[][];
/** How far to lower the next piece until it meets the triangles underneath. */
function rest(points: Mesh, floor: Mesh, side: number) {
  let high = -1;
  let left = 1, right = -1, near = 1, far = -1;
  for (const row of points) for (const p of row) {
    left = Math.min(left, p[0]); right = Math.max(right, p[0]);
    near = Math.min(near, p[2]); far = Math.max(far, p[2]);
  }
  function face(a: V3, b: V3, c: V3) {
    const u = b[0] - a[0], v = b[2] - a[2], p = c[0] - a[0], q = c[2] - a[2], det = u * q - v * p;
    if (side * det >= -1e-10) return;
    const x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]);
    const z0 = Math.min(a[2], b[2], c[2]), z1 = Math.max(a[2], b[2], c[2]);
    if (left > x1 || right < x0 || near > z1 || far < z0) return;
    for (const row of points) for (const point of row) {
      const x = point[0], y = point[1], z = point[2];
      if (x < x0 || z < z0 || x > x1 || z > z1) continue;
      const i = ((x - a[0]) * q - (z - a[2]) * p) / det;
      const j = ((z - a[2]) * u - (x - a[0]) * v) / det;
      if (i >= 0 && j >= 0 && i + j <= 1) high = Math.max(high, side * (a[1] + i * (b[1] - a[1]) + j * (c[1] - a[1]) - y));
    }
  }
  for (let j = 1; j < floor.length; j++) for (let i = 1; i < floor[j].length; i++) {
    const a = floor[j - 1], b = floor[j];
    face(a[i - 1], a[i], b[i - 1]); face(a[i], b[i], b[i - 1]);
  }
  return high;
}

export function* harvest(R: RoomSet, crop: Crop, x: number, y: number, z: number) {
  const kind = kinds.indexOf(crop);
  const k = R.k, random = rng(528 + kind * 532);
  const size = [0.05, 0.045, 0.032, 0.047, 0.05, 0.054][kind];
  const all = yield* fill(Math.round(0.091 / (size * size)), size, random);
  const floor = Array.from({ length: 8 }, (_, j) => Array.from({ length: 12 }, (_, i): V3 => {
    const u = i / 11 * 2 - 1, v = 1 - 2 * j / 7;
    const mound = (1 - u * u) * (1 - v * v);
    return [u * 0.371, -0.08 - v * 0.077 + 0.045 + mound * (0.027 + 0.012 * random()), v * 0.241];
  }));
  const meshes: (Fruit & { rows: Mesh; height: number })[] = [];
  const draw: ((phone: boolean) => void)[] = [];
  // The six piles used to occupy one turn. Restore the transform before pausing between fruit.
  const here = (f: () => void) => k.at(x, y, z, 0, f);
  {
    // A darker layer below the fruit, with the shade of each piece in the hollows.
    const bottom = R.pic(0.742, 0.482, (g, w, h) => {
      g.scale(w / 0.742, h / 0.482); g.translate(0.371, 0.241);
      const q = rng(kind + 345), [base, light] = skins[kind];
      g.fillStyle = "#201509"; g.fillRect(-0.4, -0.26, 0.8, 0.52);
      for (let j = 0; j < 1 + 0.52 / (1.55 * size); j++) for (let i = 0; i < 1 + 0.78 / (1.76 * size); i++) {
        const u = -0.39 + (i * 1.76 + 0.9 * (j % 2) + q() * 0.34) * size, v = -0.26 + (1.55 * j + q() * 0.4) * size;
        const gradient = g.createRadialGradient(u - 0.28 * size, v - 0.32 * size, 0, u, v, size);
        gradient.addColorStop(0, light); gradient.addColorStop(0.55, base); gradient.addColorStop(1, "#261704");
        g.fillStyle = gradient; g.beginPath(); g.arc(u, v, size, 0, TAU); g.fill();
      }
      g.fillStyle = "#1d0e006a"; g.fillRect(-0.4, -0.26, 0.8, 0.52);
      for (const { x, z, r } of meshes) {
        const grad = g.createRadialGradient(x, z, 0, x, z, r * 1.4);
        grad.addColorStop(0, "#0b0400"); grad.addColorStop(0.44, "#120500b4"); grad.addColorStop(1, "#220c0000");
        g.fillStyle = grad; g.fillRect(x - r * 1.4, z - r * 1.4, 2.8 * r, 2.8 * r);
      }
    }, 560);
    here(() => k.grid("pic", floor, { pic: bottom, lm: 8, cols: Array(12 * 8 * 3).fill(1) }));
    // Roll the upper layer into hollows between neighbours before testing the actual skins.
    function settle(x: number, z: number, r: number) {
      let best = Infinity, u = x, v = z;
      for (const step of [r, r * 0.47, r * 0.23, r * 0.11]) {
        const a = u, b = v;
        for (let j = 0; j < 9; j++) {
          const X = a + (j ? step * Math.cos(j * TAU / 8) : 0), Z = b + (j ? step * Math.sin(j * TAU / 8) : 0);
          if (Math.abs(X) > 0.35 - r || Math.abs(Z) > 0.218 - r || Math.hypot(X - 0.2, Z + 0.126) < r + 0.016) continue;
          let top = r;
          for (const f of meshes) {
            const h = (r + f.r) ** 2 - (X - f.x) ** 2 - (Z - f.z) ** 2;
            if (h > 0) top = Math.max(top, f.height + Math.sqrt(h));
          }
          const level = top + Z * 0.31;
          if (level < best) { best = level; u = X; v = Z; }
        }
      }
      if (best < 3.65 * r) one({ x: u, z: v, r }, true);
    }
    function one({ x, z, r }: Fruit, above: boolean) {
      const turn = random() * TAU, tilt = random();
      const lean = crop === "mango" ? (tilt - 0.31) * 2.67 : (tilt - 0.21) * (crop === "tomato" ? 1.24 : 1.9);
      const c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(lean), b = Math.sin(lean);
      const back = z < -0.034 && !above;
      const m = [9, 10, 8, 11, 11, 10][kind] - (back ? 2 : 0), n = [5, 6, 5, 6, 5, 5][kind] - (back ? 1 : 0);
      const width = r * ((crop === "potato" ? 0.884 : 0.932) + 0.088 * random()), tall = r * [1.034, 0.83, 0.97, 0.94, 0.739, 1.11][kind];
      const to = (u: number, v: number, w: number): V3 => {
        const t = v * b + w * a;
        return [x + u * c + t * s, v * a - w * b, z - u * s + t * c];
      };
      const cols: number[] = [];
      const point = (u: number, j: number, paint: boolean) => {
        const angle = -u * TAU, t = j / n * Math.PI;
        const h = -Math.cos(t), rise = Math.sin(t);
        const bump = 1 + (kind === 4 ? 0.039 : 0.028) * Math.sin(3 * angle + 2 * t + turn);
        const taper = kind === 0 ? 0.855 - 0.298 * h : kind === 5 ? 0.894 + 0.183 * h : 0.991;
        const d = rise * bump * taper;
        let v = tall * h;
        if (kind === 3) v *= 1 - 0.12 * Math.max(0, 1 - Math.abs(j - n + 1));
        if (kind === 1) v *= 1 - 0.26 * Math.max(0, j - n + 1) ** 2;
        const curve = crop === "mango" ? -0.216 * h * h : 0;
        const p = to(width * (d * Math.cos(angle) + curve), v, r * d * Math.sin(angle));
        const l = 0.63 + 0.47 * (p[1] / r + 0.22) + Math.cos(angle * 4 + t) * 0.046;
        if (paint) cols.push(l, l, l);
        return p;
      };
      const rows = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: m + 1 }, (_, i) => point(i / m, j, true)));
      // Keep the outside of each skin inside the slats.
      for (const row of rows) for (const p of row) {
        p[0] = Math.max(-0.368, Math.min(0.368, p[0]));
        p[2] = Math.max(-0.238, Math.min(0.238, p[2]));
      }
      let height = rest(rows, floor, 1);
      for (const f of meshes) {
        if ((x - f.x) ** 2 + (z - f.z) ** 2 > (r + f.r + 0.006) ** 2) continue;
        height = Math.max(height, rest(rows, f.rows, 1), rest(f.rows, rows, -1));
      }
      if (above && height + 0.32 * z > r * 2.7) return;
      if (height + r > 0.225 && Math.abs(z + 0.12) < r + 0.009 && Math.abs(x - 0.2) < 0.11 + r) return;
      for (const row of rows) for (const v of row) v[1] += height;
      meshes.push({ x, z, r, rows, height });
      // Darken the side by the fruit next to it.
      for (const f of meshes) {
        if (f.rows === rows || (x - f.x) ** 2 + (z - f.z) ** 2 > (r + f.r + 0.024) ** 2) continue;
        let slot = 0;
        for (const row of rows) for (const [u, v, w] of row) {
          const d = ((u - f.x) ** 2 + (v - f.height) ** 2 + (w - f.z) ** 2) / (f.r * f.r);
          const shade = Math.min(1, 0.33 + 0.33 * d);
          for (let i = 0; i < 3; i++) cols[slot++] *= shade;
        }
      }
      // The bake already shades the hollows. Keep some light coming back off the wood.
      for (let i = 0; i < cols.length; i++) cols[i] = Math.min(1.38, 0.27 + 0.97 * cols[i]);
      const tone = 0.79 + 0.36 * random();
      k.grid(kind === 1 || kind === 2 || kind === 5 ? "pic-gloss" : "pic", rows, { tint: [tone, tone * (0.93 + random() * 0.17), tone * (0.82 + random() * 0.21)], cols, lm: 7, pic: skin(R, kind, Math.floor(random() * 3)) });
      // Keep the settled mesh to pack the light. Add points on the exposed arcs only
      // when we know how large the screen is.
      const piece = k.pieces[k.pieces.length - 1];
      draw.push(phone => {
        // Only a few texels wrap round a fruit. Bring the two edges of
        // the light together and let all the points at a pole agree.
        const join = (st: number[], wide: number) => {
          const last = st.length / (2 * wide) - 1;
          for (let j = 0; j <= last; j++) for (let i = 0; i < wide; i++) {
            const a = 2 * (j * wide + i);
            const edge = Math.min(1, Math.min(i, wide - 1 - i) * 7 / (wide - 1));
            st[a] = j === 0 || j === last ? 0.5 : 0.5 + (st[a] - 0.5) * edge;
          }
        };
        if (phone && (back || (!above && z < 0.072))) {
          join(piece.st, m + 1);
          return;
        }
        const M = phone ? 14 : back ? 12 : crop === "mango" ? 26 : Math.round(16 + 97 * r);
        const N = phone ? 8 : back ? 7 : crop === "mango" ? 14 : 11;
        const colours: number[] = [], st: number[] = [];
        const neighbours = meshes.filter(f => f.rows !== rows && (x - f.x) ** 2 + (z - f.z) ** 2 < (r + f.r + 0.01) ** 2);
        const smooth = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: M + 1 }, (_, i) => {
          const u = i * m / M, v = j * n / N, a = Math.min(m - 1, Math.floor(u)), b = Math.min(n - 1, Math.floor(v));
          const f = u - a, g = v - b;
          const blend = (A: number, B: number, C: number, D: number) => f + g < 1 ? A + (B - A) * f + (C - A) * g : D + (B - D) * (1 - g) + (C - D) * (1 - f);
          const t = 3 * (b * (m + 1) + a), s = t + 3 * (m + 1);
          const light = blend(cols[t], cols[t + 3], cols[s], cols[s + 3]);
          colours.push(light, light, light);
          // Interpolate the old light between the original points.
          const h = 2 * a, l = 2 * (m + 1) * b + 1;
          st.push(piece.st[h] + f * (piece.st[h + 2] - piece.st[h]), piece.st[l] + g * (piece.st[l + 2 * (m + 1)] - piece.st[l]));
          const p = point(i / M, v, false);
          p[1] += height;
          // The skin stays flat where it bears on the crate or another fruit.
          let free = Math.min(1, Math.max(0, (p[1] - height + r) / (0.44 * r)));
          for (const other of neighbours) {
            const d = ((p[0] - other.x) ** 2 + (p[1] - other.height) ** 2 + (p[2] - other.z) ** 2) / (other.r * other.r);
            free = Math.min(free, Math.max(0, (d - 1.1) * 2.8));
          }
          for (let c = 0; c < 3; c++) {
            const original = blend(rows[b][a][c], rows[b][a + 1][c], rows[b + 1][a][c], rows[b + 1][a + 1][c]);
            p[c] = original + (p[c] - original) * free;
          }
          p[0] = Math.max(-0.368, Math.min(0.368, p[0]));
          p[2] = Math.max(-0.238, Math.min(0.238, p[2]));
          return p;
        }));
        k.grid(piece.mat, smooth, { ...piece.o, cols: colours });
        const q = k.pieces.pop()!;
        join(st, M + 1);
        Object.assign(piece, { pos: q.pos, nor: q.nor, uv: q.uv, st, idx: q.idx, wide: q.wide, o: q.o });
      });
      const tip = crop === "tomato" ? 0.74 : 1, [tx, ty, tz] = rows[n][0];
      const crown = (u: number, v: number, w: number): V3 => {
        const p = to(r * u, tall * (v - tip), r * w);
        return [tx + p[0] - x, ty + p[1], tz + p[2] - z];
      };
      if (kind === 1) {
        const rim = Array.from({ length: 11 }, (_, i): V3 => {
          const t = i * TAU / 10, q = i % 2 ? 0.12 : 0.42;
          return crown(q * Math.cos(t), i % 2 ? 0.823 : 0.97, q * Math.sin(t));
        });
        k.grid("corona", [rim.map(() => crown(0, 0.751, 0)), rim], { tint: hex("#4c6622"), lm: 3 });
      } else if (kind === 3) {
        k.grid("corona", [0.88, 1.08, 1.19].map((v, j) => Array.from({ length: 6 }, (_, i) => {
          const t = i * TAU / 5 + v, q = [0.226, 0.074, 0.12][j];
          return crown(Math.cos(t) * q + j * 0.027, v + (i % 3) * j * 0.023, Math.sin(t) * q);
        })), { tint: hex("#ae7840"), lm: 2, shade: [0.7, 1.1, 0.47, 1, 0.8, 0.7] });
      }
      if (kind !== 3 && kind !== 4 && (!back && (kind !== 2 || above))) {
        if (above && (crop === "lime" || crop === "mango") && Math.abs(lean) < 0.6 && height + z * 0.32 > 0.066) {
          for (const sign of [-1, 1]) {
            const len = sign === 1 ? 1.55 : 1.15;
            k.grid("corona", [0, 0.22, 0.53, 0.81, 1].map(t => [-1, 0, 1].map(u => {
              const curl = Math.sin(t * Math.PI);
              return crown(0.024 + sign * t * len, 1.017 + curl * 0.27 - 0.08 * Math.abs(u) * curl + t * 0.18, u * 0.34 * curl - t * 0.38);
            })), { tint: hex(sign === 1 ? "#447a21" : "#6e912b"), lm: 4, shade: [0.61, 1.28, 0.87] });
          }
        }
        k.tube("corona", [crown(0, tip - 0.06, 0), crown(0.045, tip + (kind === 1 ? 0.29 : 0.033), 0)], t => (0.0039 - t * 0.001), 5, { tint: hex(kind === 1 ? "#4c6622" : "#71512c"), lm: 2 });
      }
    }
    for (const f of all) { here(() => one(f, false)); yield; }
    for (let i = 0; i < all.length * 0.26; i++) {
      const x = (random() - 0.5) * 0.58, z = (random() - 0.5) * 0.315, r = size * (0.86 + random() * 0.19);
      if (Math.hypot(x - 0.2, z + 0.126) > r + 0.02) { here(() => settle(x, z, r)); yield; }
    }
  }
  return function* (phone: boolean) {
    for (const shape of draw) { here(() => shape(phone)); yield; }
    draw.length = 0;
  };
}
