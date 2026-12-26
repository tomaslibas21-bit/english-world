// The belts under the timber frame, and the two machines across the aisle.
import { keycap, cablePort } from "./r1-payment";
import { onTop } from "./r1-surfaces";
import { type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { cardReader, receipts, register } from "@/game/real/rooms/details";
import { labels, pouch } from "@/game/real/rooms/goods";
import { stool } from "@/game/real/rooms/furniture";
import { board } from "@/game/real/rooms/shapes";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";
import { hanging, label, dark, green, metal, ivory } from "./r-market";
import { bunch, loaf, tray } from "./r-market-produce";
import { gallon } from "./r-market-shelves";

const P=Math.PI, chip=labels("bag")[4], black=hex("#191d21");
const rewards:Draw=(g,w,h)=>{
  g.fillStyle=green;g.fillRect(0,0,w,h);
  g.fillStyle=ivory;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Harbor Rewards",w/2,h*.25,w*.91,h*.242,SERIF,"700");
  g.fillRect(w*.07,h*.48,w*.86,h*.4);
  g.fillStyle="#151c19";
  for(let i=0;i<70;i++)g.fillRect(w*(.11+i*.0112),h*.524,w*(.0028+.0023*((i*7+i*i)%5)),h*.31);
};

function shopperBag(R:RoomSet,x:number,y:number,z:number,kind:"paper"|"plastic"|"canvas") {
  const k=R.k, paper=kind==="paper", t=paper?hex("#bb8a55"):kind==="plastic"?hex("#f1f0eb"):C.sage, h=paper?.337:kind==="plastic"?.24:.284;
  const mat=paper?"paper":kind==="plastic"?"gloss":"linen";
  k.at(x,y,z,0,()=>{
    k.box(mat,0,0,0,.286,.012,.162,{tint:t,lm:6});
    for(const s of [-1,1]) {
      k.box(mat,0,.01,s*.08,.283,h-.01,.004,{tint:t,lm:9,skip:"b"});
      k.box(mat,s*.142,.01,0,.004,h-.01,.156,{tint:mul(t,.81),lm:8,skip:"b"});
      if(kind==="plastic") {
        board(k,mat,[[s*.116,h-.007,-.08],[s*.128,h+.074,-.04],[s*.124,h+.093,.022],[s*.111,h-.007,.08]],[1,0,0],.042,.002,{tint:t,lm:6});
      } else {
        k.tube(mat,[[-.072,h,s*.08],[-.068,h+.061,s*.08],[-.056,h+.082,s*.08],[-.032,h+.093,s*.08],[.034,h+.093,s*.08],[.055,h+.082,s*.08],[.068,h+.06,s*.08],[.071,h,s*.08]],paper?.004:.01,8,{tint:t,lm:4});
      }
    }
    label(R,0,h*.53,.083,.194,.073,kind==="canvas"?"Maple Harbor":"Harbor Market",green,ivory,1100);
  });
}

function belt(k:Kit,x:number,z:number,w:number,y:number,d:number) {
  k.box("rubber",x,y,z,w,.017,d,{lm:11,tint:black,bevel:.005,skip:"b"});
  for(const s of [-1,1]) {
    k.box("brushed",x,y,z+s*(d/2+.011),w+.024,.035,.02,{tint:metal,bevel:.004,lm:5});
    k.tube("steel",[[x+s*(w/2+.011),y+.011,z-d/2],[x+s*(w/2+.011),y+.011,z+d/2]],.011,9,{tint:metal,lm:4});
  }
}

function counter(R:RoomSet,x:number,z:number,w:number,y:number,paint:boolean) {
  const k=R.k;
  k.box("rubber",x,0,z,w-.058,.095,.932,{tint:black,lm:4});
  k.box("oak",x,.095,z,w-.045,y-.151,.94,{tint:paint?C.fir:C.walnut,lm:7,skip:"bt"});
  const n=Math.round(w/.193);
  for(let i=0;i<n;i++) k.box(paint?"beadboard":"oak",x+(i-(n-1)/2)*(w-.055)/n,.096,z+.479,(w-.055)/n-.003,y-.153,.022,
    {tint:mul(paint?C.fir:C.pine,.854+.065*(i*7%5)),lm:11,bevel:.003,rot:!paint,off:paint?[0,0]:[i*.62,i],skip:"nbt"});
  for(const s of [-1,1]) {
    const X=x+s*(w/2-.016);
    k.box("brushed",X,.084,z+.471,.027,y-.135,.044,{tint:metal,bevel:.003,lm:6,skip:"tb"});
  }
  k.box("soapstone",x,y-.056,z,w,.056,1,{tint:hex("#777e79"),lm:13,bevel:.008,skip:""});
  k.box("oak",x,.095,z+.498,w-.061,.044,.02,{tint:paint?C.fir:C.oak,lm:6,skip:"n"});
}

/** The customer's screen and keypad tilt up towards the person paying. */
function terminal(R:RoomSet,x:number,y:number,z:number,turn:number) {
  const k=R.k;
  k.at(x,y,z,turn,()=>{
    k.box("rubber",0,0,0,.135,.016,.147,{tint:black,lm:6,bevel:.005});
    k.box("lacquer",0,.016,-.016,.063,.098,.049,{tint:dark,lm:5,bevel:.005});
    const p=(u:number,v:number,t:number):V3=>[u,.051+.6*v+.8*t,.084-.8*v+.6*t];
    board(k,"lacquer",[p(0,0,0),p(0,.229,0)],[1,0,0],.148,.033,{tint:dark,lm:8});
    const display:Draw=(g,W,H)=>{
      g.fillStyle="#12324d";g.fillRect(0,0,W,H);
      g.textBaseline="middle";g.textAlign="center";g.fillStyle="#e9f8ff";
      fit(g,"Tap here",W*.5,H*.23,W*.92,H*.283,SANS,"900");
      g.fillStyle="#6aabc7";g.fillRect(W*.48,H*.56,W*.015,H*.32);
      for(const s of [-1,1]) fit(g,s<0?"Debit":"Credit",W*(.5+s*.247),H*.719,W*.406,H*.216,SANS,"800");
    };
    k.grid("pic-lit",[[p(-.059,.123,.0172),p(.059,.123,.0172)],[p(-.059,.213,.0172),p(.059,.213,.0172)]],
      {pic:R.pic(.118,.09,display,1900,"payment"),tint:[.83,.9,1],noCast:true,lm:.5});
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) {
      const X=.04*(j-1), Y=.016+i*.026;
      const face=k.pieces.length;
      board(k,"rubber",[p(X,Y,.02),p(X,Y+.016,.02)],[1,0,0],.034,.008,{lm:3,tint:i===0?[C.madder,C.brass,C.fir][j]:metal});
      keycap(R,k.pieces[face],i*3+j);
    }
    board(k,"rubber",[p(0,-.0006,-.003),p(0,-.0006,.003)],[1,0,0],.095,.0015,{tint:black,lm:3});
  });
}

