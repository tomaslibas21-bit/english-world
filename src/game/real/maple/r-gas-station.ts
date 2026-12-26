// The porcelain sign, price board and local directions at Gas & Go.
import { rng, type V3 } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { fit, SANS, SCRIPT, SERIF, TALL, plaque } from "@/game/real/rooms/letters";
import { framed } from "@/game/real/rooms/furniture";
import { phone } from "@/game/real/rooms/office";
import { cardReader } from "@/game/real/rooms/details";
import { HARBOR as C } from "./in-parts";
import { harborPainting } from "./in-coast";
import { printFace } from "./r1-surfaces";
import { muffin } from "./r1-bakery";


const red="#7f2b24", cream="#faebcd", navy="#213344", forest="#284637";
export const head=(text:string,bg=red):Draw=>plaque(text,bg,cream,{font:SERIF,border:"#c09570",size:.65,worn:.14});

// The fronts sell the contents. Across the aisle, the enamel back panels
// have the supplier's lettering and a row of compressor vents near the foot.
export function freezerBacks(R:RoomSet,first:number) {
  const chests=R.k.pieces.slice(first);
  for(const p of chests) {
    if(p.mat!=="gloss" || p.nor[1]<.99 || Math.abs(p.w-.066)>.0001) continue;
    const [r,g,b]=p.o.tint!;
    const flavour=g>r?1:b>g?0:g>r*.65?2:r<.4?3:4;
    const wrapper=R.pic(.066,.146,(c,w,h)=>{
      c.fillStyle=["#a5324c","#347069","#b37734","#633825","#c15020"][flavour];c.fillRect(0,0,w,h);
      c.fillStyle=cream;c.fillRect(0,.15*h,w,.24*h);
      c.textBaseline="middle";c.textAlign="center";c.fillStyle=navy;
      fit(c,["Berry","Mint","Vanilla","Fudge","Orange"][flavour],w*.5,h*.225,w*.9,h*.12,SERIF,"800");
      fit(c,"ICE BAR",w*.5,h*.33,w*.76,h*.061,SANS,"900");
      c.fillStyle="#ebb971";c.fillRect(.45*w,.67*h,.1*w,.21*h);
      c.fillStyle=cream;c.beginPath();c.roundRect(w*.27,h*.46,w*.46,h*.308,w*.147);c.fill();
      c.fillStyle="rgba(255,255,255,.52)";
      for(const y of [.05,.075,.925,.95]) c.fillRect(0,h*y,w,h*.009);
    },870,"gas-frozen-"+flavour);
    printFace(p,wrapper,"pic-gloss");
  }
  const backs=chests.filter(p=>p.mat==="lacquer" && p.nor[2]<-.99 && p.h>.6 && p.w>1.3);
  backs.forEach((p,i)=>{
    const pic=R.pic(p.w,p.h,(g,w,h)=>{
      const ink=i?"#234365":"#8d3445", pale=i?"#5895a7":"#de9577";
      g.fillStyle="#edeae0";g.fillRect(0,0,w,h);
      g.fillStyle=i?"#dcecef":"#f6dfc9";
      g.fillRect(0,h*.09,w,h*.58);
      g.fillStyle=pale;
      for(const y of [.09,.66]) g.fillRect(0,y*h,w,h*.017);
      g.fillStyle=ink;
      g.textBaseline="middle";g.textAlign="center";
      fit(g,i?"Bagged Ice":"Maple Harbor",w/2,h*.33,w*.76,h*.26,i?SERIF:SCRIPT,"700");
      fit(g,i?"C U B E S":"D A I R Y",w/2,h*.54,w*.37,h*.105,SANS,"800");
      for(const x of [.205,.679]) g.fillRect(w*x,h*.531,w*.116,h*.012);
      for(let j=0;j<21;j++) {
        const x=w*(.055+j*.019);
        g.fillStyle="#fff";g.fillRect(x+1,h*.797,w*.009,h*.136);
        g.fillStyle="#777974";g.fillRect(x,h*.79,w*.009,h*.136);
      }
    },225);
    printFace(p,pic,"pic-gloss");
  });
}

