// Harbor Pharmacy. Prices in cents, including the two bottles sold under the store's own label.
import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { SANS, SERIF, fit, plaque } from "@/game/real/rooms/letters";
import { STEEL, COAL } from "@/game/real/rooms/service";
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { board } from "@/game/real/rooms/shapes";
import { lowShelf } from "@/game/real/rooms/pharmacy-things";
import { HARBOR as C } from "./in-parts";

type Pack = { form: "box" | "bottle" | "jar"; name: string; sub: string; cents: number; w: number; h: number; d: number; ink: string; glass: string };
const green = "#224738", blue = "#253f60", red = "#873f35", purple = "#674c66", amber = "#794323";
const box = (name:string, sub:string, cents:number, ink=green, w=.119, h=.076, d=.047): Pack =>
  ({ form:"box", name, sub, cents, w, h, d, ink, glass:"#f7f3e8" });
const bottle = (name:string, sub:string, cents:number, ink=green, h=.167, glass=amber, d=.071):Pack =>
  ({ form:"bottle", name, sub, cents, w:d, h, d, ink, glass });
const jar = (name:string, sub:string, cents:number, ink=green, h=.13, glass="#efece2", d=.078):Pack =>
  ({ ...bottle(name, sub, cents, ink, h, glass, d), form:"jar" });
const ibuprofen = box("Ibuprofen", "Pain relief  •  24 tablets",899,red,.135),
  fever = box("Acetaminophen","Pain & fever  •  24 tablets",799,blue,.15,.082),
  syrup = bottle("Cough syrup","Cherry",1099,red,.192),
  drops = box("Throat lozenges","Honey & lemon",499,green,.104,.117),
  cold = box("Cold medicine","Nighttime",1199,purple,.127,.097),
  allergy = box("Allergy medicine","Non-drowsy",1499,blue,.154),
  antacid = box("Antacid","Mint chewables",649,green),
  aloe = bottle("Aloe gel","After sun",799,green,.175,"#49775c"),
  sun = bottle("Sunscreen","SPF 50",1299,blue,.196,"#f1dab0",.077),
  strips = box("Bandages","Adhesive strips  •  40",449,red,.121,.094),
  multi = jar("Vitamins","Daily multi",999,green,.138,"#345142"),
  kids = bottle("Kids’ relief","Children’s liquid",799,purple,.15);
export const storeBottles = [jar("Ibuprofen","Store brand",599,green,.096,amber,.058),jar("Acetaminophen","Store brand",549,blue,.102,"#294c39",.06)];
export const pain = [ibuprofen, fever, cold, drops, syrup, kids, allergy, box("Aspirin","Tablets",679,red), jar("Chest rub","Menthol",739,blue,.065)],
  stomach = [antacid,box("Electrolytes","Orange mix",499,red,.096,.142),bottle("Digestive aid","Liquid",749,blue),box("Ginger","Chewables",599),jar("Fiber","Oat bran",949,red,.172),box("Herbal tea","Peppermint",529,green,.14,.08,.07)],
  skin = [sun,aloe,bottle("Oat lotion","Unscented",699,red,.185,"#f5efdf"),jar("Face cream","Night",1099,purple,.072),aloe,bottle("Bug spray","Outdoors",849,green,.167,"#375346"),box("Bar soap","Unscented",299,blue),sun],
  vitamins = [multi,jar("Vitamin D","Softgels",999,blue,.142,amber),jar("Vitamin C","Tablets",999,red),jar("Zinc","30 tablets",749,blue,.114,amber),box("Iron","With vitamin C",879,red,.096,.135),jar("Fish oil","Softgels",1199,green,.133,amber)],
  aid = [strips,box("Gauze","Sterile pads",399,blue,.115,.115),box("Tape","First aid",399),bottle("Alcohol","First aid",399,blue,.185,"#eeeeea"),bottle("Peroxide","First aid",349),box("Face masks","50 count",999,blue,.185,.12),box("Thermometer","Digital",1499,blue,.084,.173),box("Arm cuff","Blood pressure",2999,blue,.18,.145,.09),box("Lip balm","Mint",229,green,.051,.089,.028)],
  care = [box("Toothpaste","Peppermint",379,blue,.18,.049),bottle("Shampoo","Oat milk",899,green,.224),bottle("Hand soap","Clove",549,red,.18),box("Cotton swabs","200 count",399,blue,.145,.091),jar("Moisturizer","Daily care",1099,purple,.09),box("Tissues","Travel pack",249,green),bottle("Hair rinse","Rose",859,purple,.204),box("Cotton pads","80 count",349,blue)],
  baby = [box("Baby wipes","Cotton  •  80",449,blue,.185,.115,.095),jar("Baby lotion","Sensitive skin",659,green,.149),bottle("Baby wash","Fragrance free",749,purple,.195,"#faf5e8"),box("Diapers","Size 3",1299,green,.225,.178,.098)];

