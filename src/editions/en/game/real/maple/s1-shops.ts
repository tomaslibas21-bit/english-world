import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, door, front, sign, wallLamp, type Opening } from "./house";
import { beds } from "./planting";
import { boxOf } from "./s1-farms";

const pine=hex(P.pine), ink=hex(P.black), white=hex(P.white), brass=hex(P.brass);
const brick={mat:"redbrick" as const,base:.305};

// A painted patch takes the place of the matching bricks in the wall.
function painting(mat:string,x:number,y:number,w:number,h:number):Opening {
  return {x,y,w,h,fit(k){ k.rect(mat,[-w/2,0,0],[w,0,0],[0,h,0],{lm:6}); }};
}

// Use the shop joinery with the same reflective glass as the large lights.
function glazed(x:number,w:number,h:number,paint:string,casing:string):Opening {
  const opening=door(x,w,h,paint,true,0,casing);
  return {...opening,fit(k) {
    const start=k.pieces.length;
    opening.fit!(k);
    for(const p of k.pieces.slice(start)) if(p.mat==="glass") p.o.tint=[.039,.044,.038];
  }};
}

// The dark glass reflects the street. Shelves, bottles and lamps stand in the reveal.
function pane(k:Kit,x:number,y:number,z:number,w:number,h:number,n:number) {
  PANES.push({...k.place([x,y,z]),w,h,mx:n,my:1,top:h,shop:true});
  k.rect("glass",[x-w/2,y,z],[w,0,0],[0,h,0],{tint:[.039,.044,.038],lm:1,noCast:true});
}

function pendant(k:Kit,x:number,y:number,z:number,ceiling:number) {
  k.tube("rubber",[[x,y+.206,z],[x,ceiling,z]],.011,5,{lm:1,tint:ink});
  k.lathe("lampBrass",x,y+.139,z,[[.139,0],[.127,.034],[.053,.072],[.031,.126],[0,.126]],9,{lm:2,tint:brass});
  k.lathe("milk",x,y,z,[[0,0],[.095,.019],[.166,.072],[.159,.117],[.118,.149]],12,{lm:2,tint:[1.65,1.3,.92]});
}

// Tins, paper sacks and bottles on broad wooden shelves.
function shelf(k:Kit,x:number,y:number,z:number,w:number,seed:number,rows:number) {
  const r=rng(seed),oak=hex("#9c7044");
  const foot=rows>3?.527:.753;
  for(const s of [-1,1]) {
    const u=x+s*(w/2-.046),height=y-foot+rows*.357;
    k.box("wood",u,foot,z-.111,.056,height,.071,{tint:oak,lm:3,rot:true,skip:"b"});
  }
  for(let j=0;j<rows;j++) {
    const h=y+j*.357;
    k.box("wood",x,h,z,w,.049,.299,{tint:oak,lm:3,skip:""});
    k.box("lampBrass",x,h+.01,z+.153,w,.011,.009,{tint:brass,lm:2,skip:"n",pc:true,fine:true});
    const groups=Math.round(w/.78);
    for(let i=0;i<groups;i++) {
      const t=x-w/2+(i+.5)*w/groups, n=3+Math.floor(r()*2),b=.148+.117*r(), d=.76*w/groups/n;
      const bottles=(i+seed+j)%3===1;
      const c=hex(["#87552c","#d7b681","#51372a","#a35433","#5b6b46","#97513c"][(i+seed+2*j)%6]);
      for(let m=0;m<n;m++) {
        const u=t+(m-(n-1)/2)*(d+.022), q={lm:1,tint:mul(c,.78+.24*r()),noCast:true,fine:true};
        if(bottles) k.lathe("gloss",u,h+.049,z,[[.059,0],[.059,b*.69],[.026,b*.84],[.026,b],[0,b]],6,q);
        else k.box("trim",u,h+.049,z,d,b,.157,{...q,skip:"nb"});
        k.rect("cloth",[u-d*.38,h+.079,z+(bottles?.059:.08)],[d*.76,0,0],[0,b*.395,0],
          {lm:1,tint:hex(j%2?"#bc9e6d":"#dfd0aa"),fine:true,noCast:true});
      }
    }
  }
}