const enamel:Draw=(g,w,h)=>{
  g.fillStyle=red;g.fillRect(0,0,w,h);
  g.lineWidth=.029*h;g.strokeStyle=cream;
  g.beginPath();g.roundRect(.047*h,.047*h,w-.094*h,h*.906,h*.46);g.stroke();
  g.textAlign="center";g.textBaseline="middle";g.fillStyle=cream;
  g.save();g.translate(w*.5,h*.46);g.transform(1,-.025,-.104,1,0,0);
  fit(g,"Gas & Go",0,0,w*.782,h*.531,SCRIPT);
  g.restore();
  g.beginPath();g.moveTo(.26*w,h*.812);g.quadraticCurveTo(.47*w,.747*h,.681*w,h*.755);
  g.lineTo(.668*w,h*.807);g.quadraticCurveTo(.6*w,.783*h,.26*w,h*.812);g.fill();
  // Chips around the rim, down to the iron underneath.
  const r=rng(14);
  for(let i=0;i<1300;i++){
    const x=r()*w, y=r()*h, a=Math.max(0,Math.abs(x-w/2)-(w-h)/2);
    const worn=Math.hypot(a,h/2-y)>h*.411;
    g.fillStyle=r()<.53?"#3416138a":"#f5e7cc75";
    g.fillRect(x,y,h*(worn?.012:.004)*r(),h*(worn?.008:.003)*r());
  }
};

