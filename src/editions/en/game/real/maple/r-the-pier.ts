// The Pier. The bits of a working wharf that came indoors.
import { onTop } from "./r1-surfaces";
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet } from "@/game/real/rooms/set";
import { board, rod, soft, vessel } from "@/game/real/rooms/shapes";
import { herbs, stockpot } from "@/game/real/rooms/eat";
import { plate, WHITE, BRASS } from "@/game/real/rooms/furniture";
import { menu, plaque, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";

const P = Math.PI, line = hex("#ad8d61"), copper = hex("#a46a52");
const metal = { tint: C.iron, lm: 3 };

/** Spun copper, with a folded rim and a white lining. */
export function dockLight(R: RoomSet, x: number, y: number, z: number, top: number) {
  const k = R.k;
  k.at(x, y, z, 0, () => {
    k.tube("rubber", [[0,.233,0],[0,top-y,0]], .005, 6, metal);
    k.lathe("brushed",0,0,0,[[.207,.002],[.215,0],[.219,.004],[.217,.011],[.211,.012],[.204,.044],[.18,.084],[.143,.114],[.094,.135],[.061,.144],[.057,.154],[.061,.16],[.056,.167],[.05,.169],[.05,.216],[.045,.223],[.022,.23],[.016,.246],[0,.246]],32,{tint:copper,lm:15});
    k.lathe("milk",0,0,0,[[.207,.002],[.191,.046],[.139,.107],[.043,.136],[0,.135]],24,{tint:[.68,.37,.16],lm:.4,flip:true,noCast:true});
    soft(k,"glow",0,.028,0,.088,.106,.088,{tint:[4,2.7,1.3],e:1,lm:.3,rows:6,seg:12,noCast:true});
    k.lathe("brass",0,.173,0,[[.05,0],[.052,.003],[.05,.006]],18,{tint:BRASS,lm:3});
    R.lamp([0,.018,0],15,[1,.9,.76],.11);
  });
}

/** A lobster buoy hanging from a peg, in the colours of its boat. */
export function float(k: Kit, x: number, y: number, band: RGB, base = C.chalk, drop = .42) {
  const z = .138;
  k.tube("steel", [[x,y,0],[x,y,z],[x,y+.042,z+.015]],.012,7,metal);
  rod(k,"weave",[[x-.027,y-drop,z],[x-.048,y-.24,z],[x-.016,y+.016,z-.027],[x+.017,y+.016,z-.027],[x+.049,y-.22,z],[x+.024,y-drop,z]],.011,{tint:line,lm:5,steps:3});
  const b = y-drop-.54;
  k.lathe("oak",x,b-.18,z,[[0,0],[.023,0],[.023,.72],[0,.72]],9,{tint:C.walnut,lm:5});
  k.lathe("oak",x,b,z,[[.023,0],[.103,.008],[.119,.031],[.119,.173]],14,{tint:band,lm:9});
  k.lathe("oak",x,b,z,[[.119,.173],[.119,.318],[.11,.38]],14,{tint:base,lm:9});
  k.lathe("oak",x,b,z,[[.11,.38],[.077,.492],[.059,.536],[.045,.54],[.02,.54]],14,{tint:band,lm:9});
}

/** The line hangs in long loops, with three turns round the neck. */
export function hawser(k: Kit, x: number, y: number, z: number) {
  k.tube("steel",[[x,y,z],[x,y,z+.156],[x,y+.049,z+.177],[x,y+.061,z+.174]],t=>.014*(t===1?0:1),8,metal);
  for (let j=0;j<4;j++) {
    const path: V3[] = Array.from({length:25},(_,i)=>{
      const a=i*P/12;
      return [x+(.133+.011*j)*Math.sin(a)-.014*j*(1-Math.cos(a)),y+.022-(.41+j*.032)*(1-Math.cos(a)),z+.04+.034*j+.01*Math.sin(a*2)];
    });
    k.tube("weave",path,.019,7,{tint:mul(line,1-.085*j),lm:8,rot:true,pc:j===2});
  }
  for(const a of [.137,.17,.203]) k.tube("weave",Array.from({length:25},(_,i):V3=>{
    const angle=i*P/12, flat=(u:number)=>Math.sign(u)*Math.abs(u)**.57;
    return [x-.008+(.132+.19*a)*flat(Math.cos(angle)),y-a,z+.091+.085*flat(Math.sin(angle))];
  }),.017,6,{tint:mul(line,.86),lm:4});
}

/** An old wooden lobster pot. Hoops over a slatted floor and a funnel of twine at each end. */
export function trap(k: Kit, x: number, y: number, z: number, turn: number) {
  k.at(x,y,z,turn,()=>{
    const oak = {tint:hex("#937454"),lm:6};
    for(let i=0;i<7;i++) k.box("oak",0,0,(i-3)*.075,.94,.037,.066,{...oak,off:[i*.61,0]});
    const at = (u:number,a:number,r:number):V3=>[u,.036+r*Math.sin(a),r*Math.cos(a)];
    for(const u of [-.445,0,.445]) board(k,"oak",Array.from({length:17},(_,i)=>at(u,i*P/16,.24)),[1,0,0],.044,.022,oak);
    for(let i=0;i<11;i++){
      const a=(i+.5)*P/11;
      board(k,"oak",[at(-.47,a,.26),at(.47,a,.26)],[0,Math.cos(a),-Math.sin(a)],.051,.019,{...oak,off:[0,i*.7],rot:true});
    }
    for(const s of [-1,1]){
      const ring=(i:number):V3=>[.232*s,.127+.066*Math.sin(i*P/10),.066*Math.cos(i*P/10)];
      const q = {tint:C.fir,lm:3};
      k.tube("weave",Array.from({length:21},(_,i)=>ring(i)),.008,5,q);
      for(let i=0;i<20;i++) {
        const p=at(.446*s,i*P/10,.24);
        p[1]=Math.max(.034,p[1]);
        k.tube("weave",[p,ring(i)],.003,4,q);
      }
    }
  });
}

/** A carved striped bass above the windows. */
export function mountFish(k: Kit, x: number, y: number) {
  k.at(x,y,0,0,()=>{
    k.box("oak",0,-.183,.029,1.62,.366,.058,{tint:C.walnut,lm:12,bevel:.018,skip:"n"});
    const contour = [.018,.091,.13,.153,.158,.147,.122,.082,.041,.048];
    const point = (i:number,a:number):V3=>[.57-.14*i,contour[i]*Math.cos(a)+.012*Math.sin(i*.65),.058+contour[i]*.69*Math.sin(a)];
    const stripe = [0,.38,.635,.675,.858,.899,1.08,1.12,1.292,1.338,1.466,1.505,1.615,1.65,1.872,2.1,2.46,2.82,P];
    for(let j=1;j<stripe.length;j++) {
      const t = j<=2 ? "#354946" : j<14&&j%2 ? "#314045" : j<=9 ? "#879586" : j<=14 ? "#b8bbaa" : "#e4d9c0";
      k.grid("gloss",contour.map((_,i)=>[point(i,stripe[j-1]),point(i,stripe[j])]),{flip:true,tint:hex(t),lm:12});
    }
    for(const shape of [
      [[-.61,.024],[-.881,.173],[-.808,.007],[-.888,-.177],[-.609,-.039]],
      [[-.2,.09],[-.061,.245],[.118,.28],[.239,.118]],
      [[-.45,.05],[-.36,.18],[-.17,.102]],
      [[-.14,-.095],[-.283,-.195],[-.41,-.069]],
    ]) k.poly("oak",[0,0,.065],[1,0,0],[0,1,0],shape as [number,number][],[],{tint:hex("#475357"),lm:10});
    // Cheek, operculum and the dark glass eye.
    soft(k,"gloss",.373,-.083,.112,.278,.169,.069,{tint:hex("#a9ab93"),lm:10,seg:14,rows:8,e:1});
    rod(k,"oak",[[.316,.097,.097],[.263,.043,.15],[.271,-.023,.15],[.315,-.094,.103]],.007,{tint:hex("#4a4b41"),lm:4,steps:4});
    rod(k,"oak",[[.566,-.006,.068],[.49,-.019,.129],[.432,-.024,.144]],.005,{tint:C.iron,lm:3});
    soft(k,"brass",.428,.012,.14,.061,.054,.024,{tint:BRASS,lm:3,seg:12,rows:6,e:.9});
    soft(k,"gloss",.43,.018,.154,.038,.039,.017,{...metal,tint:hex("#111922"),seg:10,rows:6,e:1});
    soft(k,"gloss",.433,.041,.168,.009,.009,.004,{tint:C.chalk,lm:1,seg:6,rows:4,e:1});
    k.poly("oak",[.228,0,.165],[1,0,0],[0,1,0],[[0,-.014],[-.182,-.104],[-.033,-.09]],[],{tint:hex("#606851"),lm:6});
  });
}

/** A glass of white for the guest. The drinks and check lie flat below the sight line. */
// The last bite of haddock. Leave the space by the guest's fingers free.
export function afterDinner(R:RoomSet,plateIndex:number,z:number,turn:number) {
  const k=R.k, plate=k.pieces[plateIndex+1];
  const lemon=R.pic(.065,.033,(g,w,h)=>{
    const rand=rng(5);
    g.fillStyle="#e0a01e";g.fillRect(0,0,w,h);
    g.fillStyle="#fff3ba";g.beginPath();g.arc(w*.5,h,w*.471,0,2*P);g.fill();
    for(let j=0;j<5;j++) {
      const a=P*(1+j/5);
      g.fillStyle=j%2?"#edb827":"#f6ce53";
      g.beginPath();g.moveTo(w*.5,h);g.arc(w*.5,h,w*.426,a+.027,a+P*.19);g.fill();
      for(let i=0;i<36;i++) {
        const t=a+rand()*.57,r=w*(.04+rand()*.35);
        g.fillStyle="rgba(255,251,205,.59)";
        g.fillRect(w*.5+Math.cos(t)*r,h+Math.sin(t)*r,2.4,1.3);
      }
    }
  },2570,"cut-lemon");
  onTop(k,plate,()=>k.at(0,plate.pos[1],z,turn,()=>{
    k.at(-.021,.0003,-.03,z<-3.5?.22:-.62,()=>{
      const edge=Array.from({length:15},(_,i):[number,number]=>[.032*Math.cos(i*P/14),.032*Math.sin(i*P/14)]);
      k.poly("pic",[0,.012,0],[1,0,0],[0,0,-1],edge,[],{pic:lemon});
      k.grid("gloss",[0,.012].map(y=>[...edge,edge[0]].map(([x,t]):V3=>[x,y,-t])),{tint:hex("#db9e22")});
    });
    const random=rng(z<-3.5?54:15);
    for(let n=0;n<21;n++) {
      const x=.073*(random()-.34),v=.067*(random()-.42),r=.001+random()**3*.004;
      const tint=n%4?hex(n%3?"#c68f51":"#f2dcc2"):hex("#5c7133");
      k.grid("gloss",[[[x-r,.0002,v],[x+.4*r,.0002,v+r]],
        [[x-.22*r,r*.59,v-r*.58],[x+.75*r,.0002,v-r*.67]]],{tint,pc:n>9});
    }
  }));
}

export function dateCards(R: RoomSet, y: number) {
  const k = R.k;
  k.at(-.433,y,-3.43,.17,()=>{
    k.box("linen",0,0,0,.202,.007,.277,{tint:C.navy,bevel:.003,lm:8});
    const rows = ["White wine", "Red wine", "Beer", "Cocktail", "Still water", "Sparkling water", "Lemonade", "Iced tea", "Coffee", "Tea"];
    k.rect("pic",[-.095,.0078,.132],[.19,0,0],[0,0,-.264],{pic:R.pic(.19,.264,menu("Drinks", rows, {bg:"#ede3cb",fg:"#192f45",accent:"#7b3423",big:1.55}),1450),lm:10});
  });
  k.at(.46,y,-3.43,-.17,()=>{
    k.box("leather",0,0,0,.138,.011,.217,{tint:C.walnut,lm:6,bevel:.004});
    k.rect("pic",[-.051,.012,.09],[.102,0,0],[0,0,-.18],{lm:8,pic:R.pic(.102,.18,menu("The Pier",["Guest check","Table 2","2 × Haddock|$48","White wine|$9","Total|$57"],{bg:"#f9f4e3",fg:"#283545",accent:"#273a44",big:1.65}),2240)});
  });
}

/** Chowder with bits of potato, clam and bacon, or beet soup with half an egg. */
export function soup(k: Kit, x: number, y: number, z: number, beet = false) {
  const tint = beet ? hex("#e45890") : hex("#fae6bd");
  vessel(k,"gloss",x,y,z,[[.057,0],[.058,.01],[.094,.047],[.112,.082],[.113,.088]],.005,{tint:WHITE,lm:9,seg:22,fill:{at:.073,tint}});
  k.lathe("gloss",x,y,z,[[.11,.077],[.112,.081]],22,{tint:C.navy,lm:6});
  const q = rng(beet?14:7);
  for(let i=0;i<17;i++) {
    const a=i*2.4,r=Math.sqrt(i)*.021,t=beet ? [hex("#9c1846"),hex("#6e7c37")] : [hex("#dab581"),hex("#a74e35"),hex("#f1dc9f")];
    soft(k,"gloss",x+r*Math.cos(a),y+.066,z+r*Math.sin(a),.013+q()*.009,.011+q()*.007,.017,{tint:t[i%t.length],e:.57,seg:6,rows:4,lm:4,pc:i%3===2});
  }
  if(beet){
    soft(k,"gloss",x+.025,y+.067,z+.014,.049,.016,.072,{tint:WHITE,e:.9,seg:16,rows:6,lm:6});
    soft(k,"gloss",x+.025,y+.08,z+.018,.031,.006,.034,{tint:hex("#f2a429"),e:1,seg:12,rows:4,lm:5});
  }
  herbs(k,x-.036,y+.073,z-.013,.038,17,5,hex("#42612a"));
}

function lemon(k: Kit, x: number,y: number,z: number) {
  k.lathe("gloss",x,y,z,[[.009,0],[.023,.008],[.032,.024],[.033,.036],[.03,.037],[0,.037]],16,{tint:hex("#edbb2a"),lm:5});
  for(let i=0;i<9;i++){
    const a=i*P*2/9;
    k.tube("linen",[[x,y+.0374,z],[x+.031*Math.cos(a),y+.0374,z+.031*Math.sin(a)]],.0009,4,{tint:WHITE,lm:1});
  }
}

/** The two cooks' pass. Local x is the distance from the back wall. */
export function prep(R: RoomSet,y:number) {
  const k=R.k;
  k.box("butcherBlock",6.96,y,.57,1.14,.033,.566,{tint:C.pine,lm:14,bevel:.008});
  const h=y+.033;
  soup(k,6.56,h,.692,true);
  lemon(k,6.75,h,.744); lemon(k,6.787,h,.669);
  plate(k,6.879,h,.445,.13,WHITE);
  for(let i=0;i<4;i++) soft(k,"gloss",6.879+.046*(i%2?1:-1),h+.009,.445+(i<2?.04:-.04),.084,.066,.071,{tint:hex("#eaca83"),e:.82,lm:5,rows:5,seg:9});
  herbs(k,6.879,h+.066,.445,.07,10);
  vessel(k,"gloss",6.55,h,.406,[[.056,0],[.08,.056]],.005,{tint:C.navy,lm:6,fill:{at:.04,tint:hex("#b77839")}});
  for(let i=0;i<14;i++) k.at(6.55+Math.sin(2.4*i)*.016*Math.sqrt(i),h+.039,.406+Math.cos(2.4*i)*.016*Math.sqrt(i),i,()=>k.box("oak",0,0,0,.024,.021,.022,{tint:mul(C.pine,1.3-i%4*.12),bevel:.002,lm:3,pc:i%3===2}));
  soup(k,7.179,h,.689);
  stockpot(k,7.737,y,.606,.17,.244,{tint:copper,mat:"brushed",fill:hex("#f0dfc4"),rot:P/2});
  k.tube("oak",[[7.705,y+.185,.56],[7.938,y+.394,.527]],.009,8,{tint:C.pine,lm:4,rot:true});
  for(const [x,z] of [[6.941,.74],[7.377,.729]]) {
    soft(k,"brushed",x,h,z,.039,.012,.057,{tint:WHITE,lm:4,e:1,rows:5,seg:10});
    k.tube("brushed",[[x,h+.007,z],[x,h+.005,z-.098],[x,h+.004,z-.156]],.004,6,{tint:WHITE,lm:3});
  }
  // The ticket rail.
  k.box("steel",7.83,1.51,.236,2.14,.11,.015,{tint:C.iron,lm:5,bevel:.003,skip:"t"});
  for(const [i,t] of ["Beet soup","Hot potatoes","Clam chowder","Grilled cod","Oysters","Haddock"].entries()) {
    const x=6.9+i*.212;
    k.rect("pic",[x,1.387,.245],[.146,0,0],[0,.164,0],{pic:R.pic(.146,.164,menu("No. "+(31+i),[t,i===0?"Extra dill":"Table "+(i+1)],{bg:i===2?"#f8e6ab":"#eee8d7",fg:"#202023",accent:"#86302b",big:1.64}),1080),lm:7});
    k.box("brushed",x+.073,1.54,.25,.034,.032,.011,{tint:WHITE,lm:2,bevel:.003});
  }
}

/** A little rack on the upper kitchen shelf, with the names facing the cook. */
export function spices(R:RoomSet,x:number,y:number) {
  const k=R.k;
  const jars = ["Sea salt","Black pepper","Dill","Thyme","Paprika","Garlic","Parsley","Chives"];
  for (const [i,t] of jars.entries()) {
    const X=x+i*.119,h=.167+(i%3)*.008;
    const tint=hex(["#e9dfcc","#3c3029","#747540","#565332","#a5361b","#d9bf85","#596330","#758349"][i]);
    k.lathe("gloss",X,y,.135,[[.039,0],[.046,.009],[.046,h-.032],[.039,h-.023],[.039,h-.011]],12,{tint,lm:6});
    k.lathe("brushed",X,y+h-.018,.135,[[.044,0],[.045,.019],[.043,.022],[0,.022]],12,{tint:C.iron,lm:4});
    k.grid("pic",[.043,.108].map(v=>Array.from({length:7},(_,i):V3=>{
      const a=(i-3)*.40;
      return [X+.047*Math.sin(a),y+v,.135+.047*Math.cos(a)];
    })),{pic:R.pic(.115,.065,plaque(t,"#e7d8b6","#283c38",{font:SERIF,size:.375}),1160),lm:6});
  }
}

export function barTools(k:Kit,y:number) {
  // Lemon halves behind the towel. A turned pepper mill with a brass nut.
  vessel(k,"pane",1.074,y,3.719,[[.063,0],[.074,.012],[.074,.129]],.004,{lm:.7,noCast:true});
  for(const [x,z] of [[1.053,3.696],[1.095,3.743]]) {
    lemon(k,x,y+.005,z); lemon(k,x,y+.042,z);
  }
  k.lathe("oak",1.665,y,3.718,[[.042,0],[.047,.01],[.046,.02],[.037,.028],[.028,.116],[.033,.15],[.041,.16],[.041,.172],[.033,.181],[.045,.193],[.052,.216],[.045,.244],[.022,.259],[0,.26]],18,{tint:hex("#52341e"),lm:8,rot:true});
  k.lathe("brass",1.665,y+.257,3.718,[[.009,0],[.013,.003],[.012,.013],[0,.014]],12,{tint:BRASS,lm:3});
}
