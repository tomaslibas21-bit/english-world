// The sign was painted on a patch of whitewashed brick. The menu changes with the fish.
import "@/game/real/rooms/food";
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HAND, SCRIPT, SERIF, menu, plaque } from "@/game/real/rooms/letters";
import { framed, glass, plate, BRASS, WHITE } from "@/game/real/rooms/furniture";
import { cutlery, wineglass } from "./r1-table";
import { printFace } from "./r1-surfaces";
import { jug, stack } from "@/game/real/rooms/eat";
import { rod, round, soft, vessel } from "@/game/real/rooms/shapes";
import { HARBOR as C } from "./in-parts";

export const paint: Draw = (g,w,h) => {
  const rand = rng(33);
  g.fillStyle="#c1a17f"; g.fillRect(0,0,w,h);
  for (let j=0;j<20;j++) {
    const start = w*.018*rand(), end = w*(1-.018*rand());
    g.fillStyle = ["#ebd9b8","#ead8b8","#e7d4b3"][j%3];
    g.fillRect(start, h*j/20, end-start, h/20+1);
  }
  g.fillStyle = "#681c11"; g.textAlign="center"; g.textBaseline="middle";
  g.font=h*.532+"px "+SCRIPT;
  // Keep the words left of the pendant in the entrance view. An olive sprig fills the end.
  g.fillText("Lucia’s Trattoria",w*.391,h*.407,w*.721);
  g.fillStyle="#392415"; g.font="italic "+h*.288+"px "+SERIF;
  g.fillText("Buon appetito!",w*.391,h*.778);
  g.save();
  g.translate(w*.79,h*.8);g.scale(h,h);g.rotate(-.8);
  g.strokeStyle="#59442c";g.lineWidth=.016;
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.4,-.08,.82,0);g.stroke();
  for(let i=0;i<6;i++) {
    const s=i%2?1:-1;
    g.fillStyle=i%3?"#44523b":"#647047";g.beginPath();
    g.ellipse(.24+i*.093,s*.106-.034,.174,.039,s*.66,0,Math.PI*2);g.fill();
  }
  g.fillStyle="#493238";
  for(const [x,y] of [[.18,.044],[.27,.079],[.44,-.13]]) {
    g.beginPath();g.ellipse(x,y,.072,.052,.57,0,Math.PI*2);g.fill();
  }
  g.restore();
  for(let i=0;i<w*3;i++) {
    const x=rand()*w,y=rand()*h;
    g.fillStyle=rand()<.42?"rgba(96,41,20,.16)":"rgba(255,244,219,.32)";
    g.fillRect(x,y,rand()*4+1,rand()*2+1);
    if(Math.min(x,y,w-x,h-y)<w*.026*rand()) {
      g.fillStyle="rgba(119,69,38,.22)"; g.fillRect(x,y,rand()*7+1,rand()*4+1);
    }
  }
};

export const slate: Draw = (g,w,h) => {
  const rand=rng(14);
  g.fillStyle="#23262a"; g.fillRect(0,0,w,h);
  for(let i=0;i<320;i++) {
    const x=rand()*w, y=rand()*h;
    g.strokeStyle="rgba(255,253,241,.014)"; g.lineWidth=h*.035;
    g.beginPath(); g.moveTo(x,y); g.lineTo(x+w*.16,y-h*.04); g.stroke();
  }
  g.font="italic "+h*.243+"px "+HAND; g.fillStyle="#ffefd7"; g.textAlign="center"; g.textBaseline="middle";
  ["Pasta","Pizza","Tiramisu"].forEach((word,i)=>{
    g.save(); g.translate(w*[.47,.513,.51][i],h*(.192+i*.28)); g.rotate(-.031+i*.004); g.transform(1,0,-.165,1,0,0);
    g.fillText(word,0,0,w*.795); g.restore();
  });
  g.strokeStyle="#f1d8b6"; g.lineWidth=h*.009; g.beginPath();
  g.moveTo(w*.18,h*.919); g.quadraticCurveTo(w*.37,h*.868,w*.83,h*.917); g.stroke();
  g.fillStyle="rgba(24,22,18,.24)";
  for(let i=0;i<w*3;i++) g.fillRect(w*rand(),h*rand(),2,1.2);
};

const dinner = ["Bruschetta|$9", "Caesar salad|$10", "Minestrone soup|$7", "Garlic bread|$6", "Margherita pizza|$15",
  "Lasagna with salad|$19", "Penne arrabbiata with salad|$17", "Mushroom risotto with salad|$18", "Chicken parmesan with spaghetti|$21",
  "Grilled salmon with a side|$26","Steak with a side|$32","Burger with a side|$16",
  "Fries or roasted potatoes|$5","Green salad or grilled vegetables|$5"];
const sweets = ["Tiramisu or chocolate cake|$9","Cheesecake or panna cotta|$8","Gelato|$7","Coffee, decaf or tea|$3","Espresso|$4","Cappuccino|$5",
  "Red wine|$11","White wine|$10","Beer|$7","Lemonade or iced tea • refills|$4","Cola, diet cola or lemon-lime soda|$3","Still or sparkling water|$4","Tap water|Free"];
