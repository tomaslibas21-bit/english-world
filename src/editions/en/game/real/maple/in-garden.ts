// Cut flowers, pots and the harvest. The starts of the stems are inside the neck of the jug.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB } from "@/game/real/rooms/set";
import { rod, soft, vessel } from "@/game/real/rooms/shapes";
import { arc, blade } from "@/game/real/rooms/greens";
import { HARBOR as C } from "./in-parts";

const P=Math.PI, green=hex("#53623c"), blue=hex("#425575");
function spray(k: Kit,a: number,n: number,at: number,d: number) {
  for (let i=0;i<n;i++) {
    const t=a+i*2.39;
    blade(k,"herb",arc([0,at,0],t,.81+(i%3)*.14,-.61,d*(.86+.07*(i%4)),6),v=>d*.213*Math.sin(v*P)**.78,mul(green,.69+.13*(i%4)),{fold:.31,cols:3});
  }
}

/** A salt-glazed jug with a thin cobalt line. Each head has a shaded centre and a cloud of four-petalled flowers. */
export function hydrangeas(k: Kit,x: number,y: number,z: number,size=1,seed=5,tint: RGB=hex("#a16f70")) {
  const r=rng(seed*241+9);
  k.at(x,y,z,seed*1.72,()=>{
    const glaze={tint:C.cream,lm:13};
    vessel(k,"gloss",0,0,0,[[.048,0],[.053,.004],[.054,.08],[.052,.096],[.033,.112],[.032,.128],[.036,.135]],.004,{...glaze,seg:18});
    k.lathe("gloss",0,0,0,[[.0546,.075],[.0546,.079],[.0545,.080]],18,{tint:blue,lm:5});
    rod(k,"gloss",[[.032,.12,0],[.067,.123,0],[.077,.091,0],[.051,.053,0]],.006,{...glaze,steps:3});
    spray(k,.1,8,.124,.136);
    for (let i=0;i<5;i++){
      const a=i*P/2+.24*r(), l=i===4?0:.066, X=l*Math.sin(a),Z=l*Math.cos(a),Y=(i===4 ? .255 : .204)+r()*.018;
      k.tube("leafy",[[0,.106,0],[X*.26,.147,Z*.26],[X,Y,Z]],.0026,4,{tint:green,lm:2});
      const c=mul(tint,.81+.32*r());
      soft(k,"paper",X,Y-.048,Z,.098,.096,.096,{e:1,seg:10,rows:6,lm:7,tint:mul(c,.72)});
      for (let j=0;j<39;j++){
        const b=j*2.4, v=1-(j+.56)*1.57/39, w=Math.sqrt(1-v*v), co=Math.cos(b),si=Math.sin(b);
        const point=(u: number,t: number,d: number):V3=>[X+co*(w*d+v*t)-si*u,Y+v*d-w*t,Z+si*(w*d+v*t)+co*u];
        const shade=mul(c,.72+r()*.78), d=.045+r()*.005;
        const ring=(size: number):V3[]=>Array.from({length:13},(_,j)=>{
          const a=j*P/6+b, l=size*(j%3===0 ? .43 : 1);
          return point(Math.cos(a)*l,Math.sin(a)*l,d+.004*l/.014);
        });
        k.grid("linen",[ring(0),ring(.014)],{tint:shade,lm:3,pc:j%3!==0,noCast:true,flip:true});
      }
    }
  },size);
}

export function asters(k: Kit,x: number,y: number,z: number,size=1,seed=5,tint: RGB=hex("#93779d")) {
  const r=rng(seed*19+5);
  k.at(x,y,z,seed,()=>{
    k.lathe("gloss",0,0,0,[[.047,0],[.063,.09],[.069,.093],[.069,.104],[.059,.104],[.056,.088]],18,{tint:blue,lm:9});
    k.lathe("soil",0,0,0,[[.057,.091],[0,.094]],14,{tint:[.35,.35,.32],lm:4});
    spray(k,.47,9,.092,.125);
    for (let i=0;i<13;i++) {
      const a=i*2.4,l=.103*Math.sqrt(i/13),co=Math.cos(a),si=Math.sin(a),X=l*co,Z=l*si,Y=.273+r()*.053-l*.9;
      k.tube("leafy",[[X*.36,.092,Z*.36],[X,Y,Z]],.0018,4,{tint:green,lm:2});
      soft(k,"gloss",X,Y-.006,Z,.014,.013,.014,{tint:hex("#de9c36"),e:1,lm:3,seg:6,rows:4});
      const c=mul(tint,.86+r()*.38);
      for (let j=0;j<12;j++){
        const b=j*P/6,L=.018+r()*.007;
        const at=(u: number,d: number):V3=>{
          const p=Math.cos(b)*d+Math.sin(b)*u,q=Math.sin(b)*d-Math.cos(b)*u;
          return [X+co*p-si*q,Y-.002-p*l*8+d*d*12,Z+si*p+co*q];
        };
        k.grid("linen",[[at(-.002,0),at(.002,0)],[at(-.004,L*.79),at(.004,L*.79)],[at(-.001,L),at(.001,L)]],{lm:2,tint:c,pc:j%3===0,noCast:true});
      }
    }
  },size);
}