function shoppingCart(k:Kit,x:number,z:number,turn:number) {
  k.at(x,-.003,z,turn,()=>{
    const silver=hex("#b3b8b6");
    const rail=(path:V3[],r=.009,small=false)=>k.tube("chrome",path,r,small?3:6,{tint:silver,lm:1.3,fine:small,noCast:small});
    for(const s of [-1,1]) {
      const u=.215*s;
      rail([[u,.154,-.373],[u,.154,.323],[u,.196,.358],[u,.527,.323],[u,.953,.454]],.016);
      rail([[u,.183,-.343],[u,.475,.314]],.013);
      rail([[u,.414,-.29],[u,.153,-.302]],.014);
      for(const v of [-.314,.32]) {
        const rim=(r:number,t:number)=>Array.from({length:11},(_,i):V3=>{
          const a=Math.PI*i/5; return [u+t,.063-r*Math.cos(a),v-r*Math.sin(a)];
        });
        k.grid("rubber",[rim(.029,-.021),rim(.063,-.018),rim(.063,.018),rim(.029,.021)],{tint:ink,lm:1});
        k.grid("steel",[rim(0,-.024),rim(.03,-.023),rim(.03,.023),rim(0,.024)],{tint:silver,lm:1});
        rail([[u-.023,.063,v],[u-.023,.13,v+.017],[u,.152,v+.017],[u+.023,.13,v+.017],[u+.023,.063,v]],.01);
      }
    }
    const corner=(s:number,t:number,u:number):V3=>[s*(.22+.043*u),.421+.435*u,t*(.323+.064*u)-.027];
    for(let j=0;j<=6;j++) {
      const a=j/6;
      rail([[1,1],[1,-1],[-1,-1],[-1,1],[1,1]].map(([s,t])=>corner(s,t,a)),j%6?.005:.013,j%6!==0);
    }
    for(const t of [-1,1]) {
      for(let j=-6;j<=6;j++) rail([corner(t,j/6,0),corner(t,j/6,1)],.0045,true);
      for(let j=-3;j<=3;j++) rail([corner(j/4,t,0),corner(j/4,t,1)],.0045,true);
    }
    for(let j=-3;j<=3;j++) rail([corner(j/4,1,0),corner(j/4,-1,0)],.005,true);
    rail([[-.215,.935,.446],[-.215,.978,.477],[.215,.978,.477],[.215,.935,.446]],.017);
    k.tube("rubber",[[-.196,.978,.477],[.196,.978,.477]],.023,8,{tint:pine,lm:2});
  });
}

// Keep all three bays and the cross aisle behind the island counters open.
function marketBay(k:Kit,x:number,w:number,entry:boolean) {
  const d=.45,top=4.07;
  for(const s of [-1,1]) {
    const u=x+s*w/2;
    k.rect("redbrick",[u,0,0],[0,0,-d],[0,top,0],{lm:7,flip:s>0});
    k.box("trim",u-s*.057,0,-.153,.114,top,.185,{tint:pine,rot:true,skip:"bt",lm:5});
  }
  k.rect("wood",[x-w/2,top,0],[w,0,0],[0,0,-d],{flip:true,tint:hex("#7b5a40"),lm:3});
  pane(k,x,3.151,-.183,w-.224,.916,3);
  k.rect("glass",[x+w/2-.112,3.151,-.188],[.224-w,0,0],[0,.916,0],{tint:[.039,.044,.038],lm:1,noCast:true});
  k.box("trim",x,3.073,-.114,w,.105,.21,{tint:pine,skip:"ew",lm:4});
  for(const a of [-1,1]) k.box("trim",x+w*a/6,3.178,-.138,.061,.892,.104,{tint:pine,lm:3,skip:"bt"});
  k.box("hammered",x,top-.008,.052,w+.36,.218,.2,{lm:5,skip:"n"});
  if(entry) return;
  // The outside end of each bay has a tall pane above the fruit boxes.
  const side=x<9?-1:1, u=x+side*(w/2-1.024);
  k.box("redbrick",u,0,-.189,1.837,.505,.294,{lm:4,skip:"bt"});
  k.box("hammered",u,.505,-.165,1.899,.087,.38,{lm:3,skip:"b"});
  for(const s of [-1,1]) pane(k,u+s*.451,.592,-.154,.897,2.482,1);
  k.rect("glass",[u+.901,.592,-.177],[-1.802,0,0],[0,2.482,0],{tint:[.039,.044,.038],lm:1,noCast:true});
  for(const s of [-1,0,1]) k.box("trim",u+s*.893,.592,-.168,s?.081:.059,2.481,.183,{lm:4,tint:pine,rot:true,skip:"bt"});
  k.box("trim",u,.592,-.155,1.84,.086,.206,{lm:4,tint:pine,skip:"b"});
  // This glass ends at the old rear edge of the wooden bin. One can still walk behind it.
  const back=-2.666;
  k.box("trim",x,0,-2.262,3.6,.686,.904,{tint:pine,lm:4});
  k.box("wood",x,.686,-2.262,3.62,.067,.916,{tint:hex("#b58d60"),lm:4,skip:""});
  pane(k,x,.753,back,3.6,3.847,3);
  k.rect("clapboard",[x+1.8,.753,back-.032],[-3.6,0,0],[0,3.847,0],{lm:4,tint:hex("#a9a27b")});
  for(const m of [-1.8,-.6,.6,1.8]) {
    k.box("trim",x+m,.753,back+.023,.064,3.847,.119,{tint:pine,lm:3,rot:true,skip:"bt"});
  }
  for(const y of [.753,2.965,3.689]) k.box("trim",x,y,back+.059,3.6,.08,.134,{tint:pine,lm:4,skip:""});
  for(const a of [-1,1]) k.at(x+a*1.2,0,0,0,()=>shelf(k,0,1.193,-2.423,1.094,Math.floor(x+a*2),3));
  const r=rng(Math.round(x*37));
  for(let i=-2;i<=2;i++) boxOf(k,x+.695*i,.753,-2.105,.67,.493,.16,
    i===0?"pumpkin":i===1?"golden":i===-2?"squash":"apple",r);
}

