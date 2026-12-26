// A whitewashed light, its landing and the small keeper’s house.
import { keeper } from "../maple/s2-keeper";
import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { FARO, SEA, rocks } from "@/game/real/town/rocks";

type P = [number, number];
const WHITE: RGB = hex("#f7f1e4");
export function lighthouse(k: Kit) {
  const [x, z] = FARO, IR: RGB = hex("#202327"); rocks(k); keeper(k,x,z);
  // a round foot of granite with two steps, and the way down to the landing on the side of the town
  k.lathe("granite", x, 1.7, z, [[3.05, 0], [3.05, 0.34], [2.98, 0.42], [2.5, 0.44]], 36, { tint: [0.95, 0.92, 0.86], lm: 5 }); const B = 2.12, H = 13.65, rad = (t: number) => 2.4 - t * 0.95; k.lathe("stucco", x, B - 0.02, z, [[2.52, 0], [2.52, 0.5], [2.44, 0.58], [2.34, 0.58]], 36, { tint: WHITE, lm: 4 });
  k.lathe("stucco", x, B, z, [[rad(0),0],[rad(1),H]], 36, { tint: WHITE, lm: 5 });
  const wall = (a: number, y: number) => ({ rot: Math.PI / 2 - a, p: [x + Math.cos(a) * (rad((y - B) / H) + 0.0), y, z + Math.sin(a) * (rad((y - B) / H) + 0.0)] as V3 });
  // the door towards the town, its hood; four small windows that climb round the tower; rust and salt under them
  { const w = wall(1.75, B); k.at(...w.p, w.rot, () => { k.box("stucco", 0, 0, 0.02, 1.5, 2.55, 0.3, { tint: WHITE, lm: 4, bevel: 0.02 }); k.box("trim", 0, 0.02, 0.175, 1.0, 2.15, 0.05, { tint: hex("#263f38"), lm: 5, bevel: 0.01 }); for (const y of [0.18, 1.15]) k.box("trim", 0, y, 0.205, 0.74, 0.82, 0.02, { tint: hex("#365348"), lm: 3, bevel: 0.008, skip: "n" }); k.box("chrome", 0.38, 1.04, 0.225, 0.05, 0.13, 0.03, { tint: [0.7, 0.58, 0.32], lm: 1 }); k.tube("lampBrass", [[.38,1.052,.233],[.38,1.052,.287],[.38,1.069,.302],[.38,1.143,.302],[.38,1.158,.287],[.38,1.158,.233]], .014, 8, {tint:hex("#daa755"),lm:2}); k.box("stucco", 0, 2.55, 0.14, 1.75, 0.1, 0.6, { tint: WHITE, lm: 3, bevel: 0.02, skip: "" }); for (const q of [0, 1]) k.box("hammered", 0, -0.22 - q * 0.2, 0.62 + q * 0.34, 1.5, 0.2, 0.36, { tint: [0.92, 0.89, 0.83], lm: 4, bevel: 0.015, skip: "b" }); }); }
  for (const [a,y] of [[2.5,5],[.9,7.4],[-.6,9.6],[2,12]]) {
    const w=wall(a,y);
    k.at(...w.p,w.rot,()=>{
      k.box("trim",0,-.071,-.034,.794,1.167,.203,{tint:WHITE,lm:4});
      k.box("glass",0,.029,.08,.552,.946,.029,{tint:hex("#22323e"),lm:2});
      for (const t of [-1,1]) k.box("trim",t*.092,.033,.1,.019,.939,.023,{tint:WHITE,lm:1});
      for (const h of [.265,.495,.736]) k.box("trim",0,h,.105,.56,h===.495?.044:.019,.02,{tint:WHITE,lm:1});
      k.box("hammered",0,-.155,.044,.929,.086,.298,{lm:2,bevel:.01,skip:""});
      k.box("trim",0,1.08,-.034,.883,.063,.27,{lm:2,tint:WHITE,skip:""});
    });
  }
  // the gallery on brackets, its rail with three bars; the lantern: panes in a frame, the lens, the roof with its ball and a rod against lightning
  const T = B + H;
  for(let i=0;i<16;i++) k.at(x,T,z,i*Math.PI/8,()=>{
    k.box("trim",0,-.2,1.805,.091,.143,.59,{tint:WHITE,lm:2,skip:""});
    k.tube("trim",[[0,-.65,1.449],[0,-.17,1.95]],.055,5,{tint:WHITE,lm:2});
  });
   k.lathe("stucco", x, T - 0.5, z, [[1.47, 0], [1.6, 0.18], [1.72, 0.34], [2.14, 0.42], [2.2, 0.5], [2.2, 0.6], [0, 0.61]], 36, { tint: WHITE, lm: 3 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, c = Math.cos(a), s = Math.sin(a); k.tube("steel", [[x + c * 2.08, T + 0.1, z + s * 2.08], [x + c * 2.08, T + 1.12, z + s * 2.08]], 0.024, 6, { tint: IR, lm: 1 }); } for (const [y, r] of [[0.42, 0.014], [0.76, 0.014], [1.12, 0.03]]) k.tube("steel", Array.from({ length: 33 }, (_, i): V3 => [x + Math.cos((i / 32) * 6.2832) * 2.08, T + y, z + Math.sin((i / 32) * 6.2832) * 2.08]), r, 6, { tint: IR, lm: 1 });
  k.lathe("steel", x, T + 0.1, z, [[1.14, 0], [1.14, 0.62], [1.08, 0.66]], 24, { tint: IR, lm: 3 }); k.lathe("pane", x, T + 0.76, z, [[1.05, 0], [1.05, 1.35]], 12, { lm: 0.5 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, b = ((i + 1) / 12) * 6.2832; k.tube("steel", [[x + Math.cos(a) * 1.06, T + 0.7, z + Math.sin(a) * 1.06], [x + Math.cos(a) * 1.06, T + 2.14, z + Math.sin(a) * 1.06]], 0.026, 5, { tint: IR, lm: 1 }); k.tube("steel", [[x + Math.cos(a) * 1.06, T + 1.42, z + Math.sin(a) * 1.06], [x + Math.cos(b) * 1.06, T + 1.42, z + Math.sin(b) * 1.06]], 0.016, 4, { tint: IR, lm: 0.6 }); }
  k.lathe("chrome", x, T + 0.7, z, [[0.16, 0], [0.2, 0.2], [0.24, 0.3]], 14, { tint: [0.7, 0.58, 0.32], lm: 1 }); k.lathe("gloss", x, T + 1.0, z, [[0.1, 0], [0.3, 0.1], [0.36, 0.2], [0.33, 0.24], [0.43, 0.38], [0.39, 0.42], [0.45, 0.52], [0.39, 0.62], [0.43, 0.66], [0.33, 0.8], [0.36, 0.84], [0.3, 0.94], [0, 1.04]], 20, { tint: [0.72, 0.86, 0.8], lm: 2 });
  k.lathe("steel", x, T + 2.1, z, [[1.0, -0.02], [1.38, 0], [1.38, 0.09], [1.2, 0.3], [0.78, 0.72], [0.34, 0.98], [0.3, 1.2], [0.2, 1.3], [0.24, 1.42], [0.16, 1.55], [0, 1.6]], 28, { tint: IR, lm: 3 }); k.tube("steel", [[x, T + 3.65, z], [x, T + 4.75, z]], 0.018, 5, { tint: IR, lm: 1 });
  // the landing: a slab between the blocks towards the town, an iron ladder into the water, a post for a rope, a lifebelt
  k.box("hammered", x - 0.7, SEA - 0.9, z + 8.6, 2.5, 1.42, 2.2, { tint: [0.9, 0.86, 0.78], lm: 5, bevel: 0.03 }); for (let i = 0; i < 6; i++) k.box("hammered", x - 0.62 - i * 0.03, SEA - 0.5, z + 7.35 - i * 0.52, 1.3, 1.15 + i * 0.26, 0.62, { tint: [.904, .89, .86], lm: 4, bevel: 0.015 }); for (const s of [-0.22, 0.22]) k.tube("steel", [[x - 0.7 + s, SEA - 0.8, z + 9.76], [x - 0.7 + s, SEA + 1.15, z + 9.76], [x - 0.7 + s, SEA + 1.15, z + 9.4]], 0.022, 6, { tint: hex("#6a655b"), lm: 1 }); for (let i = 0; i < 5; i++) k.tube("steel", [[x - 0.92, SEA - 0.5 + i * 0.27, z + 9.76], [x - 0.48, SEA - 0.5 + i * 0.27, z + 9.76]], 0.015, 5, { tint: hex("#6a655b"), lm: 0.6 });
  // The head of the stairs meets the ledge where the rock falls away.
  k.box("granite",x-.772,.351,z+3.794,1.296,1.47,1.302,{lm:4,bevel:.012});
  // (weed and wet on its sides, as high as the swell comes)
  { const r = rng(77), X = [x - 1.95, x + 0.55], Z = [z + 7.5, z + 9.7], side = (a: P, b: P) => { const n = 44, at = (i: number, y: number): V3 => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]; }; k.grid("roca", [Array.from({ length: n + 1 }, (_, i) => at(i, SEA - 0.9)), Array.from({ length: n + 1 }, (_, i) => at(i, SEA + 0.05)), Array.from({ length: n + 1 }, (_, i) => at(i, SEA + 0.17 + r() * 0.035 + 0.03 * Math.sin(i * 0.7) + 0.02 * Math.sin(i * 1.9 + 1)))], { lm: 3, noCast: true }); }; side([X[0] - 0.008, Z[1] + 0.008], [X[1] + 0.008, Z[1] + 0.008]); side([X[1] + 0.008, Z[1] + 0.008], [X[1] + 0.008, Z[0]]); side([X[0] - 0.008, Z[0]], [X[0] - 0.008, Z[1] + 0.008]); }
  k.lathe("steel", x + 0.25, SEA + 0.52, z + 9.3, [[0.13, 0], [0.13, 0.05], [0.075, 0.08], [0.075, 0.3], [0.14, 0.36], [0.12, 0.42], [0, 0.44]], 14, { tint: hex("#2a2f30"), lm: 2 }); 
  const rail:V3[]=[];
  for(let i=0;i<6;i++) {
    const X=x-.081-i*.03, Z=z+7.35-i*.52, t=SEA+.65+i*.26;
    k.lathe("steel",X,t,Z,[[.07,0],[.07,.022],[.027,.058],[.027,.916]],7,{tint:IR,lm:1});
    rail.push([X,t+.91,Z]);
  }
  k.tube("steel",rail,.032,7,{tint:IR,lm:1});
}

