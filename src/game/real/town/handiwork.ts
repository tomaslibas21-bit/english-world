// Made around the grips already used by folk/doing.ts. Coordinates are local
// to the thing in the hand, so they also work while the person walks away.
import { DARK, STEEL, hex, mul, type RGB, type N3 } from "../life/wheel-kit";
import { Shapes } from "../sea/boats";

const amber = hex("#e6a233"), cream = hex("#fef1d4"), red = hex("#d83135"), blue = hex("#17869b");
const line = (s: Shapes, a: N3, b: N3, r: number, c: RGB, n=6) => s.tube([a,b], r, c, 0.6,n,0,1);

function fan(s: Shapes) {
  // A pleat for each stave and a contrasting border.
  const at = (i: number,r: number): N3 => {
    const a = i*0.107-1.07;
    return [Math.sin(a)*r,Math.cos(a)*r-0.032, (i%2 ? 0.044 : -0.044)*r];
  };
  for (let i=0;i<20;i++) {
    if (!(i%2)) line(s,[0,-0.032,0],at(i,0.288),0.0026,amber,4);
    s.grid([0.076,0.117,0.215,0.238,0.283].map(r=>[at(i,r),at(i+1,r)]),
      j=>mul(j===0 || j===2 ? cream : red, i%2 ? 1 : 0.72),1);
  }
  line(s,[0,-0.032,0],at(20,0.288),0.0026,amber,4);
  line(s,[0,-0.081,0],[0,0.066,0],0.014,amber,8);
  line(s,[0,-0.029,-0.019],[0,-0.029,0.019],0.009,STEEL,8);
}

function net(s: Shapes) {
  // Both ends at the paper grip. The meshes gather towards the bottom.
  const at = (i: number,j: number): N3 => {
    const u=i/12, v=j/16;
    return [(u-0.5)*(0.44-0.11*v), -0.045-v*0.64 - Math.sin(Math.PI*u)*(0.046+v*0.04),
      0.098-0.092*Math.sin(Math.PI*u)*(1-v)+v*0.035*Math.sin(u*11+v*6)];
  };
  for (let i=0;i<12;i++) for (let j=0;j<16;j++) {
    const d=(i+j)%2;
    line(s,at(i,j+d),at(i+1,j+1-d),0.0025,j%2 ? cream : hex("#90cac4"),3);
  }
  for (let i=0;i<=12;i++) {
    if (i<12) line(s,at(i,0),at(i+1,0),0.006,blue);
    if (!(i%2)) s.lathe(at(i,0),[[0,-0.027],[0.017,-0.018],[0.019,0.016],[0,0.025]],i%4 ? amber : red,0.7,8);
  }
  for (const i of [0,12]) for (let j=0;j<16;j++) line(s,at(i,j),at(i,j+1),0.004,blue,4);
  line(s,at(1,1),[-0.268,0.065,0.081],0.009,amber);
}

function jug(s: Shapes) {
  const water = hex("#5eabdb");
  s.lathe([0,0,0],[[0,-0.232],[0.116,-0.232],[0.133,-0.21],[0.133,0.104],[0.117,0.145],[0.041,0.202],[0.038,0.26],[0,0.26]],water,0.25,24);
  for (const y of [-0.188,-0.132,0.033,0.084]) s.lathe([0,y,0],[[0.131,0],[0.139,0.007],[0.139,0.021],[0.131,0.029]],hex("#a1d6e5"),0.35,24);
  s.lathe([0,0.23,0],[[0.043,0],[0.043,0.046],[0,0.046]],blue,0.6,20);
}

function wateringCan(s: Shapes) {
  const green=hex("#478364");
  s.lathe([0,-0.298,0],[[0,0],[0.124,0],[0.136,0.008],[0.131,0.195],[0.124,0.216],[0.061,0.231],[0.061,0.21]],green,0.5,20);
  s.tube([[0,-0.135,-0.121],[0,-0.045,-0.117],[0,0,-0.068],[0,0,0.072],[0,-0.045,0.118],[0,-0.135,0.121]],0.012,green,0.65,7,0,16);
  line(s,[0,-0.24,0.094],[0,-0.141,0.36],0.024,green,10);
  line(s,[0,-0.145,0.35],[0,-0.127,0.395],0.043,STEEL,12);
  for (let j=0;j<6;j++) line(s,[0,-0.128,0.395],[0.011*(j-3),-0.19,0.435+0.006*j],0.0025,hex("#91cfe3"),4);
}

