// Market day. The band still stands on the old octagon, with the stairs facing south.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { PAPEL } from "@/game/real/town/lists";
import { WALK_Y } from "@/game/real/town/ground";
import { PAINT } from "../maple/house";
import { beds } from "../maple/planting";

type P = [number, number];
const IRON: RGB = [.016,.018,.018], white = hex(PAINT.white), X = 30, Z = -30;
const pitch = Math.PI / 4, c = Math.cos(pitch/2), s = Math.sin(pitch/2);
const corners = Array.from({length:8},(_,i)=>i);
const pt = (r:number,i:number,y:number):V3 => {
  const a = (i+.5)*pitch;
  return [X+Math.cos(a)*r,y,Z-Math.sin(a)*r];
};

// The old stone square is one patch in the centre kit. Divide just that patch.
// Granite crosses the brickwork flush with it. Both take their grain from town coordinates.
function paving(k:Kit) {
  const i = k.pieces.findIndex(q=>q.mat==="plaza" && q.pos[1]===WALK_Y);
  if(i<0) return;
  const [tile] = k.pieces.splice(i,1);
  function cuts(axis:number,mid:number) {
    const v = tile.pos.filter((_,j)=>j%3===axis);
    const lo=Math.min(...v),hi=Math.max(...v),a=[lo];
    for(let n=mid+4*Math.ceil((lo-mid)/4);n<hi;n+=4) if(n-.075>lo && n+.075<hi) a.push(n-.075,n+.075);
    return [...a,hi];
  }
  const xs=cuts(0,X+2), zs=cuts(2,Z+2);
  for(let a=1;a<xs.length;a++) for(let b=1;b<zs.length;b++) {
    const x=xs[a-1],z=zs[b],w=xs[a]-x,d=zs[b-1]-z, stone=!(a%2&&b%2);
    k.rect(stone?"granite":"paving",[x,WALK_Y,z],[w,0,0],[0,0,d],
      {lm:stone?4:10,noCast:true,rot:w<.16,off:w<.16?[-z,.06]:[x,stone?.06:-z]});
  }
}

// Each plane has its own shingle courses. They keep the same width up to the hips.
function roof(k:Kit,edge:number,base:number,crown:number,top:number,small=false) {
  const run=(edge-crown)*c, rise=top-base, length=Math.hypot(run,rise);
  for(const i of corners) {
    const a=pt(edge,i,base), b=pt(edge,i+1,base), apex=pt(crown,i,top);
    const u:V3=[b[0]-a[0],0,b[2]-a[2]], v:V3=[X-(b[0]+a[0])/2,rise*edge/(edge-crown),Z-(b[2]+a[2])/2];
    k.poly("cedar",[(a[0]+b[0])/2,base,(a[2]+b[2])/2],u,v,
      [[-edge*s,0],[edge*s,0],[crown*s,length],[-crown*s,length]],[],{lm:5,off:[i*.31,0],tint:[.48,.53,.61]});
    k.tube("cedar",[[a[0],base+.019,a[2]],[apex[0],top+.019,apex[2]]],small?.037:.055,6,{tint:[.55,.61,.7],lm:3,noCast:true});
    const rim = (r:number,y:number)=>[pt(r,i,y),pt(r,i+1,y)];
    // A slight uneven lip on the bottom of each course. It meets the roof on both sides.
    for(let d=.16;d<length-.012;d+=.16) {
      const n=Math.ceil((edge+(crown-edge)*d/length)*s*8.6), shade:number[]=[];
      const row=(t:number,up:number,value:number):V3[]=>{
        const [l,r]=rim(edge+(crown-edge)*t/length,base+rise*t/length+up);
        return Array.from({length:n+1},(_,j)=>{
          const u=j/n,g=Math.sin(j*21.2+t*73+i*2.7);
          shade.push(value*(1+g*.172));
          return [l[0]+(r[0]-l[0])*u,l[1]+g*up*.31,l[2]+(r[2]-l[2])*u];
        });
      };
      k.grid("trim",[row(d-.008,0,.33),row(d,.016,.885),row(d+.027,0,1.3)],
        {lm:1.5,tint:hex("#626464"),shade,noCast:true,pc:true});
    }
    const low=base-(small?.135:.26);
    k.grid("trim",[rim(edge-.065,base-.024),rim(edge-.065,low),rim(edge-.02,low),
      rim(edge-.014,low+.023),rim(edge-.014,base-.061),rim(edge,base-.05),rim(edge,base)],{lm:4,tint:white});
    k.grid("steel",[rim(edge+.012,base-.026),rim(edge+.012,base+.009),rim(edge-.042,base+.024)],{lm:2,tint:hex("#50514e")});
    if(small) continue;
    const board = (t:number,offset:number)=>rim(edge+(crown-edge)*t,base+rise*t-offset);
    k.grid("wood",[board(0,.044),board(1,.044)],{lm:2,tint:hex("#4a3224"),noCast:true,flip:true});
    for(let j=0;j<16;j++) k.grid("wood",[board(j/16,.06),board((j+.976)/16,.06)],{
      tint:mul(hex("#cea679"),.81+((j*5+i*3)%7)*.049),lm:4,flip:true,noCast:true,off:[i*.7,j*.26]});
    k.tube("trim",[pt(edge-.049,i,base-.101),pt(crown,i,top-.122)],.078,6,{tint:hex("#e3d5bb"),lm:3});
  }
}

