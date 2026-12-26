// The desk is at pavement level. Keep the two leaves clear of the car and the lamps.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import type { Lot } from "@/game/real/town/plan";
import { paper, garden } from "@/game/real/town/things";
import { PAINT as P, chimney, door, front, sash, sign, type Opening } from "./house";
import { acUnit, mailSlot, numberPlate, quoins, rainPipe, serviceMeter } from "../town/fittings";
import { staff } from "./s6-colors";
import { pumpkin } from "./garden";

const iron=hex(P.black),stone:RGB=[.83,.81,.76],both=[-1,1];
function blueLight(k:Kit,x:number) {
  k.at(x,1.94,.131,0,()=>{
    k.box("steel",0,0,.03,.146,.362,.06,{tint:iron,lm:3,skip:"n"});
    k.tube("steel",[[0,.221,.053],[0,.147,.162],[0,.142,.333],[0,.247,.333]],.029,7,{tint:iron,lm:2});
    const frame=(row:[number,number][])=>k.lathe("steel",0,0,.333,row,8,{tint:iron,lm:2});
    frame([[.033,.157],[.063,.206],[.138,.231],[.138,.263]]);
    frame([[.151,.593],[.178,.594],[.19,.616],[.19,.645],[.128,.679],[.051,.755],[.042,.788],[0,.827]]);
    // Dark blue at the rims, pale where daylight comes through the glass.
    const blues=[.33,.79,1,.71,.22].flatMap(a=>Array.from({length:9},(_,i)=>a*(i%2?.86:1)));
    k.lathe("gloss",0,0,.333,[[.117,.263],[.123,.31],[.133,.405],[.154,.547],[.159,.594]],8,
      {tint:[.036,.227,.82],shade:blues,lm:3});
    for(let i=0;i<8;i++) {
      const t=i*Math.PI/4,p=(r:number,y:number):V3=>[r*Math.cos(t),y,.333-r*Math.sin(t)];
      k.tube("steel",[p(.126,.261),p(.168,.598)],.012,4,{tint:iron,lm:1});
    }
    k.lathe("lampBrass",0,.811,.333,[[.021,0],[.038,.029],[0,.073]],7,{tint:hex(P.brass),lm:1});
  });
}

// A shallow case, with a rain cap and pinned slips behind the raised edge.
function notices(k:Kit,x:number) {
  k.at(x,1.024,0,0,()=>{
    k.box("trim",0,0,.052,1.026,1.42,.104,{tint:hex(P.walnut),lm:4,skip:"n"});
    k.box("wood",0,.055,.107,.94,1.31,.016,{tint:hex("#bb8a50"),lm:3,skip:"n"});
    k.box("steel",0,1.421,.11,1.11,.042,.22,{tint:iron,lm:2,skip:"n"});
    for(const a of [-.49,.49]) k.box("trim",a,0,.127,.057,1.417,.058,{tint:hex("#663a24"),lm:3,skip:"n"});
    paper(k,0,1.202,.874,.199,"PUBLIC NOTICES",undefined,P.navy,P.white,.122);
    const pins:[number,number,string,string,string][]=[
      [-.216,.817,"Lost dog","Brown Lab · Oak Ave","#fbefcc"],[.217,.838,"Bike Safety","Sat · 10 a.m.","#f1d178"],
      [-.213,.338,"Beach Cleanup","Sun · 8 a.m.","#bcd7de"],[.217,.346,"Town Meeting","Tue · 7 p.m.","#efe9d8"]
    ];
    for(const [a,y,title,sub,bg] of pins) {
      paper(k,a,y,.397,.418,title,sub,bg,"#242b32",.123);
      k.box("steel",a+.021,y+.172,.131,.027,.027,.012,{tint:hex(P.barn),lm:1,skip:"n",fine:true});
    }
  });
}

function rail(k:Kit,x:number) {
  k.box("hammered",x,4.379,.354,2.214,.157,.708,{lm:5,skip:"n"});
  for(const a of [-.983,.983]) {
    k.tube("steel",[[x+a,4.53,.614],[x+a,5.366,.614],[x+a,5.366,.03]],.032,6,{tint:iron,lm:2});
    for(const z of [.22,.42]) k.box("steel",x+a,4.533,z,.022,.833,.022,{tint:iron,lm:1});
  }
  for(const y of [4.617,5.328]) k.box("steel",x,y,.614,2,.043,.056,{skip:"",tint:iron,lm:2});
  for(let i=-6;i<=6;i++) k.box("steel",x+i*.144,4.659,.614,.022,.67,.022,{tint:iron,lm:1,skip:"tb"});
}

