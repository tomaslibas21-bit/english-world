// Joinery and lighting. Windows and doors take a wall name. Everything else goes in the frame it is called in.
import type { Kit } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type Side, type Hole } from "@/game/real/rooms/set";
import { curtain, curtainRod, door, windowIn, PANE } from "@/game/real/rooms/parts";
import { rod, soft } from "@/game/real/rooms/shapes";
import { dish } from "@/game/real/rooms/shapes2";
import "./in-surfaces";

export const HARBOR = {
  chalk: hex("#f4efe4"), cream: hex("#eadfc9"), putty: hex("#c6beab"), sage: hex("#85866a"),
  pine: hex("#bb9066"), oak: hex("#966c4d"), walnut: hex("#69462f"), brass: hex("#d5aa64"),
  navy: hex("#1d344e"), fir: hex("#344b40"), iron: hex("#333537"), madder: hex("#913f37"),
};
const B = { tint: HARBOR.brass, lm: 5 };

/** A pair of sliding sashes, with two or six lights in each. A wide opening takes several pairs. */
export function sash(R: RoomSet, side: Side, hole: Hole, o: { lights?: 2 | 6; pairs?: number; tint?: RGB; sill?: number; curtain?: RGB; casing?: RGB } = {}) {
  const { x, y, w, h } = hole, n = o.pairs ?? Math.max(1, Math.round(w / 1.28)), a = w / n, t = o.tint ?? HARBOR.chalk, trim = o.casing ?? t;
  windowIn(R, side, hole, { frame: t, plain: true, sill: o.sill ?? .09, sillMat: "lacquer", sillTint: trim });
  R.wall(side, k => {
    const rail = (X: number, Y: number, z: number, width: number, height: number, depth: number, tint = t, skip = "n", edge = .003) =>
      k.box("lacquer", X, Y, z, width, height, depth, { tint, lm: 10, skip, bevel: edge });
    // The part against the wall, with a second, narrower moulding along its outer edge.
    for (const X of [x-.047, x+w+.047]) {
      rail(X, y+.005, .017, .094, h-.005, .034, trim);
      rail(X+(X<x?-.03:.03), y+.005, .039, .017, h-.005, .013, trim);
    }
    rail(x+w/2, y+h, .018, w+.206, .095, .036, trim);
    rail(x+w/2, y+h+.095, .024, w+.238, .024, .05, trim);
    rail(x+w/2, y-.108, .014, w+.096, .073, .028, trim);
    const mid = y+h/2;
    for (let i=0; i<n; i++) {
      const left = x+i*a, X = left+a/2;
      if (i) rail(left, y+.005, PANE+.095, .065, h-.005, .076, t, "tb");
      for (const upper of [false,true]) {
        const z = PANE+(upper ? .031 : .079), lo = upper ? mid : y+.005, H = h/2-(upper?0:.005);
        for (const u of [left+.025,left+a-.025]) rail(u, lo, z, .05, H, .046, t, "tb");
        for (const Y of [lo,lo+H-.047]) rail(X, Y, z, a-.10,.047,.046, t,"ew");
        const m = o.lights === 2 ? 2 : 3;
        for (let j=1; j<m; j++) rail(left+.05+(a-.1)*j/m,lo+.047,z-.005,.022,H-.094,.027,t,"tb",.002);
        if (m===3) for (let j=0; j<3; j++) rail(left+.05+(a-.1)*(j+.5)/3,lo+H/2-.011,z-.005,(a-.1)/3-.014,.022,.026,t,"ew",.002);
      }
      k.box("brass",X,mid-.008,PANE+.076,.084,.013,.046,{...B,bevel:.003,skip:"b"});
      rod(k,"brass",[[X-.022,mid+.005,PANE+.078],[X-.008,mid+.021,PANE+.069],[X+.028,mid+.015,PANE+.049]],.006,{...B,steps:2,pc:true});
    }
  });
  if (o.curtain) {
    curtainRod(R,side,x-.11,x+w+.11,y+h*.51,.081,HARBOR.brass);
    curtain(R,side,x-.04,x+w+.04,y+.042,y+h*.51,o.curtain,{out:.081,folds:Math.round(w/.115),deep:.67});
  }
}

