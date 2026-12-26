// Two lobster boats hauled out for bottom paint. The trestles meet the keel
// and both chines at the same sections used to plank the hull.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { turned } from "@/game/real/town/lived";
import { PAINT as P, chimney, door, front, gable, sash, sign, wallLamp } from "./house";

const white=hex(P.white),ink=hex(P.ink),wood=hex("#98764f");

function boat(k:Kit,paint:string,cabin:boolean){
  const c=hex(paint), keel=hex("#804135");
  // Stern to stem. Half beam, sheer, depth of the keel below the waterline.
  const stations=[
    [-3.88,.977,1.608,.224],[-3.4,1.067,1.576,.346],[-2,1.151,1.523,.425],
    [-.4,1.18,1.539,.425],[1.6,1.071,1.677,.425],[2.43,.897,1.803,.363],
    [3.07,.649,1.998,.251],[3.58,.346,2.139,.081],[3.987,.026,2.204,0]
  ];
  const section=([x,b,h,d]:number[],s:number):V3[]=>[
    [x-.571*Math.max(0,x-3),.979-d,0],[x-.446*Math.max(0,x-3),.928-d*.52,s*b*.624],
    [x-.312*Math.max(0,x-3),.962,s*b*.893],[x-.288*Math.max(0,x-3),1.032,s*b*.912],
    [x,h-.122,s*b],[x,h,s*b],[x,h+.067,s*(b+.012)],[x,h+.067,s*Math.max(0,b-.057)],
    [x,h-.199,s*Math.max(0,b-.057)]
  ];
  for(const s of [-1,1]) {
    const rows=stations.map(t=>section(t,s));
    const strip=(from:number,to:number,mat:string,tint:typeof white)=>{
      const points=Array.from({length:to-from+1},(_,i)=>rows.map(q=>q[i+from]));
      k.grid(mat,points,{tint,lm:5,flip:s<0});
    };
    strip(0,2,"trim",keel);
    strip(2,3,"trim",ink);
    strip(3,4,"gloss",c);
    strip(4,5,"trim",cabin?ink:white);
    strip(5,7,"wood",wood);
    strip(7,8,"trim",white);
    for(const a of [-1,1]) {
      const row=a<0?rows[0]:rows[rows.length-1];
      k.grid("trim",[row.slice(0,7).map(([x,y]):V3=>[x,y,0]),row.slice(0,7)],{tint:c,lm:4,flip:a*s<0});
    }
    const deck=rows.map(q=>q[8]);
    // A rub rail along the sheer, and a pair of bronze cleats.
    k.tube("trim",rows.map(q=>q[5]),.025,5,{lm:2,tint:ink});
    for(const i of [1,6]) {
      const [x,y,z]=rows[i][6];
      k.box("lampBrass",x,y,z-s*.037,.113,.063,.056,{lm:2,skip:"bt"});
      k.box("lampBrass",x,y+.061,z-s*.037,.279,.036,.057,{lm:2,skip:""});
    }
    k.grid("wood",[deck.map(([x,y]):V3=>[x,y,0]),deck],{lm:4,tint:hex("#a9987b"),flip:s>0});
    for(const i of [2,4]) {
      const [x,y,z]=rows[i][1];
      if(s>0) {
        k.box("wood",x,0,0,.316,.172,3.015,{tint:wood,lm:3,skip:"b"});
        k.box("wood",x,.172,0,.225,.381,.312,{tint:wood,lm:3,skip:"bt"});
      }
      k.tube("steel",[[x,.164,s*1.378],[x,y-.032,z]],.064,7,{tint:ink,lm:2});
      k.box("rubber",x,y-.102,z,.342,.102,.164,{tint:ink,lm:2,skip:""});
    }
  }
  k.tube("wood",stations.map(t=>section(t,1)[0]),.071,6,{lm:3,tint:wood});
  k.box("wood",-2.981,1.358,0,.318,.074,2.068,{lm:3,tint:wood,skip:""});
  // The rudder, skeg and short propeller shaft between the keel and the transom.
  k.box("trim",-3.653,.277,0,.214,.655,.046,{lm:3,tint:keel,skip:""});
  k.tube("steel",[[-3.73,.285,0],[-2.477,.285,0],[-2.239,.557,0]],.04,6,{lm:2,tint:ink});
  k.tube("lampBrass",[[-3.393,.444,0],[-2.334,.559,0]],.035,7,{lm:2});
  for(let i=0;i<3;i++) {
    const a=2*i*Math.PI/3;
    k.tube("lampBrass",[[-3.323,.451,0],[-3.323,.451+.09*Math.cos(a),.09*Math.sin(a)],[-3.289,.451+.112*Math.cos(a),.112*Math.sin(a)]],t=>.018+.016*Math.sin(t*Math.PI),6,{lm:2});
  }
  if(!cabin) {
    for(const [x,y,w] of [[-1.22,1.413,2.237],[.312,1.463,2.202],[1.73,1.526,2.037]]) {
      k.box("wood",x,y,0,.339,.072,w,{tint:wood,lm:3,skip:""});
      for(const s of [-1,1]) k.box("wood",x,y-.144,s*(w/2-.155),.185,.144,.087,{tint:wood,lm:2});
    }
    return;
  }
  k.box("trim",.679,1.312,0,2.699,.639,1.724,{lm:4,tint:white,skip:"b"});
  k.box("trim",.75,1.948,0,2.141,.963,1.722,{lm:4,tint:white,skip:"bt"});
  for(const s of [-1,1]) {
    for(const t of [.237,1.254]) {
      k.box("trim",t,2.004,s*.865,.951,.854,.033,{tint:ink,lm:3,skip:""});
      k.rect("glass",[t-s*.436,2.037,s*.888],[s*.872,0,0],[0,.788,0],{tint:[0,0,0],lm:1,noCast:true});
    }
    for(const v of [-.403,.403]) {
      k.box("trim",.75+s*1.071,2.004,v,.051,.854,.78,{lm:2,tint:ink,skip:""});
      k.rect("glass",[.75+s*1.102,2.037,v+s*.357],[0,0,-s*.714],[0,.788,0],{tint:[0,0,0],lm:1,noCast:true});
    }
    k.lathe("trim",1.58,3.033,s*.876,[[.084,0],[.084,.034],[.073,.117],[0,.124]],8,{lm:2,tint:hex(s>0?P.green:P.barn)});
    for(const t of [-1.47,-2.496]) {
      k.tube("cloth",[[t,1.411,s*.947],[t,1.627,s*1.129],[t,1.56,s*1.241]],.013,5,{lm:1,tint:white});
      k.lathe("trim",t,1.102,s*1.258,[[0,0],[.092,.039],[.097,.379],[.03,.473],[0,.48]],9,{lm:2,tint:white});
      k.lathe("trim",t,1.417,s*1.258,[[.099,0],[.101,.061]],9,{lm:1,tint:hex(P.navy)});
    }
    k.tube("steel",[[-.665,1.956,s*.845],[-.665,2.929,s*.845]],.039,6,{tint:ink,lm:2});
  }
  k.box("trim",.55,2.911,0,2.781,.112,1.986,{lm:4,tint:white,skip:"",bevel:.018});
  k.box("trim",.55,2.971,0,2.793,.063,2.004,{lm:3,tint:ink,skip:""});
  k.tube("steel",[[.22,3.026,0],[.22,4.118,0]],.042,7,{lm:3});
  k.tube("steel",[[.22,3.913,-.465],[.22,3.913,.465]],.031,6,{lm:2});
  k.lathe("milk",.22,4.084,0,[[.068,0],[.071,.164],[0,.173]],8,{lm:2,tint:white});
}