export function menus(R:RoomSet) {
  for(const [x,title,list] of [[4.56,"Dinner",dinner],[9.95,"Desserts & drinks",sweets]] as const) {
    const w=2.06, h=1.94;
    framed(R.k,x,2.28,w,h,R.pic(w,h,menu(title,list,{bg:"#202925",accent:"#edcd90"}),440),C.walnut,{f:.05});
  }
}

export function tipScreen(R:RoomSet,x:number,y:number,z:number) {
  R.k.at(x,y,z,-.3,()=>R.k.rect("pic-lit",[-.032,.0497,-.0185],[.064,0,0],[0,.0073,-.042],{
    pic:R.pic(.064,.042,(g,w,h)=>{
      g.fillStyle="#1d3636"; g.fillRect(0,0,w,h);
      g.textBaseline="middle"; g.textAlign="center"; g.fillStyle="#fff6d8";
      g.font="bold "+h*.21+"px sans-serif"; g.fillText("Add a tip?",w/2,h*.2);
      g.font="bold "+h*.19+"px sans-serif"; g.fillText("15%   18%   20%",w/2,h*.53);
      g.fillText("Skip",w/2,h*.84);
    },2900), tint:[.45,.54,.5],lm:.4,noCast:true
  }));
}

// One continuous piece of cloth. Each fold uses the length of cloth in that direction.
function cloth(k:Kit,x:number,y:number,z:number,r:number,seed:number) {
  const n=64,uvs:number[]=[],rows:V3[][]=[];
  for(const f of [-1,-.5,0,.048,.28,.7,1]) {
    const row:V3[]=[];
    for(let i=0;i<=n;i++) {
      const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a), t=a+seed*.14;
      const drop=(r+.187)/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)))-r;
      const fold=Math.sin(16*a+seed+2*Math.cos(4*a))*.026+Math.sin(9*a+seed)*.011;
      const radius=f===-1?0:f<0?r-.021:r+.008+(.037+fold)*Math.pow(f,.68);
      const length=f<=0?radius:r+drop*f;
      row.push([x+c*radius,y-Math.max(f,0)*drop*.88,z+s*radius]);
      uvs.push(Math.cos(t)*length*.914,-Math.sin(t)*length*.914);
    }
    rows.push(row);
  }
  if(seed===0 || seed===3 || seed===6) {
    k.grid("linen",rows,{uvs:uvs.map(t=>t*3),lm:19,tint:hex("#d9cdb7")});
  } else k.grid("gingham",rows,{uvs,lm:19,tint:[.91,.86,.78]});
}

// The cloth hangs further at the four corners. Let each side share the same corner seam.
function familyCloth(k:Kit,x:number,y:number,z:number) {
  const w=1.255,d=.465,q=.914;
  k.rect("gingham",[x-w,y,z+d],[2*w,0,0],[0,0,-2*d],{uvs:[-q*w,-q*d,q*w,-q*d,-q*w,q*d,q*w,q*d],lm:19,tint:[.84,.81,.74]});
  for(let i=0;i<4;i++) {
    const a=i*Math.PI*.5,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a)),half=i%2?d:w,out=i%2?w:d;
    const uvs:number[]=[],n=i%2?18:48;
    const rows=[1,.56,.11,0].map(f=>Array.from({length:n+1},(_,j):V3=>{
      const t=half*(2*j/n-1),corner=Math.exp(-Math.abs(half-Math.abs(t))*14);
      const pleat=Math.sin(38*t+i*1.72)+Math.sin(17*t+i*.32)*.6;
      const drape=.18+corner*.09+.013*pleat*(1-corner);
      const flare=.015+.03*corner+.009*pleat*(1-corner);
      const u=t+Math.sign(t)*corner*f*.045,v=out+flare*f;
      uvs.push(q*(c*u+s*(out+drape*f)),-q*(c*(out+drape*f)-s*u));
      return [x+c*u+s*v,y-drape*f,z+c*v-s*u];
    }));
    k.grid("gingham",rows,{uvs,tint:[.84,.81,.74],lm:12});
  }
}

