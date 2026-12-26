// The reading room's deep bay, clockmaker's lamps and printed matter.
import { rng } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { fit, SERIF, SANS } from "@/game/real/rooms/letters";
import { deskLamp } from "@/game/real/rooms/office";
import { HARBOR as C } from "./in-parts";

const dark = hex("#65412b"), wood = hex("#956542");
const ink = "#233e38", gold = "#dfbd78", ivory = "#f6ebce";

// One rectangular opening, four double-hung windows. Both flanking sashes turn
// outwards to meet the pair in the middle. One light portal across the throat.
export function bay(R:RoomSet, hole:{x:number;y:number;w:number;h:number}) {
  const {x,y,w,h} = hole, end = x+w, mid=x+w/2;
  const outline:[number,number][] = [[x,.294],[x+1.12,1.14],[end-1.12,1.14],[end,.294]];
  R.wall("back",k=>{
    R.glass.push({side:"back",p:k.place([x,y,-.28]).p,u:[w,0,0],v:[0,h,0]});
    for(const top of [false,true]) {
      const o:[number,number][] = [[x,-.109],...outline,[end,-.109]];
      k.poly(top?"plaster":"oak",[0,top?y+h-.003:y+.007,0],[1,0,0],[0,0,-1],o,[],
        {tint:top?C.cream:wood,lm:14,flip:top});
    }
    const box=(X:number,Y:number,Z:number,W:number,H:number,D:number,t=dark)=>
      k.box("oak",X,Y,Z,W,H,D,{tint:t,lm:9,bevel:.005,skip:""});
    box(mid,y-.052,.042,w+.36,.058,.17,wood);
    box(mid,y-.155,.022,w+.188,.106,.043);
    for(const s of [-1,1]) {
      box(mid+s*(w/2+.059),y,.032,.118,h,.064);
      box(mid+s*(w/2+.096),y,.069,.023,h,.018,wood);
    }
    box(mid,y+h,.043,w+.27,.14,.1);
    box(mid,y+h+.129,.069,w+.363,.038,.15,wood);
    for(let i=0;i<3;i++){
      const [a,b]=outline[i], [c,d]=outline[i+1], length=Math.hypot(c-a,d-b);
      k.at(a,y,-b,Math.atan2(d-b,c-a),()=>{
        k.rect("view-back",[-.018,-.015,0],[length+.036,0,0],[0,h+.03,0],{noCast:true,lm:.5});
        const n=i===1?2:1, span=length/n;
        const rail=(u:number,v:number,z:number,W:number,H:number,D:number)=>
          k.box("lacquer",u,v,z,W,H,D,{tint:C.cream,lm:8,skip:"n"});
        for(let j=0;j<n;j++){
          const left=j*span;
          for(const upper of [false,true]){
            const z=upper?.038:.079, base=upper?h/2:.007, H=h/2-.006;
            for(const s of [-1,1]){
              rail(left+span/2+s*(span/2-.034),base,z,.068,H,.055);
              rail(left+span/2,base+(s===1?H-.056:0),z,span-.136,.056,.055);
            }
            const inner=span-.136;
            for(let u=1;u<3;u++)rail(left+.068+inner*u/3,base+.056,z,.023,H-.112,.028);
            rail(left+span/2,base+H/2-.013,z,inner,.026,.031);
          }
          k.box("brass",left+span/2,h/2-.019,.11,.095,.032,.032,{tint:C.brass,lm:4,bevel:.005});
        }
        for(const u of [.019,length-.019])box(u,.008,.088,.061,h-.012,.079);
      });
    }
  });
}