// Board ends follow the eight faces of the granite. The seams are flush with the boards.
function deck(k:Kit) {
  const edge=4.4*c, corner=4.4*s;
  const half=(z:number)=>Math.min(edge,edge+corner-Math.abs(z));
  const color=hex("#ac9985");
  let j=0;
  for(const [a,b,n] of [[-edge,-corner,14],[-corner,corner,20],[corner,edge,14]]) {
    for(let i=0;i<n;i++,j++) {
      const z=a+(b-a)*i/n, end=a+(b-a)*(i+1)/n;
      const seam=end-.0037;
      const board=(u:number,v:number,tint:RGB,lm:number)=>{
        k.poly("wood",[X,1.15,Z],[1,0,0],[0,0,-1],
          [[-half(u),u],[half(u),u],[half(v),v],[-half(v),v]],[],
          {lm,tint,noCast:true,off:[j*.291,j*.422]});
      };
      board(z,seam,mul(color,.86+(j*7%11)*.022),8);
      board(seam,end,mul(color,.42),1);
    }
  }
}

function post(k:Kit,i:number) {
  const [x,,z]=pt(3.75,i,0);
  k.at(x,1.15,z,(i+.5)*pitch,()=>{
    const block=(y:number,h:number,w:number)=>k.box("trim",0,y,0,w,h,w,{lm:4,rot:h>w,tint:white,skip:"bt"});
    block(0,.187,.326); block(.187,.823,.239); block(2.506,.692,.235);
    k.box("trim",0,.168,0,.331,.056,.331,{lm:3,tint:white,skip:"b"});
    k.box("trim",0,.986,0,.254,.067,.254,{lm:3,tint:white,skip:""});
    k.lathe("trim",0,1.053,0,[[.117,0],[.118,.044],[.09,.071],[.088,.11],[.112,.139],[.111,.189],
      [.091,.22],[.114,.365],[.108,.446],[.085,.508],[.12,.549],[.118,.625],[.084,.663],[.079,.717],
      [.11,.75],[.105,.789],[.085,.825],[.108,.913],[.087,1.276],[.113,1.298],[.113,1.347],[.086,1.378],[.115,1.411],[.115,1.453]],10,{tint:white,lm:6,rot:true});
    k.box("trim",0,2.486,0,.246,.064,.246,{tint:white,lm:4,skip:""});
    k.box("trim",0,3.126,0,.279,.072,.279,{tint:white,lm:3,skip:""});
    block(3.198,.61,.163);
  });
  const w=3.75*s;
  k.at(X,0,Z,(i+3)*pitch,()=>{
    const z=3.75*c;
    k.box("trim",0,4.348,z,w*2,.183,.16,{lm:4,tint:white,skip:""});
    for(const dir of [-1,1]) {
      // A sawn brace under the beam, with a small bead near either end.
      const path:P[]=[[.085,0],[.737,0],[.737,.084],[.673,.094],[.645,.135],[.56,.116],
        [.454,.155],[.343,.225],[.253,.321],[.187,.435],[.158,.546],[.177,.594],[.133,.634],[.085,.637]];
      const x=-dir*w, point=([d,h]:P,t:number):V3=>[x+dir*d,4.348-h,z+t];
      for(const t of [-.045,.045]) k.poly("trim",[x,4.348,z+t],[dir,0,0],[0,-1,0],path,[],{tint:white,lm:4,flip:dir*t>0});
      k.grid("trim",[-.045,.045].map(t=>[...path,path[0]].map(p=>point(p,t))),{tint:white,lm:3,flip:dir>0});
    }
    if(i===5) return;
    for(const [y,h,d] of [[1.239,.075,.09],[2.033,.079,.13],[2.112,.027,.154]])
      k.box("trim",0,y,z,w*2-.18,h,d,{lm:4,tint:white,skip:"ew"});
    for(let j=1;j<=15;j++) {
      const t=w*(j/8-1);
      k.box("trim",t,1.314,z,.046,.719,.046,{lm:2,rot:true,tint:white,skip:"bt"});
      for(const y of [1.435,1.868]) k.lathe("trim",t,y,z,[[.026,0],[.041,.032],[.034,.073],[.026,.082]],5,{tint:white,lm:1.5,pc:true,fine:true});
    }
  });
}