const RED=hex("#66172b"), WHITE_WINE=hex("#ddbe79"), OLIVE=hex("#354324"), HONEY=hex("#cd8d41");
export function bottle(k:Kit,x:number,y:number,z:number,i:number,label=true) {
  const tint=[OLIVE,hex("#322620"),hex("#253b2d")][i%3];
  k.lathe("gloss",x,y,z,[[.032,0],[.038,.006],[.038,.167],[.034,.19],[.014,.21],[.013,.279],[.016,.28],[.016,.292],[0,.292]],12,{tint,lm:6});
  if(label) {
    k.lathe("linen",x,y,z,[[.0387,.038],[.0387,.132]],12,{tint:i%2?C.cream:C.madder,lm:4});
    k.lathe("brass",x,y,z,[[.014,.247],[.014,.278],[.017,.28],[.017,.295],[0,.295]],12,{tint:i%2?C.madder:C.brass,lm:3});
    k.with({pc:true},()=>k.lathe("linen",x,y,z,[[.039,.044],[.039,.049]],12,{tint:i%2?C.madder:C.cream,lm:2}));
  }
}
// A stamped fishing boat on the house wine. The labels follow the glass.
export function houseWine(R:RoomSet,x:number,y:number,z:number,i:number){
  const k=R.k,red=i%2===0;
  bottle(k,x,y,z,i);
  const label=R.pic(.072,.08,(g,w,h)=>{
    g.fillStyle=red?"#822e26":"#f2dfb6";g.fillRect(0,0,w,h);
    g.strokeStyle=g.fillStyle=red?"#edd099":"#71322a";g.lineWidth=.024*w;
    g.strokeRect(w*.05,h*.04,.9*w,.92*h);
    g.beginPath(); g.moveTo(w*.24,h*.51);g.lineTo(w*.77,h*.51);g.lineTo(w*.62,h*.61);g.lineTo(w*.35,h*.61);g.closePath();g.fill();
    g.beginPath(); g.moveTo(w*.24,h*.47);g.lineTo(w*.48,h*.12);g.lineTo(w*.48,h*.47);g.closePath();g.fill();
    g.beginPath(); g.moveTo(w*.76,h*.47);g.lineTo(w*.53,h*.24);g.lineTo(w*.53,h*.47);g.closePath();g.fill();
    g.textAlign="center";g.font="bold "+h*.184+"px "+SERIF;
    g.fillText(red?"RED":"WHITE",w/2,h*.85,w*.78);
  },1400,red?"house-red":"house-white");
  k.at(x,y,z,.27*Math.sin(x*5+y*3),()=>{
    k.grid("pic",[.05,.13].map(h=>[-1,-.5,0,.5,1].map((a):V3=>[.03975*Math.sin(a),h,.03975*Math.cos(a)])),{pic:label,lm:3,noCast:true});
  });
}

function taper(R:RoomSet,x:number,y:number,z:number,i:number) {
  const k=R.k,first=k.pieces.length;
  const h=.165+.018*(i%4);
  bottle(k,x,y,z,i*3,false);
  // Paint a house label around the old wine bottle that holds the taper.
  const label=R.pic(.24,.292,(g,w,h)=>{
    g.fillStyle=i%2?"#343821":"#282f21";g.fillRect(0,0,w,h);
    g.save();g.translate(w*(i%2?.715:.67),h*.7);g.rotate(i%2?.034:-.049);
    g.fillStyle=i%2?"#e8d2a6":"#912d29";g.fillRect(-w*.167,-h*.15,w*.334,h*.3);
    g.strokeStyle=g.fillStyle=i%2?"#762e27":"#ffe6b7";
    g.lineWidth=w*.004;g.strokeRect(-w*.151,-h*.137,w*.302,h*.272);
    g.textAlign="center";g.font="italic bold "+h*.066+"px "+SERIF;
    g.fillText("Lucia’s",0,h*.01,w*.283);
    g.font="bold "+h*.035+"px "+SERIF;g.fillText(i%2?"BIANCO":"ROSSO",0,h*.077,w*.25);
    for(let n=0;n<3;n++) { g.beginPath();g.arc(w*.026*(n-1),h*(-.07+.024*(n%2)),w*.014,0,Math.PI*2);g.fill(); }
    g.restore();
  },1420,"taper-"+i%2);
  const glass=k.pieces[first];
  printFace(glass,label,"pic-gloss",glass.st.map((v,j)=>j%2?(glass.pos[(j>>1)*3+1]-y)/.292:v));
  y+=.292;
  k.lathe("linen",x,y,z,[[.013,0],[.016,.006],[.012,.013],[.011,h-.007],[.008,h],[0,h-.001]],10,{tint:hex("#fff0cc"),lm:5});
  for(let j=0;j<3;j++){
    const a=2.1*j+i,c=Math.cos(a),s=Math.sin(a),d=.021+j*.023;
    rod(k,"gloss",[[x+.014*c,y+.006,z+.014*s],[x+.014*c,y-.02,z+.014*s],[x+.013*c,y-d,z+.013*s]],.0033,{seg:5,steps:1,tint:C.cream,lm:2});
  }
  round(k,"rubber",x,y+h-.002,z,.0014,.01,{tint:C.iron,lm:.7,seg:5});
  k.lathe("glow",x,y+h+.004,z,[[0,0],[.006,.003],[.006,.013],[.001,.031],[0,.032]],7,{tint:[9,4.4,1.1],lm:.2,noCast:true});
}

