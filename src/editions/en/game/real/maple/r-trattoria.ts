// The sign was painted on a patch of whitewashed brick. The menu changes with the fish.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HAND, SCRIPT, SERIF, menu, plaque } from "@/game/real/rooms/letters";
import { framed, glass, plate, BRASS, WHITE } from "@/game/real/rooms/furniture";
import { cutlery, jug, stack, wineglass } from "@/game/real/rooms/eat";
import { rod, round, soft, vessel } from "@/game/real/rooms/shapes";
import { HARBOR as C } from "./in-parts";

export const paint: Draw = (g,w,h) => {
  const rand = rng(33);
  for (let j=0;j<20;j++) {
    const start = w*.018*rand(), end = w*(1-.018*rand());
    g.fillStyle = ["#ebd9b8","#ead8b8","#e7d4b3"][j%3];
    g.fillRect(start, h*j/20, end-start, h/20+1);
  }
  g.fillStyle = "#681c11"; g.textAlign="center"; g.textBaseline="middle";
  g.font=h*.58+"px "+SCRIPT;
  g.fillText("Lucia’s Trattoria",w*.5,h*.407,w*.927);
  g.fillStyle="#392415"; g.font="italic "+h*.288+"px "+SERIF;
  g.fillText("Buon appetito!",w*.5,h*.778);
  for(let i=0;i<w*3;i++) {
    const x=rand()*w,y=rand()*h;
    g.fillStyle=rand()<.42?"rgba(96,41,20,.16)":"rgba(255,244,219,.32)";
    g.fillRect(x,y,rand()*4+1,rand()*2+1);
    if(Math.min(x,y,w-x,h-y)<w*.026*rand()) g.clearRect(x,y,rand()*12+1,rand()*6+1);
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
  g.font=h*.289+"px "+HAND; g.fillStyle="#ffefd7"; g.textAlign="center"; g.textBaseline="middle";
  ["Pasta","Pizza","Tiramisu"].forEach((word,i)=>{
    g.save(); g.translate(w*[.465,.52,.49][i],h*(.192+i*.28)); g.rotate(-.021+i*.004);
    g.fillText(word,0,0,w*.85); g.restore();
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
      const drop=(r+.159)/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)))-r;
      const fold=Math.sin(16*a+seed+2*Math.cos(4*a))*.026+Math.sin(9*a+seed)*.011;
      const radius=f===-1?0:f<0?r-.021:r+.008+(.037+fold)*Math.pow(f,.68);
      const length=f<=0?radius:r+drop*f;
      row.push([x+c*radius,y-Math.max(f,0)*drop*.88,z+s*radius]);
      uvs.push(Math.cos(t)*length*.56,-Math.sin(t)*length*.56);
    }
    rows.push(row);
  }
  k.grid("gingham",rows,{uvs,lm:19});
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
function taper(k:Kit,x:number,y:number,z:number,i:number) {
  const h=.14+.015*(i%4);
  bottle(k,x,y,z,i*3,false);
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
  k.lathe("gloss",x,y,z,[[.024,0],[.029,.005],[.029,h],[.019,h+.011],[.013,h+(oil?.041:.013)],[0,h+(oil?.041:.013)]],14,{tint:oil?hex("#758025"):hex("#eadaae"),lm:6});
  if(oil) k.lathe("brushed",x,y+h+.04,z,[[.016,0],[.016,.012],[.004,.016],[.003,.045],[0,.045]],10,{tint:BRASS,lm:3});
  else {
    k.lathe("brushed",x,y+h,z,[[.031,0],[.031,.016],[.022,.025],[0,.025]],14,{tint:C.chalk,lm:4});
    for(let i=0;i<7;i++) round(k,"rubber",x+.014*Math.cos(i*.9),y+h+.0245,z+.014*Math.sin(i*.9),.0014,.001,{seg:5,lm:.4,tint:C.iron});
  }
  const name=oil?"Olive oil":"Parmesan";
  const pic=R.pic(.056,.035,plaque(name,"#f5e6bf","#542511",{font:SERIF,border:null,worn:0,size:.36}),1500,name);
  k.grid("pic",[.016,.051].map(t=>[-1,-.5,0,.5,1].map((a):V3=>[x+.0297*Math.sin(a),y+t,z+.0297*Math.cos(a)])),{pic,lm:4,noCast:true});
}