export function greenLamp(R:RoomSet,x:number,y:number,z:number,angle:number) {
  const k=R.k,q={tint:C.brass,lm:4},start=k.pieces.length;
  deskLamp(R,x,y,z,angle,{shade:hex("#0b4933"),power:5.5});
  // The curved glass is 5 cm in front of the stem. Close it at both ends.
  for(const p of k.pieces.slice(start))if(p.mat==="gloss" && !p.wide){
    for(let i=0;i<p.pos.length;i+=3){
      p.pos[i]+=.05*Math.sin(angle);p.pos[i+2]+=.05*Math.cos(angle);
    }
  }
  k.at(x,y,z,angle,()=>{
    k.lathe("brass",0,.02,0,[[.031,0],[.031,.008],[.018,.015],[.011,.052],[.012,.059],[.008,.064]],16,q);
    for(const s of [-1,1]){
      k.tube("brass",[[0,.208,0],[s*.085,.222,-.009],[s*.14,.25,.005],[s*.14,.302,.038],[s*.127,.302,.045]],.0048,6,q);
      k.tube("brass",[[s*.127,.302,.045],[s*.148,.302,.045]],.011,8,q);
    }
    k.tube("brass",[[.085,.295,.052],[.085,.184,.052]],.0018,4,{...q,pc:true});
    k.lathe("brass",.085,.17,.052,[[0,0],[.006,.004],[.006,.013],[0,.018]],8,{...q,pc:true});
  });
}

// A local press series. The same issue keeps its cloth and gilt on a shelf,
// on the new books table and in the catalogue.
export const bindings = [
  ["North Point", "ESSAYS", "#334c44", "814"],
  ["The Tern", "A NOVEL", "#813c2e", "FIC"],
  ["Island Light", "POEMS", "#344a65", "811"],
  ["Soundings", "SEA STORIES", "#423d38", "FIC"],
  ["Salt Marsh", "FIELD NOTES", "#4b5c3a", "577"],
  ["The Rigger", "A NOVEL", "#624134", "FIC"],
  ["Fog Signal", "POEMS", "#426169", "811"],
  ["Under Sail", "A MEMOIR", "#2b3a50", "BIO"],
  ["At Low Tide", "SKETCHES", "#733f4a", "741"],
  ["Port Watch", "JOURNALS", "#52465c", "910"],
  ["Cape Walks", "A FIELD GUIDE", "#406059", "917"]
];

export const bookSpine = (i: number): Draw => (g, w, h) => {
  const [title,,cloth,code] = bindings[i];
  g.scale(w/268,h/40);
  g.fillStyle=cloth; g.fillRect(0,0,268,40);
  g.fillStyle=gold;
  for (const x of [9,14,207,212,258]) g.fillRect(x,1,1.8,38);
  g.textAlign="center"; g.textBaseline="middle";
  fit(g,title,111,21,171,24,SERIF,"bold");
  g.fillStyle=ivory; g.fillRect(219,0,32,40);
  g.fillStyle=ink; fit(g,code,235,20,30,15,SANS,"700");
};

export const studySheet: Draw = (g,w,h) => {
  g.scale(w/240,h/340);
  g.fillStyle="#ede7d4";g.fillRect(0,0,240,340);
  g.fillStyle=ink;g.textAlign="left";g.textBaseline="middle";
  fit(g,"Shore birds",17,27,197,26,SERIF,"bold");
  fit(g,"FIELD NOTES    /    SEPTEMBER",18,53,191,12,SANS,"700");
  g.strokeStyle="#516567";g.lineWidth=1.6;
  for (let j=0;j<3;j++){
    const y=77+84*j;
    g.fillStyle="#b6b7a3";g.fillRect(17,y,206,1.3);
    g.fillStyle=ink;fit(g,["Plover","Sandpiper","Tern"][j],101,y+22,104,16,SERIF,"bold");
    g.fillStyle="#9faaa3"; for (const v of [45,63]) g.fillRect(101,y+v,118,1);
    g.save();g.translate(49,y+41);g.scale(.96,.96);
    g.beginPath(); g.ellipse(0,0,23,11-j, -.22,0,7); g.stroke();
    g.beginPath(); g.arc(20,-12,7,-3.1,.54);g.lineTo(24,0);g.stroke();
    g.beginPath(); g.arc(22,-14,1.45,0,7);g.fillStyle=ink; g.fill();
    g.beginPath(); g.moveTo(26,-13); g.lineTo(j===1?46:37,j===1?-6:-12);
    g.moveTo(-21,2); g.lineTo(-33,7);g.lineTo(-15,8);
    for(const x of [-4,3]){ g.moveTo(x,10);g.lineTo(x-3,20+j*2);g.lineTo(x+2,20+j*2); }
    g.stroke(); g.restore();
  }
};