function strings(k:Kit) {
  for(const [x,z,y] of [[12,-18,4.4],[48.24,-18,4.4],[10,-44,4.4],[30,-16,4.6],[30,-47,4.6]]) {
    const dx=x-X,dz=z-Z, scale=1.3*c/Math.max(Math.abs(dx),Math.abs(dz),(Math.abs(dx)+Math.abs(dz))/Math.SQRT2);
    const a:V3=[X+scale*dx,6.958,Z+scale*dz];
    k.tube("wood",[[x,WALK_Y,z],[x,y+.12,z]],.051,8,{rot:true,lm:2,tint:hex("#7b6349")});
    // Flanged socket at the brickwork, rain cap over the timber.
    k.lathe("steel",x,WALK_Y,z,[[.083,0],[.083,.035],[.061,.064],[.059,.192]],6,
      {tint:IRON,lm:1,shade:[.45,.84,1,.88].flatMap(a=>Array(7).fill(a))});
    k.lathe("steel",x,y+.115,z,[[.069,0],[0,.057]],5,{tint:IRON,lm:1});
    k.tube("steel",[a,[X+scale*dx*1.12,6.965,Z+scale*dz*1.12]],.022,5,{lm:1,tint:IRON});
    PAPEL.push({a,b:[x,y,z]});
  }
}