function bread(k:Kit,x:number,y:number,z:number) {
  glass(k,x,y,z,.04,.119);
  for(let i=0;i<7;i++){
    const c=Math.cos(i*2.39),s=Math.sin(i*2.39), d=.028+(i%3)*.016;
    const a:V3=[x+.014*c,y+.003,z+.014*s],b:V3=[x+d*c,y+.2+(i%3)*.021,z+d*s];
    rod(k,"linen",[a,b],.0068,{seg:6,steps:1,tint:mul(HONEY,.8+i*.067),lm:3});
    soft(k,"linen",b[0],b[1]-.005,b[2],.013,.011,.013,{seg:6,rows:3,e:1,tint:HONEY,lm:2});
  }
}

type Dish="pizza"|"penne"|"salmon"|"soup"|"risotto"|"cake"|"empty";
function meal(k:Kit,x:number,y:number,z:number,kind:Dish) {
  const rand=rng(Math.abs(x*711+z*109)+30);
  const tomato=hex("#bc381c"),green=hex("#548340"),cheese=hex("#ffebba");
  if(kind==="soup"){
    vessel(k,"gloss",x,y,z,[[.048,0],[.072,.022],[.093,.078],[.096,.082]],.005,{seg:18,lm:8,tint:WHITE,fill:{at:.065,tint:hex("#a04322")}});
    for(let i=0;i<14;i++) k.box("linen",x+(rand()-.5)*.084,y+.063,z+(rand()-.5)*.084,.011,.006,.009,{tint:[green,cheese,tomato][i%3],lm:1});
    return;
  }
  plate(k,x,y,z,kind==="pizza"?.168:.134,WHITE,{rim:hex("#b4b79b")});
  y+=.008;
  if(kind==="empty") return;
  if(kind==="cake") {
    for(let i=0;i<5;i++){
      k.box("linen",x,y+.016*i,z,.095,.016,.079,{tint:i%2?cheese:hex("#945933"),lm:4,bevel:.002,skip:"b"});
    }
    k.box("linen",x,y+.08,z,.095,.003,.078,{tint:hex("#5e301f"),lm:4});
    return;
  }
  if(kind==="pizza") {
    k.lathe("linen",x,y,z,[[.103,0],[.136,.008],[.14,.017],[.133,.029],[.121,.031],[.112,.018],[0,.018]],26,{tint:HONEY,lm:6});
    round(k,"gloss",x,y+.018,z,.114,.002,{seg:24,lm:6,tint:tomato});
    for(let i=0;i<9;i++){
      const a=i*2.39, r=.031*Math.sqrt(i);
      soft(k,"linen",x+r*Math.cos(a),y+.019,z+r*Math.sin(a),.04+rand()*.015,.008,.038,{e:1,seg:8,rows:4,lm:3,tint:cheese});
    }
    y+=.0195;
  }
  if(kind==="salmon"){
    soft(k,"linen",x-.025,y,z,.082,.038,.15,{tint:hex("#e18958"),e:.51,ev:.46,lm:7,seg:12,rows:5});
    for(let i=0;i<6;i++) k.box("linen",x-.024,y+.037,z-.048+i*.018,.047,.0016,.003,{tint:hex("#854827"),lm:1});
    for(let i=0;i<4;i++) soft(k,"linen",x+.038+.011*(i%2),y+.005,z-.048+i*.033,.045,.03,.032,{tint:HONEY,lm:3,seg:7,rows:4,e:.72});
    return;
  }
  if(kind==="penne"||kind==="risotto"){
    const pasta=kind==="penne";
    k.lathe("linen",x,y,z,[[.083,0],[.093,.009],[.074,.027],[.038,.036],[0,.036]],16,{tint:pasta?tomato:hex("#d1b480"),lm:5});
    for(let i=0;i<26;i++){
      const a=2.4*i,r=Math.sqrt(i)*.014,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,Y=y+.036-Math.max(0,r-.035)*.31;
      if(pasta) k.tube("linen",[[X-.014*Math.sin(a),Y,Z+.014*Math.cos(a)],[X+.014*Math.sin(a),Y+.005,Z-.014*Math.cos(a)]],.006,6,{lm:1,tint:mul(HONEY,.76+rand()*.44)});
      else soft(k,"linen",X,Y-.004,Z,.017,.011,.012,{tint:i%3===0?hex("#795034"):cheese,e:.76,seg:6,rows:3,lm:1});
    }
    y+=.036;
  }
  for(let i=0;i<5;i++) {
    const a=2.4*i,r=kind==="pizza"?.074:.036;
    k.at(x+Math.cos(a)*r,y,z+Math.sin(a)*r,a,()=>{
      soft(k,"linen",0,0,0,.014,.006,.026,{tint:green,e:.95,seg:6,rows:4,lm:2});
    });
  }
}

