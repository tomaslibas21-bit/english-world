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
  line(s,[0,0.13,0],[0.032,0.268,-0.01],0.003,red);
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

const things: Record<string,(s: Shapes, kind?: string) => void> = {
  chair_fan:fan, net, water_jug:jug, watering_can:wateringCan, microphone:mic, bracelet, fruit_cup:cup,
};
export const inHand = (id: string) => Object.hasOwn(things,id);
export function handShape(id: string, kind?: string) {
  const s = new Shapes(false);
  things[id](s,kind);
  if (id === "bracelet") for (const g of s.parts) g.translate(0,-0.094,0);
  return s.merged(0);
}