// Hand-set labels. A gilt rule separates the store name from the contents.
function label(q:Pack):Draw {
  return (g,w,h) => {
    const flat = q.form === "box", a = flat ? .053 : .12;
    g.fillStyle = "#fbf7eb"; g.fillRect(0,0,w,h);
    g.fillStyle = q.ink; g.fillRect(0,0,w,h*.22);
    g.strokeStyle="#786648";g.lineWidth=.009*h; g.strokeRect(0,0,w,h);
    g.fillRect(0,h*.93,w,h*.07);
    g.fillStyle = "#c29c60"; g.fillRect(0,h*.232,w,h*.019);
    g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#fff8e4";
    const masthead = q.sub==="Store brand" ? "HARBOR" : q.name==="Ibuprofen" || q.name==="Acetaminophen" ? "COASTAL" : q.form==="jar"?"DAILY":"HARBOR";
    fit(g,masthead,w*.5,h*.12,w*.7,h*.145,SERIF,"700");
    g.fillStyle = q.ink;
    const words = q.name.split(" "), two = h > w*.83 && words.length > 1;
    if (two) {
      fit(g,words[0],w/2,h*.392,w*(1-2*a),h*.204,SANS,"900");
      fit(g,words.slice(1).join(" "),w/2,h*.583,w*(1-2*a),h*.204,SANS,"900");
    } else fit(g,q.name,w/2,h*.478,w*(1-2*a),h*.287,SANS,"900");
    g.fillStyle = "#423933";
    fit(g,q.sub,w/2,h*.784,w*(1-2*a),h*.139,SANS,"700");
  };
}