function kiosk(R:RoomSet,x:number,z:number,alert:boolean) {
  const k=R.k;
  k.at(x,1.02,z,0,()=>{
    belt(k,0,.175,.589,0,.468);
    k.box("brushed",0,0,-.224,.569,.359,.307,{tint:dark,lm:9,bevel:.021});
    k.box("rubber",0,.047,-.064,.481,.229,.021,{tint:black,lm:5,bevel:.009,skip:"n"});
    k.box("gloss",0,.057,-.052,.29,.208,.007,{tint:hex("#38141b"),lm:7,bevel:.003,skip:"n"});
    for(const s of [-1,1]) k.box("glow",s*.19,.103,-.051,.019,.019,.005,{tint:[4,.08,.04],lm:.4,noCast:true});
    k.box("glow",0,.142,-.047,.209,.002,.001,{tint:[1,.03,.02],lm:.4,noCast:true});
    board(k,"lacquer",[[0,.312,-.09],[0,.68,-.182]],[1,0,0],.57,.097,{tint:black,lm:7});
    const screen:Draw=(g,w,h)=>{
      g.fillStyle="#edf3ee";g.fillRect(0,0,w,h);
      g.fillStyle=green;g.fillRect(0,0,w,h*.23);
      g.textBaseline="middle";g.textAlign="center";g.fillStyle=ivory;
      fit(g,"Harbor Market",w/2,h*.13,w*.91,h*.18,SERIF,"700");
      g.fillStyle=alert?"#9c3224":green;
      fit(g,alert?"Unexpected item":"Welcome!",w/2,h*.4,w*.9,h*.146,SANS,"900");
      fit(g,alert?"in the bagging area.":"Scan your first item.",w/2,h*.574,w*.9,h*.133,SANS,"800");
      g.fillStyle=alert?"#a23c29":green;g.fillRect(w*.047,h*.741,w*.906,h*.209);
      g.fillStyle="#fff";fit(g,alert?"Please wait for assistance.":"Scan Harbor Rewards",w/2,h*.846,w*.84,h*.116,SANS,"900");
    };
    k.rect("pic-lit",[-.253,.351,-.048],[.506,0,0],[0,.314,-.0785],{pic:R.pic(.506,.314,screen,980),tint:[.77,.84,.83],lm:.5,noCast:true});
    k.box("brushed",.364,0,-.163,.041,.301,.05,{tint:dark,lm:4});
    k.box("lacquer",.364,.301,-.163,.14,.021,.174,{tint:black,lm:5,bevel:.004,skip:""});
    terminal(R,.364,.322,-.163,-.09);
    k.box("brushed",.617,0,.134,.506,.039,.556,{tint:metal,lm:7,bevel:.006});
    label(R,.617,.0195,.413,.382,.036,"Bagging Area",green,ivory,1200);
    shopperBag(R,.617,.039,.113,alert?"canvas":"paper");
    receipts(R,-.368,0,-.101,0,{tint:dark,long:.07});
  });
}

