// The Corner Pocket. The bar and the panelling are quartered oak with dark varnish.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RoomSet } from "@/game/real/rooms/set";
import { SERIF, plaque } from "@/game/real/rooms/letters";
import { BRASS, glass, socket } from "@/game/real/rooms/furniture";
import { rod, round, soft, turned, vessel } from "@/game/real/rooms/shapes";
import { label, labels } from "@/game/real/rooms/goods";
import { coldcase } from "@/game/real/rooms/machines";
import { HARBOR as C } from "./in-parts";

const dark=hex("#503522"),oak=hex("#62402b");
export function trim(R:RoomSet) {
  for(const side of ["front","left","right","back"] as const) {
    R.wall(side,(k,len)=>{
      const runs=side==="front"?[[.03,1.04],[3.36,4.27],[6.73,7.64],[9.96,10.97]]:[[.02,len-.02]];
      for(const [a,b] of runs) {
        const w=b-a,n=Math.max(1,Math.round(w/.65));
        // The narrow edge round each panel stands proud of the vertical boards.
        for(let i=0;i<n;i++){
          const dx=(w-.054)/n, X=a+.027+dx*(i+.5),pw=dx-.055;
          if(side==="front"?a===.03||a===9.96:i%6===2) {
            k.at(0,0,.008,0,()=>socket(k,X,.28,"socket",hex("#a99168")));
          } else if(side==="front"&&a===3.36) {
            k.at(0,0,.008,0,()=>socket(k,X,.99,"switch2",hex("#c5af85")));
          }
          for(let j=0;j<3;j++){
            const t=mul(dark,1.1+.055*((i+3*j)%5));
            k.box("oak",X+(j-1)*pw/3,.192,.004,pw/3-.001,1.014,.008,{rot:true,tint:t,lm:8,skip:"nbt",off:[i*.33,j*.27]});
          }
          for(const d of [-1,1]){
            k.box("oak",X+d*(pw/2-.012),.196,.012,.024,1.006,.013,{tint:dark,lm:4,rot:true,bevel:.003,skip:"nbt"});
            k.box("oak",X,d<0?.195:1.174,.012,pw-.042,.025,.013,{tint:dark,lm:4,bevel:.003,skip:"n"});
          }
        }
        for(let i=0;i<=n;i++){
          const x=a+.033+i*(w-.066)/n;
          k.box("oak",x,.154,.009,.054,1.11,.018,{tint:mul(oak, .9+(i%4)*.06),rot:true,lm:4,bevel:.003,skip:"nbt"});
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
    k.box("oak",X,.249,front+.011,1.01,.636,.022,{tint:dark,lm:10,rot:true,bevel:.009,skip:"n"});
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
function stock(R:RoomSet,x:number,y:number,z:number,r:number,h:number,i:number,a:number,open=false) {
  const k=R.k,tint=shades[i],neck=i%3===0?.81:.765;
  k.lathe("gloss",x,y,z,[[r*.83,0],[r,h*.026],[r,h*.558],[r*.862,h*.64],[r*.359,h*neck],[r*.351,h*.943],[r*.4,h*.949],[r*.4,h*.98],[r*.3,h],[r*.28,h*.904],[0,h*.904]],14,{tint,lm:4});
  if(!open)k.lathe("brass",x,y,z,[[r*.345,h*.903],[r*.416,h*.903],[r*.42,h],[0,h*1.005]],10,{tint:i%2?C.madder:C.brass,lm:2});
  const darkLabel=[1,2,3,7].includes(i),ink=darkLabel?"#f6e1ba":"#442418";
  const pic=R.pic(.13,.105,(g,w,h)=>{
    g.fillStyle=paper[i];g.fillRect(0,0,w,h);
    g.strokeStyle=g.fillStyle=ink;g.lineWidth=.024*h;g.strokeRect(.04*w,.046*h,.92*w,.91*h);
    g.textBaseline="middle";g.textAlign="center";
    g.font="bold "+h*.221+"px "+SERIF;
    g.fillText(names[i],w*.5,h*.648,w*.82);
    g.font="bold "+h*.088+"px Arial";
    g.fillText(["LIGHTHOUSE","WHARF","ORCHARD","NORTH POINT","NORTH POINT","STILLWATER","STILLWATER","LIGHTHOUSE"][i],w*.5,h*.818,w*.69);
    g.lineWidth=.024*h;
    if(i===2){
      for(const s of [-1,1]){g.beginPath();g.ellipse(.5*w+s*w*.063,h*.348,w*.095,h*.125,s*.4,0,7);g.fill();}
      g.beginPath();g.ellipse(.57*w,h*.175,.072*w,.035*h,-.47,0,7);g.fill();
    }else if(i===0||i===7||i===1){
      g.beginPath();g.moveTo(.44*w,.478*h);g.lineTo(.47*w,.21*h);
      g.lineTo(.53*w,.21*h);g.lineTo(.56*w,.478*h);g.fill();
      g.fillRect(.445*w,.175*h,w*.11,h*.028);
      for(const s of [-1,1]){
        g.beginPath();g.moveTo((.5+s*.075)*w,.182*h);g.lineTo((.5+s*.245)*w,.145*h);
        g.lineTo((.5+s*.245)*w,.244*h);g.fill();
      }
    }else{
      for(let j=0;j<3;j++){
        const y=(.184+j*.109)*h;
        g.beginPath();g.moveTo(.24*w,y);g.bezierCurveTo(.47*w,y-.14*h,.53*w,y+.14*h,.76*w,y);g.stroke();
      }
    }
  },1370,"pocket"+i);
  k.at(x,y,z,a,()=>{
    k.grid("pic",[h*.152,h*.512].map(u=>Array.from({length:7},(_,j):V3=>{
      // Six panels hold the paper clear of the glass on both phone and desktop.
      const t=(j-3)*.373;
      return [(r+.00112)*Math.sin(t),u,(r+.00112)*Math.cos(t)];
    })),{pic,lm:4,noCast:true});
  });
}
export function ale(R:RoomSet,x:number,y:number,z:number,a=0) {
  stock(R,x,y,z,.031,.225,0,a,true);
}
export function bottles(R:RoomSet,a:number,b:number) {
  const r=rng(182),m=(a+b)*.5;
  for(const [s,y] of [1.27,1.77,2.27].entries()){
    for(const [j,[p,q]] of [[a+.13,m-.7],[m-.53,m+.53],[m+.71,b-.13]].entries()) {
      if((s===0&&j!==1)||(s===1&&j===2)){
        for(let t=0;t<9;t++) {
          const X=p+.044+t*(q-p-.088)/8,L=.115+.03*Math.floor(t/3);
          glass(R.k,X,y,.153,.037,L);
          R.k.lathe("gloss",X,y,.153,[[.036,L-.003],[.038,L],[.035,L+.001],[.034,L-.003]],12,{tint:hex("#bcc2b6"),lm:2,noCast:true});
          if(t<8) R.k.with({pc:true},()=>glass(R.k,X+.045,y,.067,.033,L+.005));
        }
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
export function taps(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  // A slotted brass drip tray under the two spouts.
  k.box("brass",x,y,z+.158,.441,.012,.124,{tint:BRASS,lm:6,bevel:.003});
  k.box("brushed",x,y+.012,z+.158,.426,.003,.111,{tint:hex("#918775"),lm:5});
  for(let i=0;i<34;i++){
    k.rect("rubber",[x-.201+i*.012,y+.0154,z+.2],[.005,0,0],[0,0,-.087],{tint:C.iron,lm:1,noCast:true});
  }
  for(let i=0;i<6;i++) {
    const X=x-.421+(i%3)*.08,Z=z+.092+Math.floor(i/3)*.092;
    glass(k,X,y,Z,.034,.121);
    k.lathe("gloss",X,y,Z,[[.033,.119],[.034,.121],[.032,.1215]],14,{tint:C.putty,lm:1,noCast:true});
  }
  for(let i=0;i<3;i++){
    const X=x-.859+i*.127,Z=z-.069;
    k.lathe("brushed",X,y,Z,[[.031,0],[.04,.119],[.041,.124],[.039,.127],[.034,.147],[.02,.16],[.02,.18],[0,.18]],16,{tint:hex("#898273"),lm:4});
    for(const [h,r] of [[.125,.041],[.16,.021]])round(k,"brass",X,y+h,Z,r,.006,{tint:BRASS,lm:1,seg:12});
  }
  k.lathe("brass",x,y,z,[[.086,0],[.089,.012],[.07,.024],[.043,.035],[.043,.247],[.053,.261],[.052,.276],[.033,.29],[.03,.319],[0,.336]],20,{lm:6,tint:BRASS});
  turned(k,"brass",[x-.177,y+.216,z],[x+.177,y+.216,z],[[0,0],[.019,.008],[.024,.029],[.024,.971],[.019,.992],[0,1]],14,{tint:BRASS,lm:4});
  for(const s of [-1,1]){
    const X=x+s*.15;
    k.tube("brass",[[X,y+.216,z],[X,y+.216,z+.093],[X,y+.179,z+.1]],.016,10,{tint:BRASS,lm:3});
    turned(k,"brass",[X,y+.185,z+.099],[X,y+.165,z+.103],[[.016,0],[.017,.54],[.014,.98],[.01,1],[.01,.36]],10,{tint:BRASS,lm:2});
    round(k,"brass",X,y+.218,z+.043,.012,.078,{tint:BRASS,seg:9,lm:3});
    k.lathe("oak",X,y+.293,z+.043,[[.014,0],[.012,.045],[.021,.096],[.021,.117],[0,.128]],12,{tint:s===1?C.madder:C.fir,lm:4});
    k.box("brass",X,y+.366,z+.063,.049,.035,.008,{tint:BRASS,lm:3,bevel:.002});
    const pic=R.pic(.045,.03,plaque(s<0?"ALE":"CIDER","#e5d198","#231510",{font:SERIF,border:null,size:.454}),1780);
    k.rect("pic",[X-.0225,y+.369,z+.0675],[.045,0,0],[0,.03,0],{pic,lm:3,noCast:true});
  }
}

// The small green reading lamps over the lettering and the cues.
export function sconce(R:RoomSet,x:number,high=false) {
  const k=R.k,y=high?4.06:2.73,z=high?.46:.36,dy=high?.14:.07;
  const r=high?.11:.09,t=r,b={tint:BRASS,lm:2},back=!high&&x<4?.038:0;
  turned(k,"brass",[x,y+dy,back],[x,y+dy,back+.032],[[.061,0],[.061,.3],[.045,.65],[.034,1],[0,1]],14,b);
  k.tube("brass",[[x,y+dy,back+.029],[x,y+t+.085,z*.48],[x,y+t+.029,z],[x,y+t,z]],.009,8,b);
  k.lathe("brass",x,y,z,[[.024,t-.009],[.025,t+.006],[.018,t+.017],[0,t+.017]],14,b);
  k.lathe("gloss",x,y,z,[[r,.002],[r*1.024,.008],[r*.89,.038],[r*.44,t-.021],[r*.215,t-.008]],18,{tint:hex("#11402d"),lm:3});
  k.lathe("brass",x,y,z,[[r*.932,.001],[r*1.04,-.002],[r*1.04,.006],[r*1.018,.007]],18,b);
  k.lathe("lacquer",x,y,z,[[r*.61,.011],[r*.93,.001],[r*.982,0]],18,{tint:C.cream,lm:3});
  k.lathe("glow",x,y,z,[[0,.003],[r*.375,.005],[r*.61,.011]],16,{tint:[6,4.6,2.9],lm:.4,noCast:true});
  R.lamp([x,y-(high?.04:.03),z+.01],high?9:7,[1,.86,.64]);
}