// A lobster boat moored under the maple, bow to the left.
function lobsterBoat(g:CanvasRenderingContext2D){
  const r=rng(621), hull="#ede2c9", shadow="#918c82", blue="#20303c", red="#8b3324";
  const shape=(ink:string,...p:number[])=>{
    g.beginPath();g.moveTo(p[0],p[1]);g.fillStyle=ink;
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fill();
  };
  const stroke=(ink:string,d:number,x:number,y:number,u:number,v:number)=>{
    g.strokeStyle=ink;g.lineWidth=d;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  for(let i=0;i<930;i++){
    const t=r(),x=921+r()*469+Math.sin(17*t)*11,y=735+t*199;
    stroke([blue+"8a",red+"86","#ede2c9a8","#c2b9ae92","#22384967"][i%5],r()*6,x,y,x+7+35*r(),y+r()*2);
  }
  // Deck, winch and stacked traps.
  shape("#66564a",865,635,955,613,1364,641,1424,664,1390,691,935,686);
  for(let i=0;i<3;i++){
    const x=1190+i*63,y=594+i*4;
    shape("#625239",x,y,x+58,y+4,x+57,y+61,x,y+58);
    for(let j=0;j<7;j++)stroke("#b99057",2,x+j*9,y+1,x+j*9,y+57);
    for(let j=0;j<5;j++)stroke("#2b332d",3,x,y+9+j*11,x+58,y+13+j*11);
  }
  stroke(blue,9,1194,651,1182,541);stroke(shadow,8,1182,544,1155,549);
  // Wheelhouse and rigging.
  shape(shadow,929,632,948,525,1105,531,1125,656);
  shape(hull,929,632,948,525,1003,538,991,657);
  for(let i=0;i<3;i++){
    const x=1009+i*34,y=547;
    shape(blue,x,y,x+27,y,x+30,y+47,x-1,y+46);
    stroke("#728692",4,x+8,y+7,x+23,y+39);
  }
  shape(blue,954,543,994,547,986,592,944,588);
  shape("#658192",950,555,988,554,985,560,948,585);
  shape(blue,932,518,1124,517,1139,538,988,538,932,530);
  stroke(hull,6,940,516,1126,516);
  stroke(blue,8,1051,517,1047,385);stroke(hull,3,1049,517,1045,389);
  stroke(blue,6,1007,423,1098,423);stroke(shadow,3,1014,413,1014,429);
  stroke(blue,2,1047,393,896,628);stroke("#433d36",3,1047,400,1378,652);
  stroke(hull,2.4,1047,408,1402,654);
  stroke(blue,7,1112,521,1301,454);stroke(blue,2,1047,412,1301,454);
  stroke(blue,2,1301,451,1304,594);
  shape(red,1047,388,986,377,975,401,1046,407);
  // Bright bow, shaded stern and the red stripe just above the water.
  shape(blue,857,623,1010,653,1222,659,1429,650,1384,737,1169,768,960,760,892,702);
  shape(hull,864,635,1008,665,1329,673,1407,664,1385,715,1151,746,957,733,903,696);
  shape("#bcb4a8",1029,669,1310,673,1407,664,1385,715,1151,746,971,734,1152,712);
  shape(red,934,719,1015,736,1166,742,1386,711,1381,725,1169,755,969,744);
  stroke(hull,4,898,628,1106,651);stroke("#5d4636",5,1087,651,1427,645);
  for(const [x,y] of [[1032,661],[1062,665],[1275,667],[1363,661]]){
    stroke(blue,3,x,y-18,x-7,y+44);stroke(blue,17,x-6,y+14,x-9,y+38);
    stroke("#617684",5,x-8,y+13,x-11,y+34);
  }
  g.beginPath();g.moveTo(894,624);g.quadraticCurveTo(787,719,652,735);
  g.lineWidth=3;g.strokeStyle="#53473e";g.stroke();
  // The mooring ball catches the last of the afternoon sun.
  for(let i=0;i<54;i++){
    const x=610+r()*64,y=763+r()*41;
    stroke(i%2?"#842f25ab":"#eee4c699",1+r()*3,x,y,x+8+r()*18,y+1);
  }
  g.beginPath();g.ellipse(649,755,24,21,0,0,7);g.fillStyle=red;g.fill();
  g.beginPath();g.ellipse(649,748,23,14,0,0,7);g.fillStyle=hull;g.fill();
  stroke(blue,6,652,729,652,742);stroke("#ece7d68c",3,617,767,677,771);
  for(let i=0;i<1350;i++){
    const x=825+610*r(), y=501+r()*271;
    stroke(i%2?"#efdab521":"#3629211b",.73+r()*1.8,x,y,x+6+r()*10,y+r()*4-2);
  }
  for(const [x,y,a] of [[422,246,1],[522,208,.72],[309,283,.6]]){
    stroke("#52616b",4*a,x-a*32,y-a*12,x,y);
    stroke("#52616b",4*a,x,y,x+a*36,y-a*19);
  }
}

// A maple leans out over the cove. Broken strokes catch the sun on the leaves.
const fallHarbor:Draw=(g,w,h)=>{
  harborPainting("",16)(g,w,h);
  const r=rng(1018);
  g.save();g.beginPath();g.rect(0,0,w,h);g.clip();g.scale(w/1600,h/900);
  const branches=[
    [1620,543,1454,152,1124,53,28],[1481,291,1414,223,1059,194,16],
    [1350,147,1180,112,872,123,12],[1311,236,1089,235,929,315,9],
    [1640,298,1448,64,1421,-48,19],[1610,388,1554,372,1362,407,10]
  ];
  for(const [x,y,a,b,u,v,t] of branches){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,u,v);g.quadraticCurveTo(a,b+t*.7,x,y+t);
    g.fillStyle="#463330";g.fill();
  }
  const inks=[
    ["#532826","#843829","#ae4525","#d65a2a","#ed8640"],
    ["#5e4221","#915326","#b97628","#d79832","#f0b857"],
    ["#352f21","#4b502e","#737337","#8c953c","#c1ae5b"]
  ];
  for(const [x,y,rx,ry,p] of [[985,71,418,87,1],[1477,111,338,234,2],[1181,190,218,87,0],
    [1447,29,312,155,0],[1509,338,179,93,1],[897,139,92,64,0],[1084,259,155,58,1],[1345,400,99,59,0]]){
    for(let i=0;i<36;i++){
      const a=r()*6.28, t=Math.sqrt(r()), X=x+rx*t*Math.cos(a),Y=y+ry*t*Math.sin(a),s=16+r()*57;
      const palette=inks[r()<.85?p:(p+1)%3];
      for(let j=0;j<68;j++){
        const d=r()*6.28,b=r()**.5,dx=b*Math.cos(d),dy=b*Math.sin(d),u=X+dx*s,v=Y+dy*s*.788,e=3+r()*10;
        g.fillStyle=palette[Math.max(0,Math.min(4,Math.floor(1.9+r()*2-1.6*dy-.73*dx-j%3*.54)))];
        g.beginPath();g.moveTo(u-e,v);g.lineTo(u-.51*e,v-.88*e);g.lineTo(u,v-.46*e);
        g.lineTo(u+e,v-e);g.lineTo(u+.86*e,v+e*.5);g.lineTo(u+.06*e,v+e);g.fill();
      }
    }
  }
  for(let i=0;i<299;i++){
    g.fillStyle=i%3?"#c5732d5a":"#672b2773";
    g.fillRect(1315+r()*285,571+r()*339,6+r()*39,1+r()*4);
  }
  lobsterBoat(g);g.restore();
};

