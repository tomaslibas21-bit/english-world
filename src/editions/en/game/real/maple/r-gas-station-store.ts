// The same steel shelving, with the station's own price strips and ATM screens.
import { fit, SANS, SERIF, TALL } from "@/game/real/rooms/letters";
import { hex,mul,type Draw,type RGB,type RoomSet } from "@/game/real/rooms/set";
import { WHITE } from "@/game/real/rooms/furniture";
import { BLACK } from "@/game/real/rooms/machines";
import { oilCan } from "@/game/real/rooms/forecourt";
import { head } from "./r-gas-station";
import { keycap } from "./r1-payment";

const P=Math.PI;
function priceStrip(row:number,side:number,tall:boolean):Draw {
  return (g,w,h)=>{
    const special=tall&&side===0;
    const rates=special?[["1.99","3.49","2.99"],["6.99","1.79","1.79"],["2.49","2.49","2.49"],["1.99","1.99","1.99"]][row]:
      [["2.39","2.99","3.49"],["3.79","2.19","2.79"],["6.99","4.49","2.99"],["1.99","1.99","1.99"]][row];
    g.fillStyle="#ece7d7";g.fillRect(0,0,w,h);
    g.textAlign="center";g.textBaseline="middle";
    for(let i=0;i<14;i++){
      const x=w*(i+.5)/14;
      g.fillStyle=(i+row)%6?"#fffdf3":"#ffcf62";
      g.fillRect(x-1.83*h,.06*h,3.66*h,.88*h);
      g.fillStyle="#272526";fit(g,"$"+rates[i<5?0:i<11?1:2],x,h*.54,h*3.35,h*.82,SANS,"900");
    }
  };
}

// The shop fixtures follow the dimensions of the shared store.

export function gondola(R: RoomSet, x: number, z: number, rot: number, w: number, d: number, h: number, o: { wood?: RGB; shelf?: RGB; levels?: number[]; head?: [Draw | null, Draw | null]; headTint?: RGB; one?: boolean; /** what its sides are made of ("oak") */ mat?: string }, fill: (side: number, j: number, y: number, x0: number, x1: number, zf: number, hi: number) => void) {
  const k = R.k, c = o.wood ?? [0.74, 0.5, 0.29], t = o.shelf ?? WHITE, Y = o.levels ?? [0.14, 0.54, 0.92, 1.28], hd = o.head ? 0.24 : 0; k.at(x, 0, z, rot, () => {
    for (const s of [-1, 1]) k.box(o.mat ?? "oak", s * (w / 2 - 0.016), 0, 0, 0.032, h, d, { tint: c, lm: 10, bevel: 0.005, skip: "b" }); k.box("rubber", 0, 0, 0, w - 0.07, 0.1, d - 0.1, { tint: BLACK, lm: 4, skip: "tb" }); k.box("lacquer", 0, 0.1, 0, w - 0.066, h - hd - 0.1, 0.022, { tint: mul(t, 0.93), lm: 9, skip: "bew" }); if (hd) { k.box(o.mat ?? "oak", 0, h - hd, 0, w - 0.064, hd - 0.012, 0.07, { tint: o.headTint ?? c, lm: 9, bevel: 0.006, skip: "" }); }
    for (const side of o.one ? [0] : [0, 1]) k.at(0, 0, 0, side * P, () => { if (hd && o.head?.[side]) k.rect("pic", [-w / 2 + 0.034, h - hd + 0.006, 0.0365], [w - 0.068, 0, 0], [0, hd - 0.024, 0], { pic: R.pic(w - 0.068, hd - 0.024, o.head[side]!, 260), lm: 10, noCast: true }); for (const [j, y] of Y.entries()) { const D = d / 2 - 0.012 - j * 0.012, hi = (Y[j + 1] ?? h - hd) - 0.03; k.box("lacquer", 0, y - 0.02, 0.011 + (D - 0.011) / 2, w - 0.066, 0.02, D - 0.011, { tint: t, lm: 11, skip: "newb" }); k.rect("lacquer", [-w / 2 + 0.033, y - 0.02, 0.011], [w - 0.066, 0, 0], [0, 0, D - 0.011], { tint: t, lm: 5 }); k.rect("pic", [-w / 2 + 0.034, y - 0.034, D + 0.003], [w - 0.068, 0, 0], [0, 0.036, 0], { pic: R.pic(w - 0.068, 0.036, priceStrip(j,side,!!hd), 445), lm: 7 }); fill(side, j, y, -w / 2 + 0.045, w / 2 - 0.045, D - 0.006, hi); } }); }); }