// Two apple bushels between the front tubs. Keep the fruit inside the top hoop.
function bushel(k:Kit,x:number,z:number,gold:boolean) {
  const r=rng(gold?864:216), staves=hex(gold?"#bb905f":"#b98a53");
  const fruit=gold?["#bf992d","#d8b640","#af942e"]:["#b93422","#8c201e","#c84a22"];
  const hoop=hex(gold?"#493c32":"#6b3225");
  k.at(x,-.003,z,0,()=>{
    k.lathe("wood",0,0,0,[[.168,0],[.218,.33],[.207,.346],[.195,.299],[0,.299]],16,{tint:staves,lm:3,rot:true});
    for(const h of [.027,.189,.313]) {
      const a=.172+h*.15;
      k.lathe("trim",0,0,0,[[a-.007,h],[a,h],[a+.004,h+.024],[a-.006,h+.024]],16,{tint:hoop,lm:2});
    }
    for(const [count,radius] of [[10,.151],[5,.076],[1,0]]) for(let i=0;i<count;i++) {
      const a=i*2*Math.PI/count+.29;
      const u=radius*Math.cos(a),v=radius*Math.sin(a),h=.293+.009*r();
      k.lathe("gloss",u,h,v,[[.021,0],[.042,.029],[.043,.056],[.033,.079],[0,.072]],7,
        {tint:hex(fruit[Math.floor(r()*3)]),lm:1,fine:true});
      k.tube("wood",[[u,h+.071,v],[u+.006,h+.091,v-.007]],.003,4,{tint:hoop,lm:1,fine:true,pc:true});
    }
  });
}