export const fuel:Draw=(g,w,h)=>{
  g.fillStyle="#18272d";g.fillRect(0,0,w,h);
  g.fillStyle=red;g.fillRect(0,0,w,h*.193);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Price per gallon",w*.5,h*.1,w*.92,h*.149,SERIF,"800");
  ["Regular","Premium","Diesel"].forEach((name,i)=>{
    const y=h*(.205+i*.226);
    g.fillStyle=[cream,"#ce923f","#2b704a"][i];g.fillRect(w*.015,y,w*.497,h*.203);
    g.fillStyle=i===2?cream:"#172632";fit(g,name,w*.262,y+h*.109,w*.451,h*.146,TALL,"800");
    g.fillStyle="#ffdfa1";fit(g,["$3.49","$4.19","$3.89"][i],w*.756,y+.111*h,w*.422,.176*h,TALL,"800");
  });
  g.fillStyle=cream;fit(g,"Diesel   •   Pumps 7 & 8",w*.5,h*.928,w*.94,h*.081,SANS,"900");
};

export function backSigns(R:RoomSet) {
  const k=R.k, x=3.36, y=3.242, w=3.28,h=1.006;
  const edge:[number,number][]=[];
  for(const s of [1,-1])for(let i=0;i<=24;i++){
    const a=(i/24-.5)*Math.PI;
    edge.push([s*(w-h+h*Math.cos(a))/2,s*h*Math.sin(a)/2]);
  }
  k.poly("pic",[x,y,.043],[1,0,0],[0,1,0],edge,[],{pic:R.pic(w,h,enamel,470),lm:16});
  const rim=[...edge,edge[0]];
  k.grid("steel",[0,.043].map(z=>rim.map(([a,b]):V3=>[x+a,y+b,z])),{tint:C.walnut,lm:6});
  for(const s of [-1,1])k.box("brass",x+s*(w/2-.138),y-.014,.048,.03,.028,.012,{tint:C.brass,lm:3,bevel:.005,skip:"n"});
  framed(k,7.011,2.638,3.257,2.029,R.pic(3.257,2.029,fallHarbor,456),C.walnut,{f:.063});
  framed(k,4.357,2.251,1.359,.367,R.pic(1.359,.367,head("Pay Here",navy),570),C.walnut,{f:.023});
  framed(k,1.224,2.274,1.734,.424,R.pic(1.734,.424,head("Fresh Coffee","#38241a"),480),C.walnut,{f:.028});
  framed(k,2.754,2.164,1.05,.955,R.pic(1.05,.955,fuel,665),C.iron,{f:.018,mat:"lacquer"});
  // Coffee price above the brewer, the other prices on the shelf edge.
  framed(k,.982,1.839,1.111,.234,R.pic(1.111,.234,head("Per cup   $1.99",forest),600),C.walnut,{f:.014});
}

// A small service card, tacked up below the directions to the garage.
export const roadside:Draw=(g,w,h)=>{
  g.fillStyle=navy;g.fillRect(0,0,w,h);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Roadside Assistance",w*.5,h*.206,w*.943,h*.289,SERIF,"800");
  fit(g,"Ask at the counter. Allow about 30 minutes.",w*.5,h*.534,w*.931,h*.197,SANS,"800");
  g.fillStyle="#f1ca7d";fit(g,"Rental car? Call the number on your key tag.",w*.5,h*.818,w*.932,h*.205,SANS,"800");
};

export const wayfinding:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=forest;g.fillRect(0,0,w,h*.223);
  g.fillStyle=cream;fit(g,"95 NORTH",w*.5,h*.114,w*.86,h*.151,TALL,"800");
  g.fillStyle=navy;fit(g,"Turn right. Go through two lights.",w*.5,h*.317,w*.918,h*.114,SANS,"800");
  fit(g,"Follow signs for 95 North.",w*.5,h*.444,w*.92,h*.101,SANS,"800");
  g.fillStyle=red;g.fillRect(0,h*.546,w,h*.454);
  g.fillStyle=cream;fit(g,"Mike’s Auto Repair",w*.5,h*.665,w*.94,h*.143,SERIF,"800");
  fit(g,"Two blocks down on the left",w*.5,h*.803,w*.925,h*.093,SANS,"800");
  fit(g,"Flat tire? Car won’t start?",w*.5,h*.921,w*.914,h*.081,SANS,"800");
};

