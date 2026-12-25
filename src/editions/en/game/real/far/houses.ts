// Along the roads outside Maple Harbor. The nearest houses have deep reveals.
// Across the valley the same sash is a single pane set in a white frame.
import { rng, type RGB } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import type { Build } from "@/game/real/far/build";
import { H, type Plot } from "@/game/real/far/plan";

const PAINT=["#ede7d9","#b6b9b0","#718792","#8c9884","#e3d6bc","#f4ede3","#86443a","#63717b"].map(c=>hex(c));
const WHITE:RGB=[.88,.86,.81], GREY:RGB=[.29,.35,.39];
interface Hole { x: number; y: number; w: number; h: number; pic: string; c: RGB; uv?: [number, number, number, number] }

/** A wall in the local x and y, looking along +z, with openings: set back where one comes near, else only painted on. */
export function wall(b: Build, x0: number, x1: number, y0: number, y1: number, layer: string, c: RGB, holes: Hole[], q: number, open: [number, number]) {
  const lerp = (y: number) => open[0] + ((open[1] - open[0]) * (y - y0)) / (y1 - y0), part = (a: number, p: number, e: number, f: number) => { if (e - a > 0.01 && f - p > 0.01) b.quad([a, p, 0], [e, p, 0], [e, f, 0], [a, f, 0], layer, c, [lerp(p), lerp(f)], [a, p, e, f]); };
  if (q < 2) { part(x0, y0, x1, y1); for (const h of holes) b.quad([h.x - h.w / 2, h.y, 0.03], [h.x + h.w / 2, h.y, 0.03], [h.x + h.w / 2, h.y + h.h, 0.03], [h.x - h.w / 2, h.y + h.h, 0.03], h.pic, mul(h.c, 0.9), [0.8, 0.6], h.uv ?? [0, 0, 1, 1]); return; }
  let x = x0; for (const h of [...holes].sort((a, e) => a.x - e.x)) {
    const l = h.x - h.w / 2, r = h.x + h.w / 2, t = h.y + h.h, D = h.y - y0 < 0.02 ? 0.1 : 0.14; part(x, y0, l, y1); part(l, y0, r, h.y); part(l, t, r, y1); x = r; const e: [number, number] = [0.5, 0.62], k = mul(c, 0.95);
    b.quad([l, h.y, 0], [l, h.y, -D], [l, t, -D], [l, t, 0], layer, k, e); b.quad([r, h.y, -D], [r, h.y, 0], [r, t, 0], [r, t, -D], layer, k, e); b.quad([l, t, -D], [r, t, -D], [r, t, 0], [l, t, 0], layer, k, [0.35, 0.45]); b.quad([l, h.y, 0], [r, h.y, 0], [r, h.y, -D], [l, h.y, -D], "slab", WHITE, [0.8, 0.55]);
    b.quad([l, h.y, -D], [r, h.y, -D], [r, t, -D], [l, t, -D], h.pic, h.c, [0.75, 0.42], h.uv ?? [0, 0, 1, 1]); if (h.y - y0 > 0.4) b.box(h.x, h.y - 0.08, 0.05, h.w + 0.24, 0.08, 0.14, "slab", WHITE, { skip: "n", open: [0.6, 1] });
  } part(x, y0, x1, y1);
}

export function house(b:Build,cut:Build,p:Plot) {
  const {w,d,q}=p,W=w/2,D=d/2,r=rng(p.seed),shop=p.kind==="shop";
  const single=p.kind==="shed"||p.kind==="nah"||r()<.32,n=single?1:2;
  const wallColour=PAINT[Math.floor(r()*PAINT.length)],roof=mul(GREY,.6+r()*.4);
  const y=H(p.x+Math.sin(p.rot)*D,p.z+Math.cos(p.rot)*D)+.1,h=3*n+.16;
  b.at(p.x,y,p.z,p.rot,()=>{
    b.box(0,-1.15,0,w+.03,1.15,d+.03,"block",[.75,.71,.67],{skip:"t"});
    const front=(width:number,side:boolean,back:boolean)=>{
      const m=Math.max(2,Math.floor(width/2.63)),step=width/m,entry=Math.floor(m/2);
      for(let j=0;j<n;j++){
        const holes:Hole[]=[];
        if(!back || q===2) for(let i=0;i<m;i++) {
          const x=(i+.5)*step-width/2,door=!side&&!back&&!j&&i===entry;
          if(door) holes.push({x,y:0,w:1.13,h:2.28,pic:shop?"door1":"door0",c:[.21,.31,.32]});
          else if(shop&&!side&&!j) holes.push({x,y:.45,w:step-.44,h:1.87,pic:"shop"+(i%4),c:WHITE});
          else holes.push({x,y:j*3+.74,w:1.14,h:1.61,pic:"win1",c:WHITE});
        }
        wall(b,-width/2,width/2,j*3,(j+1)*3,"plaster",wallColour,holes,q,[j?.85:.57,.81]);
      }
      if(q>0 && !back) {
        b.box(0,h-.245,.065,width,.205,.135,"plaster",WHITE,{skip:"n"});
        for(const x of [-1,1]) b.box(x*(width/2-.115),0,.035,.205,h-.245,.07,"plaster",WHITE,{skip:"n"});
      }
    };
    b.at(0,0,D,0,()=>front(w,false,false));
    b.at(0,0,-D,Math.PI,()=>front(w,false,true));
    for(const v of [-1,1]) b.at(v*W,0,0,v*Math.PI/2,()=>front(d,true,q===0));
    b.box(0,h-.16,0,w+.04,.16,d+.04,"plaster",WHITE,{skip:"tb"});
    const rise=Math.min(3.21,D*.62);
    gable(b,W,D,h,rise,"tin",roof,"plaster",wallColour,.28);
    if(!single||r()<.4) b.box((r()<.5?-1:1)*W*.62,h+.6,0,.7,rise+.48,.7,"brick",[1,1,1]);
  });
}
/** Two slopes of tiles or tin over the front and the back, with their gable walls. */
export function gable(b: Build, W: number, D: number, T: number, h: number, layer: string, c: RGB, wl: string, wc: RGB, o: number) {
  const k = h / D, L = Math.hypot(D + o, h + o * k), y = T - o * k; for (const s of [0, Math.PI]) b.at(0, 0, 0, s, () => { b.quad([-W - o, y + 0.1, D + o], [W + o, y + 0.1, D + o], [W + o, T + h + 0.1, 0], [-W - o, T + h + 0.1, 0], layer, c, [0.95, 1], [0, 0, 2 * (W + o), L]); b.quad([W + o, y, D + o], [-W - o, y, D + o], [-W - o, T + h, 0], [W + o, T + h, 0], "planks", [0.3, 0.2, 0.12], [0.4, 0.3]); b.quad([-W - o, y, D + o], [W + o, y, D + o], [W + o, y + 0.1, D + o], [-W - o, y + 0.1, D + o], "planks", [0.35, 0.25, 0.16], [0.7, 0.8]);
    // Both cheeks are under this slope. Turning the roof makes the other half.
    b.quad([W,T,D],[W,T,0],[W,T+h,0],[W,T,D],wl,wc,[.72,.62],[0,0,D,h]);
    b.quad([-W,T,0],[-W,T,D],[-W,T,D],[-W,T+h,0],wl,wc,[.72,.62],[0,0,D,h]);
  });
  b.bar([-W-o,T+h+.1,0],[W+o,T+h+.1,0],.1,layer,mul(c,.8),6);
}
