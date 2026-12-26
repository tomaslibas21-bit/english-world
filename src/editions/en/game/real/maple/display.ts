import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/parts";

const pearl=hex("#f1e6ca"), oak=hex("#936338"), metal=hex("#ae8149");
const inks=["#42556b","#ab5338","#c59646","#486455","#872d35"];

// Keep everything between the muntins and the glass, 7–52 cm into the wall.
function plinth(k:Kit,w:number,y:number) {
  k.box("wood",0,0,0,w-.038,y-.035,.313,{tint:oak,lm:3,skip:"bt"});
  k.box("trim",0,y-.035,0,w,.035,.352,{tint:pearl,lm:3,skip:"b"});
}

function knitwear(k:Kit,i:number) {
  const c=hex(inks[i===6?0:i%inks.length]);
  // A sweater draped over the shoulders of a beech hanger.
  if(i===1||i===4||i===6) {
    k.tube("lampBrass",[[0,2.44,-.194],[0,1.357,-.194],[0,1.331,0]],.008,5,{lm:1,tint:metal});
    k.tube("wood",[[-.21,1.238,0],[0,1.333,0],[.21,1.238,0]],.019,5,{lm:1,tint:oak});
    const row=(y:number,r:number,z:number):V3[]=>[-1,-.77,-.32,.19,.68,1].map((u,j)=>
      [u*r,y+.011*Math.sin(j),z*(.7+.3*Math.cos(j*2.7))]);
    const chest=(y:number)=>row(y,.251-(y-.62)*.089,.061+(y-.62)*.122);
    k.grid("cloth",[row(.53,.239,.028),chest(.62),chest(.89),
      row(1.194,.254,.071),row(1.256,.193,.054),row(1.298,.094,.035)],{tint:c,lm:5});
    for(const s of [-1,1]) {
      k.tube("cloth",[[s*.184,1.185,0],[s*.269,1.14,0],[s*.31,.934,0],[s*.35,.699,.01]],
        t=>.087-.04*t,7,{tint:c,lm:3});
      k.tube("cloth",[[s*.35,.703,.01],[s*.357,.644,.012]],.047,7,{tint:pearl,lm:2});
    }
    k.lathe("cloth",0,1.266,0,[[.104,0],[.088,.057],[.079,.057],[.073,.022]],10,{tint:pearl,lm:2});
    // The folded chest rises up to 5.8 mm across a stripe's straight edges.
    k.at(0,0,.0065,0,()=>{
      for(const y of [.731,.782,.834]) k.grid("cloth",[chest(y),chest(y+.028)],{tint:pearl,lm:2});
    });
  }
  const h=i===3||i===0||i===7?.37:.164;
  plinth(k,.916,h);
  for(const s of [-1,1]) for(let j=0;j<2+(i+s+2)%3;j++){
    const color=(i+j+(s<0?2:0))%inks.length;
    k.at(s*.202,h+j*.083,0,.061*Math.sin(5*i+2*j+s),()=>{
      k.box("cloth",0,0,0,.361,.083,.301,{tint:color===2?pearl:hex(inks[color]),bevel:.018,lm:3,skip:"b"});
      k.box("trim",.08,.017,.151,.064,.043,.004,{tint:pearl,pc:true,lm:1});
    });
  }
}

function hairCare(k:Kit,i:number) {
  const h=i%2?.36:.188;
  plinth(k,1.13,h);
  if(i===1||i===2) {
    const right=i===2;
    k.box("trim",0,h,-.073,.622,.851,.048,{tint:metal,lm:3});
    SIGNS.push({...k.place([0,h+.435,-.044]),w:.555,h:.759,text:right?"Wash|& Style":"Cuts|& Color",
      bg:right?"#244149":"#704137",fg:"#faebc8",edge:"#d7bb89",font:"serif"});
  }
  for(const s of [-1,1]) for(let j=0;j<3;j++) {
    const t=j===1?.343:.217, x=s*(.295+j*.097), z=j===1?-.033:.069;
    k.lathe("gloss",x,h,z,[[.041,0],[.044,.009],[.044,t-.043],[.022,t-.017],[.02,t],[0,t]],8,
      {tint:j===1?hex("#876038"):s>0?hex("#627f81"):pearl,lm:2});
    k.lathe("lampBrass",x,h+t,z,[[.019,0],[.021,.031],[0,.031]],6,{tint:metal,lm:1});
    k.lathe("trim",x,h+.042,z,[[.045,0],[.045,.084]],8,{tint:s>0?pearl:hex("#273e43"),lm:1,fine:true});
  }
  if(i===0||i===3) for(let j=0;j<3;j++)
    k.box("cloth",0,h+j*.115,0,.342,.115,.269,
      {bevel:.034,skip:"b",tint:j===1?hex("#738680"):pearl,lm:2});
}