/** A panelled inside door, with a strip of reeded glass over it. */
export function panelDoor(R: RoomSet, side: Side, x: number, tint = HARBOR.fir, w = .94, h = 2.12, frame = HARBOR.chalk) {
  door(R, side, x, w, h, tint, frame);
  R.wall(side, k => {
    const q = { tint: frame, lm: 8, skip: "n", bevel: .004 }, y = h+.122;
    for (const s of [-1,1]) k.box("lacquer",x+s*(w/2+.05),y,.02,.1,.325,.05,q);
    k.box("lacquer",x,y+.325,.024,w+.24,.072,.054,q);
    k.box("gloss",x,y,.011,w,.325,.02,{tint:hex("#a7b3ae"),lm:12,skip:"n"});
    for (let i=1;i<4;i++) k.box("lacquer",x+w*(i/4-.5),y,.028,.026,.325,.028,q);
  });
}

// Three pressed steps in the glass and a spun cap. y is the lowest point of the bowl.
function bowl(k: Kit, s: number, power: number) {
  // Keep the steps at the rim visible even on the brighter lamps.
  k.at(0,0,0,0,()=>{
    k.lathe("milk",0,0,0,[[0,0],[.038,.005],[.065,.024],[.125,.048],[.173,.094],[.19,.137],[.19,.155],[.207,.16],[.208,.171],[.219,.179],[.222,.197],[.212,.213],[.185,.225],[.126,.238],[.111,.25],[0,.25]],24,
      {tint:mul([.35,.275,.19], Math.min(1.13,Math.sqrt(power/8))),lm:.6,noCast:true});
    k.lathe("brass",0,0,0,[[.122,.236],[.129,.242],[.128,.25],[.113,.254],[.112,.266],[.08,.283],[.048,.307],[.04,.325],[.045,.332],[.014,.343],[0,.343]],18,B);
  },s);
}
function stem(k: Kit, y: number, top: number, s: number) {
  k.tube("brass",[[0,y,0],[0,top-.025*s,0]],.0095*s,8,B);
  k.lathe("brass",0,top,0,[[0,-.047],[.022,-.047],[.046,-.024],[.076,-.016],[.076,0]].map(([r,v])=>[r*s,v*s]),14,B);
}
export function milkPendant(R: RoomSet, x: number, y: number, z: number, size = 1, power = 8, top = R.h) {
  R.k.at(x,y,z,0,()=> {
    bowl(R.k,size,power); stem(R.k,.337*size,top-y,size);
    R.lamp([0,.128*size,0],power,[1,.79,.58],.16*size);
  });
}
export function brassSconce(R: RoomSet, x: number, y: number, size = 1) {
  const k = R.k;
  k.at(x,y,0,0,()=>{
    dish(k,"brass",0,0,0,[[.094,0],[.094,.014],[.077,.02],[.068,.034],[0,.044]],18,{ ...B, flip: true });
    rod(k,"brass",[[0,0,.037],[0,-.055,.105],[0,-.052,.19],[0,-.02,.216],[0,.034,.216]],.013,B);
    k.lathe("brass",0,0,.216,[[0,.03],[.041,.03],[.059,.063],[.064,.068],[0,.068]],16,B);
    soft(k,"milk",0,.055,.216,.19,.177,.19,{tint:[.43,.34,.23],lm:.4,seg:18,rows:10,e:.92,noCast:true});
    R.lamp([0,.14,.216],5,[1,.79,.58],.082);
  },size);
}
/** Three shades on one bar over a table. */
export function billiardLamp(R: RoomSet, x: number, y: number, z: number, turn = 0, top = R.h) {
  const k = R.k;
  k.at(x,y,z,turn,()=>{
    for (const X of [-.61,.61]) k.at(X,0,0,0,()=>stem(k,.376,top-y,1));
    k.tube("brass",[[-.91,.37,0],[.91,.37,0]],.017,10,B);
    for (const X of [-.82,0,.82]) {
      k.lathe("gloss",X,0,0,[[.298,0],[.30,.016],[.19,.141],[.085,.219],[.067,.249],[0,.249]],26,{tint:hex("#14513e"),lm:10});
      k.lathe("milk",X,0,0,[[0,.11],[.163,.098],[.295,.003]],24,{tint:[.68,.56,.37],lm:.5,noCast:true});
      k.lathe("brass",X,0,0,[[.296,-.004],[.304,.001],[.303,.011],[.293,.013]],26,B);
      k.lathe("brass",X,0,0,[[.071,.243],[.076,.259],[.038,.269],[.018,.293],[.018,.371]],14,B);
      R.lamp([X,.047,0],10,[1,.84,.64],.13);
    }
  });
}