export function kiosk(k:Kit, stairs:(k:Kit,x:number,w:number,n:number,h:number,go:number,o?:{lm?:number;back?:number;mat?:string})=>void,
  cord:(k:Kit,x:number,y0:number,y1:number,z:number)=>void) {
  paving(k);
  // The cut for the stairs goes right through the stone skirt and the coping.
  for(const i of corners) {
    const course=(mat:string,profile:P[],lm:number)=>{
      for(const side of i===5?[-1,1]:[0]) k.grid(mat,profile.map(([r,y])=>{
        const a=pt(r,i,y),b=pt(r,i+1,y);
        if(side<0) b[0]=X-1.5;
        if(side>0) a[0]=X+1.5;
        return [a,b];
      }),{lm,off:[.39*i,0]});
    };
    course("granite",[[4.3,.152],[4.3,.985]],9);
    course("hammered",[[4.3,.985],[4.397,.985],[4.42,1.005],[4.42,1.13],[4.4,1.15]],5);
    post(k,i);
  }
  deck(k);
  k.at(X,.15,pt(4.42,5,0)[2],0,()=>stairs(k,0,3,5,1,.36,{lm:8,mat:"hammered",back:.13}));
  k.rect("hammered",[X-1.5,1.15,pt(4.42,5,0)[2]],[3,0,0],[0,0,-.02*c],{lm:4});
  roof(k,4.98,4.36,1.3,6.61);
  roof(k,1.84,7.23,.12,8.08,true);
  for(const i of corners) {
    const inside=(r:number,y:number)=>[pt(r,i+1,y),pt(r,i,y)];
    k.grid("trim",[inside(1.33,6.51),inside(1.219,6.535),inside(1.219,7.18)],{tint:hex("#d6c6a9"),lm:4});
    k.at(X,0,Z,(i+3)*pitch,()=>{
      const z=1.3*c;
      k.box("trim",0,6.547,z-.035,2.6*s,.644,.07,{lm:3,tint:white,skip:"bt"});
      k.box("louver",0,6.69,z+.009,.784,.36,.018,{lm:4,tint:hex("#666761"),skip:"n"});
      for(let j=0;j<4;j++) k.rect("trim",[-.389,6.702+.085*j,z+.059],[.778,0,0],[0,.068,-.041],
        {lm:2,tint:hex("#797a71"),noCast:true});
      for(const y of [6.647,7.05]) k.box("trim",0,y,z+.024,.911,.043,.048,{lm:2,tint:white});
      for(const x of [-.42,.42]) k.box("trim",x,6.69,z+.022,.06,.36,.044,{lm:2,tint:white});
    });
  }
  k.poly("wood",[X,7.18,Z],[1,0,0],[0,0,1],corners.map((i):P=>{
    const p=pt(1.82,i,0); return [p[0]-X,p[2]-Z];
  }),[],{tint:hex("#ae8759"),lm:4});
  k.lathe("lampBrass",X,8.04,Z,[[.142,0],[.136,.069],[.055,.087],[.114,.143],[.054,.238],[0,.73]],10,{tint:hex(PAINT.brass),lm:2});
  cord(k,X,5.44,7.18,Z);
  k.lathe("gloss",X,5,Z,[[0,0],[.16,.057],[.235,.19],[.224,.313],[.11,.434],[.015,.465]],12,{tint:[1.2,1.12,.94],lm:3});
  strings(k);
}

// The old pots at the four corners keep their centres.
for(const [i,f] of [[0,"mum"],[1,"aster"],[2,"rust"],[7,"rust"]] as const) {
  const [x,,z]=pt(4.98,i,0);
  beds.push([x,z,f,1.15,"tub"]);
}
beds.push([34.83,-28.84,"mum",.91,"tub"],[46.48,-43.6,"rust",1.08,"tub"],[46,-38.4,"mum",1.1,"tub"]);

