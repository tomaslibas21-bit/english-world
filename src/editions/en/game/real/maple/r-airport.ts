// Maple Harbor Airport. The same dark blue enamel on the concourse and at the desks.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RGB } from "@/game/real/rooms/set";
import { fit, SANS } from "@/game/real/rooms/letters";
import { icon, arrow, type Way } from "@/game/real/rooms/travel";
import { blade } from "@/game/real/rooms/greens";
import { soft, disc } from "@/game/real/rooms/shapes";
import { HARBOR as C } from "./in-parts";

const P = Math.PI, ink = "#101f36", ivory = "#fff8e6", gold = "#edbe72";
type G = CanvasRenderingContext2D;
const SERIF = "Georgia, 'Times New Roman', serif";

function enamel(g: G, w: number, h: number, edge = .038) {
  const b = h * edge, wash = g.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,"#253750"); wash.addColorStop(.38,ink); wash.addColorStop(1,"#0e192c");
  g.fillStyle = wash; g.fillRect(0,0,w,h);
  g.strokeStyle = gold; g.lineWidth = b * .45; g.strokeRect(b,b,w-2*b,h-2*b);
  g.fillStyle = gold;
  for (const x of [2*b,w-2*b]) for (const y of [2*b,h-2*b]) {
    g.beginPath(); g.arc(x,y,b*.35,0,2*P); g.fill();
  }
  g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = ivory;
}

export const way = (title: string, o: Way = {}): Draw => (g,w,h) => {
  enamel(g,w,h);
  const [a,b] = title.split("\n"), p = [o.icon ?? []].flat(), s = Math.min(h*.8, w*.17);
  let x = h*.12;
  for (const t of p) { icon(g,t,x+s*.5,h*.5,s*.8,gold,ink); x += s; }
  if (o.arrow) {
    g.save(); g.translate(x+s*.5,h*.5);
    if (o.arrow === "^") g.rotate(-P/2);
    arrow(g,0,0,s*.32,o.arrow === "<" ? -1 : 1,gold); g.restore(); x += s;
  }
  const span = w - x - h*.14;
  fit(g,a,x + span/2,h*(b ? .38 : .54),span*.95,h*(b ? .48 : .62),SERIF,"400");
  if (b) { g.fillStyle = gold; fit(g,b,x+span/2,h*.75,span*.94,h*.22,SANS,"800"); }
};

export const both: Draw = (g,w,h) => {
  enamel(g,w,h); g.fillRect(w*.5-1,h*.16,2,h*.68);
  for (const d of [-1,1]) {
    arrow(g,w*(.5+d*.437),h*.5,h*.206,d,gold);
    icon(g,d<0?"land":"plane",w*(.5+d*.3),h*.48,h*.68,gold,ink);
    g.fillStyle = ivory; g.textAlign = "center";
    fit(g,d<0?"Arrivals":"Departures", w*(.5+d*.117),h*.535,w*.21,h*.293,SERIF,"400");
  }
};

export const flights = (leaving: boolean): Draw => (g,w,h) => {
  const rows = leaving ? [["8:10 a.m.","Boston","223","8"],["9:25 a.m.","New York","118","10"],["12:15 p.m.","Portland","264","6"],["1:50 p.m.","Chicago","142","12"]]
    : [["7:20 a.m.","Halifax","117"],["7:45 a.m.","New York","482"],["9:05 a.m.","Dublin","370"],["1:30 p.m.","Boston","141"]];
  enamel(g,w,h,.018);
  icon(g,leaving?"plane":"land",w*(leaving?.897:.112),h*.153,h*(leaving?.16:.199),gold,ink);
  g.fillStyle = ivory;
  fit(g,leaving?"Departures":"Arrivals",w*(leaving?.434:.491),h*.154,w*.616,h*.193,SERIF,"400");
  rows.forEach(([time,town,no,gate],i) => {
    const y = h*(.268+i*.174);
    g.fillStyle = i ? "#617181" : "#dfcaa8"; g.fillRect(w*.024,y,w*.952,h*(i?.003:.008));
    g.fillStyle = ivory; g.textAlign = "left";
    fit(g,time,w*.06,y+h*.092,w*.204,h*.125,SERIF,"400");
    fit(g,town,w*.299,y+h*.092,w*.334,h*.125,SERIF,"400");
    g.textAlign = "right"; g.fillStyle = gold;
    fit(g,gate ? no+"  ·  Gate "+gate : "Flight "+no,w*.942,y+h*.092,w*.272,h*.082,SANS,"700");
  });
};