// The steel airpot has a pump lever, a drip tray and a decaf band.
export function airpot(R:RoomSet,x:number,y:number,z:number){
  const k=R.k, dark=hex("#241e1b"), steel=hex("#cbc5b7");
  k.at(x,y,z,.114,()=>{
    k.lathe("rubber",0,0,0,[[.104,0],[.104,.026],[.088,.038]],22,{tint:dark,lm:6});
    k.lathe("brushed",0,0,0,[[.088,.038],[.093,.049],[.093,.304],[.083,.315]],22,{tint:steel,lm:12});
    k.lathe("lacquer",0,0,0,[[.083,.315],[.096,.319],[.094,.364],[.082,.389],[0,.389]],22,{tint:dark,lm:6});
    k.lathe("lacquer",0,.389,0,[[.068,0],[.063,.016],[0,.016]],22,{tint:hex("#ae5c24"),lm:5});
    k.tube("rubber",[[-.089,.33,0],[-.103,.434,0],[-.073,.459,0],[.073,.459,0],[.103,.434,0],[.089,.33,0]],.01,8,{tint:dark,lm:4});
    k.box("lacquer",0,.316,.112,.046,.048,.077,{tint:dark,bevel:.01,skip:"",lm:5});
    k.lathe("steel",0,.297,.133,[[0,0],[.012,0],[.012,.02]],12,{tint:steel,lm:3});
    k.box("rubber",0,0,.142,.135,.014,.1,{tint:dark,bevel:.005,lm:4});
    k.box("steel",0,.014,.142,.117,.004,.083,{tint:steel,lm:3});
    for(let i=0;i<5;i++) k.box("rubber",0,.018,.112+.015*i,.083,.001,.004,{tint:dark,lm:2});
    const band=[.163,.23].map(h=>Array.from({length:13},(_,i):V3=>{
      const a=i/6-1;return [.0946*Math.sin(a),h,.0946*Math.cos(a)];
    }));
    k.grid("pic",band,{pic:R.pic(.188,.067,head("Decaf","#a24a15"),800),lm:7,noCast:true});
  });
}

// A narrow glass case sits behind the wrapped candy, beside the hot dog roller.
export function bakeCase(R:RoomSet,top:number){
  const k=R.k, dark=hex("#45332b"), steel=hex("#aba599");
  k.at(-3.831,top,-3.058,0,()=>{
    k.box("lacquer",0,0,0,.509,.047,.32,{tint:dark,bevel:.007,lm:7});
    for(const s of [-1,1]) {
      for(const d of [-1,1]) k.box("steel",s*.242,.047,d*.148,.02,.433,.018,{tint:steel,bevel:.003,lm:4});
      k.rect("pane-clean",[s*.242,.047,.141],[0,0,-.282],[0,.433,0],{noCast:true,lm:.3,flip:s<0});
    }
    k.rect("pane-clean",[-.234,.047,.148],[.468,0,0],[0,.433,0],{noCast:true,lm:.3});
    k.box("brushed",0,.48,0,.51,.055,.328,{tint:steel,bevel:.006,skip:"",lm:6});
    for(let i=0;i<3;i++){
      const y=.047+i*.14;
      k.box("brushed",0,y,0,.471,.015,.278,{tint:steel,lm:6,bevel:.003,skip:""});
      k.box("paper",0,y+.015,0,.454,.001,.271,{tint:C.cream,lm:6});
      for(let j=0;j<3;j++) if(i!==0||j!==1) {
        const brown=.92+.13*Math.cos(i*13+j*3);
        k.with({lift:[brown,.95*brown,.81*brown]},()=>
          muffin(k,(j-1)*.142,y+.016,(j===1?-.036:.027),i===1?"chocolate":"blueberry",1.184,i*3+j+6));
      }
    }
    k.rect("pic",[-.219,.487,.1655],[.438,0,0],[0,.039,0],{pic:R.pic(.438,.039,head("Fresh Muffins",forest),885),lm:6,noCast:true});
  });
}