export function harborMarket(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  const bays=[{x:3.4,w:4.4},{x,w:4.6},{x:15.6,w:4.4}];
  front(k,w,h,bays.map(a=>({...a,y:0,h:4.07})),brick);
  for(const a of bays) marketBay(k,a.x,a.w,a.x===x);
  for(const dir of [-1,1]) k.at(dir===1?w:0,0,dir===1?0:-d,dir*Math.PI/2,()=>{
    const art=dir>0?[painting("millPaint",7.1,2.55,6.2,1.575)]:[];
    front(k,d,h,art,{...brick,brackets:false});
    if(dir<0) sign(k,2,1.44,.793,.236,"Deliveries",P.pine,P.cream,.089);
  });
  k.at(w,0,-d,Math.PI,()=>front(k,w,h,[painting("schoonerPaint",15,.9,6,2.85)],{...brick,brackets:false}));
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
  // Pale boarded ceiling and reflected light in the recessed aisle.
  const bounce:V3=[1.78,1.71,1.62];
  k.rect("paving",[.4,-.002,0],[18.2,0,0],[0,0,-5.5],{lm:7,noCast:true,lift:bounce});
  k.rect("clapboard",[.4,4.6,-5.5],[18.2,0,0],[0,0,5.5],{lm:4,tint:hex("#ede1c5"),lift:bounce});
  for(const [a,dir] of [[.4,1],[18.6,-1]]) k.rect("redbrick",[a,0,0],[0,0,-5.5],[0,4.6,0],{lm:5,flip:dir<0,lift:bounce});
  k.at(19,0,-.45,Math.PI,()=>front(k,w,4.6,bays.map(a=>({x:w-a.x,w:a.w,y:0,h:4.07})),{...brick,base:0,eaves:false}));
  for(let j=0;j<13;j++) k.box("wood",.63+j*1.48,4.446,-2.974,.111,.154,5.05,{lm:2,tint:hex("#694b34"),skip:"tns"});
  k.at(.4,0,-5.5,0,()=>k.with({lift:bounce},()=>front(k,18.2,4.6,[glazed(9.1,2.61,3.182,P.pine,P.white)],{paint:"#edddbe",base:.535,eaves:false})));
  for(const a of [3.4,6.45,12.55,15.6]) pendant(k,a,2.68,-1.286,4.6);
  for(const a of [7.6,11.4]) pendant(k,a,2.96,-4.615,4.6);
  for(const a of [3.4,15.6]) {
    k.with({lift:bounce},()=>shelf(k,a,.538,-5.326,4.75,Math.round(a),5));
    k.box("trim",a,0,-5.054,4.83,.527,.892,{tint:pine,lm:4});
    pendant(k,a,2.79,-3.925,4.6);
  }
  k.at(0,0,-5.5,0,()=>sign(k,x,3.467,4.8,.513,"Fresh from the Harbor",P.pine,P.cream,.13));
  // A white bead all round the sign, over the stone headers.
  k.box("trim",x,4.433,.064,7.88,1.19,.128,{lm:5,tint:white,skip:"n"});
  sign(k,x,4.492,7.755,1.069,b.name!,P.pine,"#f2dfb6",.168);

  const r=rng(332);
  for(const a of [2.2,16.8]) {
    boxOf(k,a-.5,-.003,.605,.976,.837,.741,a<9?"apple":"squash",r,"$2 / lb");
    boxOf(k,a+.5,-.003,.605,.976,.837,.741,"pumpkin",r,"$4 each");
    boxOf(k,a-.469,-.003,1.254,.687,.444,.327,"corn",r,"$6 / doz");
  }
  // The paving in front is five millimetres lower than the square. Fit a foot under each tub.
  for(const [x,z,,size] of planters) k.lathe("steel",x,-.003,z,[[.239*size,0],[.239*size,.005]],16,{lm:1,tint:ink});
  bushel(k,6.232,.482,false);
  bushel(k,6.742,.617,true);
  shoppingCart(k,3.528,.422,.026);
  shoppingCart(k,3.586,1.415,-.078);
}
const planters=[
  [5.44,.521,"aster",.99],[7.61,.519,"mum",.96],[11.375,.587,"rust",1.01],[13.623,.536,"hydrangea",1.14],
] as const;
for(const [x,z,c,size] of planters) beds.push([-42.5-x,-45.5-z,c,size,"tub"]);

// A sign painter's thin white strokes on the inside of a single pane.
function etched(k:Kit) {
  const paths:Record<string,string[]> = {
    B:["00 06 36 45 44 33 03","33 42 41 30 00"], I:["10 30","20 26","16 36"],
    L:["06 00 40"], A:["00 26 40","12 32"], R:["00 06 36 45 44 33 03","23 40"],
    D:["00 06 26 45 41 20 00"], S:["45 36 16 05 04 13 33 42 41 30 10 01"]
  };
  const frost=hex("#c7c0af");
  // The letters lie flat against the glass, including at the tight turns of the B.
  const stroke=(path:V3[],width:number)=>{
    const row=(s:number)=>path.map(([x,y,z],i):V3=>{
      const a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],t=s*width/Math.hypot(dx,dy);
      return [x-dy*t,y+dx*t,z];
    });
    k.grid("milk",[row(-1),row(1)],{tint:frost,noCast:true,lm:2});
  };
  [..."BILLIARDS"].forEach((letter,i)=>{
    const x=(i-4)*.213-.07, y=.57+.121*Math.cos((i-4)*.367);
    for(const line of paths[letter]) {
      const points=line.split(" ").map((p):V3=>[x+Number(p[0])*.035,y+Number(p[1])*.043,-.102]);
      stroke(points,.014);
    }
  });
  for(const s of [-1,1]) {
    stroke([[s*.966,.433,-.102],[s*.288,.486,-.102],[s*.193,.464,-.102]],.007);
    stroke([[s*.989,1.036,-.102],[s*.517,1.123,-.102],[0,1.151,-.102]],.005);
  }
  for(const [x,y] of [[-.051,.408],[.051,.408],[0,.49]]) {
    const circle=Array.from({length:12},(_,i):[number,number]=>[Math.cos(i*Math.PI/6)*.044,Math.sin(i*Math.PI/6)*.044]);
    k.poly("milk",[x,y,-.102],[1,0,0],[0,1,0],circle,[],{tint:frost,lm:2,noCast:true});
  }
}