/** A polygon drawn in by `b` metres, for the cut edge of a thick letter. */
const drawnIn = (l: P[], b: number): P[] => l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], c = l[(i + 1) % l.length], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n = [-u[1] / lu, u[0] / lu], m = [-v[1] / lv, v[0] / lv], q = 1 + n[0] * m[0] + n[1] * m[1]; return [p[0] + ((n[0] + m[0]) * b) / Math.max(0.35, q), p[1] + ((n[1] + m[1]) * b) / Math.max(0.35, q)]; });
const area = (l: P[]) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
/** One thick letter from its outline (metres, up is +y) and its holes, between z - D/2 and z + D/2: sides, edges cut off at 45 degrees that catch the light, two faces. */
export function thick(k: Kit, x: number, y: number, z: number, D: number, out: P[], holes: P[][], c: RGB, b = 0.016) {
  const ccw = (l: P[]) => (area(l) > 0 ? l : [...l].reverse()), O = ccw(out), Q = holes.map((h) => ccw(h)), o = drawnIn(O, b), q = Q.map((h) => drawnIn(h, -b)), w = Math.max(...O.map((p) => p[0]));
  for (const s of [1, -1]) { const f = (l: P[]) => (s > 0 ? l : l.map(([u, v]): P => [w - u, v]).reverse()); k.poly("letra", [s > 0 ? x : x + w, y, z + (s * D) / 2], [s, 0, 0], [0, 1, 0], f(o), q.map(f), { tint: c, lm: 6 }); }
  const ring = (a: P[], i: P[], hole: boolean) => { for (let e = 0; e < a.length; e++) { const g = (e + 1) % a.length, p = (l: P[], n: number, Z: number): V3 => [x + l[n][0], y + l[n][1], z + Z], h = D / 2 - b; k.grid("letra", [[p(a, e, h), p(a, e, -h)], [p(a, g, h), p(a, g, -h)]], { tint: c, lm: 4, flip: hole }); for (const s of [1, -1]) k.grid("letra", [[p(i, e, (s * D) / 2), p(a, e, s * h)], [p(i, g, (s * D) / 2), p(a, g, s * h)]], { tint: mul(c, 1.12), lm: 2, flip: hole === s > 0, fine: true }); } };
  ring(O, o, false); Q.forEach((h, i) => ring(h, q[i], true));
}
