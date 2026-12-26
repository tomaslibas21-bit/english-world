// The portable stalls. As on the square (props.ts), but narrow enough to fit
// beside one person. One Kit each, in the same moving light as the other wares.
import * as THREE from "three";
import { Kit, type V3 } from "../kit";
import { DARK, STEEL, RUBBER, hex, mul } from "../life/wheel-kit";

const timber = hex("#a16b3f"), pine = hex("#d9ac71"), cream = hex("#fff2cf"), red = hex("#c53526");
const blue = hex("#208797"), gold = hex("#efac2e"), tau = Math.PI * 2;
const rows = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const rod = (k: Kit, a: V3, b: V3, r: number, tint = STEEL, n = 6) => k.tube("steel", [a,b], r, n, { tint });

// No light map. Gather the coloured faces into a single draw and shadow.
function loose(k: Kit) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  for (const p of k.pieces) {
    const start = pos.length / 3;
    pos.push(...p.pos); nor.push(...p.nor);
    for (const i of p.idx) idx.push(start + i);
    for (let i = 0; i < p.pos.length; i += 3) col.push(...(p.o.tint ?? cream));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function wheel(k: Kit, x: number, z: number) {
  const rim = (r: number) => rows<V3>(21,i => [x + r*Math.cos(i*tau/20), 0.225 + r*Math.sin(i*tau/20), z]);
  k.tube("rubber", rim(0.208), 0.017, 6, { tint: RUBBER });
  k.tube("chrome", rim(0.19), 0.009, 4, { tint: STEEL });
  rod(k,[x,0.225,z-0.032],[x,0.225,z+0.032],0.034,DARK,10);
  for (const p of rim(0.19).filter((_,i) => i%2 && i<20)) rod(k,[x,0.225,z],p,0.003,STEEL,3);
}

function cart(k: Kit, kind?: string) {
  const crepes = kind === "marquesitas", c = crepes ? blue : red;
  k.box("steel",0,0.37,0,1.04,0.45,0.6,{tint:c, bevel:0.02, skip:""});
  k.box("chrome",0,0.82,0,1.1,0.04,0.69,{tint:STEEL, bevel:0.008, skip:""});
  for (const y of [0.46,0.71]) k.box("steel",0,y,0.302,1.02,0.024,0.01,{tint:cream});
  for (const x of [-0.33,0.33]) {
    rod(k,[x,0.225,-0.38],[x,0.225,0.38],0.014,DARK);
    for (const s of [-1,1]) {
      wheel(k,x,s*0.35);
      rod(k,[x,0.225,s*0.25],[x,0.37,s*0.25],0.024,DARK);
    }
  }
  // The plaza cart's striped fly and scalloped hem, scaled to this cart.
  for (const x of [-0.48,0.48]) {
    for (const z of [-0.26,0.26]) rod(k,[x,0.86,z],[x,1.89,z],0.014);
    k.tube("steel",[[x,1.83,-0.4],[x,2.025,0],[x,1.83,0.4]],0.014,6,{tint:STEEL});
  }
  rod(k,[-0.57,2.025,0],[0.57,2.025,0],0.015);
  for (const s of [-1,1]) for (let i = 0; i < 9; i++) {
    const x = (f: number) => (i+f-4.5)*0.135, tint = i%2 ? cream : c;
    const edge = (f: number,t: number): V3 => [x(f),2.047-0.207*t-0.02*Math.sin(t*Math.PI)-0.02*t*Math.cos(x(f)*4),s*0.44*t];
    k.grid("cloth",[0,0.35,0.7,1].map(t=>[edge(0,t),edge(1,t)]),{ tint, flip:s>0 });
    k.grid("cloth",[0,1].map(t=>rows<V3>(7,j=>{
      const [a,b,d] = edge(j/6,1);
      return [a,b-t*(0.092+0.044*Math.sin(j*Math.PI/6)**2),d+s*t*0.017];
    })),{ tint:mul(tint,0.91), flip:s>0 });
  }
  if (crepes) griddle(k); else corn(k, kind === "esquites");
}

function corn(k: Kit, cups: boolean) {
  // Deep corn pot with two handles and the grill alongside.
  k.lathe("chrome",-0.25,0.86,-0.06,[[0.165,0],[0.18,0.02],[0.18,0.253],[0.19,0.26],[0.17,0.27],[0.162,0.19],[0,0.19]],18,{tint:STEEL});
  for (const s of [-1,1]) k.tube("steel",[[s*0.17-0.25,1.05,-0.1],[s*0.21-0.25,1.07,-0.1],[s*0.21-0.25,1.07,-0.02],[s*0.17-0.25,1.05,-0.02]],0.01,6,{tint:DARK});
  const cob = (a: V3, b: V3, i: number) => {
    const path = [0,0.1,0.56,0.91,1].map((t):V3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
    k.tube("gloss",path,t=>0.034*[0.65,1,1,0.82,0.32][t*4],8,{tint:mul(gold,0.85+0.08*(i%4))});
  };
  for (let i=0;i<7;i++) {
    const x = i ? 0.099*Math.cos(i*tau/6) : 0, z = i ? 0.099*Math.sin(i*tau/6) : 0;
    cob([-0.25+x,1.03,z-0.06],[-0.25+x*1.25,1.225+0.022*(i%3),z*1.25-0.06],i);
    k.grid("cloth",[[[-0.266+x,1.08,z-0.033],[-0.229+x,1.08,z-0.033]],[[-0.245+x*1.5,1.195,z+0.01],[-0.236+x*1.5,1.195,z+0.01]]],{tint:hex("#bbcd74")});
  }
  k.box("steel",0.22,0.86,-0.065,0.4,0.056,0.38,{tint:DARK});
  for (let i=0;i<8;i++) rod(k,[0.05+i*0.048,0.92,-0.24],[0.05+i*0.048,0.92,0.112],0.004,STEEL,4);
  for (let i=0;i<4;i++) {
    const x = 0.09+i*0.087;
    cob([x,0.958,0.07],[x+0.012,0.958,-0.164-(i%2)*0.024],i);
    rod(k,[x,0.958,0.068],[x,0.958,0.154],0.005,pine,4);
  }
  // Stacks of cups or hot sauce, lime and mayonnaise jars.
  for (let i=0;i<6;i++) {
    const x = i*0.147-0.365;
    if (i < (cups ? 4 : 1)) {
      const h = cups ? 0.13 : 0.18;
      k.lathe("cloth",x,0.86,0.231,[[0.038,0],[0.054,h],[0.056,h+0.01],[0.048,h+0.012],[0.044,h-0.019],[0,h-0.019]],12,{tint:cream});
      if (cups) {
        k.lathe("gloss",x,0.86+h,0.231,[[0.047,-0.015],[0.045,0.013],[0.02,0.026],[0,0.024]],10,{tint:gold});
        rod(k,[x,1,0.234],[x+0.045,1.11,0.24],0.006,cream);
      }
    } else {
      k.lathe("gloss",x,0.86,0.24,[[0.039,0],[0.048,0.017],[0.048,0.108],[0.04,0.119]],10,{tint:[cream,red,hex("#87ab34")][i%3]});
      k.lathe("steel",x,0.979,0.24,[[0.045,0],[0.046,0.016],[0,0.016]],10,{tint:DARK});
    }
  }
}

function griddle(k: Kit) {
  // The press is open. A thin crepe browns on the lower plate.
  k.box("steel",-0.239,0.86,0,0.45,0.08,0.45,{tint:DARK, bevel:0.012, skip:""});
  k.lathe("steel",-0.239,0.94,0,[[0.212,0],[0.219,0.025],[0.211,0.033],[0,0.033]],24,{tint:hex("#494041")});
  k.lathe("cloth",-0.239,0.973,0,[[0.19,0],[0.19,0.005],[0,0.006]],24,{tint:gold});
  for (const x of [-0.31,-0.17]) rod(k,[x,0.91,-0.2],[x,1.05,-0.21],0.014,DARK);
  const lid = (r: number, dz: number) => rows<V3>(25,i => {
    const y = r*Math.sin(i*tau/24);
    return [-0.239 + r*Math.cos(i*tau/24),1.19+y,-0.211-y*0.24+dz];
  });
  k.grid("steel",[lid(0,-0.02),lid(0.214,-0.02),lid(0.218,0.004),lid(0.198,0.01),lid(0,0.01)],{tint:DARK});
  k.tube("steel",lid(0.2,0.01),0.008,6,{tint:STEEL});
  for (let i=-3;i<=3;i++) {
    const y=i*0.05, x=Math.sqrt(0.19**2-y*y);
    rod(k,[-0.239-x,1.19+y,-0.2-y*0.24],[-0.239+x,1.19+y,-0.2-y*0.24],0.003,STEEL,4);
  }
  rod(k,[-0.239,1.395,-0.258],[-0.239,1.546,-0.295],0.015,timber);
  // Cheese in red wax, a jar of spread and a tray of rolled wafers.
  k.lathe("gloss",0.146,0.86,-0.137,[[0.063,0],[0.102,0.028],[0.108,0.109],[0.087,0.152],[0.076,0.155]],18,{tint:red});
  k.lathe("gloss",0.146,1.015,-0.137,[[0.076,0],[0,0.002]],18,{tint:cream});
  k.lathe("gloss",0.359,0.86,-0.137,[[0.068,0],[0.074,0.016],[0.074,0.155],[0.065,0.171],[0,0.171]],16,{tint:hex("#532c20")});
  k.lathe("gloss",0.359,1.026,-0.137,[[0.073,0],[0.073,0.024],[0,0.024]],16,{tint:cream});
  k.box("wood",0.264,0.86,0.146,0.426,0.026,0.26,{tint:timber});
  for (let i=0;i<5;i++) {
    const y = i<3 ? 0.924 : 0.984, z = 0.068 + (i<3 ? i : i-2.5)*0.075;
    rod(k,[0.103,y,z],[0.415,y,z],0.036,i%2 ? gold : pine,12);
    rod(k,[0.099,y,z],[0.42,y,z],0.026,i%2 ? cream : timber,10);
  }
}

function hammocks(k: Kit, hats: boolean) {
  for (const x of [-0.49,0.49]) {
    k.box("wood",x,0,0,0.094,0.062,0.61,{tint:timber});
    rod(k,[x,0.05,0],[x,1.764,0],0.028,pine,9);
    for (const s of [-1,1]) rod(k,[x,0.06,s*0.227],[x,0.385,0],0.019,timber);
  }
  rod(k,[-0.573,1.725,0],[0.573,1.725,0],0.032,timber,10);
  const yarn = ["#d82468","#1f8fb0","#f6a800","#5ab03a","#7a3fc0","#e8e0cc","#d8402f"].map(hex);
  // Bunched at the hanging loop, fanning out in long folds.
  for (let i=0;i<3;i++) {
    const x = (i-1)*0.3;
    k.tube("cloth",[[x,1.568,0],[x,1.73,-0.041],[x,1.765,0],[x,1.729,0.041],[x,1.568,0]],0.008,5,{tint:cream});
    const edge = (j: number,t: number): V3 => [x + (j-5)*(0.008+0.019*Math.sin(t*2.15)),1.44-t*0.95+0.055*Math.cos(j*0.52)*t*t,
      -0.035-0.032*Math.sin(1.7*j+i)*Math.sin(t*2.15)-0.02*Math.sin(t*5+i)];
    for (let j=0;j<10;j++) {
      const tint = yarn[(i*2+(j%4===0 ? 2 : 0))%7];
      rod(k,[x,1.575,0],edge(j,0),0.0038,cream,4);
      k.grid("cloth",rows(8,r=>[edge(j,r/7),edge(j+1,r/7)]),{tint:mul(tint,j%2 ? 1 : 0.74), flip:true});
      const [a,b,c] = edge(j,1);
      rod(k,[a,b,c],[a-0.009,b-0.06-0.015*Math.sin(j),c+0.006],0.004,tint,4);
    }
  }
  k.box("wood",0,0.29,0.158,1.056,0.037,0.322,{tint:timber});
  for (const x of [-0.27,0.27]) for (let i=0;i<(hats ? 1 : 4);i++) {
    k.box("cloth",x,0.327+0.054*i,0.193,0.397,0.054,0.265,{tint:yarn[(i+(x>0 ? 3 : 1))%7], bevel:0.011, skip:""});
  }
  if (hats) for (const x of [-0.245,0.245]) {
    k.lathe("thatch",x,0.381,0.236,[[0.21,0.015],[0.2,0],[0.12,0.025],[0.105,0.1],[0.07,0.135],[0,0.13]],20,{tint:x<0 ? pine : cream});
    k.lathe("cloth",x,0.406,0.236,[[0.122,0],[0.115,0.035]],18,{tint:x<0 ? red : DARK});
  }
}

function shoeshine(k: Kit) {
  // Leave the little stool free, as Don Rafa offers it to the learner.
  for (const x of [-0.136,0.136]) for (const z of [-0.135,0.135]) {
    rod(k,[x-0.239,0,z],[x*0.82-0.239,0.426,z*0.82],0.024,timber,8);
    rod(k,[x*0.96-0.239,0.128,z*0.96],[-0.239,0.128,z*0.96],0.016,timber);
  }
  k.lathe("wood",-0.239,0.406,0,[[0,0],[0.214,0],[0.224,0.025],[0.219,0.046],[0,0.046]],20,{tint:pine});
  k.box("wood",0.24,0,0,0.414,0.21,0.294,{tint:timber, bevel:0.009, skip:""});
  k.box("wood",0.24,0.21,0,0.425,0.029,0.31,{tint:pine});
  k.box("steel",0.24,0.159,0.151,0.059,0.068,0.012,{tint:gold});
  k.box("wood",0.245,0.239,0,0.068,0.11,0.212,{tint:timber});
  k.box("rubber",0.245,0.349,0,0.128,0.028,0.273,{tint:DARK,bevel:0.012,skip:""});
  for (const z of [-0.075,0.065]) {
    k.lathe("steel",0.12,0.239,z,[[0.05,0],[0.05,0.029],[0.052,0.031],[0.052,0.043],[0,0.043]],14,{tint:z<0 ? DARK : red});
    k.lathe("chrome",0.12,0.25,z,[[0.051,0],[0.051,0.008]],14,{tint:STEEL});
  }
  k.box("rubber",0.366,0.239,0,0.064,0.039,0.201,{tint:DARK});
  k.box("wood",0.366,0.278,0,0.072,0.03,0.21,{tint:pine,bevel:0.009,skip:""});
}

export function stall(id: string, kind?: string) {
  const k = new Kit();
  if (id === "cart") cart(k,kind);
  else if (id === "hammocks") hammocks(k,kind === "sombreros");
  else shoeshine(k);
  return loose(k);
}

// The top of the cushion is also the seat height in the sitting pose.
export const SEAT = 0.455;
export function chair() {
  const k = new Kit();
  for (const x of [-0.205,0.205]) {
    for (const z of [-0.182,0.184]) k.box("wood",x,0,z,0.042,0.389,0.042,{tint:timber});
    rod(k,[x,0.132,-0.182],[x,0.132,0.184],0.015,timber);
    rod(k,[x,0.36,-0.182],[x,0.959,-0.257],0.023,timber,8);
  }
  k.box("wood",0,0.378,0,0.49,0.039,0.44,{tint:timber,skip:"",bevel:0.007});
  k.box("cloth",0,0.417,0.007,0.456,SEAT-0.417,0.422,{tint:blue,bevel:0.015,skip:""});
  for (let j=0;j<4;j++) k.box("wood",0,0.602+j*0.095,-0.217-j*0.012,0.42,0.066,0.025,{tint:j%2 ? timber : pine,bevel:0.005,skip:""});
  return loose(k);
}