/** Caps and backs stay on the bottles on both tiers. The display cases can be seen from all sides. */
export function pack(R:RoomSet,k:Kit,q:Pack,tone:RGB=[1,1,1],wrap=false) {
  const { w,h,d,form,glass,name } = q, tint = hex(glass), key = "rx-"+form+name;
  if (form === "box") {
    k.box("paper",0,0,0,w,h,d,{ tint, lm:4, skip:"s" });
    k.rect("pic",[-w/2,0,d/2],[w,0,0],[0,h,0],{ pic:R.pic(w,h,label(q),1380,key),tint:tone,lm:6 });
    return;
  }
  const r = d/2, short = form === "jar", top = h*(short?.82:.7), neck = short ? .95*r : .55*r;
  const N=8, cap = short ? top : h*.811;
  k.lathe("gloss",0,0,0,short ? [[r,0],[r,top],[neck,top]] : [[r,0],[r,top],[neck,cap]],N,{ tint, lm:4 });
  k.lathe("lacquer",0,cap,0,[[neck,0],[neck,h-cap],[0,h-cap]],N,{ tint: short && glass==="#efece2" ? hex(q.ink) : C.chalk,lm:3 });
  const pic = R.pic(d*1.35,top*.84,label(q),wrap?2440:1380,key);
  k.grid("pic", [.08,.92].map(v=>Array.from({length:5},(_,i):V3=>{
    const a = (4-i)*Math.PI/4;
    return [Math.cos(a)*(r+.00055),v*top,Math.sin(a)*(r+.00055)];
  })),{ pic,tint:tone,lm:6,noCast:true });
  if(wrap) {
    const back=R.pic(.12,.115,(g,w,h)=>{
      g.fillStyle="#f5f0e2"; g.fillRect(0,0,w,h);
      g.fillStyle="#394239";g.textBaseline="middle";g.textAlign="left";
      fit(g,"Contents",.09*w,.15*h,.74*w,.13*h,SANS,"900");
      for(let j=0;j<5;j++)g.fillRect(w*.09,h*(.27+j*.076),w*(.8-(j%3)*.07),h*.025);
      for(let i=0;i<31;i++)g.fillRect(w*(.1+.018*i),h*.721,w*(i%3?.006:.012),h*.184);
    },1080,"bottle-back");
    k.grid("pic",[.08,.92].map(v=>Array.from({length:5},(_,i):V3=>{
      const a=i*Math.PI/4;
      return [(r+.00055)*Math.cos(a),v*top,-(r+.00055)*Math.sin(a)];
    })),{pic:back,tint:tone,lm:5,noCast:true});
  }
}
function ticket(R:RoomSet,x:number,y:number,z:number,q:Pack) {
  const text = "$"+(q.cents/100).toFixed(2);
  R.k.rect("pic",[x-.045,y-.032,z],[.09,0,0],[0,.032,0],{lm:6,noCast:true,
    pic:R.pic(.09,.032,plaque(text,"#faf3dd","#273428",{size:.76,border:null,worn:0}),1170,"ticket"+text)});
}
export function packRow(R:RoomSet,k:Kit,kinds:Pack[],x0:number,x1:number,y:number,zf:number,o:{seed:number;high:number;prices?:boolean;wrap?:boolean}) {
  const r=rng(o.seed*73+17);
  let x=x0+.003;
  for(let i=0;i<60 && x<x1-.05;i++){
    const q=kinds[(o.seed+i)%kinds.length],{w,h,d}=q;
    if(y+h>o.high || x+w>x1) continue;
    const n=Math.min(Math.floor((x1-x+.004)/(w+.009)),2+Math.floor(r()*3));
    if(n===0) continue;
    if(o.prices) ticket(R,x+(w*n+(q.form==="box"?.001:.009)*(n-1))/2,y,zf+.010,q);
    const top = q.form==="box" ? Math.min(4,Math.floor((o.high-y)/h)) : 1;
    if(q.form==="box"){
      // A run of matching cartons has one outer shell. All the labels stay on phones.
      const z=zf-.007-r()*.017, H=Math.max(1,top-(r()<.32?1:0));
      const row=(x:number,count:number,high:number,front:number)=>{
        if (!count || !high) return;
        const W=count*(w+.001);
        k.box("paper",x+W/2,y,front-d/2-.0006,W,high*h,d-.0012,{tint:hex("#cec6b6"),lm:5,skip:"b"});
        const pic=R.pic(w,h,label(q),1380,"rx-"+q.form+q.name);
        for(let l=0;l<count;l++) for(let m=0;m<high;m++)
          k.rect("pic",[x+l*(w+.001),y+m*h,front],[w,0,0],[0,h,0],{pic,lm:6,tint:mul([1,1,1],.94+r()*.08)});
      };
      row(x,n-1,H,z);
      row(x+(n-1)*(w+.001)+.001,1,Math.max(1,H-(r()<.7?1:0)),z-.008-r()*.028);
      x+=n*(w+.001);
    }else{
      for(let j=0;j<n;j++){
        const X=x+w/2,Z=zf-d/2-.006-r()*.027;
        k.with({pc:j%2===1},()=>k.at(X,y,Z,(r()-.5)*.11,()=>pack(R,k,q,undefined,o.wrap)));
        x+=w+.009;
      }
    }
    x+=.01+r()*.024;
  }
}