export const jacket=(i:number):Draw=>(g,w,h)=>{
  const r=rng(i+431), [t,series,base]=bindings[i];
  g.scale(w/210,h/300);
  g.fillStyle=base;g.fillRect(0,0,210,300);
  g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(12,12,186,276);
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=ivory;fit(g,t,105,47,159,28,SERIF,"bold");
  g.fillStyle=gold;fit(g,series,105,78,149,11,SANS,"700");
  g.fillRect(46,262,118,2);
  g.beginPath();g.arc(124+(i%4)*4,138,31,0,Math.PI*2);g.fill();
  g.fillStyle=ivory;
  for(let j=0;j<20;j++){
    const u=r()*96+44,v=j*2.7+188;
    g.fillRect(u,v,r()*40+6,1.3);
  }
  g.beginPath();
  const hull=i%2?[[39,171],[170,171],[154,183],[55,183]]:[[31,183],[94,161],[107,162],[166,183]];
  for(const [a,b] of hull)g.lineTo(a,b);g.fill();
  if(i%2){
    g.beginPath();g.moveTo(52,166);g.lineTo(99,101);g.lineTo(99,166);g.fill();
    g.beginPath();g.moveTo(104,166);g.lineTo(104,112);g.lineTo(155,166);g.fill();
  } else {
    g.beginPath();g.moveTo(71,172);g.lineTo(78,123);g.lineTo(91,123);g.lineTo(98,172);g.fill();
    g.fillRect(73,119,23,4);g.fillRect(79,106,11,12);g.fillRect(75,105,19,3);
  }
  for(let j=0;j<1700;j++){g.fillStyle=j%2?"#eed59c25":"#1717182c";g.fillRect(r()*210,r()*300,1,r()*2);}
};

export const specimen=(i:number):Draw=>(g,w,h)=>{
  g.scale(w/240,h/300);g.fillStyle="#ede3c6";g.fillRect(0,0,240,300);
  const leaf=i?[[0,0],[67,-22],[46,-36],[91,-79],[68,-80],[70,-119],[35,-101],[37,-143],[23,-125],[0,-179]]
    :[[0,0],[35,-22],[23,-45],[62,-55],[39,-70],[66,-98],[35,-100],[49,-135],[22,-133],[25,-165],[0,-184]];
  g.save();g.translate(113,211);g.rotate(i?.2:-.23);
  for(const s of [-1,1]){
    g.fillStyle=i?(s===1?"#97371e":"#ae4626"):(s===1?"#9f662a":"#b8853a");
    g.beginPath();for(const [x,y] of leaf)g.lineTo(s*x,y);g.fill();
    g.strokeStyle="#604129";g.lineWidth=1.5;
    for(let j=0;j<4;j++){g.beginPath();g.moveTo(0,-j*32);g.lineTo(s*leaf[3+j*2][0]*.85,leaf[3+j*2][1]*.92);g.stroke();}
  }
  g.beginPath();g.moveTo(-2,31);g.lineTo(0,-152);g.stroke();g.restore();
  g.fillStyle=ink;g.textAlign="center";fit(g,i?"Sugar maple":"White oak",120,273,190,20,SERIF,"italic");
};

