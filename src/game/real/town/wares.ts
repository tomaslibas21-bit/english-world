// The things beside the speaker. Front is +z. Use the same coloured surfaces
// as the town's boats and the same bicycle that goes round the western blocks.
import { DARK, STEEL, RUBBER, hex, mul, type N3, type RGB } from "../life/wheel-kit";
import { bicycle } from "../life/wheel-shapes";
import { Shapes } from "../sea/boats";

const oak = hex("#a87447"), gold = hex("#e4a048"), red = hex("#b43228"), blue = hex("#245573");
const white = hex("#fff3d4"), half = Math.PI / 2;
function bar(s: Shapes, a: N3, b: N3, r: number, c: RGB) { s.tube([a, b], r, c, 0.6, 8, 0, 1); }

function easel(s: Shapes, kind?: string) {
  for (const sign of [-1, 1]) s.box(sign * 0.235, 0.77, 0, 0.05, 1.55, 0.055, oak, 0.6, 0.003, [0, 0, sign * 0.16]);
  s.box(0, 0.75, -0.216, 0.05, 1.56, 0.045, oak, 0.6, 0.002, [0.28, 0, 0]);
  s.box(0, 1.41, 0, 0.059, 0.55, 0.05, oak);
  s.box(0, 0.774, 0.081, 0.88, 0.045, 0.15, oak);
  s.box(0, 1.42, 0.062, 0.19, 0.043, 0.12, oak);
  s.box(0, 1.10, 0.058, 0.8, 0.60, 0.055, white);
  // Washes of sky and water. Each dab is a little nearer the front of the canvas.
  let z = 0.086;
  function paint(c: RGB, x: number, y: number, w: number, h: number, top = w, dx = 0) {
    z += 0.00015;
    s.grid([[[x - w/2, y, z], [x + w/2, y, z]], [[x + dx - top/2, y + h, z], [x + dx + top/2, y + h, z]]], c, 1, true);
  }
  paint(hex("#80bfd2"), 0, 0.82, 0.76, 0.56);
  paint(hex("#f7cd96"), 0, 1.02, 0.76, 0.127);
  for (const x of [-0.25, 0.21]) paint(white, x, 1.285 + x * 0.16, 0.19, 0.027, 0.074, -0.019);
  paint(blue, 0, 0.82, 0.76, 0.223);
  for (let i = 0; i < 16; i++) paint(i % 2 ? white : hex("#64babc"), 0.29 * Math.sin(i * 42), 0.83 + i * 0.012, 0.098, 0.006, 0.07, 0.012);
  if (kind === "boats") {
    for (const [x, y, k] of [[0.199, 1, 0.71], [-0.154, 0.923, 1]]) {
      paint(red, x, y, 0.232 * k, 0.052 * k, 0.32 * k);
      paint(DARK, x, y + 0.05 * k, 0.012, 0.30 * k);
      paint(white, x - 0.083 * k, y + 0.073 * k, 0.137 * k, 0.256 * k, 0, 0.067 * k);
      paint(white, x + 0.071 * k, y + 0.084 * k, 0.104 * k, 0.208 * k, 0, -0.058 * k);
    }
  } else {
    paint(hex("#425342"), 0.10, 0.954, 0.56, 0.1, 0.36, 0.098);
    paint(white, 0.07, 1.026, 0.142, 0.221, 0.084);
    paint(red, 0.07, 1.107, 0.123, 0.063, 0.104);
    paint(DARK, 0.07, 1.035, 0.039, 0.063);
    paint(DARK, 0.07, 1.242, 0.154, 0.022);
    paint(gold, 0.07, 1.264, 0.074, 0.056);
    paint(red, 0.07, 1.32, 0.132, 0.054, 0.005);
  }
  for (let i = 0; i < 4; i++) s.lathe([-0.34 + 0.045 * i, 0.802, 0.121], [[0.019, 0], [0.016, 0.049], [0, 0.049]], [red, blue, gold, white][i], 0.5, 8);
}

