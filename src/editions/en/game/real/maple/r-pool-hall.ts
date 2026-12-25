// The Corner Pocket. The bar and the panelling are quartered oak with dark varnish.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RoomSet } from "@/game/real/rooms/set";
import { SERIF, plaque } from "@/game/real/rooms/letters";
import { BRASS, glass } from "@/game/real/rooms/furniture";
import { rod, round, soft, vessel } from "@/game/real/rooms/shapes";
import { label, labels } from "@/game/real/rooms/goods";
import { coldcase } from "@/game/real/rooms/machines";
import { HARBOR as C } from "./in-parts";

const dark=hex("#4a2d20"),oak=hex("#72472d");
export function trim(R:RoomSet) {
  for(const side of ["front","left","right","back"] as const) {
    R.wall(side,(k,len)=>{
      const runs=side==="front"?[[.03,1.04],[3.36,4.27],[6.73,7.64],[9.96,10.97]]:[[.02,len-.02]];
      for(const [a,b] of runs) {
        const w=b-a,n=Math.max(1,Math.round(w/.65));
        for(let i=0;i<=n;i++){
          const x=a+.027+i*(w-.054)/n;
          k.box("oak",x,.154,.009,.054,1.11,.018,{tint:mul(oak, .9+(i%4)*.06),lm:4,bevel:.003,skip:"nbt"});
        }
        for(const y of [.14,1.202]) k.box("oak",(a+b)*.5,y,.011,w,.057,.024,{tint:dark,lm:7,bevel:.005,skip:"n"});
        k.box("oak",(a+b)*.5,1.247,.019,w,.052,.04,{tint:oak,lm:8,bevel:.006,skip:"n"});
      }
    });
  }
}
export function raisedBar(k:Kit,x:number,z:number){
  const front=z+.431;
  for(const X of [x-1.232,x,x+1.232]){
    k.box("oak",X,.249,front+.011,1.01,.636,.022,{tint:dark,lm:10,bevel:.009,skip:"n"});
    for(const s of [-1,1]){
      k.box("oak",X+s*.524,.222,front+.017,.035,.69,.031,{tint:oak,lm:5,bevel:.005,skip:"n"});
      k.box("oak",X,s<0?.218:.885,front+.017,1.011,.036,.031,{tint:oak,lm:6,bevel:.005,skip:"n"});
    }
  }
  for(const y of [.074,.934]) k.box("oak",x,y,front+.022,3.8,.086,.051,{tint:oak,lm:9,bevel:.009,skip:"n"});
  for(const s of [-1,1]) {
    const X=x+s*1.86;
    soft(k,"brass",X,.18,z+.56,.043,.043,.043,{tint:BRASS,lm:2,rows:6,seg:10,e:1});
  }
}

const names=["Amber ale","Porter","Cider","Rye","Gin","Tonic","Seltzer","Pale ale"];
const shades=["#602918","#281a0e","#4f6031","#9e481c","#365848","#789996","#52847a","#3e261c"].map(s=>hex(s));
const paper=["#ead5a9","#493027","#70825c","#9d4529","#dfdbc3","#eeecd3","#ede1c5","#854237"];
function stock(R:RoomSet,x:number,y:number,z:number,r:number,h:number,i:number,a:number) {
  const k=R.k,tint=shades[i],neck=i%3===0?.81:.765;
  k.lathe("gloss",x,y,z,[[r*.83,0],[r,h*.026],[r,h*.558],[r*.862,h*.64],[r*.359,h*neck],[r*.351,h*.943],[r*.4,h*.949],[r*.4,h*.966],[0,h*.966]],14,{tint,lm:4});
  k.lathe("brass",x,y,z,[[r*.416,h*.903],[r*.42,h*.988],[0,h]],10,{tint:i%2?C.madder:C.brass,lm:2});
  const darkLabel=[1,2,3,7].includes(i),ink=darkLabel?"#f6e1ba":"#442418";
  const pic=R.pic(.13,.105,(g,w,h)=>{
    g.fillStyle=paper[i];g.fillRect(0,0,w,h);
    g.strokeStyle=g.fillStyle=ink;g.lineWidth=.024*h;g.strokeRect(.04*w,.046*h,.92*w,.91*h);
    g.textBaseline="middle";g.textAlign="center";g.font="bold "+h*.219+"px "+SERIF;
    g.fillText(names[i],w*.5,h*.655,w*.79);g.lineWidth=.022*h;
    g.beginPath();g.arc(w*.5,h*.319,h*.143,0,Math.PI*2);g.stroke();
    g.beginPath();g.moveTo(w*.384,h*.322);g.quadraticCurveTo(w*.464,h*.241,w*.5,h*.33);
    g.quadraticCurveTo(w*.575,h*.414,w*.619,h*.322);g.stroke();
  },900,"pocket"+i);
  k.at(x,y,z,a,()=>{
    k.grid("pic",[h*.152,h*.512].map(u=>Array.from({length:9},(_,j):V3=>{
      const t=(j-4)*.34;
      return [(r+.00096)*Math.sin(t),u,(r+.00096)*Math.cos(t)];
    })),{pic,lm:4,noCast:true});
  });
}
export function bottles(R:RoomSet,a:number,b:number) {
  const r=rng(182),m=(a+b)*.5;
  for(const [s,y] of [1.27,1.77,2.27].entries()){
    for(const [j,[p,q]] of [[a+.13,m-.7],[m-.53,m+.53],[m+.71,b-.13]].entries()) {
      if((s===0&&j!==1)||(s===1&&j===2)){
        for(let t=0;t<9;t++)glass(R.k,p+.044+t*(q-p-.088)/8,y,.137,.037,.132+.036*(t%3));
        continue;
      }
      let X=p+.025;
      while(X<q-.025){
        const i=Math.floor(r()*names.length),rad=.034+r()*.012,h=.262+.123*r(),n=1+Math.floor(r()*3);
        for(let t=0;t<n&&X<q-.025;t++){
          stock(R,X,y,.131+(r()-.5)*.045,rad,h,i,r()*.68-.34);
          X+=rad*2+.021;
        }
        X+=r()*.045;
      }
    }
  }
}

