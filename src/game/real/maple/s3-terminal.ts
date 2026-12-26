// The ticket hall faces west. The driving lane passes under the slate roof.
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { SIGNS, pipe } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, type Finish, front, sash, wallLamp } from "./house";
import { panes } from "./s3-glass";

function dropOff(k:Kit) {
  const white=hex(P.white), steel=hex("#e5e6e1");
  const x0=13, w=17.95, out=8.1, y=5.32, rise=1.65;
  const at=(z:number)=>y-z*rise/out;
  k.rect("slate",[x0,y+.195,0],[w,0,0],[0,-rise,out],{lm:5,flip:true});
  k.rect("trim",[x0,y,0],[w,0,0],[0,-rise,out],{tint:white,lm:5});
  k.box("trim",x0+w/2,y+ .157,.032,w,.144,.064,{lm:3,tint:white,skip:"n"});
  k.box("trim",x0+w/2,at(out)-.041,out,w+.08,.25,.085,{lm:5,tint:white,skip:"n"});
  k.box("steel",x0+w/2,at(out)+.127,out+.055,w+.14,.108,.122,{lm:3,tint:steel,skip:"n"});
  // Board joints run across the soffit. Each rafter has its own two cheeks.
  for(let i=1;i<49;i++) {
    const z=out*i/49;
    k.rect("steel",[x0,at(z)-.006,z],[w,0,0],[0,-.002,.009],{tint:hex("#918977"),fine:true,pc:true,lm:1});
  }
  for(let i=0;i<=18;i++) {
    const end=i===0||i===18,x=x0+.053+(w-.106)*i/18;
    k.rect("trim",[x-.053,y-.16,0],[.106,0,0],[0,-rise,out],{tint:white,lm:3});
    k.rect("trim",[x-.053,at(out)-.16,out],[.106,0,0],[0,.12,0],{tint:white,lm:3});
    for(const s of [-1,1]) k.rect("trim",[x+s*.053,y-.16,0],[0,end?.355:.161,0],[0,-rise,out],{flip:s<0,tint:white,lm:4});
  }
  const z=6.6, top=at(z)-.16;
  k.box("steel",22,top-.24,z,17.92,.24,.251,{tint:steel,lm:5,skip:"t"});
  for(const x of [13.8,16.25,27.65,30.2]) {
    k.box("hammered",x,0,z,.616,.441,.616,{lm:7,bevel:.018});
    k.box("steel",x,.441,z,.484,.107,.484,{lm:4,tint:steel});
    k.box("steel",x,.548,z,.382,top-.903,.382,{lm:6,tint:steel});
    k.box("trim",x,top-.355,z,.465,.115,.465,{lm:3,tint:white});
    k.box("trim",x,top-.287,z,.537,.047,.481,{lm:3,tint:white,skip:""});
  }
  // Hang from the high side of the roof. The lowest glass clears the sign tops.
  const brass=hex("#b58950");
  for(const x of [15.8,19,22,25,28.2]) {
    const h=4.3, z=2.2;
    k.lathe("lampBrass",x,h,z,[[.326,.115],[.343,.138],[.341,.165],[.287,.18],[.266,.214],[.077,.272],[.07,.35],[.029,.365],[.022,at(z)-h]],20,{tint:brass,lm:3});
    k.lathe("milk",x,h,z,[[0,-.048],[.155,-.031],[.261,.031],[.315,.096],[.326,.115]],20,{lm:2,tint:[1.15,.88,.53],noCast:true});
  }
}

function nameBoard(k:Kit,name:string) {
  const cream=hex("#eee4ca");
  k.box("trim",23.9,6.19,.103,13.8,1.51,.206,{tint:cream,lm:5,skip:"n"});
  for(const y of [6.19,7.625]) k.box("trim",23.9,y,.208,13.94,.075,.062,{tint:hex(P.white),lm:3});
  for(const x of [17,20.54,30.8]) k.box("trim",x,6.265,.214,.074,1.36,.06,{tint:hex(P.white),lm:2});
  SIGNS.push({...k.place([25.8,6.945,.215]),w:9.09,h:1.146,text:name,bg:"#eee4ca",fg:P.pine,edge:"#eee4ca",font:"serif"});
  // A little high-wing prop plane, in profile, in the left panel.
  k.at(18.77,6.91,.218,0,()=>{
    const body=hex(P.pine);
    k.poly("steel",[0,0,0],[1,0,0],[0,1,0],
      [[-1.08,-.05],[-1.21,.34],[-1,.32],[-.79,.084],[-.1,.171],[.095,.3],[.438,.3],[.63,.133],[.956,.081],[.973,-.089],[.66,-.156],[.08,-.172]],
      [[[.08,.24],[.018,.123],[.19,.123],[.19,.24]],[[.247,.24],[.247,.123],[.534,.123],[.411,.24]]],{tint:body,lm:2});
    for(const [x,y,w,h] of [[.06,.298,1.11,.044],[1,-.38,.038,.76],[.956,-.018,.104,.04],[.295,-.298,.043,.15]]) {
      k.box("steel",x,y,.011,w,h,.03,{tint:body,lm:1,skip:"n"});
    }
    for(const [x,y,r] of [[.317,-.32,.097],[-.962,-.123,.067]]) {
      k.poly("steel",[x,y,.009],[1,0,0],[0,1,0],Array.from({length:10},(_,i)=>[Math.cos(i*.6283)*r,Math.sin(i*.6283)*r]),[],{tint:body,lm:1});
    }
  });
}