// The same shelf as the other shops, with a ticket under each group of boxes.
const P = Math.PI, WHITE = C.chalk, BLACK = C.iron;
export function gondola(R: RoomSet, x: number, z: number, rot: number, w: number, d: number, h: number, o: { wood?: RGB; shelf?: RGB; levels?: number[]; head?: [Draw | null, Draw | null]; headTint?: RGB; one?: boolean; /** what its sides are made of ("oak") */ mat?: string }, fill: (side: number, j: number, y: number, x0: number, x1: number, zf: number, hi: number) => void) {
  const k = R.k, c = o.wood ?? [0.74, 0.5, 0.29], t = o.shelf ?? WHITE, Y = o.levels ?? [0.14, 0.54, 0.92, 1.28], hd = o.head ? 0.24 : 0; k.at(x, 0, z, rot, () => {
    for (const s of [-1, 1]) k.box(o.mat ?? "oak", s * (w / 2 - 0.016), 0, 0, 0.032, h, d, { tint: c, lm: 10, bevel: 0.005, skip: "b" }); k.box("rubber", 0, 0, 0, w - 0.07, 0.1, d - 0.1, { tint: BLACK, lm: 4, skip: "tb" }); k.box("lacquer", 0, 0.1, 0, w - 0.066, h - hd - 0.1, 0.022, { tint: mul(t, 0.93), lm: 9, skip: "bew" }); if (hd) { k.box(o.mat ?? "oak", 0, h - hd, 0, w - 0.064, hd - 0.012, 0.07, { tint: o.headTint ?? c, lm: 9, bevel: 0.006, skip: "" }); }
    for (const side of o.one ? [0] : [0, 1]) k.at(0, 0, 0, side * P, () => { if (hd && o.head?.[side]) k.rect("pic", [-w / 2 + 0.034, h - hd + 0.006, 0.0365], [w - 0.068, 0, 0], [0, hd - 0.024, 0], { pic: R.pic(w - 0.068, hd - 0.024, o.head[side]!, 260), lm: 10, noCast: true }); for (const [j, y] of Y.entries()) { const D = d / 2 - 0.012 - j * 0.012, hi = (Y[j + 1] ?? h - hd) - 0.03; k.box("lacquer", 0, y - 0.02, 0.011 + (D - 0.011) / 2, w - 0.066, 0.02, D - 0.011, { tint: t, lm: 11, skip: "newb" }); k.rect("lacquer", [-w / 2 + 0.033, y - 0.02, 0.011], [w - 0.066, 0, 0], [0, 0, D - 0.011], { tint: t, lm: 5 }); k.box("lacquer",0,y-.034,D+.001,w-.068,.036,.004,{ tint:C.putty,lm:5,skip:"n" }); fill(side, j, y, -w / 2 + 0.045, w / 2 - 0.045, D - 0.006, hi); } }); }); }

/** When asked where to find something the pharmacist points here, by the door. */
export function byDoor(R:RoomSet) {
  const k=R.k;
  const stock=[[sun,aloe,multi,strips,antacid],[ibuprofen,fever,drops,syrup,cold,allergy]];
  lowShelf(R,-2.95,5.3,P,1.36,{tint:C.chalk,top:C.fir,band:plaque("Over the counter","#213d33","#fdf4d7",{font:SERIF,border:null,size:.82})},
    (_,j,y,x0,x1,zf)=>{
      const row=stock[j],step=(x1-x0)/row.length;
      for (const [i,q] of row.entries()) {
        const X=x0+(i+.5)*step, n=q.w*2+.018<step ? 2 : 1;
        k.box("lacquer",X,y-.038,j?.247:.24,step-.003,.038,.01,{tint:C.putty,lm:4});
        ticket(R,X,y-.003,j?.253:.246,q);
        for(let l=0;l<n;l++) for(let m=0;m<(q.form==="box"?2:1);m++)
          k.at(X+(l-(n-1)/2)*(q.w+.007),(j?y:.1)+m*q.h,zf-q.d/2,0,()=>pack(R,k,q));
      }
    });
  k.at(-2.95,.88,5.3,P,()=>{
    for(const s of [-1,1]) for(const [i,q] of [kids,syrup,aloe,sun,multi,syrup,kids,aloe,sun,multi,kids].entries())
      k.at((i-5)*.11,0,s*.139,(s<0?P:0)+Math.sin(i)*.12,()=>pack(R,k,q));
    for(let i=0;i<8;i++) k.at((i-3.5)*.148,0,0,i%2?P:0,()=>pack(R,k,drops));
  });
}

/** Crimped seams at the ends of the packs. A little white sailboat on each one. */
export function diapers(R:RoomSet,i:number) {
  const k=R.k, color=["#9dbbc3","#b2c5b4","#b5aec2","#deca9e"][i], tint=hex(color);
  const pic = R.pic(.287,.24,(g,w,h)=>{
    g.fillStyle=color; g.fillRect(0,0,w,h);
    g.fillStyle="#f5f2e7"; g.fillRect(0,h*.22,w,h*.62);
    g.fillStyle="#344e53"; g.textAlign="center"; g.textBaseline="middle";
    fit(g,"Little Skipper",w*.5,h*.42,w*.78,h*.142,SERIF,"700");
    fit(g,"Diapers   •   Size "+(i+2),w*.5,h*.58,w*.68,h*.075,SANS,"700");
    g.fillStyle="#967955"; g.beginPath(); g.moveTo(w*.44,h*.74); g.lineTo(w*.5,h*.64); g.lineTo(w*.5,h*.74); g.fill();
    g.fillRect(w*.44,h*.755,w*.135,h*.025);
    for(let i=1;i<40;i++){g.fillStyle="rgba(64,53,42,.08)"; g.fillRect(i*w/40,0,w*.006,h*.09);}
  },715,"diapers"+i);
  const w=.287,h=.24,d=.131;
  for(const s of [1,-1]) k.at(0,0,0,s===1?0:P,()=>{
    const shape=(u:number,v:number):V3=>[u*w/2,v*h,d/2*(Math.abs(u)===1?.59:1)*(v===0||v===1?.76:1)];
    const U=[-1,-.89,-.62,.62,.89,1], V=[0,.09,.89,1];
    k.grid("pic",V.map(v=>U.map(u=>shape(u,v))),{pic,lm:5});
    k.grid("linen",V.map(v=>[shape(1,v),[w/2,v*h,-shape(1,v)[2]] as V3]),{tint,lm:4});
    const v=s===1?1:0;
    k.grid("linen",[1,-1].map(e=>U.map((u):V3=>[u*w/2,v*h,e*shape(u,v)[2]])),{tint,lm:6,flip:v===0});
  });
}

