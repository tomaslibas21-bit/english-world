// The cloth shares the sign sheet. The edge at u = 0 lies along the staff.
import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/lists";
import type { Sign } from "@/game/real/town/parts";

export const colors = "Stars and Stripes";
const up=.76, out=Math.sqrt(1-up*up);

export function staff(k:Kit,x:number,y:number) {
  const brass=hex("#bc924d"), iron=hex("#253039");
  const point=(d:number):V3=>[x,y+up*d,.108+out*d];
  k.box("steel",x,y-.13,.069,.17,.27,.138,{tint:iron,lm:3,skip:"n"});
  k.tube("lampBrass",[point(0),point(.225)],.052,8,{tint:brass,lm:2});
  k.tube("trim",[point(.21),point(2.42)],.025,8,{tint:hex("#e7dfd1"),lm:2});
  for (const d of [1.32,2.32]) k.tube("lampBrass",[point(d-.018),point(d+.018)],.035,8,{tint:brass,lm:2});
  const [a,b,c]=point(2.42);
  k.lathe("lampBrass",a,b,c,[[0,-.061],[.055,-.031],[.055,.031],[0,.061]],8,{tint:brass,lm:2});
  SIGNS.push({...k.place(point(2.32)),text:colors,w:1.9,h:1,bg:"#b12739",fg:"#fff9ed",edge:"#1f3154"});
}

export function paintFlag(x:CanvasRenderingContext2D,s:Sign,w:number,h:number) {
  for(let i=0;i<13;i++) {
    x.fillStyle=i%2?s.fg:s.bg;
    x.fillRect(0,h*i/13,w,h/13+.8);
  }
  const b=w*.4,d=h*7/13;
  x.fillStyle=s.edge; x.fillRect(0,0,b,d);
  x.fillStyle=s.fg;
  for(let j=1;j<=9;j++) for(let i=j%2?1:2;i<12;i+=2) {
    x.beginPath();
    for(let n=0;n<10;n++) {
      const t=n*Math.PI/5,r=h*(n%2?.013:.031);
      x.lineTo(b*i/12+r*Math.sin(t),d*j/10-r*Math.cos(t));
    }
    x.fill();
  }
  // Narrow shadows in the folds, with a folded hem at each end.
  const fold=x.createLinearGradient(0,.15*h,w,.22*h);
  for(const [u,a] of [[0,.12],[.08,0],[.22,.19],[.32,.04],[.46,0],[.61,.21],[.69,.06],[.77,0],[.923,.18],[1,.03]]) {
    fold.addColorStop(u,"rgba(25,18,22,"+a+")");
  }
  x.fillStyle=fold; x.fillRect(0,0,w,h);
  x.fillStyle="rgba(52,30,18,.24)";
  x.fillRect(0,0,w*.014,h); x.fillRect(w*.986,0,w*.014,h);
}

export function flagCloth(s:Sign,at:number[],S:number,pos:number[],nor:number[],uv:number[],idx:number[]) {
  const [X,Y,w,h]=at, [x,y,z]=s.p;
  // A light breeze carries the fly away from the wall. It hangs lower at the outer edge.
  const point=(u:number,v:number):V3=>{
    const pleat=.075*Math.sin(11*u+v)+.038*Math.sin(18*u-1.6*v);
    return [x+u*(1.17+.12*v)+pleat*u*.55,y-up*v-1.153*u-.16*Math.sin(Math.PI*u),
      z-out*v+.42*u+pleat*Math.min(1,u*5)];
  };
  const n=18,m=6;
  for(const side of [1,-1]) {
    const base=pos.length/3;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const u=i/n,v=j/m,p=point(u,v),a=point(u+.001,v),b=point(u,v+.001);
      const dx=a[0]-p[0],dy=a[1]-p[1],dz=a[2]-p[2],ex=b[0]-p[0],ey=b[1]-p[1],ez=b[2]-p[2];
      const A=dy*ez-dz*ey,B=dz*ex-dx*ez,C=dx*ey-dy*ex,l=side/Math.hypot(A,B,C);
      pos.push(...p); nor.push(A*l,B*l,C*l); uv.push((X+w*u)/S,1-(Y+h*v)/S);
      const q=base+j*(n+1)+i;
      if(j<m && i<n) {
        if(side>0) idx.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1);
        else idx.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2);
      }
    }
  }
}