// A returned book, its card and the rubber date stamp at the lending desk.
const due:Draw=(g,w,h)=>{
  g.scale(w/160,h/220);
  g.fillStyle="#ede3c8";g.fillRect(0,0,160,220);
  g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Maple Harbor",80,18,144,19,SERIF,"bold");
  fit(g,"PUBLIC LIBRARY",80,36,142,11,SANS,"700");
  g.fillRect(8,50,144,2);fit(g,"DATE DUE",80,65,136,14,SANS,"bold");
  for(let i=0;i<6;i++)g.fillRect(9,78+24*i,142,1);
  ["JUL  17","AUG  07","AUG  28","SEP  18"].forEach((date,i)=>{
    g.save();g.translate(78-3*i,90+i*24);g.rotate(i%2?.044:-.023);
    g.fillStyle=i<3?"#35466ebf":"#9d3625";fit(g,date,0,0,107,17,"monospace","bold");g.restore();
  });
};
export function circulation(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  k.at(x,y,z,Math.PI-.17,()=>{
    k.box("paper",0,0,0,.123,.002,.171,{tint:C.cream,lm:8,skip:"b"});
    k.rect("pic",[-.0615,.0024,.0855],[.123,0,0],[0,0,-.171],{pic:R.pic(.123,.171,due,2100),lm:8,noCast:true});
  });
  k.at(x-.133,y,z+.03,.23,()=>{
    k.box("rubber",0,0,0,.076,.008,.036,{tint:inkPad,lm:5});
    k.box("oak",0,.008,0,.081,.017,.041,{tint:C.walnut,lm:6,bevel:.003});
    k.lathe("lacquer",0,.025,0,[[.014,0],[.01,.018],[.021,.043],[.021,.052],[.016,.057],[0,.059]],12,{tint:C.madder,lm:5});
  });
}
const inkPad=hex("#241c20");

export const cataloguePage:Draw=(g,w,h)=>{
  g.scale(w/375,h/240);
  g.fillStyle="#ede6d3";g.fillRect(0,0,375,240);
  g.fillStyle=ink;g.fillRect(0,0,375,54);
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle=ivory;fit(g,"Library catalog",18,28,282,32,SERIF,"bold");
  for(const [i,[t]] of bindings.slice(0,4).entries()){
    const y=82+i*42;
    g.fillStyle=ink;fit(g,t,19,y,196,23,SERIF);
    g.fillStyle=i===1?"#884637":"#286251";fit(g,i===1?"New shelf":"Available",262,y,94,15,SANS,"700");
    g.fillStyle="#baaf98";g.fillRect(17,y+18,337,1);
  }
};

// A children's room print, like the old natural history plates in the stacks.
export const whale:Draw=(g,w,h)=>{
  g.scale(w/660,h/350);const r=rng(731);
  g.fillStyle="#d8cfae";g.fillRect(0,0,660,350);
  g.lineWidth=2;g.strokeStyle=ink;g.strokeRect(12,12,636,326);
  g.fillStyle="#233848";g.textAlign="center";g.textBaseline="middle";
  fit(g,"Whales of the North Atlantic",330,53,545,33,SERIF,"bold");
  g.fillStyle="#345568";
  g.fill(new Path2D("M63 187 Q108 122 236 126 Q349 127 409 171 Q505 231 546 166 Q505 152 491 117 Q535 117 558 143 Q570 119 621 108 Q609 149 573 167 C528 278 406 225 272 248 Q97 259 63 187"));
  g.fillStyle="#eadcb6";
  g.fill(new Path2D("M66 189 Q134 226 217 201 Q307 183 392 232 Q344 239 274 248 Q105 263 66 189"));
  g.strokeStyle="#637876";g.lineWidth=1.5;
  for(let i=0;i<10;i++){
    g.beginPath();g.moveTo(76+i*6,198+i*3);g.quadraticCurveTo(118+i*15,236+i*3,229+i*11,206+i*4);g.stroke();
  }
  g.fillStyle="#263b45";g.beginPath();g.arc(179,188,5,0,7);g.fill();
  g.fill(new Path2D("M250 183 Q294 254 427 266 Q412 258 370 227 Q301 158 250 183"));
  for(let i=0;i<25;i++){
    const x=156+r()*452;g.fillStyle="#f2e9cf7a";g.fillRect(x,167+12*r(),2+r()*4,2);
  }
  g.fillStyle=ink;fit(g,"Humpback whale",330,302,418,23,SERIF,"italic");
  for(let i=0;i<4900;i++){g.fillStyle=i%2?"#713e1521":"#e6dcb92b";g.fillRect(r()*660,r()*350,1.3,1.2);}
};