export function trap(k:Kit,n:number){
  const c=hex(n%3?"#395949":"#385169");
  for(const x of [-.411,0,.411]) k.box("wood",x,0,0,.079,.049,.677,{tint:wood,lm:2,skip:""});
  const section=(x:number):V3[]=>[[x,.043,-.313],[x,.311,-.313],[x,.419,-.23],[x,.419,.23],[x,.311,.313],[x,.043,.313]];
  for(let i=0;i<11;i++) k.tube("steel",section(-.453+i*.09),i%5?.005:.014,4,{tint:c,lm:1,fine:i%5!==0});
  for(const [y,z] of [[.059,.316],[.184,.316],[.311,.316],[.416,.227],[.416,.081]]) for(const s of [-1,1])
    k.tube("steel",[[-.453,y,z*s],[.45,y,z*s]],.008,4,{lm:1,tint:c});
  for(const s of [-1,1]) {
    const end=s*.448;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,y=Math.sin(a),z=Math.cos(a);
      k.tube("wire",[[end,.216+y*.173,z*.294],[end*.53,.209+y*.061,z*.076]],.006,3,{lm:1,tint:wood,fine:true});
    }
    k.tube("wire",Array.from({length:9},(_,i):V3=>[end*.53,.209+.061*Math.sin(i*Math.PI/4),.076*Math.cos(i*Math.PI/4)]),.011,4,{lm:1,tint:wood});
  }
  k.box("trim",.307,.104,.32,.227,.122,.016,{tint:n%2?white:hex("#cb7737"),lm:2,skip:"n"});
}

