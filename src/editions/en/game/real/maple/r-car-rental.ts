// The old garage floor, the oak chairs and the rental keys.
import type { Kit } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { fit, SANS } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";
import { SURFACES } from "@/game/real/surfaces";
import { MORE } from "@/game/real/more";

// The pores, trowel marks and saw cuts are in the texture. Use the ordinary room floor shader.
SURFACES.harborSlab = {s:5.2,d:.0008,big:true,glsl:`
  float cloud = fbm(p*4.,4.,5), fine=fbm(p*186.,186.,3);
  float sweep = fbm(p*vec2(23.,5.)+cloud*3.,vec2(23.,5.),4);
  vec3 chip = cells(p*127.,127.,1.);
  float fleck=(1.-smoothstep(.055,.175,chip.x))*(chip.z-.55);
  vec2 e=abs(fract(p*2.+vec2(.31,.67))-.5);
  float cut=1.-smoothstep(.0008,.003,min(e.x,e.y)+.001*(fine-.5));
  col=vec3(.69,.675,.645)*(.68+.28*cloud+.18*sweep+.18*fine+.52*fleck-.31*cut);
  h=.48+.08*fine+.07*sweep+.37*fleck-.46*cut; r=.31+.16*cloud+.11*fine+.18*cut;`};
MORE.harborSlab={surf:"harborSlab",special:"floor",rough:.78,env:1.04};

const forest=hex("#1e3d33"), oak=hex("#845838"), brass={tint:C.brass,lm:3};

/** Square legs, a sloping back and a broad top rail. The seat is at the old chair height. */
export function chair(k:Kit,x:number,z:number,turn:number) {
  k.at(x,0,z,turn,()=>{
    const q={tint:oak,lm:9};
    k.box("oak",0,.384,0,.444,.041,.448,{...q,bevel:.01,skip:""});
    for(const s of [-1,1]){
      for(const v of [-1,1])k.box("oak",s*.183,0,v*.179,.041,.384,.041,{...q,rot:true,bevel:.003,skip:"bt"});
      k.box("oak",s*.183,.32,0,.026,.064,.32,q);
      k.box("oak",0,.32,s*.179,.326,.064,.025,q);
      k.box("oak",s*.183,.149,0,.022,.025,.32,{...q,skip:""});
      k.box("oak",0,s<0?.139:.175,s*.179,.326,.026,.022,{...q,skip:""});
      k.tube("oak",[[s*.183,.422,-.183],[s*.191,.866,-.255]],.023,6,q);
    }
    const slat=(u:number,a:number,b:number,w:number,d:number)=>{
      const face=(y:number,f:number):V3[]=>[-1,1].map((s):V3=>[u+w*s/2,y,-.184-(y-.425)*.164+f*d*.5]);
      const front=face(a,1),back=face(a,-1),top=face(b,1),rear=face(b,-1);
      k.grid("oak",[front,top,rear,back,front],{...q,rot:true});
      k.grid("oak",[[back[0],front[0]],[rear[0],top[0]]],q);
      k.grid("oak",[[front[1],back[1]],[top[1],rear[1]]],q);
    };
    for(let i=-2;i<=2;i++)slat(i*.067,.486,.805,.033,.016);
    slat(0,.448,.486,.367,.026);
    slat(0,.805,.886,.422,.048);
  });
}

export function panels(k:Kit,front:number) {
  const edge={tint:forest,lm:7};
  for(let j=0;j<6;j++) {
    for(let i=0;i<4;i++) k.box("oak",(i-1.5)*1.216,.164+j*.12,front-.069,1.209,.116,.026,{
      tint:mul(C.oak,.82+.042*((j*3+i*7)%7)),lm:11,off:[i*.8,j*.296],bevel:.003,skip:"n"
    });
    for(const s of [-1,1]) k.at(s*2.432,.164+j*.12,-2.8,s*Math.PI/2,()=>{
      k.box("oak",0,0,0,.84,.116,.027,{tint:mul(C.oak,.95),lm:8,bevel:.003,skip:"n",off:[.3,j*.23]});
    });
  }
  for(const [y,h] of [[0,.164],[.88,.105]]) k.box("lacquer",0,y,-2.8,4.946,h,.932,{...edge,bevel:.006,skip:""});
  for(let i=-2;i<=2;i++){
    const x=i*1.216;
    k.box("lacquer",x,.164,front-.05,.079,.716,.036,{...edge,bevel:.005,skip:"ntb"});
    for(const y of [.205,.831]) k.box("brass",x,y,front-.031,.01,.01,.004,{...brass,skip:"n"});
  }
  for(const s of [-1,1])k.box("lacquer",s*2.435,.164,-3.246,.076,.716,.04,{...edge,skip:"tb"});
}