export function lanes(R:RoomSet) {
  const k=R.k,T=.94;
  // Space for the cashier and the shopper on the plan runs down the centre of lane four.
  const first=k.pieces.length;
  counter(R,-3.691,1.8,3.018,T,true);
  const top=k.pieces.slice(first).find(p=>p.mat==="soapstone" && p.nor[1]>.99 && p.w>2.9)!;
  cablePort(R,top,-3.177,1.829);
  onTop(k,top,()=>k.at(-2.723,T,2.064,.092,()=>{
    k.box("rubber",0,0,0,.183,.002,.212,{bevel:.001,skip:"b",tint:hex("#323b39")});
  }));
  counter(R,-1.082,1.8,2.164,T,true);
  for(const x of [-5.32,.12]) {
    k.box("oak",x,0,2.12,.126,2.901,.126,{tint:C.oak,bevel:.007,lm:8,rot:true});
    board(k,"oak",[[x,2.533,2.12],[x+(x<0?.423:-.423),2.924,2.12]],[0,0,1],.082,.071,{tint:C.oak,lm:7});
  }
  k.box("oak",-2.6,2.9,2.12,5.9,.13,.125,{tint:C.oak,bevel:.008,lm:9,skip:""});
  hanging(R,-2.6,3.469,2.12,2.91,.652,"Harbor Market");
  R.solids.push([-5.4,2.05,-5.2,2.35],[0,1.3,.2,2.35]);
  belt(k,-4.193,1.658,1.86,T,.514);
  const Y=T+.017;
  gallon(R,-3.503,Y,1.729); loaf(k,-3.863,Y,1.66,.22); bunch(k,-4.238,Y,1.65,-.18);
  pouch(k,chip,-4.561,Y,1.616,.203,.298,.117);
  register(R,-2.977,T,1.529,P,{tint:dark,lines:["Register 4","Milk|3.99","Bread|2.99","Bananas|1.29","Chips|4.49"]});
  receipts(R,-2.52,T,1.475,-.21,{tint:dark});
  terminal(R,-2.723,T,2.064,.092);
  k.box("lacquer",-2.977,T+.185,1.633,.271,.131,.021,{tint:dark,lm:6,skip:"",bevel:.005});
  label(R,-2.977,T+.251,1.6445,.249,.108,"Chips   $4.49\n2 for $5","#173946","#eafcde",1340);
  // A red scanner window on the counter and a spare loyalty card beside it.
  k.box("brushed",-2.968,T,2.043,.276,.017,.24,{tint:metal,bevel:.003,lm:5});
  k.box("gloss",-2.968,T+.017,2.043,.194,.003,.198,{tint:black,lm:6});
  k.box("glow",-2.968,T+.02,2.043,.152,.001,.004,{tint:[2,.04,.02],noCast:true,lm:.3});
  const card=R.pic(.096,.061,rewards,2300);
  k.at(-2.405,T,2.181,-.17,()=>{
    k.box("lacquer",0,0,0,.096,.008,.061,{tint:C.fir,lm:4,skip:"bt"});
    k.rect("pic-gloss",[-.048,.008,.0305],[.096,0,0],[0,0,-.061],{pic:card,lm:7});
  });
  k.box("lacquer",-2.341,T,1.943,.271,.199,.025,{tint:C.fir,lm:7,bevel:.004});
  label(R,-2.341,T+.1,1.957,.266,.19,"Harbor Rewards\nJoin free today",green,ivory,1430);
  label(R,-2.98,.715,2.292,.96,.231,"Checkout\nCash or card");
  // The spare bags of chips that Marcus offers.
  for(let i=0;i<3;i++) pouch(k,chip,-5.014+i*.211,T,2.112,.2,.292,.129);
  k.box("oak",-4.806,T,2.243,.683,.123,.046,{tint:C.pine,lm:6,bevel:.003});
  label(R,-4.806,T+.061,2.268,.658,.118,"Chips   2 for $5\nOne bag  $4.49","#9c3525",ivory,900);
  tray(R,-4.135,T,2.122,.609,.304,"Apples",45);
  tray(R,-3.51,T,2.122,.619,.304,"Bread",46);
  belt(k,-1.446,1.63,1.298,T,.503);
  // A pair of dividers parked on the lip of the idle belt.
  for(let i=0;i<2;i++) {
    k.at(-1.914+i*.072,T+.017,1.633,-.053,()=>{
      k.box("lacquer",0,0,0,.045,.039,.434,{tint:C.fir,lm:6,bevel:.005});
      for(const s of [-1,1])k.box("rubber",0,0,s*.212,.049,.043,.012,{tint:black,lm:5,bevel:.003});
    });
  }
  register(R,-.41,T,1.565,P,{tint:dark,lines:["Register 5","Lane closed"]});
  shopperBag(R,-1.914,T,2.128,"paper");
  shopperBag(R,-1.571,T,2.128,"plastic");
  label(R,-1.714,.763,2.292,.755,.182,"Paper or plastic\n10¢ per bag");
  tray(R,-1.062,T,2.126,.651,.296,"Tomatoes",13);
  tray(R,-.401,T,2.126,.66,.296,"Lettuce",8);
  for(const [x,open] of [[-4.951,true],[-.164,false]] as const) {
    k.tube("brushed",[[x,T,1.374],[x,1.708,1.374]],.014,8,{tint:metal,lm:5});
    k.box("lacquer",x,1.707,1.374,.439,.225,.07,{tint:dark,lm:7,skip:"",bevel:.009});
    for(const s of [-1,1]) k.at(x,1.8195,1.374,s>0?0:P,()=>label(R,0,0,.037,.427,.212,open?"4":"Closed",open?green:"#773328"));
  }
  stool(k,-3,.55,.62,C.pine,{seat:"leather",seatTint:C.fir});
  // Two independent scanners on the wide right counter.
  counter(R,6,.6,3.2,1.02,false);
  kiosk(R,4.918,.6,true); kiosk(R,6.51,.6,false);
  hanging(R,5.65,2.761,.446,2.207,.428,"Self-Checkout");
  for (const x of [4.9,6.75]) stool(k,x,1.5,.68,C.pine,{seat:"leather",seatTint:C.fir});
  R.solids.push([4.7,1.3,5.1,1.7],[6.55,1.3,6.95,1.7]);
  for(const z of [.085,.768]) {
    k.box("oak",8.15,0,z,.632,.552,.6,{tint:C.oak,bevel:.005,lm:6});
    tray(R,8.15,.552,z,.632,.6,z<.5?"Oranges":"Bananas",62);
  }
  R.solids.push([7.8,-.25,8.5,1.1]);
}