// The amount facing the driver matches the slip and the cashier's screen.
const slip:Draw=(g,w,h)=>{
  g.fillStyle="#f6f1dc";g.fillRect(0,0,w,h);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#282421";
  fit(g,"Gas & Go",w*.5,h*.165,w*.87,h*.161,SERIF,"800");
  for(const [i,t] of ["Pump 3    $40.00","Coffee      $1.99","Total      $41.99"].entries())
    fit(g,t,w*.5,h*(.394+.189*i),w*.908,h*.139,SANS,i===2?"900":"700");
  g.fillRect(w*.04,h*.275,w*.92,h*.012);g.fillRect(w*.04,h*.674,w*.92,h*.012);
};
function readerFace(R:RoomSet){
  const k=R.k;
  const keys=["X","0","OK","7","8","9","4","5","6","1","2","3"];
  for(let i=0;i<keys.length;i++){
    const v=.12+Math.floor(i/3)*.115;
    const bg=i<3?["#913329","#d09c31","#1e6036"][i]:"#c0c2ba";
    k.rect("pic",[-.03+i%3*.021,.0333+v*.026,.076-v*.15],[.017,0,0],[0,.00208,-.012],{
      lm:2,noCast:true,pic:R.pic(.017,.012,plaque(keys[i],bg,i===0||i===2?cream:"#162127",{font:SANS,size:.81,border:null}),2780)});
  }
  const curl=[0,.5,1].map((t):V3[]=>[[-.028,.056+t*.05,-.069-t*t*.03],[.028,.056+t*.05,-.069-t*t*.03]]);
  k.grid("pic",curl,{pic:R.pic(.056,.057,slip,3420),lm:5,noCast:true});
  k.grid("paper",curl.map(line=>line.map(([x,y,z]):V3=>[x,y,z-.0005])),{flip:true,tint:C.cream,lm:3,noCast:true});
}

// The rods are fastened to the lower chord of the roof truss.
export function lightClips(R:RoomSet,x:number,y:number,z:number,w:number){
  const k=R.k, dark=hex("#55534c");
  for(const s of [-1,1]) {
    const p=x+s*w*.42;
    k.box("steel",p,R.h-.373,z,.077,.015,.082,{tint:dark,lm:3,bevel:.003,skip:""});
    k.lathe("brass",p,y+.054,z,[[.031,0],[.031,.006],[.019,.013],[.012,.037],[0,.037]],10,{tint:C.brass,lm:3});
    k.tube("rubber",[[p+.024,y+.053,z],[p+.039,y+.102,z],[p+.026,y+.23,z],[p+.026,R.h-.373,z]],.004,6,{tint:dark,lm:3});
    // A lip along both edges and an inside face at each end of the reflector.
    k.box("brushed",x,y-.004,z+s*.108,w-.012,.01,.006,{tint:dark,bevel:.001,lm:4,skip:""});
    k.poly("lacquer",[x+s*(w/2-.003),y,z],[0,0,1],[0,1,0],[[-.105,0],[.105,0],[.044,.051],[-.044,.051]],[],{tint:C.chalk,lm:3,flip:s<0});
  }
}

// A red tag big enough to remember and the brass key to the side restroom.
function key(R:RoomSet,x:number,y:number,z:number) {
  const k=R.k;
  k.at(x,y,z,-.139,()=>{
    k.box("lacquer",0,0,0,.142,.008,.062,{tint:C.madder,bevel:.004,lm:6});
    k.rect("pic",[-.062,.0085,.023],[.116,0,0],[0,0,-.046],{lm:7,noCast:true,pic:R.pic(.116,.046,head("Restroom"),2150)});
    const ring=Array.from({length:21},(_,i):V3=>[.079+.019*Math.cos(i*Math.PI/10),.011+.008*Math.sin(i*Math.PI/10),.019*Math.sin(i*Math.PI/10)]);
    k.tube("steel",ring,.0024,6,{tint:hex("#b8c2c1"),lm:3});
    k.lathe("brass",.098,0,0,[[.016,0],[.016,.005],[.013,.005],[.013,0]],14,{tint:C.brass,lm:4});
    k.box("brass",.137,0,0,.048,.004,.011,{tint:C.brass,lm:4});
    for(let i=0;i<4;i++) k.box("brass",.137+i*.006,0,.007,.004,.0036,.006+.002*(i%2),{tint:C.brass,lm:3});
  });
}