// Keep the chiller, its shelves and door. Fill it with the bar's own soft drinks.
export function cooler(R:RoomSet) {
  const k=R.k,n=k.pieces.length;
  coldcase(k,2.55,-4.66,0,.72,1.72,{tint:dark,kinds:["bottle"],light:true,
    head:R.pic(.66,.17,plaque("Cold drinks","#1d382b","#eacf97",{font:SERIF,size:.65,worn:.04}),620)});
  const rack=labels("bottle");
  let j=0;
  for(const p of k.pieces.slice(n)) if(p.mat==="goods-gloss"){
    const id=rack[[3,4,6,7][Math.floor(j++/6)%4]];
    const [a,b,c,d]=label(id,0,.05,1,.95);
    p.o.pic=[a,b,c,d];
    p.uv=p.st.map((v,i)=>i%2?b+v*(d-b):a+v*(c-a));
  }
}

export function pretzels(k:Kit,x:number,y:number,z:number,seed=8) {
  vessel(k,"gloss",x,y,z,[[.048,0],[.055,.009],[.092,.047],[.092,.055]],.004,{lm:6,tint:C.cream,seg:19});
  const r=rng(seed);
  for(let i=0;i<8;i++){
    const a=2.4*i,b=i<6?.048:.019;
    k.at(x+b*Math.cos(a),y+.025+i*.004,z+b*Math.sin(a),a+.65,()=>{
      rod(k,"linen",[[-.015,.003,.006],[.008,.005,-.014],[.022,.003,-.012],[.023,.002,.003],[0,0,.016],[-.022,0,.003],[-.022,.001,-.012],[-.008,.002,-.014],[.014,.009,.008]],.0048,{steps:2,seg:5,tint:mul(hex("#ac5928"),.85+r()*.46),lm:3});
    });
  }
}
export function taps(k:Kit,x:number,y:number,z:number){
  k.lathe("brass",x,y,z,[[.086,0],[.089,.012],[.07,.024],[.043,.035],[.043,.247],[.053,.261],[.052,.276],[.033,.29],[.03,.319],[0,.336]],20,{lm:6,tint:BRASS});
  k.tube("brass",[[x-.163,y+.216,z],[x+.163,y+.216,z]],.023,12,{tint:BRASS,lm:4});
  for(const s of [-1,1]){
    const X=x+s*.15;
    k.tube("brass",[[X,y+.216,z],[X,y+.216,z+.093],[X,y+.179,z+.1]],.016,10,{tint:BRASS,lm:3});
    round(k,"brass",X,y+.218,z+.043,.012,.078,{tint:BRASS,seg:9,lm:3});
    k.lathe("oak",X,y+.293,z+.043,[[.014,0],[.012,.045],[.021,.096],[.021,.117],[0,.128]],12,{tint:s===1?C.madder:C.fir,lm:4});
  }
}