/** Nested hand baskets. Their folded handles rest on the top rim. */
function baskets(k:Kit,x:number,z:number,n:number) {
  k.at(x,0,z,0,()=>{
    const h=.235+.059*(n-1), red=C.madder;
    k.box("rubber",0,0,0,.434,.054,.305,{tint:dark,lm:5});
    k.box("lacquer",0,.054,0,.418,.023,.274,{tint:red,lm:5});
    for(const s of [-1,1]) {
      k.box("lacquer",0,.06,s*.134,.408,h-.067,.011,{tint:red,lm:4});
      k.box("lacquer",s*.207,.06,0,.011,h-.067,.278,{tint:red,lm:4});
      for(let i=0;i<n;i++) {
        const y=h-.027-i*.059;
        k.box("lacquer",0,y,s*.14,.458,.027,.028,{tint:red,lm:4,skip:""});
        k.box("lacquer",s*.215,y,0,.028,.027,.252,{tint:red,lm:4,skip:"ns"});
      }
      k.tube("steel",[[-.211,h,.024*s],[-.196,h+.011,.136*s],[.196,h+.011,.136*s],[.211,h,.024*s]],.009,7,{tint:dark,lm:3});
    }
  });
}

/** A wire cart with a shallow lower rack and a red hand grip. */
function cart(k:Kit) {
  k.at(3.6,0,5.87,0,()=>{
    const wire=(points:V3[],r=.004)=>k.tube("brushed",points,r,6,{tint:metal,lm:3});
    const cap=(x:number,y:number,z:number,r:number,side:number,mat:string,n=14)=>{
      const circle=Array.from({length:n},(_,i):[number,number]=>[r*Math.cos(i*2*P/n),r*Math.sin(i*2*P/n)]);
      k.poly(mat,[x,y,z],[0,0,1],[0,1,0],circle,[],{tint:mat==="rubber"?black:mat==="brushed"?metal:C.madder,flip:side>0,lm:3});
    };
    for(const s of [-1,1]) {
      cap(s*.244,1,.396,.022,s,"lacquer",10);
      for(const z of [-.314,.308]) {
        const x=s*.229;
        k.tube("rubber",[[x-.021,.063,z],[x+.021,.063,z]],.063,14,{tint:black,lm:4});
        k.tube("brushed",[[x-.023,.063,z],[x+.023,.063,z]],.043,14,{tint:metal,lm:3});
        for(const a of [-1,1]) {
          cap(x+a*.021,.063,z,.063,a,"rubber");
          cap(x+a*.023,.063,z,.043,a,"brushed");
          wire([[x+a*.025,.063,z],[x+a*.025,.135,z-.022],[x,.15,z-.022]],.008);
        }
      }
      wire([[s*.229,.156,-.375],[s*.229,.156,.284],[s*.229,.4,.317],[s*.229,.9,.342],[s*.229,1,.396]],.014);
      wire([[s*.229,.175,.245],[s*.226,.479,-.281],[s*.23,.523,-.32]],.011);
      wire([[s*.229,.171,-.366],[s*.23,.534,-.327]],.012);
      for(let j=0;j<=16;j++) {
        const t=j/16;
        wire([[s*.23,.493+t*.047,.32-t*.655],[s*.261,.92-.079*t,.34-t*.723]]);
      }
    }
    for(let i=0;i<4;i++) {
      const t=i/3,X=.23+.031*t,Z=.32+.02*t,D=-.335-.048*t,A=.493+.427*t,B=.54+.301*t;
      wire([[-X,A,Z],[X,A,Z],[X,B,D],[-X,B,D],[-X,A,Z]],i===0||i===3?.009:.004);
    }
    for(let j=0;j<=10;j++) {
      const x=j/5-1;
      wire([[x*.261,.92,.34],[x*.23,.493,.32],[x*.23,.54,-.335],[x*.261,.841,-.383]]);
    }
    for(let i=0;i<9;i++)wire([[-.229,.156,-.36+i*.077],[.229,.156,-.36+i*.077]],.005);
    k.tube("lacquer",[[-.244,1,.396],[.244,1,.396]],.022,10,{tint:C.madder,lm:5});
  });
}