function cruet(R:RoomSet,x:number,y:number,z:number,oil:boolean) {
  const k=R.k, h=oil?.108:.064;
  k.lathe("gloss",x,y,z,[[.024,0],[.029,.005],[.029,h],[.019,h+.011],[.013,h+(oil?.041:.013)],[0,h+(oil?.041:.013)]],14,{tint:oil?hex("#70701f"):hex("#eadaae"),lm:6});
  if(oil) k.lathe("brushed",x,y+h+.04,z,[[.016,0],[.016,.012],[.004,.016],[.003,.045],[0,.045]],10,{tint:BRASS,lm:3});
  else {
    k.lathe("brushed",x,y+h,z,[[.031,0],[.031,.016],[.022,.025],[0,.025]],14,{tint:C.chalk,lm:4});
    for(let i=0;i<7;i++) round(k,"rubber",x+.014*Math.cos(i*.9),y+h+.0245,z+.014*Math.sin(i*.9),.0014,.001,{seg:5,lm:.4,tint:C.iron});
  }
  const name=oil?"Olive oil":"Parmesan";
  const pic=R.pic(.056,.035,plaque(name,"#f5e6bf","#542511",{font:SERIF,border:null,worn:0,size:.36}),1500,name);
  k.grid("pic",[.016,.051].map(t=>[-1,-.5,0,.5,1].map((a):V3=>[x+.0297*Math.sin(a),y+t,z+.0297*Math.cos(a)])),{pic,lm:4,noCast:true});
}

function carafe(k:Kit,x:number,y:number,z:number){
  k.lathe("pane",x,y,z,[[0,0],[.052,0],[.061,.009],[.065,.044],[.061,.088],[.036,.138],[.029,.174],[.03,.202],[.043,.224],[.043,.228],[.04,.228]],20,{noCast:true,lm:.4});
  k.lathe("gloss",x,y,z,[[.048,.006],[.057,.011],[.061,.044],[.057,.088],[.043,.116],[0,.116]],20,{tint:RED,lm:6});
  k.lathe("gloss",x,y,z,[[.0433,.224],[.0435,.228],[.0398,.228]],20,{tint:hex("#bbcfcb"),lm:2});
}

function bread(k:Kit,x:number,y:number,z:number) {
  glass(k,x,y,z,.04,.119);
  for(let i=0;i<7;i++){
    const c=Math.cos(i*2.39),s=Math.sin(i*2.39), d=.025+(i%3)*.014;
    const a:V3=[x+.011*c,y+.003,z+.011*s],b:V3=[x+d*c,y+.2+(i%3)*.021,z+d*s];
    rod(k,"pan",[a,b],.0068,{seg:6,steps:1,tint:mul(HONEY,.8+i*.067),lm:3});
    soft(k,"pan",b[0],b[1]-.005,b[2],.013,.011,.013,{seg:6,rows:3,e:1,tint:HONEY,lm:2});
  }
}

type Dish="pizza"|"penne"|"salmon"|"soup"|"risotto"|"cake"|"empty";
function basil(k:Kit,x:number,y:number,z:number){
  const rand=rng(208);
  vessel(k,"gloss",x,y,z,[[.07,0],[.091,.122],[.097,.125],[.097,.139]],.008,{lm:8,seg:18,tint:C.fir,fill:{mat:"soil",at:.117,tint:hex("#8c684e")}});
  for(let i=0;i<13;i++){
    const a=2.4*i,r=Math.sqrt(i)*.039,c=Math.cos(a),s=Math.sin(a),h=.296+.122*rand()-.25*r;
    const A:V3=[x+.2*r*c,y+.115,z+.2*r*s],B:V3=[x+r*c,y+h,z+r*s];
    rod(k,"linen",[A,B],.0028,{tint:C.sage,seg:5,steps:1,lm:2});
    for(let j=0;j<4;j++) {
      const t=1-j*.16;
      k.at(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t,a+j*2.7,()=>{
        const rows:V3[][]=[0,.41,.69,1].map(f=>[-1,0,1].map((d):V3=>[d*.033*Math.sin(f*Math.PI),.031*Math.sin(f*3.1)+f*.013-.009*Math.abs(d),-.096*f]));
        k.grid("linen",rows,{lm:3,tint:mul(hex("#4f8231"),.66+.48*rand())});
      });
    }
  }
}