/** A steel ring carries a key and a numbered leather tag. */
function ring(k:Kit,x:number,y:number,z:number,r:number) {
  const points=Array.from({length:13},(_,i):V3=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z]);
  k.tube("steel",points,.0025,4,{tint:[.68,.67,.63],lm:2});
}
export function keyBoard(R:RoomSet){
  const k=R.k, wood={tint:oak,lm:10};
  k.box("oak",7,1.43,.031,3.28,.815,.062,{...wood,rot:true,skip:"n"});
  for(const s of [-1,1]){
    k.box("oak",7,1.82+s*.403,.066,3.34,.04,.063,{...wood,tint:C.walnut,bevel:.006,skip:"n"});
    k.box("oak",7+s*1.649,1.457,.066,.042,.767,.063,{...wood,tint:C.walnut,rot:true,bevel:.005,skip:"n"});
  }
  k.box("oak",7,1.82,.066,3.257,.018,.019,{tint:C.walnut,lm:6,skip:"n"});
  for(let i=0;i<16;i++)for(let j=0;j<2;j++){
    const x=5.59+i*.188, y=2.078-j*.345, name="ABCD"[j*2+Math.floor(i/8)]+(1+i%8);
    k.tube("brass",[[x,y,.06],[x,y,.12],[x,y+.016,.128]],.006,6,brass);
    const label=R.pic(.076,.036,(g,w,h)=>{
      g.fillStyle="#dabe87";g.fillRect(0,0,w,h);g.fillStyle="#282420";g.textBaseline="middle";g.textAlign="center";
      fit(g,name,w*.5,h*.54,w*.89,h*.84,SANS,"800");
    },930,"lot"+name);
    k.rect("pic",[x-.038,y+.026,.063],[.076,0,0],[0,.036,0],{pic:label,lm:2,noCast:true});
    if(["A2","A7","B4","B8","C6","D5"].includes(name))continue;
    ring(k,x,y-.02,.104,.026);
    const metal=(i+j)%3?brass:{tint:hex("#bbbec0"),lm:3};
    k.box("brass",x+.012,y-.16,.109,.013,.087,.007,metal);
    k.box("lacquer",x+.012,y-.088,.108,.041,.052,.016,{tint:C.iron,lm:3,bevel:.006,skip:""});
    for(let n=0;n<3;n++)k.box("brass",x+.02,y-.156+.012*n,.109,.008+.003*((i+n)%2),.008,.006,{...metal,pc:true,skip:""});
    k.box("brass",x+.012,y-.068,.117,.012,.014,.003,{...brass,skip:"n"});
    const tint=({B2:C.madder,C2:C.navy,D1:C.iron,D3:C.chalk} as Record<string,RGB>)[name]??[forest,C.walnut,C.putty][(i+j)%3];
    k.box("leather",x-.024,y-.145,.101,.036,.108,.009,{tint,lm:3,bevel:.003,skip:""});
    k.box("brass",x-.024,y-.057,.106,.009,.009,.005,{...brass,pc:true,skip:"n"});
  }
}

/** The key for the silver compact is off its hook, ready to go. */
export function counterKey(R:RoomSet,x:number,y:number,z:number) {
  const {k}=R;
  k.at(x,y,z,-.19,()=>{
    k.box("leather",0,0,0,.235,.012,.143,{tint:oak,lm:7,bevel:.005});
    k.box("steel",-.036,.012,.022,.092,.005,.012,{tint:C.putty,lm:3});
    k.box("rubber",.013,.012,.022,.049,.016,.034,{tint:C.iron,lm:5,bevel:.005});
    k.tube("steel",Array.from({length:15},(_,j):V3=>[.052+.022*Math.sin(j*Math.PI/7),.018,.006+.022*Math.cos(j*Math.PI/7)]),.0026,5,{tint:C.putty,lm:3});
    k.box("leather",.012,.012,-.028,.105,.012,.042,{tint:forest,lm:5,bevel:.004});
    k.rect("pic",[-.033,.0246,-.012],[.07,0,0],[0,0,-.031],{lm:4,noCast:true,pic:R.pic(.07,.031,(g,w,h)=>{
      g.fillStyle="#1e3d33";g.fillRect(0,0,w,h);g.fillStyle="#ffedc5";g.textAlign="center";g.textBaseline="middle";
      g.strokeStyle="#c5a969";g.lineWidth=h*.034;g.strokeRect(.025*w,h*.05,.95*w,h*.9);
      fit(g,"B4",w*.5,h*.54,w*.85,h*.81,SANS,"900");
    },2290)});
  });
}