/** Trays and numbered paper bags for pickups. */
export function recipeTray(R:RoomSet,k:Kit,x:number,y:number,z:number,rot:number,tint:RGB,n:number) {
  k.at(x,y,z,rot,()=>{
    k.box("lacquer",0,0,0,.27,.004,.2,{tint,lm:6});
    for(const s of [-1,1]) {
      k.box("lacquer",s*.133,.004,0,.004,.055,.2,{tint,lm:3});
      k.box("lacquer",0,.004,s*.098,.262,.055,.004,{tint,lm:3});
    }
    for (let i=0;i<2;i++) k.at(-.071,.004,.043-i*.086,.02*i,()=>pack(R,k,aid[8]));
    k.rect("pic",[-.019,.005,.077],[.11,0,0],[0,0,-.154],{lm:8,noCast:true,pic:script(R,n)});
  });
}
type Pic = [number,number,number,number];
const script = (R: RoomSet, n: number): Pic => R.pic(0.11, 0.155, (g, w, h) => { const r = rng(n * 7 + 3); g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, w, h); g.fillStyle = "#2b5c45"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Harbor Family Clinic", w / 2, h * 0.08, w * 0.8, h * 0.07, SERIF, "700"); g.fillRect(w * 0.08, h * 0.14, w * 0.84, 1); g.strokeStyle = "#223a78"; g.lineWidth = h * 0.009; for (let i = 0; i < 6; i++) { const y = h * (0.25 + i * 0.1); g.beginPath(); g.moveTo(w * 0.12, y); for (let x = 0.12; x < 0.5 + r() * 0.36; x += 0.03) g.lineTo(w * x, y + (r() - 0.5) * h * 0.035); g.stroke(); } g.beginPath(); g.moveTo(w * 0.5, h * 0.92); g.bezierCurveTo(w * 0.6, h * 0.8, w * 0.65, h, w * 0.9, h * 0.87); g.stroke(); }, 900, "script" + n);
/** A paper bag folded over with a slip stapled to it: somebody will call for it. */
export function paperBag(R: RoomSet, k: Kit, x: number, y: number, z: number, rot: number, name: string, o: { h?: number } = {}) { const h = o.h ?? 0.2, w = 0.13, d = 0.075; k.at(x, y, z, rot, () => { const T: RGB = [0.86, 0.86, 0.82], F = (u: number, v: number): V3 => [u * w / 2, v * h, d / 2 * (1 - 0.8 * v * v)], B = (u: number, v: number): V3 => [-u * w / 2, v * h, -d / 2 * (1 - 0.8 * v * v)]; for (const f of [F, B]) k.grid("linen", [0, 0.4, 0.8, 1].map((v) => [-1, -0.4, 0.3, 1].map((u) => f(u, v))), { tint: T, lm: 6 }); for (const s of [-1, 1]) k.grid("linen", [0, 0.8, 1].map((v): V3[] => s > 0 ? [F(1, v), B(-1, v)] : [B(1, v), F(-1, v)]), { tint: mul(T, 0.92), lm: 4 }); k.grid("pic", [0.45, 0.85].map((v) => [-0.55, 0.55].map((u): V3 => { const p = F(u, v); return [p[0], p[1], p[2] + 0.004]; })), { lm: 8, noCast: true, pic: R.pic(0.075, 0.08, (g, a, b) => { g.fillStyle = "#fffdf2"; g.fillRect(0, 0, a, b); g.fillStyle = "#1f2a44"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, name, a / 2, b * 0.4, a * 0.86, b * 0.3, SANS, "800"); g.fillStyle = "#2b5c45"; fit(g, "Ready", a / 2, b * 0.76, a * 0.6, b * 0.18, SANS, "800"); }, 800, "bag" + name) }); }); }
/** The fridge for medicines: steel, a glass door, its temperature in lights over it. 0.62 wide, 1.9 high, its front to +z. */
export function medFridge(R: RoomSet, x: number, z: number, rot: number) { const k = R.k; k.at(x, 0, z, rot, () => { const w = 0.62, h = 1.9, d = 0.6, S: RGB = [0.86, 0.88, 0.89]; for (const s of [-1, 1]) k.box("lacquer", s * (w / 2 - 0.02), 0.08, 0, 0.04, h - 0.08, d, { tint: S, lm: 7, bevel: 0.006, skip: "b" }); k.box("lacquer", 0, 0.08, -d / 2 + 0.02, w - 0.08, h - 0.1, 0.04, { tint: [0.93, 0.94, 0.95], lm: 6, skip: "b" }); k.box("lacquer", 0, h - 0.24, 0, w - 0.08, 0.24, d, { tint: S, lm: 7, skip: "ew" }); k.box("lacquer", 0, 0.08, 0, w - 0.08, 0.2, d - 0.02, { tint: mul(S, 0.8), lm: 6, skip: "ew" }); k.box("rubber", 0, 0, 0, w - 0.08, 0.08, d - 0.1, { tint: COAL, lm: 3, skip: "bt" });
  k.rect("pic-lit", [-0.24, h - 0.19, d / 2 + 0.002], [0.48, 0, 0], [0, 0.13, 0], { tint: [1, 1, 1], lm: 0.4, noCast: true, pic: R.pic(0.48, 0.13, (g, a, b) => { g.fillStyle = "#0e1a20"; g.fillRect(0, 0, a, b); g.fillStyle = "#8ff0d0"; g.textBaseline = "middle"; g.textAlign = "left"; fit(g, "4.2 °C", a * 0.05, b * 0.52, a * 0.42, b * 0.62, SANS, "800"); g.fillStyle = "#ffffff"; g.textAlign = "right"; fit(g, "Refrigerated", a * 0.95, b * 0.35, a * 0.46, b * 0.27, SANS, "700"); fit(g, "2 – 8 °C", a * 0.95, b * 0.7, a * 0.3, b * 0.23, SANS, "700"); }, 520) });
  const small = [box("Rx","Single dose",0,blue),box("Rx supply","Vials",0,green,.098,.096),box("Sterile","Syringes",0,red,.122,.058)]; for (let j = 0; j < 5; j++) { const y = 0.31 + j * 0.265; k.box("pane", 0, y - 0.006, 0, w - 0.09, 0.006, d - 0.1, { lm: 0.4, skip: "", noCast: true }); k.box("steel", 0, y - 0.01, d / 2 - 0.06, w - 0.09, 0.014, 0.012, { tint: STEEL, lm: 1, skip: "" }); packRow(R, k, small, -w / 2 + 0.06, w / 2 - 0.06, y, d / 2 - 0.09, { seed: j + 5, high: y + 0.22,  }); } for (const s of [-1, 1]) { k.box("glow", s * (w / 2 - 0.05), 0.3, d / 2 - 0.05, 0.01, h - 0.58, 0.012, { tint: [3.6, 4, 4.3], lm: 0.3, skip: "", noCast: true }); for (const y of [0.6, 1.2]) R.lamp([s * 0.2, y, d / 2 - 0.09], 0.9, [0.9, 0.97, 1]); }
  k.rect("pane-clean", [-w / 2 + 0.05, 0.31, d / 2 + 0.018], [w - 0.1, 0, 0], [0, h - 0.6, 0], { noCast: true, lm: 0.4 }); for (const s of [-1, 1]) k.box("lacquer", s * (w / 2 - 0.028), 0.28, d / 2 + 0.018, 0.045, h - 0.54, 0.03, { tint: S, lm: 5, bevel: 0.004, skip: "" }); for (const y of [0.28, h - 0.3]) k.box("lacquer", 0, y, d / 2 + 0.018, w - 0.1, 0.04, 0.03, { tint: S, lm: 5, bevel: 0.004, skip: "ew" }); board(k, "brushed", [[w / 2 - 0.03, 0.85, d / 2 + 0.034], [w / 2 - 0.03, 0.88, d / 2 + 0.065], [w / 2 - 0.03, 1.22, d / 2 + 0.065], [w / 2 - 0.03, 1.25, d / 2 + 0.034]], [1, 0, 0], 0.018, 0.012, { tint: STEEL, lm: 3 }); }); }