function tiramisu(R:RoomSet,plateIndex:number,x:number,y:number,z:number,side:number) {
  const k=R.k;
  // A brush of chocolate on the plate and a sift of cocoa by the cut edges.
  const sauce=R.pic(.18,.18,(g,w,h)=>{
    const rand=rng(723+side);
    g.fillStyle="#ece7da";g.fillRect(0,0,w,h);
    g.save();g.scale(w/200,h/200);g.translate(100,100);
    g.rotate(side*.42);
    for(let i=0;i<36;i++) {
      const r=65+12*rand();
      g.strokeStyle=i%4?"#572b16":"#6e391c";g.lineWidth=.2+rand()*1.8;
      g.beginPath();g.arc(-2,3,r,.37+rand()*.13,2.4+rand()*.7);g.stroke();
    }
    for(let i=0;i<670;i++) {
      const x=(rand()-.5)*162,y=(rand()-.5)*146;
      g.fillStyle=i%3?"#6a3017":"#a16242";
      g.beginPath();g.arc(x,y,.23+1.65*rand()**5,0,Math.PI*2);g.fill();
    }
    g.restore();
  },1600,"cocoa-plate-"+side);
  printFace(k.pieces[plateIndex+1],sauce,"pic-gloss");
  for(let i=0;i<5;i++){
    const first=k.pieces.length, cream=i%2;
    k.box(cream?"gloss":"pan",x,y+.016*i,z,.095,.016,.079,{tint:cream?hex("#f1dcae"):hex(i===4?"#774123":"#94552c"),lm:4,bevel:.002,skip:"b"});
    const cut=R.pic(.097,.017,(g,w,h)=>{
      const rand=rng(73*i+3);
      g.fillStyle=cream?"#f3dbac":"#985531";g.fillRect(0,0,w,h);
      for(let j=0;j<w;j++) {
        const seam=.08+.039*Math.cos(j*.17)+.046*rand();
        g.fillStyle=cream?"#be8252":"#642b18";
        g.fillRect(j,0,1,h*seam);
        g.fillRect(j,h*(.76+seam),1,h*.26);
      }
      for(let j=0;j<(cream?190:1650);j++){
        g.fillStyle=j%2?"rgba(255,215,146,.49)":"rgba(61,23,9,.43)";
        g.beginPath();g.arc(rand()*w,rand()*h,.25+rand()**3*2.7,0,Math.PI*2);g.fill();
      }
    },2300,"ladyfinger-"+i);
    for(const p of k.pieces.slice(first)) if(p.w>.05 && Math.abs(p.nor[1])<.01) printFace(p,cut);
  }
  const cap=k.pieces.length;
  k.box("pan",x,y+.08,z,.095,.003,.078,{tint:hex("#5e301f"),lm:4});
  const dust=R.pic(.095,.078,(g,w,h)=>{
    const rand=rng(51+side);
    g.fillStyle="#572a18";g.fillRect(0,0,w,h);
    for(let i=0;i<6000;i++){
      g.fillStyle=i%3?"#834322":"#36180e";
      g.fillRect(w*rand(),h*rand(),1+rand()*2,1.3);
    }
  },2170,"cocoa-"+side);
  for(const p of k.pieces.slice(cap)) if(p.nor[1]>.99) printFace(p,dust);
}

function meal(R:RoomSet,x:number,y:number,z:number,kind:Dish) {
  const k=R.k;
  const rand=rng(Math.abs(x*711+z*109)+30);
  const tomato=hex("#bc381c"),green=hex("#548340"),cheese=hex("#ffebba");
  if(kind==="soup"){
    vessel(k,"gloss",x,y,z,[[.048,0],[.072,.022],[.093,.078],[.096,.082]],.005,{seg:18,lm:8,tint:WHITE,fill:{at:.065,tint:hex("#a04322")}});
    for(let i=0;i<14;i++) k.box("pan",x+(rand()-.5)*.084,y+.063,z+(rand()-.5)*.084,.011,.006,.009,{tint:[green,cheese,tomato][i%3],lm:1});
    return;
  }
  const plateIndex=k.pieces.length;
  plate(k,x,y,z,kind==="pizza"?.168:.134,WHITE,{rim:hex("#b4b79b")});
  y+=.008;
  if(kind==="empty") return;
  if(kind==="cake") {
    tiramisu(R,plateIndex,x,y,z,z>1?1:-1);
    for(let j=0;j<4;j++) soft(k,"gloss",x-.034+j*.022,y+.082,z-.025,.017,.013,.017,{seg:7,rows:4,e:1,tint:cheese,lm:2});
    for(let j=0;j<9;j++) round(k,"pan",x+(rand()-.5)*.084,y+.083,z+rand()*.04-.007,.003+rand()*.003,.001,{seg:6,lm:.6,tint:hex("#361e14")});
    return;
  }
  if(kind==="pizza") {
    k.lathe("pan",x,y,z,[[.103,0],[.136,.008],[.14,.017],[.133,.029],[.121,.031],[.112,.018],[0,.018]],26,{tint:HONEY,lm:6});
    round(k,"gloss",x,y+.018,z,.114,.002,{seg:24,lm:6,tint:tomato});
    for(let i=0;i<9;i++){
      const a=i*2.39, r=.031*Math.sqrt(i);
      soft(k,"gloss",x+r*Math.cos(a),y+.019,z+r*Math.sin(a),.04+rand()*.015,.008,.038,{e:1,seg:8,rows:4,lm:3,tint:cheese});
    }
    // Blackened bubbles where the crust caught the flame.
    k.with({pc:true},()=>{
      for(let j=0;j<21;j++) {
        const a=rand()*Math.PI*2;
        soft(k,"pan",x+.127*Math.cos(a),y+.028,z+.127*Math.sin(a),.007+rand()*.008,.004,.008,{e:.9,tint:hex("#92451e"),seg:6,rows:3,lm:1});
      }
    });
    y+=.0195;
  }
  if(kind==="salmon"){
    soft(k,"pan",x-.025,y,z,.082,.038,.15,{tint:hex("#e18958"),e:.51,ev:.46,lm:7,seg:12,rows:5});
    for(let i=0;i<6;i++) k.box("pan",x-.024,y+.037,z-.048+i*.018,.047,.0016,.003,{tint:hex("#854827"),lm:1});
    for(let i=0;i<4;i++) soft(k,"pan",x+.038+.011*(i%2),y+.005,z-.048+i*.033,.045,.03,.032,{tint:HONEY,lm:3,seg:7,rows:4,e:.72});
    return;
  }
  if(kind==="penne"||kind==="risotto"){
    const pasta=kind==="penne";
    k.lathe("gloss",x,y,z,[[.083,0],[.093,.009],[.074,.027],[.038,.036],[0,.036]],16,{tint:pasta?tomato:hex("#d1b480"),lm:5});
    for(let i=0;i<26;i++){
      const a=2.4*i,r=Math.sqrt(i)*.014,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,Y=y+.036-Math.max(0,r-.035)*.31;
      if(pasta) k.tube("pan",[[X-.014*Math.sin(a),Y,Z+.014*Math.cos(a)],[X+.014*Math.sin(a),Y+.005,Z-.014*Math.cos(a)]],.006,6,{lm:1,tint:mul(HONEY,.76+rand()*.44)});
      else soft(k,"pan",X,Y-.004,Z,.017,.011,.012,{tint:i%3===0?hex("#795034"):cheese,e:.76,seg:6,rows:3,lm:1});
    }
    y+=.036;
  }
  for(let i=0;i<5;i++) {
    const a=2.4*i,r=kind==="pizza"?.074:.036;
    k.at(x+Math.cos(a)*r,y,z+Math.sin(a)*r,a,()=>{
      soft(k,"gloss",0,0,0,.014,.006,.026,{tint:green,e:.95,seg:6,rows:4,lm:2});
    });
  }
}