function taproom(x:number,w:number,y:number,h:number,letters=false):Opening {
  return {x,w,y,h,fit(k) {
    pane(k,0,0,-.116,w,h,1);
    for(const s of [-1,1]) k.box("trim",s*w/2,0,-.019,.111,h,.212,{lm:4,tint:pine,rot:true,skip:"nbt"});
    for(const t of [0,h-.313,h-.046]) k.box("trim",0,t,-.03,w+.084,.052,.203,{lm:3,tint:pine,skip:"n"});
    k.box("trim",0,-.047,.048,w+.28,.068,.229,{lm:4,tint:hex("#304737"),skip:"n"});
    if(letters) etched(k);
  }};
}

export function cornerPocket(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  front(k,w,h,[taproom(3,2.2,1,1.5,true),glazed(x,1.6,2.6,P.walnut,P.pine),taproom(9.6,1,1.1,1.3)],
    {...brick,eaves:P.pine});
  for(const dir of [-1,1]) k.at(dir===1?w:0,0,dir===1?0:-d,dir*Math.PI/2,()=>{
    front(k,d,h,dir>0?[]:[taproom(1.38,1.38,1.43,1.22),taproom(9.44,1.21,1.43,1.22)],{...brick,brackets:false,eaves:P.green});
    if(dir>0) {
      sign(k,5.3,1.609,4.05,.867,"BILLIARDS",P.pine,P.gilt,.084);
      wallLamp(k,5.3,2.81);
    }
  });
  k.at(w,0,-d,Math.PI,()=>front(k,w,h,[painting("harborPaint",6.1,2.25,3.8,2.4)],{...brick,eaves:P.green,brackets:false}));
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
  for(const a of [.347,1.626,4.382,5.955,8.048,8.831,10.631]) {
    const width=a===8.831?.444:.231;
    k.box("trim",a,.305,.042,width,2.67,.084,{tint:pine,lm:4,skip:"nbt",rot:true});
    for(const [y,b] of [[.286,.226],[2.807,.067],[2.904,.092]]) k.box("trim",a,y,.066,width+.069,b,.132,{lm:3,tint:pine,skip:"n"});
  }
  for(const [a,w] of [[3,2.518],[9.682,1.265]]) {
    k.box("trim",a,.306,.032,w,.637,.064,{lm:3,tint:pine,skip:"n"});
    k.box("trim",a,2.528,.031,w,.473,.062,{lm:3,tint:pine,skip:"n"});
  }
  k.box("trim",w/2,2.994,.067,w-.28,1.006,.134,{tint:pine,lm:6,skip:"n"});
  for(const y of [2.979,3.966]) k.box("trim",w/2,y,.098,w-.226,.081,.196,{tint:pine,lm:4,skip:"n"});
  sign(k,w/2,3.081,7.521,.846,b.name!,P.pine,P.gilt,.164);
  for(const a of [2.68,8.32]) wallLamp(k,a,4.181);
  wallLamp(k,4.96,2.469,true);
  sign(k,8.831,1.426,.338,.369,"OPEN",P.wine,P.cream,.11);
  k.box("trim",8.831,.849,.092,.331,.424,.016,{tint:ink,lm:3,skip:"n"});
  SIGNS.push({...k.place([8.831,1.061,.103]),w:.296,h:.378,text:"Pool League",sub:"Friday nights",
    bg:"#fbf3df",fg:P.pine,edge:P.cream,font:"serif"});
}