/** A short stack of folded leaflets. The edges show from both sides of the revolving stand. */
export function guides(k:Kit,x:number,y:number,z:number,width:number,h:number,lean:number,pic:[number,number,number,number]){
  const row=(dy:number,back:number):V3[]=>[-1,1].map((s):V3=>[x+s*width*.5,y+dy*h,z-lean*dy-back]);
  const a=row(0,0),b=row(1,0),c=row(1,.007),d=row(0,.007);
  const paper={tint:C.cream,lm:3};
  k.grid("pic",[a,b],{pic,lm:7});
  k.grid("pic",[[d[1],d[0]],[c[1],c[0]]],{pic,lm:6});
  k.grid("paper",[b,c],paper);
  k.grid("paper",[d,a],paper);
  k.grid("paper",[[d[0],a[0]],[c[0],b[0]]],paper);
  k.grid("paper",[[a[1],d[1]],[b[1],c[1]]],paper);
}

/** Short wooden blinds. Open enough to see the trees, with the slats stacked at the bottom. */
export function blinds(k:Kit,x:number,y:number,w:number,h:number,open:number){
  const z=.087,t=hex("#d4cbbb"),n=Math.floor(h*(1-open)/.044),bottom=y-.064-n*.044;
  k.box("lacquer",x,y-.053,z,w,.049,.052,{tint:t,lm:6,bevel:.003,skip:""});
  for(const s of [-1,1]){
    k.box("lacquer",x+s*(w/2-.022),y-.051,.055,.041,.045,.052,{tint:t,lm:4,skip:"n"});
    k.tube("linen",[[x+s*w*.314,y-.034,z+.022],[x+s*w*.314,bottom,z+.022]],.0022,4,{tint:C.cream,lm:1.5});
  }
  for(let i=0;i<n;i++){
    const a=y-.069-.044*i;
    const edge=(q:number,b:number):V3[]=>[-1,1].map((s):V3=>[x+s*w*.5,a-q*.013+b,z+q*.022]);
    const front=edge(1,.002),back=edge(-1,.002),low=edge(1,-.002),rear=edge(-1,-.002);
    const q={tint:t,lm:4};
    k.grid("lacquer",[front,back],q); k.grid("lacquer",[rear,low],q);
    k.grid("lacquer",[low,front],q); k.grid("lacquer",[back,rear],q);
    k.grid("lacquer",[[rear[0],low[0]],[back[0],front[0]]],q);
    k.grid("lacquer",[[low[1],rear[1]],[front[1],back[1]]],q);
  }
  k.box("lacquer",x,bottom-open*.07,z,w,.021+open*.07,.05,{tint:t,lm:6,bevel:.003,skip:""});
}

/** A cream desk phone, with the receiver resting in two cradles. */
export function deskPhone(k:Kit,x:number,y:number,z:number,turn:number) {
  k.at(x,y,z,turn,()=>{
    const shell={tint:hex("#d9cdb2"),lm:5}, dark={tint:C.iron,lm:3};
    k.box("rubber",0,0,0,.19,.008,.17,dark);
    k.box("lacquer",0,.008,0,.2,.043,.18,{...shell,bevel:.007,skip:""});
    k.box("lacquer",.036,.051,0,.115,.008,.151,{...dark,bevel:.003});
    k.box("glow",.036,.059,-.053,.091,.002,.025,{tint:hex("#75847f"),lm:2});
    for(let i=0;i<12;i++)
      k.box("lacquer",.006+i%3*.03,.059,-.024+Math.floor(i/3)*.024,.023,.005,.017,{...shell,lm:2});
    for(const s of [-1,1]){
      k.box("lacquer",-.058,.051,s*.061,.065,.01,.046,{...shell,bevel:.003});
      k.box("lacquer",-.058,.061,s*.068,.058,.032,.052,{...shell,bevel:.009,skip:""});
    }
    k.box("lacquer",-.058,.078,0,.045,.02,.157,{...shell,bevel:.008,skip:""});
    k.tube("rubber",[[-.085,.077,.068],[-.117,.06,.084],[-.137,.006,.057],[-.14,.005,-.035],[-.099,.028,-.057]],.004,6,dark);
  });
}