export function laid(R:RoomSet,Y:number) {
  const k=R.k,y=Y+.003;
  const courses: [Dish,Dish][]=[["salmon","penne"],["risotto","empty"],["empty","empty"],["empty","empty"],["cake","cake"],["empty","empty"],["empty","empty"],["penne","soup"],["empty","empty"]];
  for(const [i,[x,z]] of [[-4,-3],[0,-3],[4,-3],[-4,1],[4,1],[0,1.5],[6.5,-.8],[-2,-1],[2,-1]].entries()){
    const small=i>=7, r=small?.42:.55;
    cloth(k,x,y,z,r,i);
    taper(R,x,y,z,i);
    for(const [j,s] of [1,-1].entries()){
      const Z=z+s*(small?.245:.335);
      meal(R,x,y,Z,courses[i][j]);
      cutlery(R,x-.192*s,y,Z,s===1?0:Math.PI,C.cream);
      if(!small&&(i===0||i===4||i===1)) wineglass(k,x+s*.246,y,Z-.165*s,i===0?WHITE_WINE:i===4&&s>0?undefined:RED);
    }
    if(i===3||i===5||i===0) {
      cruet(R,x-.225,y,z+.008,true); cruet(R,x-.146,y,z+.015,false);
      bread(k,x+.179,y,z-.015);
    }
    if(i===4) check(R,x-.282,y,z+.053);
    if(i===2||i===6) dinnerFolder(R,x-.283,y,z+.012,i===2?.073:-.15);
    if(i===0) carafe(k,x+.32,y,z+.01);
  }
  for(const [i,[x,z]] of [[-7.72,-.35],[-7.72,-2.4],[-7.72,-4.45],[7.72,2.2],[7.72,3.95]].entries()){
    cloth(k,x,y,z,.41,10+i);
    taper(R,x,y,z-.125,i);
    for(const s of [-1,1]) {
      meal(R,x+s*.231,y,z,i===4&&s>0?"risotto":i===2&&s<0?"cake":"empty");
      cutlery(R,x+s*.207,y,z+s*.195,s*Math.PI/2,C.cream);
    }
  }

  // The family shares a pizza. Leave space in front of each seat for the diner's hands.
  familyCloth(k,4.1,y,5);
  for(const [x,z,d] of [[3.28,4.75,"salmon"],[4.1,4.75,"penne"],[3.42,5.25,"empty"],[4.72,5.25,"risotto"],[5.13,5.02,"empty"],[3.78,5,"pizza"]] as [number,number,Dish][]) meal(R,x,y,z,d);
  for(const [x,z,r] of [[3.09,4.75,Math.PI],[3.91,4.73,Math.PI],[3.22,5.25,0],[4.52,5.25,0],[5.13,5.23,Math.PI/2]]) cutlery(R,x,y,z,r,C.cream);
  for(const x of [3.18,4.47]) taper(R,x,y,5,3);
  for(const x of [3.53,4.32,4.94]) glass(k,x,y,4.78,.036,.13,x<4?WHITE_WINE:RED);
  carafe(k,4.18,y,5.16); bread(k,3.46,y,5); cruet(R,4.78,y,5,true); cruet(R,4.87,y,5,false);
}

