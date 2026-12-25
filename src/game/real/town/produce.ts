// Fruit and vegetables on the market: every sort with its own size, shape and colours, laid out in rows as sellers do, one or two a little
// out of line. Round things are caps (what lies below nobody sees), long ones lie side by side.
import type { Kit, RGB, V3 } from "../kit";
import { hex, mul } from "../street";

interface Sort { /** radius, and half the length of long ones */ r: number; l?: number; c: string; /** what it goes over to (ripe side, blush) */ c2: string; /** how pointed long ones are at their ends */ tip?: number; mat?: string; flat?: number; top?: "pineapple" | "cut" }
const SORTS: Record<string, Sort> = {
  orange: { r: 0.041, c: "#e8841a", c2: "#f0a02a" }, lime: { r: 0.028, c: "#5d9a26", c2: "#9dbb3a" }, mango: { r: 0.043, l: 0.062, c: "#e0a02a", c2: "#c8412a", tip: 0.8 }, melon: { r: 0.115, l: 0.15, c: "#2c5a24", c2: "#5f9440", tip: 0.95, top: "cut" },
  guava: { r: 0.03, c: "#c9c84a", c2: "#e2d070" }, papaya: { r: 0.062, l: 0.135, c: "#e39a2c", c2: "#7f9a34", tip: 0.7 }, pineapple: { r: 0.06, l: 0.1, c: "#b9812e", c2: "#8a6a2a", tip: 0.95, mat: "clay", top: "pineapple" }, apple: { r: 0.037, c: "#a81f22", c2: "#d8a040", flat: 0.9 }, banana: { r: 0.018, l: 0.085, c: "#e3b92c", c2: "#d0a020", tip: 0.6 },
  tomato: { r: 0.037, c: "#c42a1a", c2: "#d8542a", flat: 0.82 }, squash: { r: 0.024, l: 0.09, c: "#4c8030", c2: "#7da04a", tip: 0.8 }, avocado: { r: 0.036, l: 0.054, c: "#2c3a1c", c2: "#4a5a28", tip: 0.6, mat: "clay" }, chilli: { r: 0.011, l: 0.055, c: "#3f7a24", c2: "#b52a1a", tip: 0.3 }, onion: { r: 0.038, c: "#e6dcc4", c2: "#d0b890", flat: 0.86 }, potato: { r: 0.032, l: 0.045, c: "#b08a56", c2: "#94703f", tip: 0.95, mat: "clay" },
  carrot: { r: 0.017, l: 0.085, c: "#dd6c1c", c2: "#e58a34", tip: 0.35 }, cabbage: { r: 0.085, c: "#9cbc6a", c2: "#c2d398", flat: 0.85, mat: "clay" }, tomatillo: { r: 0.026, c: "#8fae44", c2: "#b9c26a" },
};
export type Produce = keyof typeof SORTS;
export const FRUIT: Produce[] = ["orange", "mango", "melon", "guava", "papaya", "pineapple"], FRUIT2: Produce[] = ["apple", "lime", "banana", "orange", "mango", "guava"], GREENS: Produce[] = ["tomato", "squash", "avocado", "chilli", "onion", "potato"], GREENS2: Produce[] = ["carrot", "cabbage", "tomatillo", "onion", "tomato", "cabbage"];