export function laid(R:RoomSet,Y:number) {
  const k=R.k,y=Y+.003;
  const courses: [Dish,Dish][]=[["salmon","penne"],["risotto","empty"],["empty","empty"],["empty","empty"],["cake","cake"],["empty","empty"],["empty","empty"],["penne","soup"],["empty","empty"]];
  for(const [i,[x,z]] of [[-4,-3],[0,-3],[4,-3],[-4,1],[4,1],[0,1.5],[6.5,-.8],[-2,-1],[2,-1]].entries()){
    const small=i>=7, r=small?.42:.55;
    cloth(k,x,y,z,r,i);
    taper(k,x,y,z,i);
    for(const [j,s] of [1,-1].entries()){
      const Z=z+s*(small?.245:.335);
      meal(k,x,y,Z,courses[i][j]);
      cutlery(k,x-.192*s,y,Z,s===1?0:Math.PI,C.cream);
      if(!small&&(i===0||i===4||i===1)) wineglass(k,x+s*.21,y,Z-.14*s,i===0?WHITE_WINE:i===4&&s>0?undefined:RED);
    }
    if(i===3||i===5||i===0) {
      cruet(R,x-.225,y,z+.008,true); cruet(R,x-.146,y,z+.015,false);
      bread(k,x+.179,y,z-.015);
    }
    if(i===4) check(R,x-.28,y,z-.05);
    if(i===2||i===6) dinnerFolder(R,x-.283,y,z+.012,i===2?.073:-.15);
    if(i===0) jug(k,x+.32,y,z+.01,RED,.28);
  }
  for(const [i,[x,z]] of [[-7.72,-.35],[-7.72,-2.4],[-7.72,-4.45],[7.72,2.2],[7.72,3.95]].entries()){
    cloth(k,x,y,z,.41,10+i);
    taper(k,x,y,z-.125,i);
    for(const s of [-1,1]) {
      meal(k,x+s*.231,y,z,i===4&&s>0?"risotto":i===2&&s<0?"cake":"empty");
      cutlery(k,x+s*.207,y,z+s*.195,s*Math.PI/2,C.cream);
    }
  }

  // The family shares a pizza. Leave space in front of each seat for the diner's hands.
  k.rect("gingham",[2.846,y,5.464],[2.508,0,0],[0,0,-.928],{uvs:[0,0,1.4,0,0,.515,1.4,.515],lm:19});
  for(const s of [-1,1]) {
    const a:[number,number,number]=[4.1-s*1.254,y,5+s*.464];
    k.rect("gingham",[a[0],y-.179,a[2]],[s*2.508,0,0],[0,.179,0],{uvs:[0,0,1.4,0,0,.1,1.4,.1],lm:11});
    k.rect("gingham",[a[0],y-.179,5-s*.464],[0,0,s*.928],[0,.179,0],{uvs:[0,0,.515,0,0,.1,.515,.1],lm:11});
  }
  for(const [x,z,d] of [[3.28,4.75,"salmon"],[4.1,4.75,"penne"],[3.42,5.25,"empty"],[4.72,5.25,"risotto"],[5.13,5.02,"empty"],[3.78,5,"pizza"]] as [number,number,Dish][]) meal(k,x,y,z,d);
  for(const x of [3.18,4.47]) taper(k,x,y,5,3);
  for(const x of [3.53,4.32,4.94]) glass(k,x,y,4.78,.036,.13,x<4?WHITE_WINE:RED);
  jug(k,4.18,y,5.16,RED); bread(k,3.46,y,5); cruet(R,4.78,y,5,true); cruet(R,4.87,y,5,false);
}

export function service(R:RoomSet,PX:number,y:number) {
  const k=R.k;
  stack(k,PX+.23,y,-.1,.12,10,WHITE);
  stack(k,PX+6.78,y,-.1,.114,8,WHITE);
  for(const [i,kind] of (["pizza","penne","salmon","soup","risotto","cake"] as Dish[]).entries()) {
    meal(k,PX+[.94,1.85,3.12,3.57,4.83,6.1][i],y,[.02,.224,-.05,-.08,.04,.214][i],kind);
  }
  for(const x of [PX+.48,PX+2.56,PX+5.52]) {
    cruet(R,x,y,.04,true); cruet(R,x+.09,y,.04,false);
  }
  bread(k,PX+4.32,y,-.05); bread(k,PX+4.49,y,-.04);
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
  for(let i=0;i<5;i++) bottle(k,x-.58+i*.128,y,z-.128,i);
  jug(k,x+.37,y,z-.04,RED,-.12,1.27);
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
    g.fillStyle="#282421"; g.font=w*.089+"px monospace"; g.textAlign="left";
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