function cup(s: Shapes, kind?: string) {
  s.lathe([0,0,0],[[0,0],[0.033,0],[0.049,0.146],[0.052,0.15],[0.047,0.157],[0.043,0.131],[0,0.131]],cream,0.8,16);
  s.lathe([0,0.086,0],[[0.044,0],[0.047,0.026]],red,1,16);
  for (let i=0;i<8;i++) {
    const a=2.4*i;
    s.box(0.026*Math.cos(a),0.15+0.006*i,0.026*Math.sin(a),0.027,0.033,0.029,
      i===7 ? hex("#92b534") : kind==="b" ? hex("#ee861c") : amber,0.65,0,[0.37*i,a,0.2*i]);
  }
  line(s,[0,0.13,0],[-0.052,0.238,0.012],0.003,red);
}

function mic(s: Shapes) {
  s.lathe([0,0,0],[[0,-0.116],[0.015,-0.116],[0.018,0.071],[0.03,0.098],[0,0.098]],DARK,0.45,14);
  s.lathe([0,0.092,0],[[0,0],[0.034,0.004],[0.041,0.029],[0.034,0.062],[0.02,0.071],[0,0.074]],hex("#354457"),0.98,14);
  s.box(0,0.063,0,0.063,0.042,0.063,red);
}

function bracelet(s: Shapes) {
  for (let i=0;i<4;i++) {
    const c = [red,amber,blue,cream][i];
    s.tube(Array.from({length:24},(_,j): N3 => {
      const t = j*Math.PI/12;
      return [0.033*Math.sin(t),0.054*Math.cos(t)-0.055,(i-1.5)*0.0035+0.0016*Math.sin(t*8+i*1.6)];
    }),0.002,c,0.98,4,0,24,true);
  }
  for (const i of [-1,1]) line(s,[0,-0.11,0],[i*0.012,-0.147,0.006*i],0.0025,blue,4);
}

// The tourist opens a street plan between both hands. The folds match the
// newspaper pose. Leave the paper showing between the blocks for the roads.
function plan(s: Shapes) {
  const tiles = [hex("#e2ad7c"),hex("#d88d58"),hex("#87ab69")], sea = hex("#55b9c9");
  for (const sign of [-1,1]) {
    const at = (u: number,y: number): N3 => [sign*u*Math.cos(0.42),y,u*Math.sin(0.42)];
    const panel = (a: number,b: number,y: number,h: number,c: RGB) =>
      s.grid([[at(a,y),at(b,y)],[at(a,y+h),at(b,y+h)]],c,1,sign<0);
    for (let j=0;j<7;j++) {
      const y = -0.175 + j*0.05;
      panel(0,0.27,y,0.009,cream);
      for (let i=0;i<5;i++) {
        const x=i*0.054;
        panel(x,x+0.009,y+0.009,0.041,cream);
        panel(x+0.009,x+0.054,y+0.009,0.041,
          j>4+(i%3===0?1:0) ? sea : tiles[(i*5+j*4+sign+3)%3]);
      }
    }
    panel(0,0.27,0.175,0.009,cream);
    line(s,at(0,-0.071),at(0.165,-0.071),0.0045,red,4);
    line(s,at(0.165,-0.071),at(0.165,-0.071+sign*0.1),0.0045,red,4);
  }
}

function tablet(s: Shapes) {
  s.box(0,0,0.03,0.26,0.177,0.011,DARK);
  s.box(0,0,0.036,0.24,0.157,0.002,blue);
  s.lathe([-0.113,0.07,0.024],[[0,0],[0.009,0],[0.009,0.003],[0,0.003]],STEEL,0.2,12,[-Math.PI/2,0,0]);
  s.lathe([-0.113,0.07,0.02],[[0,0],[0.0065,0]],DARK,0.1,12,[-Math.PI/2,0,0]);
}