// The book sale is a two-color press job, the lost pet is a handbill,
// and the whale from the children's room turns up on a story hour flyer.
export const posters = (kind: "sale" | "story" | "cat"): Draw => (g, w, h) => {
  g.scale(w/240,h/320);
  g.textAlign="center";g.textBaseline="middle";
  if (kind === "sale") {
    const red = "#873722";
    g.fillStyle="#e9c88c";g.fillRect(0,0,240,320);
    g.strokeStyle=red;g.lineWidth=4;g.strokeRect(10,10,220,300);
    g.fillStyle=red;
    fit(g,"BOOK",120,65,191,67,SERIF,"900");
    fit(g,"SALE",120,123,195,70,SERIF,"900");
    g.fillRect(26,164,188,4);
    fit(g,"Saturday",120,203,177,40,SERIF,"bold");
    fit(g,"ON THE LAWN",120,249,168,22,SANS,"800");
    fit(g,"Rain or shine",120,283,162,20,SERIF,"italic");
  } else if (kind === "story") {
    g.fillStyle="#25475b";g.fillRect(0,0,240,320);g.fillStyle="#f5d182";
    fit(g,"Story time",120,50,207,44,SERIF,"bold");
    g.save();g.beginPath();g.rect(0,95,240,81);g.clip();
    g.translate(-13,64);whale(g,263,141);g.restore();
    g.fillStyle=ivory;
    fit(g,"Saturdays at 11 a.m.",120,212,214,29,SERIF,"bold");
    fit(g,"Ages 4 to 9",120,248,184,22,SANS,"600");
    fit(g,"Free admission",120,286,186,19,SERIF,"italic");
  } else {
    g.fillStyle="#f6e5ac";g.fillRect(0,0,240,320);g.fillStyle="#4b3931";
    fit(g,"Lost cat",120,43,196,50,SANS,"800");
    g.fillStyle="#60645b";
    g.fill(new Path2D("M51 92 L96 117 Q119 109 142 117 L187 92 L181 153 C196 232 44 232 59 153 Z"));
    g.fillStyle="#d2c790";
    for (const x of [91,149]) {
      g.beginPath();g.ellipse(x,152,12,8,(x-120)*-.008,0,7);g.fill();
      g.fillStyle="#253933";g.fillRect(x-2,145,4,14);g.fillStyle="#d2c790";
    }
    g.fillStyle="#394744";
    g.fill(new Path2D("M99 117 L107 138 L110 114 L120 136 L129 114 L132 138 L141 117 L118 111 Z"));
    g.fillStyle="#f0d7b6";g.fill(new Path2D("M111 171 L129 171 L120 181 Z"));
    g.fillStyle="#4b3931";fit(g,"Gray tabby",120,240,187,30,SANS,"bold");
    fit(g,"Maple Street",120,277,187,22,SANS);
  }
};

export const townSeal:Draw=(g,w,h)=>{
  g.scale(w/300,h/199);
  const a=g.createLinearGradient(0,0,0,199);a.addColorStop(0,"#49514e");a.addColorStop(1,"#222925");g.fillStyle=a;g.fillRect(0,0,300,199);
  g.strokeStyle=gold;g.fillStyle=gold;g.lineWidth=2;
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(150,106);g.quadraticCurveTo(150+s*10,100,150+s*25,102);
    g.lineTo(150+s*25,75);g.quadraticCurveTo(150+s*11,72,150,79);g.closePath();g.stroke();
    g.beginPath();g.moveTo(150,111);g.lineTo(150+s*31,108);g.lineTo(150+s*31,83);g.stroke();
  }
  g.textAlign="center";fit(g,"MAPLE HARBOR",150,135,138,13,SERIF,"bold");
};