export function service(R:RoomSet,PX:number,y:number) {
  const k=R.k;
  stack(k,PX+.23,y,-.1,.12,10,WHITE);
  stack(k,PX+6.78,y,-.1,.114,8,WHITE);
  for(const [i,kind] of (["pizza","penne","salmon","soup","risotto","cake"] as Dish[]).entries()) {
    meal(R,PX+[.94,1.85,3.12,3.57,4.83,6.1][i],y,[.02,.224,-.05,-.08,.04,.214][i],kind);
  }
  for(const x of [PX+.48,PX+2.56,PX+5.52]) {
    cruet(R,x,y,.04,true); cruet(R,x+.09,y,.04,false);
  }
  basil(k,PX+2.25,y,-.112);
  for(const X of [PX+.48,PX+2.56,PX+5.52]) pepper(k,X-.036,y,-.075);
  bread(k,PX+4.3,y,-.05); bread(k,PX+4.46,y,-.04);
  const Y=2.581;
  k.box("brushed",PX+1.6,Y,.183,2.04,.061,.022,{lm:6,tint:BRASS});
  for(const [i,t] of ["1  Salad","4  Steak","3  Soup","8  Penne","5  Pizza","7  Risotto","2  Cake"].entries()) {
    const x=PX+.72+i*.29,h=.158+(i%3)*.033;
    k.rect("pic",[x-.059,Y-h,.191],[.118,0,0],[0,h,0],{pic:R.pic(.118,h,ticket("Table "+t[0], [t.slice(3),"1   Water"]),980),lm:4});
  }
}

export function drinks(R:RoomSet,x:number,y:number,z:number) {
  const k=R.k;
  for(let i=0;i<10;i++) wineglass(k,x-1.26+(i%5)*.11,y,z+.085-.13*Math.floor(i/5));
  for(let i=0;i<5;i++) houseWine(R,x-.58+i*.128,y,z-.128,i);
  carafe(k,x+.37,y,z-.04);
  jug(k,x+.68,y,z-.06,hex("#dfc77b"),.18,1.19);
  for(let i=0;i<4;i++) glass(k,x+.14+i*.135,y,z+.183,.037,.14,i<2?RED:hex("#dfc77b"));
  // Paper boxes at the pickup end of the bar.
  for(let i=0;i<3;i++) {
    const X=x+1.115,Y=y+.099*i;
    k.box("linen",X,Y,z,.32,.075,.29,{tint:hex("#d6b890"),lm:6,bevel:.007});
    k.box("linen",X,Y+.075,z,.327,.024,.297,{tint:hex("#eedcc0"),lm:5,bevel:.004});
    k.rect("pic",[X-.09,Y+.013,z+.146],[.18,0,0],[0,.054,0],{pic:R.pic(.18,.054,plaque("Lucia’s • To go","#f4e3ba","#622b19",{font:SERIF,size:.54,worn:0}),680,"pickup"),lm:4});
  }
}

function ticket(title:string,rows:string[]):Draw {
  return (g,w,h)=>{
    g.fillStyle="#fff6e2"; g.fillRect(0,0,w,h);
    g.textBaseline="middle"; g.textAlign="center"; g.fillStyle="#873323";
    g.font="bold "+w*.166+"px "+SERIF; g.fillText(title,w/2,h*.14,w*.84);
    g.fillRect(w*.08,h*.235,w*.84,h*.009);
    g.fillStyle="#282421"; g.font="bold "+w*.094+"px monospace"; g.textAlign="left";
    rows.forEach((s,i)=>g.fillText(s,w*.06,h*(.341+i*.112),w*.88));
  };
}
function check(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  k.at(x,y,z,-.19,()=>{
    k.box("leather",0,0,0,.137,.011,.217,{tint:C.fir,lm:6,bevel:.003});
    k.rect("pic",[-.052,.0116,.093],[.104,0,0],[0,0,-.186],{pic:R.pic(.104,.186,
      ticket("Lucia’s",["2 Tiramisu $18","1 Red wine $11","1 Tap water $0","Total      $29","Tip   ________","Thank you!"]),1640),lm:8,noCast:true});
  });
}