export function pumpkin(k: Kit,x: number,y: number,z: number,size=1,tint: RGB=hex("#bb5d25")) {
  k.at(x,y,z,.42,()=>{
    soft(k,"gloss",0,0,0,.26,.208,.26,{e:.96,ev:.68,seg:50,rows:12,lm:15,tint,
      at:([X,Y,Z],u,v)=>{const a=1-.107*Math.cos(20*P*u), t=Math.max(0,2*v-1);return [X*a,Y-.036*t**10,Z*a];}});
    k.tube("wood",[[0,.17,0],[.002,.214,-.004],[.021,.239,-.012]],t=>.018-.009*t,8,{tint:hex("#766132"),lm:6});
  },size);
}
export function apple(k: Kit,x: number,y: number,z: number,tint: RGB=hex("#bd3027"),size=1) {
  k.at(x,y,z,0,()=>{
    soft(k,"gloss",0,0,0,.077,.077,.077,{tint,e:.93,ev:.86,lm:12,seg:16,rows:10,
      at:([X,Y,Z],u,v)=>{const a=.91+.18*v+.024*Math.sin(10*P*u);return [X*a,Y-.012*v**15,Z*a];}});
    k.tube("wood",[[0,.065,0],[.005,.085,0]],.0019,5,{tint:C.walnut,lm:3});
  },size);
}
/** A cob still in a few of its leaves. The rows of kernels are one continuous skin. */
export function corn(k: Kit,x: number,y: number,z: number,turn=0,size=1) {
  k.at(x,y,z,turn,()=>{
    const rows=Array.from({length:43},(_,j)=>Array.from({length:25},(_,i):V3=>{
      const a=i*P/12,r=(.025-.002*(j%2)-.002*(i%2))*(1-.65*(j/42)**9);
      return [(j/42-.5)*.216,.025+Math.sin(a)*r,Math.cos(a)*r];
    }));
    k.grid("gloss",rows,{tint:hex("#e4b244"),lm:16,cols:rows.flatMap((row,j)=>row.flatMap((_,i)=>mul(hex("#f3c662"),i%2||j%2 ? .7 : 1.26)))});
    for (const s of [-1,1]) {
      k.grid("linen",[-.123,-.092,-.041,.039,.127].map((v,i):V3[]=>[[v,.006,.003*s],[v,.014,.021*s],[v,.018+.022*(1-i/4),s*(.026+.014*i/4)]]),{tint:mul(green,s===1?1.82:2.4),lm:8});
    }
  },size);
}
/** A low punnet. Most of the berries are below the paper lip. */
export function cranberries(k: Kit,x: number,y: number,z: number,size=1,seed=12) {
  const r=rng(seed);
  k.at(x,y,z,0,()=>{
    k.box("paper",0,0,0,.156,.064,.125,{tint:hex("#799b93"),bevel:.006,lm:9});
    k.box("paper",0,.055,0,.16,.012,.129,{tint:hex("#a1b6ab"),bevel:.002,lm:6});
    for (let j=0;j<2;j++) for (let a=0;a<8-j;a++) for (let b=0;b<6-j;b++) {
      soft(k,"gloss",(a-3.5+j*.5)*.018+(r()-.5)*.003,.064+j*.012,(b-2.5+j*.5)*.019+(r()-.5)*.003,.018,.017+r()*.005,.019,{tint:mul(hex("#99182d"),.65+r()),seg:6,rows:4,e:1,lm:3,pc:j===1&&a%2===1});
    }
  },size);
}