function cart(s: Shapes, kind?: string) {
  const cider = kind === "cider", enamel = cider ? hex("#316549") : red;
  for (const x of [-0.327, 0.327]) {
    s.lathe([x, 0.19, 0], [[0.157,-0.032],[0.183,-0.032],[0.19,0],[0.183,0.032],[0.157,0.032],[0.157,-0.032]], RUBBER, 0.7, 24, [half,0,0]);
    s.lathe([x, 0.19, 0], [[0,-0.022],[0.16,-0.022],[0.16,0.022],[0,0.022]], white, 0.4, 20, [half,0,0]);
    s.lathe([x, 0.19, 0.025], [[0.057,0],[0.046,0.014],[0,0.02]], STEEL, 0.35, 12, [half,0,0]);
  }
  s.box(0, 0.544, 0, 0.973, 0.435, 0.516, enamel);
  s.box(0, 0.784, 0, 1.08, 0.055, 0.61, STEEL);
  for (const y of [0.38, 0.715]) s.box(0, y, 0.26, 0.94, 0.019, 0.009, gold);
  for (const x of [-0.44, 0.44]) bar(s, [x,0.8,-0.172], [x,1.53,-0.172], 0.019, STEEL);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.13, c = i % 2 ? white : enamel;
    s.box(x, 1.518, 0, 0.131, 0.036, 0.748, c, 0.8, 0, [0.13,0,0]);
    s.box(x, 1.431, 0.365, 0.131, 0.084, 0.018, c);
  }
  if (cider) {
    // Brass-banded cider barrel, tap, a stack of cups and some apples.
    s.lathe([-0.171, 0.812, 0], [[0.14,0],[0.173,0.205],[0.14,0.44],[0,0.44]], oak, 0.6, 20);
    for (const y of [0.874,1.182]) s.lathe([-0.171,y,0], [[0.158,-0.021],[0.159,0.021]], gold, 0.4, 20);
    s.tube([[-0.171,0.954,0.14],[-0.171,0.954,0.238],[-0.171,0.912,0.24]], 0.018, STEEL, 0.3, 7, 0, 6);
    bar(s,[-0.171,0.954,0.197],[-0.171,1.012,0.197],0.014,red);
    for (let i = 0; i < 5; i++) s.lathe([0.219,0.812 + i * 0.022,-0.065], [[0.04,0],[0.062,0.127],[0.064,0.137],[0.054,0.137]], white, 0.7, 12);
    for (let i = 0; i < 3; i++) s.lathe([0.142 + i * 0.11,0.86,0.142], [[0,-0.048],[0.047,-0.02],[0.052,0.01],[0.036,0.048],[0,0.04]], red, 0.5, 10);
  } else {
    for (const y of [1.077, 1.364]) {
      bar(s, [-0.448,y,-0.172], [0.448,y,-0.172], 0.012, STEEL);
      for (const x of [-0.278,0,0.278]) {
        bar(s, [x,y,-0.172], [x,y,0.082], 0.009, STEEL);
        const dough: N3[] = [[-0.085,-0.16], [0.087,-0.024], [0.102,-0.136], [0,-0.193], [-0.102,-0.136], [-0.087,-0.024], [0.085,-0.16]]
          .map(([u,v],i) => [x + u,y + v,0.018 + i * 0.009]);
        s.tube(dough, 0.022, hex("#d57528"), 0.6, 7, 0, 25);
        for (let i = 0; i < 5; i++) s.box(x + 0.04 * (i - 2),y - 0.193 + 0.011 * (i - 2) ** 2,0.067,0.008,0.012,0.006,white);
      }
    }
  }
}

function skateboard(s: Shapes) {
  // Curled ends, grip tape, maple ply, steel trucks and four amber wheels.
  const deck = (h: number) => Array.from({ length: 19 }, (_, i): N3[] => {
    const t = (i - 9) / 9, x = 0.407 * t, y = h + 0.079 * t ** 6, w = 0.103 * Math.sqrt(1 - t ** 12);
    return [[x,y+0.009,-w], [x,y,0], [x,y+0.009,w]];
  });
  const a = deck(0.103), b = deck(0.086);
  s.grid(a, (i) => i === 4 || i === 5 ? hex("#37a7ad") : DARK, 1, true);
  s.grid(b, red);
  for (const k of [0,2]) s.grid(a.map((p,i) => [p[k], b[i][k]]), gold);
  for (const x of [-0.248,0.248]) {
    s.box(x,0.067,0,0.057,0.058,0.076,STEEL);
    bar(s,[x,0.035,-0.103],[x,0.035,0.103],0.009,STEEL);
    for (const z of [-0.088,0.088]) s.lathe([x,0.035,z], [[0,-0.023],[0.031,-0.023],[0.035,-0.016],[0.035,0.016],[0.031,0.023],[0,0.023]],gold,0.65,12,[half,0,0]);
  }
}