// The board folds up when the restaurant closes. The dinner menu stays on the wall.
export function specials(R:RoomSet) {
  const k=R.k,wood={tint:C.walnut,lm:5,bevel:.004};
  k.at(-2.75,0,4.05,.32,()=>{
    const toe=.202,z=(h:number)=>toe-h*.18;
    const sign=R.pic(.6,.862,(g,w,h)=>{
      g.fillStyle="#252a25";g.fillRect(0,0,w,h);
      g.textBaseline="middle";g.textAlign="center";
      g.fillStyle="#f1ca83";g.font="italic bold "+w*.16+"px "+SERIF;g.fillText("Tonight",w/2,h*.13);
      g.fillRect(w*.14,h*.219,w*.72,h*.005);
      g.font=w*.135+"px "+HAND;
      ["Grilled salmon","$26","Mushroom risotto","$18"].forEach((t,i)=>{
        g.fillStyle=i%2?"#efc994":"#fff7e3";g.fillText(t,w*.5,h*(.348+i*.165),w*.915);
      });
    },700);
    for(const s of [-1,1]) {
      for(const d of [-1,1]) k.tube("oak",[[s*.32,.005,d*toe],[s*.32,1.14,0]],.023,8,wood);
      k.box("brass",s*.32,1.116,0,.041,.045,.055,{tint:BRASS,lm:3,bevel:.004});
      for(const h of [.265,1.119]) k.box("oak",0,h-.021,s*z(h),.604,.042,.032,wood);
      k.rect("pic",[-s*.301,.284,s*z(.284)],[s*.602,0,0],[0,.816,-s*.816*.18],{pic:sign,lm:14,noCast:true});
      k.rect("oak",[s*.301,.284,s*(z(.284)-.009)],[-s*.602,0,0],[0,.816,-s*.816*.18],{tint:C.walnut,lm:8});
      k.tube("brass",[[s*.32,.36,-z(.36)],[s*.32,.36,z(.36)]],.006,6,{lm:2,tint:BRASS});
    }
  });
}

function dinnerFolder(R:RoomSet,x:number,y:number,z:number,turn:number) {
  const k=R.k;
  k.at(x,y,z,turn,()=>{
    k.box("leather",0,0,0,.29,.008,.221,{tint:C.madder,lm:6,bevel:.002});
    const card:Draw=(g,w,h)=>{
      g.fillStyle="#f5ecd4"; g.fillRect(0,0,w,h);
      g.textBaseline="middle"; g.textAlign="center"; g.fillStyle="#76281d";
      g.font="italic bold "+w*.157+"px "+SERIF; g.fillText("Lucia’s",w*.5,h*.1);
      const notes=["Gluten-free pasta available","Mushroom risotto is gluten-free","Chocolate cake contains hazelnuts","Tell us about any food allergies","","Steak cooked to order","Rare • Medium-rare • Medium","Medium-well • Well-done","","Separate checks available","Tip not included"];
      notes.forEach((s,i)=>{
        g.fillStyle=i===3||i===5||i===10?"#8b2f22":"#2d2720";
        g.font="bold "+w*.058+"px "+SERIF; g.fillText(s,w*.5,h*(.229+i*.064),w*.9);
      });
    };
    k.rect("pic",[-.139,.0087,.105],[.133,0,0],[0,0,-.21],{pic:R.pic(.133,.21,menu("Dinner",dinner,{bg:"#f5ecd4",fg:"#312620",accent:"#72271e"}),2010,"dinner"),lm:9,noCast:true});
    k.rect("pic",[.006,.0087,.105],[.133,0,0],[0,0,-.21],{pic:R.pic(.133,.21,card,2010,"allergies"),lm:9,noCast:true});
  });
}

// The canisters live by the stove, with a wooden pepper mill on the pass.
export function pantry(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  for(const [i,t] of ["Flour","Sugar","Coffee","Penne"].entries()) {
    const X=x+i*.237, h=[.245,.205,.168,.267][i];
    k.lathe("gloss",X,y,z,[[.079,0],[.09,.009],[.09,h-.024],[.072,h-.005],[.072,h],[0,h]],18,{lm:6,tint:i===2?C.fir:C.cream});
    k.lathe("oak",X,y+h,z,[[.075,0],[.075,.012],[.064,.018],[.014,.018],[.012,.03],[.022,.037],[.022,.046],[0,.048]],14,{lm:4,tint:C.walnut});
    k.grid("pic",[h*.33,h*.33+.067].map(v=>[-.749,-.375,0,.375,.749].map((a):V3=>[X+.0915*Math.sin(a),y+v,z+.0915*Math.cos(a)])),{
      pic:R.pic(.137,.067,plaque(t,"#efdfb9","#551e17",{font:SERIF,size:.45,worn:0}),890),lm:4,noCast:true
    });
  }
}
function pepper(k:Kit,x:number,y:number,z:number){
  k.lathe("oak",x,y,z,[[.032,0],[.041,.006],[.041,.018],[.035,.025],[.039,.037],[.023,.102],[.022,.151],[.037,.173],[.038,.183],[.03,.187],[.032,.196],[.04,.215],[.038,.241],[.03,.255],[.013,.262],[0,.262]],14,{tint:C.walnut,lm:6});
  round(k,"brass",x,y+.184,z,.036,.006,{seg:14,tint:BRASS,lm:1});
  round(k,"brass",x,y+.262,z,.009,.009,{seg:10,tint:BRASS,lm:1});
}