/** A bin `w` by `d` full of one sort; its middle at x, z, its floor at `y0` in front and `y1` behind. */
export function produce(k: Kit, sort: Produce, x: number, z: number, w: number, d: number, y0: number, y1: number, r: () => number, /** seen from further off: fewer and larger, with fewer corners */ far = 1) {
  const S0 = SORTS[sort], S: Sort = { ...S0, r: S0.r * far, l: S0.l && S0.l * far }, A = hex(S.c), B = hex(S.c2), mat = S.mat ?? "gloss", at = (v: number) => y0 + (y1 - y0) * (0.5 - v / d), blend = (t: number, m: number): RGB => [(A[0] + (B[0] - A[0]) * t) * m, (A[1] + (B[1] - A[1]) * t) * m, (A[2] + (B[2] - A[2]) * t) * m], o = { lm: 0.5, fine: true, noCast: true };
  k.rect("plain", [x - w / 2, y0 - 0.002, z + d / 2], [w, 0, 0], [0, y1 - y0, -d], { tint: blend(0.3, 0.32), lm: 3 });
  if (!S.l) { // round ones: every other row half a place on
    const p = S.r * 1.96, q = S.r * 1.72, m = Math.max(1, Math.floor(d / q)), n = Math.max(1, Math.floor(w / p)); for (let j = 0; j < m; j++) for (let i = 0; i < n - (j % 2); i++) { if (r() < 0.02) continue; const u = (i - (n - 1 - (j % 2)) / 2) * p + (r() - 0.5) * S.r * 0.3, v = (j - (m - 1) / 2) * q + (r() - 0.5) * S.r * 0.3, R = S.r * (0.92 + r() * 0.14), f = S.flat ?? 1, up = r() < 0.12 ? S.r * 0.9 : r() * S.r * 0.25; k.lathe(mat, x + u, at(v) + up, z + v, far > 1.2 ? [[R * 0.85, R * 0.1 * f], [R * 0.88, R * 1.2 * f], [0, R * 1.8 * f]] : [[R * 0.62, R * 0.04 * f], [R * 0.99, R * 0.7 * f], [R * 0.76, R * 1.42 * f], [0, R * 1.8 * f]], S.r > 0.06 ? 9 : far > 1.2 ? 6 : far > 1 ? 7 : 9, { ...o, tint: blend(r(), 0.8 + r() * 0.35) }); }
    return;
  }
  // long ones lie across the bin or towards the buyer, tips up a little
  const along = S.l * 2 < d * 0.62 || S.r > 0.05, p = S.r * 2.0, len = S.l * 2.02, n = Math.max(1, Math.floor((along ? w : d) / p)), m = Math.max(1, Math.floor((along ? d : w) / len)), tip = S.tip ?? 0.8, seg = far > 1.2 ? 5 : S.r > 0.05 ? 9 : far > 1 ? 6 : 7, cut = S.top === "cut" ? 1 + Math.floor(r() * (n - 1)) : -1;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * p + (r() - 0.5) * S.r * 0.35, b = (j - (m - 1) / 2) * len + (r() - 0.5) * S.l * 0.2, u = along ? a : b, v = along ? b : a, turn = (r() - 0.5) * 0.35, R = S.r * (0.9 + r() * 0.2), L = S.l * (0.92 + r() * 0.14), Y = at(v) + R * 0.85 + (S.r < 0.03 ? r() * S.r * 2 : 0), dir: V3 = along ? [Math.sin(turn), (y0 - y1) / d * 0.9, Math.cos(turn)] : [Math.cos(turn), 0, Math.sin(turn)], P = (t: number, h = 0): V3 => [x + u + dir[0] * L * t, Y + dir[1] * L * t + h, z + v + dir[2] * L * t], c = blend(r(), 0.8 + r() * 0.32), bow = S.r < 0.03 ? S.r * 0.9 : 0;
    if (j === 0 && i === cut) { // one cut open: red flesh, a white and a green rim, pips
      const C: V3 = [x + u, Y + R * 0.25, z + v]; k.lathe("gloss", C[0], C[1] - R, C[2], [[0, 0], [R * 0.72, R * 0.3], [R * 1.08, R]], 12, { ...o, tint: A }); k.lathe("plain", C[0], C[1], C[2], [[R * 1.08, 0], [R, 0.002]], 12, { ...o, tint: hex("#dfe6c0") }); k.lathe("gloss", C[0], C[1] + 0.002, C[2], [[R, 0], [0, 0.004]], 12, { ...o, tint: hex("#d02f34") }); for (let s = 0; s < 9; s++) { const g = s * 2.4, e = R * (0.35 + 0.35 * r()); k.lathe("gloss", C[0] + Math.cos(g) * e, C[1] + 0.004, C[2] + Math.sin(g) * e, [[0.004, 0], [0, 0.003]], 4, { ...o, tint: [0.02, 0.012, 0.01] }); } continue; }
    k.tube(mat, far > 1.2 ? [P(-1), P(-0.4, bow), P(0.4, bow), P(1)] : [P(-1), P(-0.55, bow), P(0.1, bow * 1.3), P(0.62, bow * 0.7), P(1)], (t) => R * Math.max(0.12, Math.pow(Math.sin(Math.min(1, 0.06 + t * 0.94) * Math.PI), 0.55) * (1 - (1 - tip) * t)), seg, { ...o, tint: c });
    if (S.top === "cut") for (let s = 0; s < 5; s++) { const g = 0.35 + s * 0.6, ring = (t: number, q: number): V3 => { const w0 = R * 1.012 * Math.pow(Math.sin(Math.min(1, 0.06 + t * 0.94) * Math.PI), 0.55), e = P(t * 2 - 1); return [e[0] + Math.cos(g + q) * w0 * dir[2], e[1] + Math.sin(g + q) * w0, e[2] - Math.cos(g + q) * w0 * dir[0]]; }; k.grid("gloss", [[0.12, 0.35, 0.62, 0.88].map((t) => ring(t, -0.09)), [0.12, 0.35, 0.62, 0.88].map((t) => ring(t, 0.09 + 0.04 * Math.sin(s * 3)))], { ...o, tint: mul(B, 1.1), flip: false }); }
    if (S.top === "pineapple") for (let s = 0; s < 9; s++) { const g = s * 2.4, l = 0.075 + r() * 0.04, e = P(-0.96), side: V3 = [Math.cos(g) * 0.035, 0.01 + Math.abs(Math.sin(g)) * 0.03, 0], tipP: V3 = [e[0] - dir[0] * l + side[0] * 1.3, e[1] + 0.02 + side[1] * 1.8, e[2] - dir[2] * l]; k.tube("plain", [e, [(e[0] + tipP[0]) / 2 + side[0] * 0.4, (e[1] + tipP[1]) / 2 + 0.008, (e[2] + tipP[2]) / 2], tipP], (t) => 0.008 * (1 - t * 0.85), 3, { ...o, tint: hex(s % 2 ? "#4f7a30" : "#6d8f3c") }); } }
}