function bucket(s: Shapes) {
  s.lathe([0,0,0], [[0,0],[0.127,0],[0.169,0.299],[0.161,0.299],[0.12,0.012],[0,0.012]], blue, 0.5, 24);
  s.lathe([0,0,0], [[0.173,0.283],[0.176,0.301],[0.159,0.301]], STEEL, 0.3, 24);
  s.lathe([0,0,0], [[0.154,0.24],[0,0.24]], hex("#4c8584"), 0.13, 24);
  s.tube([[-0.169,0.266,0],[-0.121,0.172,0.143],[0,0.151,0.163],[0.121,0.172,0.143],[0.169,0.266,0]],0.006,STEEL,0.3,6,0,14);
  for (const x of [-0.08,0.043]) {
    const y = 0.294 + x * 0.27;
    s.lathe([x,y,0],[[0.052,-0.083],[0.04,0],[0.013,0.071]],STEEL,0.28,12,[0,0,-0.42]);
    s.grid([[[x+0.018,y+0.06,0],[x+0.046,y+0.06,0],[x+0.055,y+0.056,0]],[[x-0.008,y+0.145,0],[x+0.058,y+0.112,0],[x+0.126,y+0.113,0]]],mul(blue,0.8));
  }
}

function seat(s: Shapes) {
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.15, 0.15]) bar(s,[x,0,z],[x,0.42,z],0.032,DARK);
    bar(s,[x,0.39,-0.17],[x,0.86,-0.24],0.027,DARK);
    s.box(x,0.408,0,0.062,0.048,0.46,DARK);
  }
  for (let i = -2; i <= 2; i++) s.box(0,0.446,i * 0.09,1.56,0.033,0.081, i % 2 ? oak : mul(oak,0.88));
  for (let i = 0; i < 3; i++) s.box(0,0.588 + i * 0.099,-0.165 - 0.015 * i,1.56,0.086,0.036,oak,0.6,0,[-0.15,0,0]);
}

function kite(s: Shapes, kind?: string) {
  const dragon = kind === "dragon", cloth = dragon ? hex("#26955e") : hex("#e5322d");
  // The two wings pitch back from the spine. A dragon has pointed wing tips.
  for (const sign of [-1, 1]) {
    const tip: N3 = [sign * (dragon ? 0.57 : 0.41), dragon ? 0.32 : 0.12, -0.085];
    const waist: N3 = dragon ? [sign * 0.32, -0.084, -0.04] : tip;
    s.grid([[[0,0.51,0],[0,0.12,0.052]], [tip,waist]], cloth);
    s.grid([[[0,0.12,0.052],[0,-0.51,0]], [waist,waist]], sign > 0 ? mul(cloth,0.62) : cloth);
    bar(s,[0,0.12,0.054],tip,0.008,oak);
    if (dragon) {
      s.grid([[waist,tip],[[sign * 0.51,-0.152,-0.08],tip]], gold);
      s.box(sign * 0.056,0.301,0.038,0.065,0.035,0.008,gold,0.5,0,[0,0,sign * 0.3]);
      s.box(sign * 0.056,0.301,0.045,0.011,0.038,0.009,DARK);
    }
  }
  bar(s,[0,-0.52,0.047],[0,0.52,0.047],0.007,white);
  const tail = (i: number): N3 => [0.102 * Math.sin(i*1.52),-0.51-i*0.164,0];
  s.tube([tail(0),tail(1),tail(2),tail(3),tail(4)],0.009,cloth,0.7,5,0,10);
  for (let i=1;i<=4;i++) {
    const [x,y] = tail(i);
    s.grid([[[x-0.083,y-0.045,0],[x-0.083,y+0.045,0]],[[x,y+0.005,0],[x,y-0.005,0]],
      [[x+0.083,y-0.045,0],[x+0.083,y+0.045,0]]],i%2 ? gold : white);
  }
}

const makers: Record<string, (s: Shapes, kind?: string) => void> = { kite, bread_bag: seat, easel, cart, skateboard, fish_bucket: bucket };
export function isWare(id: string) { return id === "bike" || Object.hasOwn(makers, id); }
export function wareShape(id: string, kind?: string) {
  if (id === "bike") {
    const k = kind === "small" ? 0.71 : 1;
    const bike = bicycle(false, k < 1 ? "#be3c25" : "#268582", 0.86, { slipped: kind === "chain" })
      .rotateY(half).scale(k,k,k);
    if (kind === "flat") {
      // Lower the front axle until the tyre spreads on the pavement.
      const a = bike.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const y = a.getY(i) - 0.041 * (a.getX(i) + 0.45) / 1.08;
        if (y < 0 && a.getX(i) > 0.3) a.setZ(i, a.getZ(i) * (1 - 14 * y));
        a.setY(i, Math.max(0, y));
      }
    } else if (kind === "small") {
      bike.rotateX(-1.32);
      bike.computeBoundingBox();
      bike.translate(0, -bike.boundingBox!.min.y, 0);
    }
    return bike;
  }
  const s = new Shapes(false);
  makers[id](s, kind);
  return s.merged(0);
}