export function terminal(k:Kit,b:Lot) {
  const {h,w:d,d:w}=b;
  const wall:Finish={mat:"clapboard",paint:"#e6ddcc",lower:[5.51,"cedar"],base:.49,lm:7};
  const wings=[3.6,7.6,11.43,34.4,38.2,42];
  const windows=[14.9,18,26,29.1].map(x=>panes(x,.55,2.85,2.95,2,2,P.white,true,false,.22));
  front(k,w,h,[...windows,panes(b.door,0,4.6,3.5,4,1,P.white,true,"airport",.22),
    ...wings.map(x=>panes(x,.65,2.64,3.34,3,3)),
    ...[...wings,15.2].map(x=>sash(x,6.25,1.72,1.51))],wall);
  k.box("trim",22,5.448,.065,44,.134,.13,{tint:hex(P.white),lm:5,skip:"n"});
  nameBoard(k,b.name!);
  dropOff(k);
  // One board over each half of the entrance, between the canopy posts.
  for(const [x,text,w] of [[b.door-1.1,"Arrivals",1.767],[b.door+1.1,"Departures",2.032]] as const) {
    k.box("trim",x,3.745,.046,w,.473,.094,{tint:hex(P.navy),lm:4,skip:"n"});
    SIGNS.push({...k.place([x,3.981,.1]),w:w-.247,h:.388,text,bg:P.navy,fg:P.white,edge:P.navy,font:"serif"});
    for(const t of [-1,1]) k.box("lampBrass",x+t*(w/2-.063),3.962,.097,.022,.03,.01,{tint:hex(P.brass),lm:1,fine:true});
  }
  for(const x of [13.21,16.45,19.56,24.44,27.55,31.42]) wallLamp(k,x,2.46,true);
  for(const x of [.37,12.945,31.084,43.63]) pipe(k,x,9.25,hex(P.white));
  // Clerestory lights on the two ends. A single row along the apron.
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    const xs=Array.from({length:8},(_,i)=>2.6+4.4*i);
    front(k,d,h,[...xs.map(x=>panes(x,1.2,2.2,2.6,2,2)),...xs.map(x=>panes(x,6.25,1.8,1.45,2,1))],{...wall,brackets:false,lm:4});
    k.box("trim",d/2,5.448,.065,d,.134,.13,{tint:hex(P.white),lm:4,skip:"n"});
    for(const x of [4.8,22.4,35.35]) pipe(k,x,h-.18,hex("#858e89"));
    // The intake and exhaust are one bay apart, well above the snow.
    for(const x of (s<0?[13.6,18]:[18,26.8])) {
      k.box("steel",x,1.92,.111,1.26,.94,.228,{tint:hex(P.blue),lm:3,skip:"n"});
      k.box("louver",x,1.982,.227,1.119,.815,.047,{tint:hex("#687271"),lm:3,skip:"n"});
      k.box("steel",x,2.88,.18,1.379,.077,.367,{tint:hex(P.white),lm:3,skip:"n"});
    }
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,Array.from({length:9},(_,i)=>panes(3.2+i*4.7,.55,3.4,3.6,3,2)),{...wall,brackets:false,lm:3});
    k.box("trim",w/2,5.448,.065,w,.134,.13,{tint:hex(P.white),lm:3,skip:"n"});
    for(const x of [5.55,19.65,33.75]) pipe(k,x,h-.16,hex("#787f7c"));
    // The airside gate numbers are visible to a crew across the apron.
    for(const [i,x] of [10.25,24.35,38.45].entries()) {
      k.box("steel",x,2.282,.087,1.067,1.049,.183,{tint:hex(P.navy),lm:3,skip:"n"});
      SIGNS.push({...k.place([x,2.805,.188]),w:.945,h:.926,text:String(i+1),bg:P.navy,fg:P.gilt,edge:P.navy});
      k.box("steel",x,3.33,.183,.757,.139,.349,{tint:hex("#70797c"),lm:3,skip:"n"});
      k.box("milk",x,3.292,.239,.61,.039,.127,{tint:[1.1,1.04,.93],lm:1,skip:"t"});
    }
  });
  k.rect("steel",[0,h,0],[w,0,0],[0,0,-d],{lm:1,tint:hex("#727979")});
}