// A cart is only an arm's reach deep. The seller keeps the heavy fruit low, and
// hangs a hand of little bananas over the limes. The stem is the narrow end.
export function heaps(k: Kit, coco: boolean, r: () => number) {
  const rim = hex("#986239"), o = {lm: .6, fine: true, noCast: true};
  k.box("wood", 0,.93,0,1.56,.028,.76,{tint:hex("#4a3323"),lm:2});
  for(const z of [-.38,.38]) k.box("wood",0,.95,z,1.57,.063,.018,{tint:rim,lm:2});
  for(const x of (coco?[-.78,.78]:[-.78,-.31,.14,.53,.78])) k.box("wood",x,.95,0,.018,.102,.755,{tint:rim,lm:2});
  function pile(x0:number, x1:number, kind:string, w:number, l:number, cols:number, rows:number, shades:string[]) {
    const husk = kind === "coco", lime = kind === "lime", n = lime ? 3 : 2;
    for(let j=0; j<n; j++) for(let i=0; i<cols-j; i++) for(let h=0;h<rows-j;h++) {
      const t=r(), a=(t-.5)*.8+(h%2)*Math.PI, x=x0+(x1-x0)*(i+.5+j*.5+(r()-.5)*.18)/cols;
      const z= -.352+.704*(h+.5+j*.5+(r()-.5)*.22)/rows;
      const R=w*(.91+.14*r()), L=l*(.94+.08*r()), y=.957+R*(.91+j*(1.38+.19*r()));
      const at=(d:number, v=0):V3=>[x+Math.sin(a)*L*d+(1-d*d)*R*.14,y+R*(v+.23*d),z+Math.cos(a)*L*d];
      const tint=mul(hex(shades[Math.floor(r()*shades.length)]),.72+.33*r());
      // Ripe on the sunny side, green and darker towards the stem.
      const seg=lime?7:husk?12:10, skin:number[]=[];
      for(let b=0;b<7;b++) for(let a=0;a<=seg;a++) {
        const cheek=Math.sin(6.283*a/seg+t*6), end=b/6;
        const shade=(.85+.14*cheek+.1*Math.sin(b*2+a*3.1))*(b===0||b===6?.75:1);
        skin.push(shade*(1.18-.55*end),shade*(.78+.36*end),shade*.89);
      }
      k.tube(husk?"husk":"plain",[-1,-.77,-.32,.19,.61,.86,1].map(d=>at(d)),
        f=> R*(.045+Math.pow(Math.max(0, Math.sin(Math.PI*f)),husk?.39:.49))*(1-(lime?.08:.36)*(f-.36)),seg,{...o,tint,cols:skin});
      if(!lime || t>.68) {
        k.tube("wood",[at(.92),at(1.09,.11),at(1.16,.22)],husk?.012:.004,4,{...o,tint:hex("#574023")});
        if(t>.21) for(let m=0;m<3;m++) {
          const d = -.24+r()*.38, [X,Y,Z]=at(d,1.02-.16*d), s=R*(.036+r()*.044);
          k.lathe("plain",X,Y,Z,[[s,-.006],[s,.002],[0,.003]],4,{...o,tint:mul(tint,.31)});
        }
      }
    }
  }
  pile(-.77,coco?.77:-.31,"coco",.104,.118,coco?7:2,3,["#88a538","#8e622a","#aec142","#b89243"]);
  if(coco) return;
  pile(-.31,.14,"mango",.057,.078,4,5,["#eab12d","#d85726","#f58c1b","#92aa29"]);
  pile(.14,.53,"papaya",.081,.148,2,2,["#ed8e14","#c5ac2e","#edb529"]);
  pile(.53,.78,"lime",.034,.036,4,9,["#72a121","#538925","#93aa28"]);
  for(let j=0;j<2;j++) for(let i=0;i<6;i++) {
    const x=(i-2.5)*.047, y=1.181+j*.041+.016*Math.sin(i), z=-.076+i*.007-j*.023;
    const B=(u:number):V3=>[.5+x*(.39+1.14*u),y+.08*(1-u)-.09*Math.sin(u*Math.PI),z+u*(.267+.042*Math.cos(i*1.7))];
    k.tube("plain",[0,.22,.46,.74,.92,1].map(B),t=>.024*(.4+.68*Math.sin(t*Math.PI)),6,{...o,tint:hex(i%3?"#efbb17":"#daaf22")});
    k.tube("wood",[B(.99),B(1.035)],.006,4,{...o,tint:hex("#553724")});
  }
  k.tube("wood",[[.42,1.27,-.07],[.5,1.29,-.075],[.58,1.27,-.07]],.032,6,{...o,tint:hex("#889039")});
}