export const stars: Draw = (g,w,h) => {
  for (let i=0;i<13;i++) { g.fillStyle = i%2 ? "#fcf3dc" : "#a32d3e"; g.fillRect(0,i*h/13,w,h/13+1); }
  g.fillStyle = "#233e66"; g.fillRect(0,0,w*.4,h*7/13); g.fillStyle = "#fcf3dc";
  for (let j=0;j<9;j++) for(let i=0;i<6-j%2;i++) {
    g.beginPath();
    for(let k=0;k<10;k++) {
      const t=k*P/5, r=h*(k%2?.014:.029);
      g.lineTo(w*(i+.5+(j%2)*.5)/15+r*Math.sin(t), h*7/13*(j+1)/10-r*Math.cos(t));
    }
    g.fill();
  }
};

/** Split each point between slate and brass. */
export function compass(k: Kit, x: number, z: number) {
  const q = { lm: 12, noCast: true }, point = (a: number, r: number): [number,number] => [Math.cos(a)*r, Math.sin(a)*r];
  for(let i=0;i<16;i++) {
    const a = i*P/8, tip = i%2 ? .713 : i%4 ? .942 : 1.119;
    for(const s of [-1,1]) k.poly(s>0?"brass":"granito",[x,.007,z],[1,0,0],[0,0,-1],
      [[0,0],point(a,tip),point(a+s*P/16,.32)],[],{...q,tint:s>0?C.brass:C.navy});
    for(let j=0;j<4;j++) {
      const t = a+j*P/32;
      k.poly("brass",[x,.0054,z],[1,0,0],[0,0,-1],[point(t,1.3),point(t-.007,j?1.235:1.168),point(t+.007,j?1.235:1.168)],[],{...q,tint:C.brass});
    }
  }
  disc(k,"brass",x,.008,z,.096,{...q,tint:C.brass});
  disc(k,"granito",x,.009,z,.071,{...q,tint:C.navy});
}

/** Tufted grass. The older blades bend low, the pale seed heads stand above them. */
export function grass(k: Kit, x: number, y: number, z: number, h: number, seed: number, plume: boolean | "low" = true, spread=1, phoneBlades?:number) {
  // At the fork and seats keep the full tuft width, but let the camera pass over the seed heads.
  const rise = plume === "low" ? h * .55 : h;
  const r=rng(seed*91), colors=["#94905b","#8d914b","#bdae70","#69713c","#798343","#b1a869"].map(hex);
  const blades=phoneBlades ?? (plume ? (seed>=19&&seed<=23?35:28) : (h<.48?12:5));
  for(let i=0;i<94;i++) {
    const a=r()*2*P, u=Math.cos(a), v=Math.sin(a), lean=r(), d=h*(.04+lean*.44), H=rise*(.62+r()*.35)*(1-.47*lean);
    const path = [0,.33,.68,1].map((t):V3=>{
      const l=d*(.13+.16*t+.71*t*t);
      return [x+u*l*spread,y+H*t*(1+.65*lean*(1-t)),z+v*l];
    });
    const w=h*(.008+r()*.009);
    blade(k,"long",path,t=>w*(1-t*t+.03),colors[i%6],{cols:2,seed:i,lm:3,pc:i>=blades,twist:.54});
  }
  if(!plume) return;
  for(let i=0;i<19;i++) {
    const a=r()*2*P, d=(.06+r()*.33)*h, H=(.94+r()*.36)*rise;
    const at = (t: number): V3 => [x+Math.cos(a)*d*t*t*spread, y+H*t, z+Math.sin(a)*d*t*t];
    k.tube("linen",[at(0),at(.5),at(.82),at(1)],t=>h*(t<.8?.0028:.002),4,{tint:hex("#baa06a"),lm:2,pc:i>4});
    k.tube("linen",[at(.82),at(.9),at(.96),at(1.02)],t=>h*(.001+.012*Math.sin(t*P)),5,{tint:mul(hex("#dabe89"),.74+r()*.42),lm:3,pc:i>4});
  }
}