// Leave the roof deck and its lunch table at the old height inside a short slate hip.
function roof(k:Kit,w:number,d:number,h:number) {
  k.rect("concrete",[0,h,0],[w,0,0],[0,0,-d],{tint:hex("#6d7372"),lm:2});
  for(const a of [0,1,2,3]) k.at(a===1||a===2?w:0,h,a>1?-d:0,a*Math.PI/2,()=>{
    const l=a%2?d:w,t=2.19;
    k.grid("slate",[[[-.272,.022,.272],[l+.272,.022,.272]],[[t,1.08,-t],[l-t,1.08,-t]]],{lm:4});
    k.rect("redbrick",[l-t,0,-t],[-l+2*t,0,0],[0,1.08,0],{lm:2});
    k.box("steel",l/2,1.068,-t,l-2*t+.097,.074,.133,{tint:iron,skip:"",lm:2});
    k.tube("steel",[[-.272,.028,.272],[t,1.089,-t]],.054,6,{tint:iron,lm:1});
  });
  chimney(k,12.76,h,-6.45,2.51,.91);
  k.at(0,h,0,0,()=>{
    k.lathe("gloss",5.6,0,-5.8,[[.22,0],[.05,.05],[.04,.68],[.46,.7],[.47,.73],[0,.735]],16,{tint:[.76,.75,.71],lm:2});
    garden(k,5.6,-4.9,Math.PI+.2); garden(k,4.7,-6.1,Math.PI/2-.3); garden(k,6.5,-6,-Math.PI/2+.2);
  });
}

// Carry the brick walk across the front of the station. The lane behind it stays stone.
function forecourt(k:Kit) {
  const tile=k.pieces.findIndex(p=>p.mat==="pavers" && p.pos[0]===49.4 && p.pos[2]===-16.2);
  if(tile<0) return;
  const [p]=k.pieces.splice(tile,1);
  const [x,y,z]=k.place([0,0,0]).p, left=p.pos[0], edge=p.pos[2];
  const row=(mat:string,start:number,end:number)=>k.rect(mat,[left-x,p.pos[1]-y,start-z],
    [p.w,0,0],[0,0,end-start],{...p.o,off:[left,-start]});
  row("paving",edge,z);
  row("pavers",z,edge-p.h);
}

export function stationHouse(k:Kit,b:Lot) {
  forecourt(k);
  const {w,d,h,door:x}=b;
  function wall(l:number,main=false,back=false) {
    const cuts:Opening[]=main?[door(x,2.2,2.9,"#542e1b",false,0,"#dfd5c1",true)]:[];
    const row=main?[2.1,4.98,8,11.02,13.9]:[2,6,10,14];
    for(const a of row) for(const high of [false,true]) {
      if(main && !high && a===x) continue;
      const middle=main && a===x,y=high?middle?4.564:4.823:1.021,H=high?middle?2.45:2.182:1.937;
      const shutters=main && (high || a<x) || !main && !back && (a===2 || a===14);
      cuts.push(sash(a,y,middle?1.389:1.186,H,6,shutters?P.black:undefined));
      k.box("hammered",a,y+H+.074,.076,middle?1.79:1.563,.195,.152,{tint:stone,lm:5,skip:"n",off:[a,y]});
      if(!middle) k.box("hammered",a,y-.095,.073,1.566,.096,.146,{tint:stone,lm:4,skip:"n"});
    }
    const start=k.pieces.length;
    front(k,l,h,cuts,{mat:"redbrick",base:.677,eaves:"#45362d",brackets:!back,lm:main?11:7});
    // Privacy glass on the first floor.
    for(const p of k.pieces.slice(start)) if(p.mat==="glass" && p.pos[1]<3.2) p.o.tint=[.091,.102,.107];
    k.box("hammered",l/2,4.083,.044,l+.088,.194,.088,{lm:5,tint:stone,skip:"n"});
  }
  wall(w,true);
  for(const a of both) k.at(a>0?w:0,0,a>0?0:-d,a*Math.PI/2,()=>{
    wall(d);
    rainPipe(k,a<0?.651:d-.651,h-.224,undefined,{standOff:.15});
    if(a>0) serviceMeter(k,8,1.51,3.54);
  });
  k.at(w,0,-d,Math.PI,()=>{
    wall(w,false,true);
    acUnit(k,6,1.087,0,1.116); acUnit(k,14,4.889,0,1.116);
    rainPipe(k,.774,h-.224,undefined,{standOff:.15});
  });
  quoins(k,w,d,.677,4.083,stone,.34);
  quoins(k,w,d,4.277,h-.34,stone,.334);
  for(const a of both) {
    k.box("hammered",x+a*1.292,0,.067,.331,2.933,.134,{tint:stone,lm:6,skip:"nb"});
    for(const y of [0,2.731]) k.box("hammered",x+a*1.292,y,.087,.413,.196,.174,{tint:stone,lm:5,skip:"n"});
    blueLight(k,x+a*1.309);
  }
  k.box("hammered",x,2.932,.091,3.046,.285,.182,{tint:stone,lm:6,skip:"n"});
  k.box("hammered",x,3.217,.113,3.183,.103,.226,{lm:4,skip:"n"});
  sign(k,x,3.325,4.381,.882,b.name!,"#17273f",P.cream,.184);
  for(const a of both) k.box("hammered",x+a*2.206,3.298,.062,.066,.934,.124,{lm:3,tint:stone,skip:"n"});
  rail(k,x); staff(k,4.033,4.177);
  notices(k,12.456); numberPlate(k,9.792,1.596,"117");
  mailSlot(k,x+.545,.704,-.096);
  pumpkin(k,10.518,.71,1.07,0);
  roof(k,w,d,h);
}