/** A lamp post of cast iron: a fluted foot with rings, a collar at breast height, a crosspiece for the ladder, a lantern of four panes that widens upwards under a roof with a knob. */
export function castLamp(k: Kit, x: number, z: number, y = 0.152) {
  const t = IRON.map((v) => v * 0.42) as RGB /* (black paint) */, q = { tint: t, lm: 3 }; k.lathe("steel", x, y, z, [[0.2, 0], [0.2, 0.09], [0.17, 0.12], [0.17, 0.17], [0.14, 0.2], [0.115, 0.3], [0.1, 0.62], [0.12, 0.65], [0.12, 0.7], [0.085, 0.74], [0.07, 0.95], [0.085, 0.98], [0.085, 1.02], [0.055, 1.07], [0.046, 2.2], [0.062, 2.22], [0.062, 2.26], [0.044, 2.29], [0.038, 3.25], [0.062, 3.28], [0.062, 3.32], [0.04, 3.36], [0.05, 3.42], [0.105, 3.47], [0.115, 3.5]], 12, q);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, c = Math.cos(a), s = Math.sin(a); k.tube("steel", [[x + c * 0.128, y + 0.21, z + s * 0.128], [x + c * 0.106, y + 0.6, z + s * 0.106]], 0.011, 4, { tint: t, lm: 0.6, fine: true, noCast: true }); } k.tube("steel", [[x - 0.26, y + 3.18, z], [x + 0.26, y + 3.18, z]], 0.014, 6, { tint: t, lm: 1 }); for (const s of [-1, 1]) k.lathe("steel", x + s * 0.26, y + 3.16, z, [[0, 0], [0.022, 0.012], [0.022, 0.028], [0, 0.04]], 7, { tint: t, lm: 0.5, fine: true });
  const y0 = y + 3.52, y1 = y + 3.96, a = 0.1, b = 0.175, S: P[] = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]]; k.box("steel", x, y0 - 0.025, z, 0.23, 0.03, 0.23, { tint: t, lm: 1, skip: "" });
  k.grid("gloss", [S.map(([u, v]): V3 => [x + u * a, y0, z + v * a]), S.map(([u, v]): V3 => [x + u * b, y1, z + v * b])], { tint: [0.92, 0.88, 0.76], lm: 3 }); for (let i = 0; i < 4; i++) { const [u, v] = S[i], [u2, v2] = S[i + 1], e = 0.008; k.tube("steel", [[x + u * (a + e), y0, z + v * (a + e)], [x + u * (b + e), y1, z + v * (b + e)]], 0.0125, 4, { tint: t, lm: 1 }); k.tube("steel", [[x + u * (b + e), y1, z + v * (b + e)], [x + u2 * (b + e), y1, z + v2 * (b + e)]], 0.016, 4, { tint: t, lm: 1 }); const m = [(u + u2) / 2, (v + v2) / 2]; k.tube("steel", [[x + m[0] * (a + 0.004), y0, z + m[1] * (a + 0.004)], [x + m[0] * (b + 0.004), y1, z + m[1] * (b + 0.004)]], 0.006, 4, { tint: t, lm: 0.5, fine: true, noCast: true }); }
  const ring = (r: number, h: number): V3[] => S.map(([u, v]): V3 => [x + u * r, h, z + v * r]); k.grid("steel", [ring(0.232, y1 - 0.005), ring(0.225, y1 + 0.02), ring(0.13, y1 + 0.11), ring(0.075, y1 + 0.2), ring(0.06, y1 + 0.21)], { tint: t, lm: 2 }); k.grid("steel", [ring(0.06, y1 - 0.004), ring(0.232, y1 - 0.005)], { tint: t, lm: 0.6, noCast: true }); k.lathe("steel", x, y1 + 0.2, z, [[0.075, 0], [0.08, 0.03], [0.05, 0.06], [0.028, 0.08], [0.04, 0.11], [0.03, 0.14], [0.01, 0.17], [0.006, 0.24], [0, 0.245]], 10, { tint: t, lm: 1 });
}
/** A table `w` by `d` under a cloth that hangs down in folds, longest at its corners; its middle at x, z, turned by `rot`; top at `h`. `drop`: how far it hangs down. */
export function clothTable(k: Kit, x: number, y: number, z: number, w: number, d: number, c: RGB, o: { h?: number; drop?: number; seed?: number; legs?: RGB; rot?: number; /** how deep its folds are */ folds?: number } = {}) {
  const h = o.h ?? 0.752, drop = o.drop ?? 0.3, sd = o.seed ?? 1, deep = o.folds ?? 1; k.at(x, y, z, o.rot ?? 0, () => {
    k.box("wood", 0, h - 0.045, 0, w, 0.04, d, { tint: hex("#9a7446"), lm: 4, skip: "t" }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.tube("steel", [[a * (w / 2 - 0.16), 0, b * (d / 2 - 0.1)], [a * (w / 2 - 0.2), h - 0.05, b * (d / 2 - 0.12)]], 0.018, 5, { tint: o.legs ?? IRON, lm: 1.5 });
    // (round the table's edge: a point every 9 cm and four at each corner, where the cloth stands out in a cone)
    const ring: { p: P; n: P; corner: number; s: number }[] = [], W = w / 2 + 0.004, D = d / 2 + 0.004, side = (a: P, b: P, nn: P) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(3, Math.round(l / 0.09)); for (let i = 0; i <= m; i++) { const t = i / m, e = Math.min(t, 1 - t) * l; ring.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: nn, corner: Math.max(0, 1 - e / 0.22), s: 0 }); } };
    side([-W, D], [W, D], [0, 1]); side([W, D], [W, -D], [1, 0]); side([W, -D], [-W, -D], [0, -1]); side([-W, -D], [-W, D], [-1, 0]); ring.push({ ...ring[0] }); for (let i = 1, s = 0; i < ring.length; i++) { s += Math.hypot(ring[i].p[0] - ring[i - 1].p[0], ring[i].p[1] - ring[i - 1].p[1]); ring[i].s = s; } // (at a corner the two sides' normals meet: between them the cloth falls outwards)
    const N = ring.length - 1, nor = ring.map((q, i): P => { const a = ring[(i + N - 1) % N].n, b = ring[(i + 1) % N].n, m: P = [q.n[0] * 2 + a[0] + b[0], q.n[1] * 2 + a[1] + b[1]], l = Math.hypot(...m) || 1; return [m[0] / l, m[1] / l]; });
    const wave = (s: number) => Math.sin(s * 13 + sd * 2 + Math.sin(s * 5.1 + sd) * 1.7) * 0.6 + Math.sin(s * 29 + sd) * 0.3, shade = ring.map((_, i) => { const s = ring[i === N ? 0 : i].s, slope = (wave(s + 0.03) - wave(s - 0.03)) * 0.5; return Math.max(0.6, Math.min(1.12, 0.96 + 0.12 * wave(s) - 0.24 * slope)); }); // (what lies in a fold is darker, and so is the side of it away from the sun)
    const row = (t: number): V3[] => ring.map((q, i) => { const j = i === N ? 0 : i, s = ring[j].s, fold = wave(s); /* (its first row lies under the top's edge: no gap one sees the board through) */ if (!t) return [q.p[0] - nor[j][0] * 0.004, h - 0.0004, q.p[1] - nor[j][1] * 0.004]; const out = 0.006 + t * (0.02 + 0.055 * q.corner + 0.02 * deep * Math.max(-0.4, fold)), l = Math.min(h - 0.025, drop * (1 + 0.42 * q.corner * q.corner) + 0.012 * Math.sin(s * 9 + sd)); return [q.p[0] + nor[j][0] * out, h - 0.002 - t * l, q.p[1] + nor[j][1] * out]; }), rows = [1, 0.72, 0.38, 0.1, 0].map(row);
    k.grid("mantel", rows, { tint: c, lm: 5, shade }); k.grid("cloth", rows.map((r) => [...r].reverse()), { tint: mul(c, 0.6), lm: 2, noCast: true });
    const top = (u: number, v: number): V3 => [u * W, h + 0.0012 * Math.sin(u * 9 + v * 4 + sd) + 0.001, -v * D]; k.grid("mantel", [-1, -0.5, 0, 0.5, 1].map((v) => Array.from({ length: 9 }, (_, i): V3 => top(i / 4 - 1, v))), { tint: c, lm: 8 });
  });
}