/** A sample pickup slip. Nothing is filled in until the customer gives a name. */
export function pickup(R:RoomSet,top:number) {
  const k=R.k, green="#224637", dark="#24312d";
  const slip:Draw=(g,w,h)=>{
    g.fillStyle="#fffbed"; g.fillRect(0,0,w,h);
    g.fillStyle=green;g.textAlign="left";g.textBaseline="middle";
    fit(g,"Harbor Pharmacy",w*.067,h*.087,w*.87,h*.081,SERIF,"700");
    g.fillRect(0,h*.163,w,h*.091);g.fillStyle="#fffbed";
    fit(g,"PRESCRIPTION PICKUP",w*.07,h*.212,w*.86,h*.055,SANS,"900");
    g.fillStyle=dark;
    for(const [i,t] of ["Last name","Date of birth","Insurance"].entries()) {
      fit(g,t,w*.07,h*(.341+i*.119),w*.62,h*.05,SANS,"800");
      g.fillRect(w*.07,h*(.383+i*.119),w*.86,h*.003);
    }
    for (const [i,t] of ["Without insurance","Copay"].entries()){
      g.fillStyle=i?green:dark;g.textAlign="left";
      fit(g,t,w*.07,h*(.713+i*.082),w*.58,h*.048,SANS,"800");
      g.textAlign="right";
      fit(g,i?"$10.00":"$24.50",w*.93,h*(.713+i*.082),w*.285,h*.053,SANS,"900");
    }
    for(let i=0;i<53;i++)g.fillRect(w*(.071+.009*i),h*.87,w*(i%3?.004:.007),h*.07);
    fit(g,"Rx 420",w*.93,h*.905,w*.245,h*.05,SERIF,"700");
  };
  k.box("paper",1,top,-3.72,.21,.004,.29,{tint:C.chalk,lm:8,skip:"t"});
  k.rect("pic",[.895,top+.004,-3.575],[.21,0,0],[0,0,-.29],{pic:R.pic(.21,.29,slip,2180),lm:10});
  k.at(1.256,top,-3.787,-.14,()=>{
    k.box("lacquer",0,0,0,.086,.002,.054,{tint:C.chalk,lm:4,skip:"t"});
    k.rect("pic",[-.043,.002,.027],[.086,0,0],[0,0,-.054],{pic:R.pic(.086,.054,plaque("Insurance\nMEMBER CARD","#274a62","#f9f4e3",{border:null,size:.438,sub:.217}),2650),lm:7});
  });
  // Children's liquid and a graduated cup. The little flap stays open.
  const x=1.416,z=-3.665;
  k.at(x,top,z,.115,()=>{
    const cream = C.chalk;
    for(const e of [-1,1]) {
      k.box("paper",e*.062,0,0,.002,.114,.092,{tint:cream,lm:6});
      k.box("paper",0,0,e*.045,.122,.114,.002,{tint:cream,lm:6});
    }
    k.box("paper",0,0,0,.122,.003,.088,{tint:C.putty,lm:4});
    k.rect("pic",[-.0615,0,.0466],[.123,0,0],[0,.114,0],
      {pic:R.pic(.123,.114,plaque("Children’s liquid\nMeasuring cup inside","#f7efe0","#713830",{font:SERIF,border:"#986d48",size:.27,sub:.086}),1640),lm:8});
    k.box("paper",0,.114,-.045,.124,.072,.002,{tint:cream,lm:5});
    k.at(-.021,.003,.004,0,()=>pack(R,k,kids));
    k.box("paper",.038,.003,.004,.046,.108,.072,{tint:C.putty,lm:4});
    k.lathe("gloss",.038,.111,.004,[[0,0],[.016,.002],[.021,.039],[.019,.039],[.015,.004],[0,.004]],16,{lm:4,tint:hex("#bbd4d7")});
    for(let i=0;i<4;i++)k.box("lacquer",.038,.122+i*.006,.022+i*.0008,i%2?.009:.016,.0014,.0016,{tint:C.navy,lm:2});
  });
}