function stack(k:Kit,x:number,z:number){
  k.at(x,0,z,.083,()=>{
    for(let j=0;j<3;j++) for(let i=0;i<3-j;i++) k.at((i-1+j*.5)*.995,j*.433,0,j*.029,()=>trap(k,i+j));
    for(const s of [-1,1]) {
      const x=1.54*s;
      k.lathe("trim",x,0,.461,[[.069,0],[.107,.046],[.107,.272],[.062,.36],[0,.389]],10,{tint:hex(s>0?P.barn:"#c57428"),lm:3});
      k.lathe("trim",x,.115,.461,[[.109,0],[.109,.102]],10,{tint:white,lm:3});
      k.tube("wood",[[x,.345,.461],[x,.561,.461]],.022,6,{tint:wood,lm:1});
    }
  });
}

export function boatyard(k:Kit){
  // The concrete pad of the old yard, still open to the north.
  k.box("concrete",0,0,4.7,20,.052,9.4,{tint:[.83,.81,.76],lm:5,skip:"b"});
  k.at(-4.83,.052,3.377,.19,()=>boat(k,"#e7e1d3",true));
  k.at(4.63,.052,4.946,-.237,()=>boat(k,"#294a54",false),.956);
  k.at(0,.052,0,0,()=>{
    stack(k,-6.756,7.242);
    stack(k,6.45,1.073);
  });
  for(const x of [-9.74,9.74]) {
    k.box("trim",x,.052,3.623,.147,1.073,7.245,{tint:hex(P.blue),lm:3});
    k.box("trim",x,1.125,3.623,.186,.077,7.319,{tint:white,lm:3,skip:""});
  }
  k.box("clapboard",0,.052,-.057,20.045,1.6,.126,{tint:hex(P.blue),lm:4});
  k.box("trim",0,1.652,-.057,20.111,.079,.179,{tint:white,lm:3,skip:""});
  for(const t of [-6.6,-1.2]) k.box("trim",t,.052,8,.133,3.357,.134,{tint:white,lm:4});
  k.at(-3.9,.052,8.067,0,()=>sign(k,0,2.371,5.818,.961,"Harbor Boat Yard",P.pine,P.cream));
}