function bakery(k:Kit,i:number) {
  const coffee=i%3===0, h=i%2?.338:.196;
  plinth(k,.949,h);
  if(coffee) {
    // Glazed cups, with their handles clear of the saucers and the next cup.
    for(const x of [-.298,0,.298]) {
      const glaze=x===0?hex("#9c452f"):pearl;
      k.lathe("gloss",x,h,0,[[.093,0],[.113,.016],[.055,.019],[.054,.031],[.079,.144],[.07,.145],[.051,.045],[0,.044]],10,{tint:glaze,lm:2});
      k.tube("gloss",[[x+.068,h+.123,0],[x+.108,h+.118,0],[x+.109,h+.071,0],[x+.057,h+.054,0]],.009,5,{tint:glaze,lm:1});
    }
    return;
  }
  for(const s of [-1,1]) {
    const x=s*.21,t=h+.181+(s>0?.123:0);
    k.lathe("gloss",x,h,0,[[.09,0],[.09,.018],[.027,.058],[.027,t-h-.039],[.174,t-h-.02],[.181,t-h],[0,t-h]],12,{tint:pearl,lm:2});
    const pie=(i+s)%3!==0;
    k.lathe("wood",x,t,0,pie?[[.123,0],[.157,.068],[.148,.079],[0,.069]]:
      [[.135,0],[.138,.147],[.13,.158],[0,.162]],14,{tint:hex(pie?"#b76d34":"#663422"),lm:3});
    if(pie) {
      for(let j=0;j<2;j++) for(let b=-2;b<=2;b++){
        const l=Math.sqrt(.14**2-(b*.05)**2);
        k.box("cloth",x+(j?0:b*.05),t+.075+j*.007,j?b*.05:0,j?2*l:.018,.008,j?.018:2*l,{tint:hex("#e3ac5e"),lm:1,fine:true,pc:true});
      }
    } else k.lathe("gloss",x,t,0,[[.14,.067],[.14,.081],[.137,.083],[.14,.151],[.131,.17],[0,.17]],14,{tint:pearl,lm:1});
  }
}