export function registerDetails(R:RoomSet,top:number) {
  const k=R.k;
  k.rect("pic-lit",[-2.255,top+.235,-2.7234],[.11,0,0],[0,.03,0],{tint:[.68,.9,.81],lm:.3,noCast:true,
    pic:R.pic(.11,.03,plaque("$41.99","#183430","#c2ffb5",{font:TALL,border:null,size:.936}),2270)});
  k.tube("rubber",[[-2.4,top+.005,-2.52],[-2.413,top+.004,-2.504],[-2.429,top+.005,-2.502],[-2.455,top+.012,-2.503]],.0033,6,{tint:C.iron,lm:2});
  key(R,-3.067,top,-2.657);
  phone(k,-1.62,top,-3.071,Math.PI-.24);
  k.at(-2.516,top,-2.484,.162,()=>{
    cardReader(k,0,0,0,0);
    readerFace(R);
    k.rect("pic-lit",[-.031,.0501,-.02],[.062,0,0],[0,.00676,-.039],{tint:[.87,.94,.99],noCast:true,lm:.3,pic:R.pic(.062,.039,
      plaque("Enter PIN\n•  •  •  •","#153654",cream,{font:SANS,size:.328,sub:.189,border:null}),2900)});
  },1.53);
  // A change tray and three coins beside the tag.
  k.lathe("lacquer",-2.781,top,-2.633,[[.073,0],[.084,.019],[.08,.019],[.069,.004],[0,.004]],20,{tint:C.navy,lm:5});
  for(const [x,z,r] of [[-2.807,-2.636,.012],[-2.755,-2.623,.01],[-2.78,-2.605,.011]]) {
    k.lathe("steel",x,top+.004,z,[[r,0],[r,.002],[0,.002]],12,{tint:C.putty,lm:3});
    const p=k.pieces[k.pieces.length-1], cents=r>.011?"25":r<.011?"10":"5";
    const coin=R.pic(.03,.03,(g,w,h)=>{
      const silver=g.createLinearGradient(0,0,w,h);
      silver.addColorStop(0,"#73716a"); silver.addColorStop(.52,"#f8f2de"); silver.addColorStop(1,"#7f7e79");
      g.fillStyle=silver;g.fillRect(0,0,w,h);
      g.strokeStyle="#595952";g.lineWidth=.043*w;
      g.beginPath();g.arc(w/2,h/2,w*.424,0,Math.PI*2);g.stroke();
      g.textBaseline="middle";g.textAlign="center";g.fillStyle="#42433c";
      for(let j=0;j<28;j++) {
        const a=j*Math.PI/14;
        g.fillRect(w*(.488+.366*Math.cos(a)),h*(.488+.366*Math.sin(a)),w*.026,h*.023);
      }
      fit(g,cents+"¢",w/2,h*.59,w*.53,h*.315,SERIF,"700");
      fit(g,"U S A",w/2,h*.305,w*.42,h*.116,SERIF,"700");
    },2320,"change-"+cents);
    printFace(p,coin,"pic-gloss",p.st.map((_,j)=>.5+(j%2?z-p.pos[(j>>1)*3+2]:p.pos[(j>>1)*3]-x)*.49/r));
  }
  k.at(-1.51,top,-2.71,-.136,()=>{
    // Folded road maps stand in three dividers, facing the door.
    k.box("oak",0,0,0,.562,.026,.153,{tint:C.walnut,lm:6,bevel:.004});
    k.box("oak",0,.026,-.058,.56,.189,.023,{tint:C.walnut,lm:7});
    k.box("lacquer",0,.026,.071,.562,.077,.016,{tint:C.madder,lm:7,bevel:.003});
    const p=R.pic(.149,.242,roadMap,1220,"stationMap");
    for(let i=-1;i<=1;i++) {
      const x=i*.18;
      k.box("paper",x,.026,.007,.153,.254,.103,{tint:C.cream,lm:7,bevel:.003});
      k.rect("pic",[x-.0745,.033,.0595],[.149,0,0],[0,.242,0],{pic:p,lm:9,noCast:true});
      k.rect("pic",[x-.075,.216,.0606],[.15,0,0],[0,.059,0],{pic:R.pic(.15,.059,head("Maine",navy),1160,"mapName"),lm:8,noCast:true});
    }
    k.rect("pic",[-.261,.03,.0805],[.522,0,0],[0,.069,0],{pic:R.pic(.522,.069,head("Road Maps    $4.99",navy),1100),lm:10,noCast:true});
  });
}

/** The pump selector printed on the face of the counter. */
export const pumps:Draw=(g,w,h)=>{
  g.fillStyle=navy;g.fillRect(0,0,w,h);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Prepay inside",w*.162,h*.34,w*.294,h*.298,SERIF,"800");
  fit(g,"Cash or card",w*.162,h*.707,w*.263,h*.206,SANS,"800");
  for(let i=0;i<8;i++){
    const x=(.351+i*.081)*w;
    g.fillStyle=i<6?cream:"#68c596";g.fillRect(x,.078*h,.073*w,.502*h);
    g.fillStyle=navy;fit(g,String(i+1),x+.0365*w,h*.351,w*.054,h*.415,SANS,"900");
  }
  g.fillStyle=cream;fit(g,"Pick your grade at the pump",w*.666,h*.797,w*.62,h*.231,SANS,"800");
};