/** New England asters in the beds, with small golden centres. */
export function flowers(k: Kit, x: number,y: number,z: number, size: number,seed: number) {
  const r=rng(seed*23), green=hex("#555f34"), tints=["#925994","#ad719f","#795584","#c69ac2"].map(hex);
  k.at(x,y,z,0,()=>{
    for(let i=0;i<24;i++) {
      const a=i*2.4, d=.047+r()*.268, u=Math.cos(a), v=Math.sin(a), H=.52-.76*d-r()*.15;
      const at=(t:number):V3=>[d*u*(.39+.61*t),H*t,d*v*(.39+.61*t)], [X,Y,Z]=at(1);
      k.with({pc:i>=10},()=>{
        k.tube("linen",[at(0),at(1)],.0026,4,{tint:green,lm:2});
        for(let j=0;j<7;j++){
          const [A,B,D]=at(.13+j*.114), b=a+j*2.4, U=Math.cos(b), V=Math.sin(b);
          blade(k,"long",[[A,B,D],[A+.047*U,B+.062,D+.047*V],[A+.087*U,B+.086,D+.087*V]],t=>.014*Math.sin(t*P)+.001,mul(green,.84+r()*.65),{cols:2,lm:3});
        }
        const col=tints[i%4], tilt=.28+r()*.66;
        for(let j=0;j<14;j++){
          const b=j*P/7, U=Math.cos(b), V=Math.sin(b), L=.032+r()*.013;
          const pt=(t:number):V3=>[X+L*t*U,Y+L*t*V*tilt+.005*t*t,Z+L*t*V];
          blade(k,"herb",[pt(.08),pt(.72),pt(1)],t=>t===.5?.0077:.001,mul(col,.89+r()*.25),{cols:2,lm:3,pc:i>=10||(j%2===1&&(seed<32||seed>36))});
        }
        soft(k,"linen",X,Y-.005,Z,.022,.015,.022,{tint:hex("#e9ad43"),lm:3,seg:6,rows:4,e:1});
      });
    }
  },size);
}

/** A gull carved in one piece, a grey mantle and black tips on the long primaries. */
export function gull(k:Kit, x:number,y:number,z:number,turn:number,lift:number,size:number,top:number) {
  const white=hex("#f1f0e9"), grey=hex("#94a0ac"), black=hex("#30363c");
  const part=(tint:RGB)=>({tint,lm:5,e:1,seg:12,rows:6});
  k.tube("brass",[[x,y+.042*size,z],[x,top,z]],.0026,4,{tint:C.brass,lm:1});
  k.at(x,y,z,turn,()=>{
    soft(k,"lacquer",0,-.071,0,.148,.142,.456,part(white));
    soft(k,"oak",0,-.026,.196,.115,.118,.145,part(white));
    k.tube("oak",[[0,.031,.24],[0,.029,.306],[0,.02,.337]], t=>.018-.015*t,7,part(hex("#e1a234")));
    for(const s of [-1,1]){
      soft(k,"gloss",s*.052,.036,.219,.011,.013,.012,{...part(black),seg:6,rows:4});
      const shape = [[.022,.038,.045,.179],[.18,.108+lift*.19,.043,.194],[.34,.116+lift*.35,.055,.15],[.458,.102+lift*.43,-.015,.104],[.594,.076+lift*.49,-.141,.012]];
      for(let j=0;j<2;j++){
        const skin=(side:number)=>shape.slice(j?3:0,j?5:4).map(([X,Y,Z,W])=>[-.5,0,.5].map((b):V3=>[s*X,Y+.014*(1-4*b*b)+side*.012*W/.19,Z+W*b]));
        for(const side of [-1,1]) k.grid("lacquer",skin(side),{tint:j?black:side>0?grey:white,flip:s*side<0,lm:5});
        for(const edge of [0,2]) k.grid("lacquer",[skin(1).map(l=>l[edge]),skin(-1).map(l=>l[edge])],{tint:j?black:white,flip:(edge===2)===(s>0),lm:3});
      }
    }
    const tail = (s:number):V3[][]=>[[[-.04,.002*s,-.145],[.04,.002*s,-.145]],[[-.094,.032+.004*s,-.315],[.094,.032+.004*s,-.315]]];
    for(const s of [-1,1]) k.grid("oak",tail(s),{tint:white,lm:3,flip:s<0});
    k.grid("oak",[tail(1)[1],tail(-1)[1]],{tint:white,lm:2});
    for(const i of [0,1]) k.grid("oak",[tail(1).map(l=>l[i]),tail(-1).map(l=>l[i])],{tint:white,lm:2,flip:i===1});
  },size);
}