export function entranceServices(R:RoomSet) {
  const k=R.k;
  // A freestanding cash machine, clear of the glass doors when they swing in.
  k.at(2.054,0,7.353,P,()=>{
    k.box("lacquer",0,0,0,.783,1.69,.485,{tint:C.navy,bevel:.022,lm:8});
    k.box("brushed",0,.971,.29,.742,.106,.183,{tint:metal,bevel:.012,lm:6,skip:""});
    k.box("lacquer",0,1.138,.244,.51,.308,.038,{tint:black,lm:6,bevel:.006,skip:"n"});
    label(R,0,1.566,.244,.64,.206,"ATM",CASH);
    label(R,0,1.29,.264,.469,.263,"Welcome\nInsert your card",CASH);
    for(const y of [.802,1.105]) k.box("rubber",0,y,.247,.306,.025,.02,{tint:black,lm:4,skip:"n"});
    for(let i=0;i<12;i++)k.box("lacquer",(i%3-1)*.063,1.077,.322-Math.floor(i/3)*.035,.051,.007,.029,{tint:dark,lm:3});
    // Its sides are what one sees first from the door: lettered as well, with a steel plate at the foot.
    for(const s of [-1,1])k.at(0,0,0,s*P/2,()=>{
      label(R,0,1.42,.3945,.37,.2,"ATM",CASH);
      label(R,0,1.23,.3945,.37,.12,"Cash 24 hours",CASH);
      k.box("brushed",0,.045,.392,.43,.16,.006,{tint:metal,lm:5,skip:"n"});
    });
  });
  R.solids.push([1.55,7.05,2.6,7.6]);
  k.at(-4.5,0,6.3,.12,()=>{
    k.box("beadboard",0,0,0,1.39,1,.776,{tint:C.fir,lm:9});
    k.box("oak",0,1,0,1.408,.05,.844,{tint:C.pine,bevel:.009,skip:"",lm:10});
    register(R,.313,1.05,-.067,0,{tint:dark,lines:["Harbor Market","Customer Service","Returns","Harbor Rewards"]});
    cardReader(k,.105,1.05,.252,.1);
    receipts(R,-.084,1.05,-.132,0,{tint:dark});
    shopperBag(R,-.43,1.05,.024,"paper");
    label(R,0,.683,.39,1.185,.247,"Customer Service");
    k.at(0,0,0,P,()=>label(R,0,.683,.39,1.185,.247,"Customer Service"));
  });
  hanging(R,-4.5,2.465,6.3,2.088,.44,"Customer Service",P/2);
  R.solids.push([-5.25,5.9,-3.75,6.95]);
  cart(k);
  for(const [x,z,n] of [[5,7.35,6],[-7,7.35,7],[8.95,1.55,5],[3.95,.5,4]]) {
    baskets(k,x,z,n);
  }
  R.solids.push([-7.32,7.05,-6.68,7.7],[4.68,7.05,5.32,7.7],[3.18,5.4,4.02,6.3],[3.78,.3,4.12,.7],[8.7,1.2,9.2,1.9]);
}
const CASH="#1d4664";