export const gradeGuide:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);
  g.fillStyle=navy;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Paying at the pump?",w*.5,h*.091,w*.88,h*.108,SERIF,"800");
  fit(g,"No ZIP code? Prepay inside.",w*.5,h*.24,w*.92,h*.081,SANS,"800");
  for(const [i,t] of ["Regular","Premium","Diesel"].entries()){
    const x=w*(.034+i*.314);
    g.fillStyle=["#e9b64f",navy,"#16643d"][i];g.fillRect(x,h*.343,w*.302,h*.207);
    g.fillStyle=i?cream:navy;fit(g,t,x+w*.151,h*.453,w*.265,h*.129,TALL,"700");
  }
  // The green nozzle is the one the clerk points out for diesel.
  g.save();g.translate(w*.053,h*.57);g.scale(w*.21/180,h*.216/120);
  g.lineCap="round";g.lineWidth=12;g.strokeStyle="#3c4445";
  g.beginPath();g.moveTo(5,37);g.lineTo(32,13);g.lineTo(84,13);g.stroke();
  g.lineWidth=4;g.strokeStyle="#a9abaa";g.stroke();
  g.lineWidth=9;g.strokeStyle=navy;
  g.beginPath();g.moveTo(69,32);g.lineTo(89,86);g.lineTo(135,86);g.lineTo(150,73);g.stroke();
  g.beginPath();g.moveTo(80,46);g.lineTo(119,70);g.stroke();
  g.fillStyle="#156441";g.beginPath();g.moveTo(59,0);g.lineTo(101,0);g.lineTo(170,69);g.lineTo(149,90);
  g.lineTo(92,41);g.lineTo(59,41);g.closePath();g.fill();
  g.lineWidth=8;g.strokeStyle="#3f975e";g.beginPath();g.moveTo(67,9);g.lineTo(97,9);g.lineTo(151,61);g.stroke();
  g.strokeStyle=navy;g.lineWidth=13;g.beginPath();g.moveTo(163,84);g.lineTo(179,111);g.stroke();g.restore();
  g.fillStyle=forest;fit(g,"Green handle for diesel",w*.612,h*.632,w*.688,h*.093,SANS,"900");
  fit(g,"Pumps 7 and 8",w*.612,h*.745,w*.63,h*.082,SANS,"800");
  g.fillStyle=red;g.fillRect(0,h*.821,w,h*.179);
  g.fillStyle=cream;fit(g,"Cash fill-up? Come back for your change.",w*.5,h*.91,w*.928,h*.087,SANS,"800");
};

// The folded map covers the roads along the coast. The blue shield marks the highway.
const roadMap:Draw=(g,w,h)=>{
  g.save();g.scale(w/180,h/270);
  const r=rng(906);
  g.fillStyle="#ede1bf";g.fillRect(0,0,180,270);
  g.fillStyle="#92b9c9";g.beginPath();g.moveTo(160,0);
  for(let i=0;i<54;i++)g.lineTo(129+Math.sin(i*.445)*14+r()*31,i*5.2);
  g.lineTo(180,272);g.lineTo(180,0);g.fill();
  for(let i=0;i<19;i++){
    g.fillStyle=i%3?"#a5b789":"#bdc9a7";
    g.beginPath();g.ellipse(r()*118,55+r()*180,7+r()*11,19,r(),0,7);g.fill();
  }
  g.lineWidth=1.36;g.strokeStyle="#ab9267";
  for(let i=0;i<22;i++){
    const y=30+r()*224;
    g.beginPath();g.moveTo(-2,y);g.lineTo(39,y+r()*34);g.lineTo(124,y+r()*18);g.stroke();
  }
  for(const [width,ink] of [[11,cream],[7,red],[1.6,"#efb149"]] as const){
    g.beginPath();g.moveTo(12,270);g.lineTo(78,180);g.lineTo(42,120);g.lineTo(110,40);
    g.strokeStyle=ink;g.lineWidth=width;g.stroke();
  }
  g.fillStyle=navy;g.beginPath();g.roundRect(19,82,58,51,13);g.fill();
  g.textBaseline="middle";g.textAlign="center";g.fillStyle=cream;
  fit(g,"95",48,107,48,32,SANS,"900");
  g.fillStyle=red;g.beginPath();g.arc(121,175,5,0,7);g.fill();
  g.fillStyle=navy;fit(g,"Maple Harbor",94,161,146,17,SANS,"800");g.restore();
};