// The counter foil stays with the passenger, the long strip travels with the bag.
export const bagLabel:Draw=(g,w,h)=>{
  g.fillStyle="#f1c466";g.fillRect(0,0,w,h);
  g.fillStyle=ivory;g.fillRect(0,.29*h,w,.61*h);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle=ink;
  fit(g,"HARBOR AIR",.5*w,.056*h,.9*w,.071*h,SANS,"800");
  fit(g,"BOS",.5*w,.185*h,.92*w,.203*h,SANS,"900");
  fit(g,"Boston   /   223",.5*w,.35*h,.91*w,.066*h,SANS,"800");
  for(let j=0;j<49;j++){
    const u=.064+.018*j;
    if(j%5!==3)g.fillRect(u*w,.43*h,w*(j%3===0?.016:.009),h*.188);
  }
  fit(g,"0 223 048162",w*.5,h*.69,w*.88,h*.059,"monospace","700");
  for(let j=0;j<11;j++)g.fillRect(.092*w*j,h*.745,w*.057,h*.005);
  fit(g,"CLAIM CHECK",.5*w,.827*h,.9*w,.063*h,SANS,"700");
  fit(g,"BOS   048162",w*.5,h*.95,w*.89,h*.058,SANS,"800");
};

export const passPrint:Draw=(g,w,h)=>{
  g.fillStyle="#fffbe9";g.fillRect(0,0,w,h);
  g.fillStyle=ink;g.fillRect(0,0,w,h*.241);
  g.fillStyle=gold;g.fillRect(w*.756,0,w*.244,h);
  g.fillStyle=ivory;g.textAlign="left";g.textBaseline="middle";
  fit(g,"Harbor Air",w*.038,h*.126,w*.355,h*.193,SERIF,"bold");
  fit(g,"BOARDING PASS",w*.415,h*.127,w*.308,h*.112,SANS,"700");
  g.fillStyle=ink;
  fit(g,"223    Boston    8:10 a.m.",w*.036,h*.406,w*.682,h*.191,SANS,"800");
  fit(g,"Boarding 7:30 a.m.     Group 3",w*.037,h*.652,w*.681,h*.119,SANS,"700");
  for(let i=0;i<53;i++)g.fillRect(w*(.037+i*.009),h*.773,w*(.002+i%3*.0026),h*.166);
  fit(g,"BOS",w*.547,h*.854,w*.186,h*.148,SANS,"900");
  for(let i=0;i<12;i++)g.fillRect(.766*w,i*h/12,w*.003,h*.049);
  g.textAlign="center";fit(g,"GATE",.879*w,.133*h,w*.17,h*.122,SANS,"700");
  fit(g,"8",.879*w,.4*h,w*.177,h*.392,SANS,"800");
  fit(g,"Seat 12A",.879*w,.761*h,w*.196,h*.143,SANS,"800");
};
export const printerStock:Draw=(g,w,h)=>{
  g.fillStyle=ivory;g.fillRect(0,0,w,h);
  g.fillStyle=ink;
  for(let i=0;i<4;i++){
    const y=h*(.123+.229*i);
    g.textBaseline="middle";g.textAlign="center";
    fit(g,"BOS",w*.5,y,w*.8,h*.063,SANS,"900");
    for(let j=0;j<23;j++)g.fillRect(w*(.092+.036*j),y+h*.044,w*(.012+j%3*.009),h*.083);
    for(let j=0;j<11;j++)g.fillRect(j*w*.09,y+h*.161,w*.046,h*.002);
  }
};