export function barn(k:Kit,w:number,d:number,h:number,red:boolean){
  const wall={paint:red?P.barn:"#737e79",brackets:false,base:.277};
  const paint=red?"#7f3029":P.pine;
  k.at(-w/2,0,d/2,0,()=>{
    const bays=[1.816,4.332,w-4.332,w-1.816];
    front(k,w,h,[...bays.map(x=>sash(x,1.254,1.389,1.783)),door(w/2,4.213,3.161,paint)],wall);
    for(const s of [-1,1]) {
      k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>front(k,d,h,[sash(1.973,1.254),sash(d-1.973,1.254)],wall));
      k.tube("trim",[[w/2+s*2.013,.191,.143],[w/2+s*.037,2.529,.143]],.061,4,{tint:white,lm:3});
      k.box("trim",w/2+s*1.03,.102,.071,2.062,2.529,.089,{tint:hex(paint),lm:4,skip:"n"});
    }
    k.at(w,0,-d,Math.PI,()=>front(k,w,h,bays.map(x=>sash(x,1.254)),wall));
    gable(k,w,d,h,d*.385,{...wall,over:.39});
    chimney(k,w-3.54,h+d*.281,-d*.5,1.68);
    sign(k,w/2,3.437,5.02,.669,red?"Harbor Boat Works":"North Coast Lumber",P.ink,P.cream);
    for(const t of [-3.038,3.038]) wallLamp(k,w/2+t,3.549);
  });
}

export function wall(k:Kit,x:number,z:number,w:number){
  const r=rng(Math.abs(x*31));
  k.at(x,.1,z,0,()=>{
    for(let i=0;i<3;i++){
      // Broad stones at the foot and a thinner, uneven course along the top.
      const n=Math.round(w/(.819-i*.106));
      let left=0;
      for(let j=0;j<n;j++) {
        const right=j+1===n?w:(j+1+r()*.452-.226)*w/n;
        const d=right-left-.009, h=i===2?.138+.162*r():.202;
        const u=(left+right)*.5,v=r()*.077-.031;
        const profile=[[.50,.24],[.441,-.392],[.116,-.5],[-.37,-.456],[-.5,-.233],[-.454,.306],[-.237,.482],[.354,.44],[.50,.24]];
        const ring=(y:number,s:number,dx:number):V3[]=>profile.map(([a,b])=>[u+(a*s+dx)*d,.196*i+y,v+b*s*(.483-i*.047)]);
        const tint=mul(hex(r()<.24?"#c3c1a8":"#ede7e0"),.398+.609*r());
        const toe=ring(0,.852,r()*.098-.049), face=ring(h*(.312+r()*.273),1,0);
        const crown=ring(h,.763+.134*r(),r()*.113-.056);
        k.grid("hammered",[toe,face,crown],{lm:3,tint});
        k.poly("hammered",crown[0],[1,0,0],[0,0,-1],crown.slice(0,-1).map(([a,,b])=>[a-crown[0][0],crown[0][2]-b]),[],{lm:2,tint});
        left=right;
      }
    }
  });
}

// Cut hay in the field west of the boat works. Two bands hold each roll tight.
export function meadow(k:Kit){
  wall(k,-74.7,87.2,12.41);
  const gold=hex("#bc955a"), straw=hex("#d1ac6c");
  for(const [x,z,a,s] of [[-71.44,93.6,.416,1.08],[-65.27,96.12,-.716,1.15],[-61.06,91.46,-.573,.94],[-81.6,98.45,.49,1]]) {
    k.at(x,.1,z,a,()=>{
      const c:V3=[0,.663,-.746], e:V3=[0,.663,.746];
      turned(k,"wood",c,e,[[0,0],[.008,.245],[.004,.448],[.012,.588],[.04,.641],[.115,.663],
        [.346,.661],[.378,.652],[.415,.661],[.736,.669],[1.08,.658],[1.113,.653],[1.151,.66],
        [1.38,.663],[1.45,.628],[1.492,.553],[1.488,.23],[1.492,0]],16,{lm:3,tint:gold});
      for(const d of [.378,1.113]) turned(k,"cloth",c,e,[[d-.013,.663],[d+.013,.663]],16,{lm:1,tint:hex("#695637")});
      for(const s of [-1,1]) {
        const a:V3=[0,.663,s*.746],b:V3=[0,.663,0];
        for(const t of [.144,.251,.363,.497]) turned(k,"wood",a,b,[[-.002,t],[.006,t+.015]],16,{lm:1,tint:straw,fine:true});
      }
    },s);
  }
}