export function cashpoint(R: RoomSet, x: number, z: number, rot: number, tint: RGB, name: Draw) { const k = R.k; k.at(x, 0, z, rot, () => { k.box("lacquer", 0, 0, 0, 0.64, 1.02, 0.6, { tint, lm: 10, bevel: 0.02 }); k.box("lacquer", 0, 1.0, -0.13, 0.64, 0.68, 0.34, { tint, lm: 10, bevel: 0.02, skip: "b" }); k.grid("brushed", [[[-0.28, 1.02, 0.26], [0.28, 1.02, 0.26]], [[-0.28, 1.1, 0.045], [0.28, 1.1, 0.045]]], { tint: [0.75, 0.76, 0.77], lm: 8 }); for (const s of [-1, 1]) k.poly("lacquer", [s * 0.281, 0, 0], [0, 0, 1], [0, 1, 0], [[0.045, 1.0], [0.262, 1.0], [0.262, 1.02], [0.045, 1.1]], [], { tint, lm: 4, flip: s > 0 }); k.box("lacquer", 0, 1.13, 0.045, 0.42, 0.3, 0.02, { tint: BLACK, lm: 5, bevel: 0.006, skip: "n" }); k.rect("pic-lit", [-0.185, 1.155, 0.0565], [0.37, 0, 0], [0, 0.25, 0], { tint: [1.3, 1.45, 1.5], lm: 0.3, noCast: true, pic: R.pic(0.37, 0.25, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#1f5a86"); q.addColorStop(1, "#174462"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Welcome", w / 2, h * 0.26, w * 0.7, h * 0.18, SERIF, "700"); for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(w * 0.12, h * (0.44 + i * 0.17), w * 0.76, h * 0.125); g.fillStyle = "#fff"; fit(g, ["Withdraw cash", "Check balance", "Transfer funds"][i], w / 2, h * (0.505 + i * 0.17), w * 0.66, h * 0.09, "Nunito, Arial, sans-serif", "700"); } }, 520, "gasAtmScreen") });
  const start=k.pieces.length;
  for (let i = 0; i < 12; i++) k.box("lacquer", -0.06 + (i % 3) * 0.045, 1.045 + Math.floor(i / 3) * 0.013, 0.2 - Math.floor(i / 3) * 0.038, 0.034, 0.012, 0.026, { tint: [0.16, 0.17, 0.18], lm: 2, bevel: 0.002 });
  let key=0;
  for(const p of k.pieces.slice(start)) if(p.nor[1]>.99) keycap(R,p,key++);
  k.box("rubber", 0, 0.86, 0.302, 0.3, 0.035, 0.006, { tint: BLACK, lm: 3, skip: "n" }); k.rect("pic", [-0.28, 1.49, 0.0415], [0.56, 0, 0], [0, 0.15, 0], { pic: R.pic(0.56, 0.15, name, 480), lm: 9, noCast: true }); R.lamp([0, 1.3, 0.25], 0.6, [0.6, 0.8, 1]); }); }

export function washerFluids(R:RoomSet) {
  const k=R.k, blue=hex("#2176a7"), silver=hex("#b6b8b2");
  const label=R.pic(.135,.115,(g,w,h)=>{
    g.fillStyle="#edf5ed";g.fillRect(0,0,w,h);
    g.textBaseline="middle";g.textAlign="center";
    g.fillStyle="#144066";fit(g,"Cold Bay",w*.5,h*.22,w*.9,h*.249,SERIF,"800");
    g.fillStyle="#207299";g.fillRect(0,h*.39,w,h*.406);g.fillStyle="#fff";
    fit(g,"Windshield",w*.5,h*.496,w*.96,h*.173,SANS,"900");
    fit(g,"Washer Fluid",w*.5,h*.689,w*.96,h*.167,SANS,"900");
    g.fillStyle="#144066";fit(g,"1 GALLON",w*.5,h*.893,w*.76,h*.112,SANS,"800");
  },1400);
  const oil=R.pic(.077,.086,(g,w,h)=>{
    g.fillStyle="#852922";g.fillRect(0,0,w,h);g.fillStyle="#f2d098";
    g.textBaseline="middle";g.textAlign="center";
    fit(g,"Cold Bay",w*.5,h*.187,w*.93,h*.245,SERIF,"800");
    g.fillStyle="#fff6e2";g.fillRect(0,h*.36,w,h*.303);
    g.fillStyle="#1c2f40";fit(g,"5W-30",w*.5,h*.514,w*.846,h*.27,TALL,"800");
    g.fillStyle="#f9e8d2";fit(g,"MOTOR OIL",w*.5,h*.83,w*.93,h*.211,TALL,"800");
  },1380);
  const antifreeze=R.pic(.139,.16,(g,w,h)=>{
    g.fillStyle="#253543";g.fillRect(0,0,w,h);g.fillStyle="#f7edce";
    g.textBaseline="middle";g.textAlign="center";
    fit(g,"Cold Bay",w*.5,h*.186,w*.9,h*.224,SERIF,"800");
    g.fillStyle="#ccdeee";g.fillRect(0,h*.344,w,h*.283);
    g.fillStyle="#203240";fit(g,"ANTIFREEZE",w*.5,h*.49,w*.886,h*.188,TALL,"800");
    g.fillStyle="#f7edce";fit(g,"COOLANT",w*.5,h*.817,w*.882,h*.177,SANS,"900");
  },1130);
  k.at(-6.78,0,-1.55,P/2,()=>{
    for(const s of [-1,1]) for(const e of [-.13,.13]) k.box("steel",s*.62,0,e,.03,1.5,.03,{tint:silver,lm:4});
    for(const [j,y] of [.12,.56,.98,1.36].entries()){
      k.box("lacquer",0,y-.02,0,1.24,.02,.32,{tint:silver,lm:9,skip:""});
      k.box("lacquer",0,y-.03,.162,1.24,.04,.004,{tint:j===3?hex("#802920"):WHITE,lm:5,skip:"n"});
      if(j===3) {
        for(let i=0;i<10;i++){
          const x=-.53+i*.119;
          oilCan(k,x,y,-.031,0,i<5?BLACK:hex("#b1b2b4"),hex("#942c22"),.894);
          k.rect("pic",[x-.0385,y+.027,-.0033],[.077,0,0],[0,.086,0],{pic:oil,lm:6,noCast:true});
        }
        continue;
      }
      for(let i=0;i<5;i++){
        if(j===1&&i===3)continue;
        const x=(i-2)*.235;
        k.at(i===4?.506:x,y,i===4?.063:.014,i===4?-.653:(i%3-1)*.034,()=>{
          oilCan(k,0,0,0,0,mul(blue,.89+.07*((i+j)%4)),WHITE,1.69);
          k.rect("pic",[-.0675,.071,.0495],[.135,0,0],[0,.115,0],{pic:label,lm:8,noCast:true});
        });
      }
    }
    k.box("lacquer",0,1.569,.077,1.263,.222,.035,{tint:hex("#71271c"),lm:5,bevel:.005});
    k.rect("pic",[-.62,1.58,.096],[1.24,0,0],[0,.2,0],{pic:R.pic(1.24,.2,head("Windshield Washer Fluid"),550),lm:10,noCast:true});
    for(const x of [-.617,.617]) k.box("steel",x,1.388,.074,.025,.201,.015,{tint:silver,lm:3});
  });
  R.solids.push([-7,-2.25,-6.55,-.88]);
  for(const [z,a] of [[-.62,.2],[-.36,-.1]]) k.at(-6.62,0,z,P/2+a,()=>{
    oilCan(k,0,0,0,0,hex("#993225"),BLACK,1.75);
    k.rect("pic",[-.0695,.055,.0512],[.139,0,0],[0,.16,0],{pic:antifreeze,lm:8,noCast:true});
  });
  R.solids.push([-6.8,-.75,-6.45,-.25]);
}

// Four layers of twelve-packs with the bottle tops supporting the next tray.
export function waterPacks(R: RoomSet, x: number, z: number, rot: number, m: number, n: number) { const k=R.k, band=R.pic(.239,.066,head("Pine   •   Spring Water","#28627c"),840); k.at(x, 0, z, rot, () => { k.box("oak", 0, 0, 0, m * 0.29 + 0.04, 0.1, 0.46, { tint: [0.62, 0.47, 0.3], lm: 5, skip: "" }); for (let j = 0; j < n; j++) for (let a = 0; a < m - (j === n - 1 && m > 1 ? 1 : 0); a++) k.at((a - (m - 1) / 2) * 0.29 + (j % 2) * 0.012, 0.1 + j * 0.213, (j % 2) * 0.01, ((a * 3 + j) % 3 - 1) * 0.02, () => { for (let i = 0; i < 12; i++) { const X = -0.0975 + (i % 4) * 0.065, Z = -0.13 + Math.floor(i / 4) * 0.13, edge = Math.floor(i / 4) === 2 || i % 4 === 3 || i % 4 === 0 || j === n - 1 || (j === n - 2 && a === m - 1); if (!edge) continue; k.lathe("gloss", X, 0, Z, [[0.03, 0], [0.0315, 0.05], [0.029, 0.07], [0.0315, 0.09], [0.031, 0.14], [0.012, 0.185], [0.012, 0.2]], 9, { tint: [0.62, 0.77, 0.84], lm: 3, pc: Math.floor(i / 4) < 2 && j < n - 2 }); k.lathe("lacquer", X, 0.196, Z, [[0.014, 0], [0.014, 0.016], [0, 0.017]], 8, { tint: hex("#2a6fae"), lm: 1, pc: Math.floor(i / 4) < 2 && j < n - 2 }); } k.box("pane", 0, 0.0004, 0, 0.275, 0.19, 0.405, { lm: 0.4, noCast: true, skip: "b" }); k.box("lacquer", 0, 0.055, 0.2035, 0.24, 0.07, 0.001, { tint: hex("#2f7f9a"), lm: 3, skip: "n" }); k.rect("pic",[-.1195,.057,.2047],[.239,0,0],[0,.066,0],{pic:band,lm:6,noCast:true}); }); }); }