function cake(s: Shapes) {
  s.box(0,0,0,0.27,0.164,0.256,cream);
  s.box(0,0.068,0,0.278,0.036,0.263,hex("#eea197"));
  s.box(0,0,0,0.021,0.177,0.266,red);
  s.box(0,0,0,0.281,0.174,0.021,red);
  for (const d of [-1,1]) s.tube([[0,0.095,0],[0.04*d,0.12,0],[0.054*d,0.102,0],[0,0.094,0]],0.007,red,0.75,6,0,11);
}

function spool(s: Shapes) {
  line(s,[0,-0.096,0],[0,0.118,0],0.015,amber,10);
  line(s,[0,0.061,0],[0,0.113,0],0.039,cream,12);
  for (const y of [0.058,0.111]) line(s,[0,y,0],[0,y+0.006,0],0.048,red,12);
}

// Tissue over two bamboo spars. The bridle meets the string in front of the sail.
function sail(s: Shapes, kind?: string) {
  const tie: N3 = [0,0,0];
  if (kind === "fish") {
    const body: N3[] = [[-0.58,0,-0.12],[-0.37,0.17,-0.14],[-0.15,0.244,-0.17],[0.091,0.198,-0.16],[0.35,0.04,-0.12]];
    const fin: N3 = [0.32,0,-0.12];
    for (const d of [-1,1]) {
      s.grid([body.map(([x,,z]):N3=>[x,0,z+0.045]),body.map(([x,y,z]):N3=>[x,d*y,z])],
        (_,i)=>[blue,cream,blue,amber,blue][i],1,d<0);
      s.grid([[fin,[0.39,0,-0.13]],[[0.59,d*0.24,-0.19],[0.51,0,-0.14]]],red,1);
      s.grid([[[-0.23,d*0.21,-0.16],[0.115,d*0.16,-0.16]],[[-0.041,d*0.34,-0.193],[0.135,d*0.265,-0.186]]],amber,1);
    }
    for (const [r,z,c] of [[0.061,-0.069,cream],[0.038,-0.065,DARK]] as const) {
      s.lathe([-0.346,0.051,z],[[r,0],[0,0]],c,0.7,14,[Math.PI/2,0,0]);
    }
    for (const p of [body[0],fin]) line(s,tie,p,0.004,cream);
    line(s,body[0],fin,0.007,amber);
  } else {
    const top: N3 = [0,0.425,-0.135], bottom: N3 = [0,-0.585,-0.143], middle: N3 = [0,0.056,-0.094];
    for (const d of [-1,1]) {
      const side: N3 = [d*0.433,0.056,-0.196];
      s.grid([[middle,side],[top,top]],d>0 ? red : hex("#fa4931"),1,d<0);
      s.grid([[bottom,bottom],[middle,side]],d<0 ? red : hex("#bc1629"),1,d<0);
      line(s,middle,side,0.006,amber);
      line(s,tie,side,0.003,cream);
      line(s,side,bottom,0.008,amber);
    }
    line(s,tie,top,0.003,cream);
    line(s,top,middle,0.006,amber);
    line(s,middle,bottom,0.006,amber);
    let at = bottom;
    for (let i=1;i<=5;i++) {
      const next: N3 = [0.14*Math.sin(i*1.04),-0.585-i*0.112,-0.145-i*0.076];
      line(s,at,next,0.005,cream,4); at=next;
      const [x,y,z] = at;
      for (const d of [-1,1]) s.grid([[at,at],[[x+d*0.09,y+0.037,z],[x+d*0.082,y-0.032,z-0.025]]],i%2 ? amber : red);
    }
  }
}

function thread(s: Shapes) {
  s.tube([[0,0,0],[0,-0.055,0.25],[0,-0.074,0.5],[0,-0.055,0.75],[0,0,1]],0.005,cream,1,4,0,10);
}
const things: Record<string,(s: Shapes, kind?: string) => void> = {
  map:plan, tablet, cake_box:cake, kite:spool, sail, thread, chair_fan:fan, net, water_jug:jug, watering_can:wateringCan, microphone:mic, bracelet, fruit_cup:cup,
};
export const inHand = (id: string) => Object.hasOwn(things,id);
export function handShape(id: string, kind?: string) {
  const s = new Shapes(false);
  things[id](s,kind);
  if (id === "bracelet") for (const g of s.parts) g.translate(0,-0.094,0);
  return s.merged(0);
}