// The mortar from the hanging sign, then the same departments as on the shelves inside.
function pharmacy(k:Kit,i:number) {
  const pine=hex("#265445"), blue=hex("#365675"), amber=hex("#a45524");
  const h=[.143,.312,.156,.207,.286,.138,.26,.18][i];
  plinth(k,.918,h);
  if(i===1||i===4) {
    SIGNS.push({...k.place([0,(h-.035)/2,.161]),w:.77,h:.188,text:i===1?"First Aid":"Vitamins",
      bg:"#234439",fg:"#faebc8",edge:"#d7bb89",font:"serif"});
  }
  const bottle=(x:number,t:number,tint:RGB)=>{
    const label=.23*t;
    k.lathe("gloss",x,h,0,[[.076,0],[.083,label]],6,{tint,lm:2});
    k.lathe("trim",x,h,0,[[.083,label],[.083,.61*t]],6,{tint:pearl,lm:2});
    k.lathe("gloss",x,h,0,[[.083,.61*t],[.083,t-.079],[.041,t-.029],[.041,t]],6,{tint,lm:2});
    k.lathe("lampBrass",x,h+t,0,[[.047,0],[.047,.042],[0,.042]],6,{tint:metal,lm:1});
  };
  const carton=(x:number,t:number,tint:RGB)=>{
    k.box("trim",x,h,0,.165,t,.133,{tint:pearl,lm:2});
    k.rect("trim",[x-.0825,h+t-.052,.068],[.165,0,0],[0,.052,0],{tint,lm:1});
    k.rect("trim",[x-.047,h+t*.44-.016,.068],[.094,0,0],[0,.032,0],{tint,lm:1,fine:true});
    for(const s of [-1,1]) k.rect("trim",[x-.016,h+t*.44+s*.016,.068],[.032,0,0],[0,s*.031,0],{flip:s<0,tint,lm:1,fine:true});
  };
  if(i===3) {
    k.lathe("gloss",-.068,h,0,[[.118,0],[.105,.036],[.075,.05],[.144,.156],[.16,.205],
      [.137,.206],[.086,.096],[0,.081]],12,{tint:pearl,lm:3});
    k.tube("wood",[[-.068,h+.087,0],[-.194,h+.336,0],[-.207,h+.367,0],[-.211,h+.376,0]],
      t=>t===1?0:.032+.009*t,8,{tint:oak,lm:2});
    bottle(.246,.293,amber);
  } else if(i===1||i===4||i===7) {
    const s=i===4?-1:1, c=i===1?pine:i===4?amber:blue;
    carton(-s*.234,.268,c);
    carton(0,i===7?.218:.385,c);
    if(i===1) carton(.234,.268,c);
    else bottle(s*.234,.314,i===7?pine:amber);
  } else {
    const s=i<3?-1:1;
    bottle(s*.167,i%2?.285:.378,i===0||i===5?amber:pine);
    if(i===2||i===5) bottle(-s*.124,i===2?.247:.395,i===2?blue:pine);
    else carton(-s*.145,i===6?.322:.222,i===6?blue:pine);
  }
}

/** The first half metre of a window has real depth. The glass behind it draws the room and reflects the street. */
export function display(k: Kit, w: number, bays: number, name: string, right=false) {
  const brass=hex("#bc8b49"), c=hex("#473023"), width=w/bays;
  const diner = name.includes("Lucia"), drugs = name.includes("Pharmacy");
  for (const s of [-1,1]) {
    k.rect("wood",[s*w/2,0,-.52],[0,0,.45],[0,2.44,0],{flip:s<0,tint:c,lm:3});
    k.rect("wood",[-w/2,s>0?2.44:0,-.07],[w,0,0],[0,0,-.45],{flip:s>0,tint:c,lm:3});
  }
  for (let i=0;i<bays;i++) {
    const x=(i+.5)*width-w/2;
    if(i%2===0) {
      k.tube("lampBrass",[[x,1.58,-.32],[x,2.44,-.32]],.009,4,{tint:brass,lm:1});
      k.lathe("lampBrass",x,1.59,-.32,[[.088,0],[.09,.032],[.034,.054],[.023,.1],[0,.1]],8,{tint:brass,lm:1});
      k.lathe("milk",x,1.44,-.32,[[0,0],[.09,.016],[.132,.05],[.144,.103],[.084,.15]],12,{tint:[1.85,1.17,.54],lm:1});
    }
    const index=i+(right?bays:0);
    k.at(x,0,-.291,0,()=>k.with({lift:[1.32,1.26,1.18]},()=>{
      if(drugs) pharmacy(k,index);
      if(name==="Threads") knitwear(k,index);
      if(name==="Snip & Style") hairCare(k,index);
      if(name.includes("Sunny Cup")) bakery(k,index);
    }));
  }
  if (diner) {
    k.tube("lampBrass",[[-w/2,.683,-.201],[w/2,.683,-.201]],.011,6,{tint:brass,lm:1});
    const n=Math.ceil(w*20);
    const hem = (y:number): V3[]=>Array.from({length:n+1},(_,i)=>[-w/2+w*i/n,y-.006*Math.sin(i),-.2+.034*Math.sin(i*1.62)]);
    k.grid("gingham",[hem(.024),hem(.682)],{lm:5});
  }
}
