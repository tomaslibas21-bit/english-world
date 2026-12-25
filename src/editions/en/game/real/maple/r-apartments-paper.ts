// The two pages lie side by side so the tenant can point to line ten.
import { fit, SERIF } from "@/game/real/rooms/letters";
import { type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HARBOR as C } from "./in-parts";

const ink = "#242f30", green = "#29493d", paper = "#fff8e9", gold = "#b98c4b";
const hand = "'Colibri Hand', cursive";
const lease = (page:number):Draw => (g,w,h) => {
  g.fillStyle=paper;g.fillRect(0,0,w,h);
  g.fillStyle=green;g.fillRect(0,0,w,h*.14);
  g.fillStyle=paper;g.textAlign="left";g.textBaseline="middle";
  fit(g,"Maple Street Apartments",.065*w,.075*h,.87*w,.056*h,SERIF,"700");
  g.fillStyle=green;fit(g,"RESIDENTIAL LEASE    /    2B",.065*w,.194*h,.72*w,.031*h,"Arial","700");
  g.textAlign="right";fit(g,"Page "+page,.94*w,.194*h,.16*w,.028*h,SERIF);
  g.fillStyle=gold;g.fillRect(w*.06,h*.226,w*.88,h*.003);
  const items = page===1 ? [
    "One bedroom, unfurnished","Lease term of twelve months","Monthly rent of $1,400","Due on the first of each month",
    "Pay by check or online","Security deposit of $1,400","First month and deposit due at signing",
    "Early departure forfeits the deposit","Heat, water and hot water included","Trash collection included",
    "Tenant pays for electricity and internet","No smoking in the building",
  ] : [
    "Cats and small dogs only","One free parking space behind building","Laundry in basement, quarters only","Keep stairs and landings clear",
    "Put recycling in blue bins","Break down all cardboard boxes","Trash pickup on Monday",
    "Please keep noise down at night","Report leaks and loss of heat promptly","Repairs are the landlord’s responsibility.",
    "Contact Mr. Patel on the first floor","Boiler room for service staff only",
  ];
  items.forEach((s,i)=>{
    const y=(.268+i*.045)*h, mark=page===2 && i===9;
    if(mark){g.fillStyle="#f1d789";g.fillRect(w*.047,y-h*.021,w*.91,h*.042);}
    g.textAlign="right";g.fillStyle=green;fit(g,String(i+1),.115*w,y,.065*w,.025*h,"Arial","700");
    g.textAlign="left";g.fillStyle=ink;fit(g,s,.153*w,y,.785*w,.032*h,SERIF,mark?"800":"600");
  });
  g.fillStyle=green;g.fillRect(.06*w,.903*h,.61*w,.0025*h);g.fillRect(.71*w,.903*h,.23*w,.0025*h);
  fit(g,page===2?"Tenant · Sign here":"Landlord",.06*w,.936*h,.61*w,.029*h,"Arial","700");
  fit(g,"Date",.71*w,.936*h,.22*w,.027*h,"Arial");
};

// The form on the island, the lease on the table and a note left for the plumber.
export const application:Draw=(g,w,h)=>{
  g.scale(w/300,h/420);g.fillStyle=paper;g.fillRect(0,0,300,420);
  g.fillStyle=green;g.fillRect(0,0,300,72);g.fillStyle=paper;
  g.textAlign="left";g.textBaseline="middle";
  fit(g,"Maple Street Apartments",18,19,260,16,SERIF,"600");
  fit(g,"Rental application",18,48,263,27,SERIF,"700");
  g.fillStyle=gold;g.fillRect(0,72,300,4);
  for(const [i,t] of ["Full name","Current address","Phone number","Employment","References"].entries()){
    const y=95+53*i;g.fillStyle=ink;fit(g,t,19,y,260,16,"Arial","700");
    g.fillStyle="#a5a799";g.fillRect(19,y+30,259,1);
  }
  g.fillStyle="#e1dfc8";g.fillRect(16,354,268,49);
  g.fillStyle=green;fit(g,"Bring to your appointment",25,367,245,15,"Arial","bold");
  fit(g,"ID and proof of income",25,389,243,17,SERIF,"600");
};

const repairSlip:Draw=(g,w,h)=>{
  g.scale(w/304,h/145);
  g.fillStyle="#edce72";g.fillRect(0,0,304,145);
  g.fillStyle="#e2bb57";g.fillRect(0,0,304,24);
  g.translate(18,58);g.rotate(-.048);
  g.fillStyle="#2a3c56";g.textBaseline="middle";
  fit(g,"Heat  ·  Gus on Friday",0,0,267,32,hand);
  fit(g,"9 a.m. – noon",44,47,218,34,hand);
  g.strokeStyle="#93452c";g.lineWidth=3;
  g.beginPath();g.moveTo(52,68);g.quadraticCurveTo(133,75,224,69);g.stroke();
};

export const notice = (head:string,items:string[],bg=paper,fg=green):Draw => (g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.textAlign="center";g.textBaseline="middle";
  const band=items.length?Math.min(.36,2/(items.length+2)):1;
  g.fillStyle=fg;g.fillRect(0,0,w,h*band);
  g.fillStyle=bg;fit(g,head,w/2,h*band*.5,w*.9,h*band*.64,SERIF,"700");
  g.fillStyle=ink;const dy=(1-band-.055)/Math.max(items.length,1);
  items.forEach((s,i)=>fit(g,s,w/2,h*(band+.025+dy*(i+.5)),w*.91,dy*h*.76,SERIF));
  g.lineWidth=Math.max(1,w*.006);g.strokeStyle=gold;g.strokeRect(w*.021,w*.021,w*.958,h-w*.042);
};

function flatPaper(R:RoomSet,x:number,y:number,z:number,angle:number,w:number,h:number,draw:Draw,thick=.002,px=2100) {
  const k=R.k;
  k.at(x,y,z,angle,()=>{
    k.box("plain",0,0,0,w,thick,h,{tint:C.cream,lm:6,skip:"tb"});
    k.rect("pic",[-w/2,thick,h/2],[w,0,0],[0,0,-h],{pic:R.pic(w,h,draw,px),lm:11,noCast:true});
  });
}

export function documents(R:RoomSet,y:number) {
  const k=R.k;
  k.at(4.986,y,-1.16,.045,()=>{
    k.box("leather",0,0,0,.49,.008,.324,{tint:C.fir,lm:12,bevel:.003});
    for(const s of [-1,1])flatPaper(R,s*.116,.008,0,0,.216,.28,lease(s<0?1:2),.003,2800);
    k.tube("brass",[[0,.01,-.126],[0,.01,.126]],.0024,6,{tint:C.brass,lm:2});
  });
  flatPaper(R,4.562,y,-1.034,-.14,.093,.132,(g,w,h)=>{
    g.fillStyle="#192f49";g.fillRect(0,0,w,h);g.fillStyle="#ebc47a";g.textAlign="center";g.textBaseline="middle";
    fit(g,"PASSPORT",w/2,h*.2,w*.82,h*.103,SERIF,"700");
    g.strokeStyle=g.fillStyle;g.lineWidth=w*.015;
    for(const r of [.225,.13,.025]){g.beginPath();g.ellipse(.5*w,.557*h,r*w,.225*w,0,0,7);g.stroke();}
    for(const y of [.5,.557,.614])g.fillRect(w*.292,h*y,w*.416,w*.013);
    g.strokeRect(.405*w,.84*h,.19*w,.072*h);
  },.006);
  flatPaper(R,4.647,y,-1.399,.047,.135,.205,notice("Employment",["To Mr. Patel","This letter confirms","full-time employment.","Personnel Office"]),.002);
  flatPaper(R,5.365,y,-1.363,-.075,.154,.075,notice("RENT RECEIPT",["Apt. 2B     $1,400","Received by __________"]),.014);
  flatPaper(R,5.396,y,-1.232,.057,.168,.075,(g,w,h)=>{
    g.fillStyle="#dde9dd";g.fillRect(0,0,w,h);g.textAlign="left";g.textBaseline="middle";g.fillStyle=ink;
    fit(g,"Maple Harbor     /     CHECK     102",.045*w,.164*h,.91*w,h*.16,SERIF,"700");
    for(const v of [.55,.86]) g.fillRect(.06*w,h*v,.88*w,h*.009);
    fit(g,"Mr. Patel             $1,400.00",.066*w,.421*h,.87*w,.226*h,hand);
    fit(g,"Rent · 2B",.068*w,.735*h,.5*w,.175*h,hand);
  });
  // A pair of cut keys on a brass ring.
  k.at(5.43,y,-1.03,-.23,()=>{
    k.tube("brass",Array.from({length:17},(_,i)=>[Math.cos(i*Math.PI/8)*.021,.003,Math.sin(i*Math.PI/8)*.021]),.0015,5,{tint:C.brass,lm:2});
    for(const a of [-.9,-.08])k.at(0,0,0,a,()=>{
      k.lathe("brass",0,0,.025,[[.005,0],[.012,0],[.012,.003],[.005,.003],[.005,0]],12,{tint:C.brass,lm:3});
      k.box("brass",0,0,.054,.009,.003,.042,{tint:C.brass,lm:3});
      for(let i=0;i<4;i++)k.box("brass",.006,0,.052+i*.006,.004+(i%2)*.002,.003,.003,{tint:C.brass,lm:1});
    });
    flatPaper(R,.047,0,-.013,.16,.06,.035,notice("2B",[]),.003);
  });
  k.tube("lacquer",[[5.286,y+.005,-.955],[5.273,y+.005,-1.089]],.005,10,{tint:C.navy,lm:4});
  k.tube("brass",[[5.274,y+.005,-1.062],[5.272,y+.005,-1.091]],.0053,9,{tint:C.brass,lm:2});
  flatPaper(R,4.86,y,-1.449,.04,.16,.078,repairSlip);
}

// A card to take away and a few practical notes for a new tenant.
export function moveIn(R:RoomSet){
  const k=R.k, Y=.91;
  flatPaper(R,3.015,Y,-4.811,-.084,.216,.28,notice("Moving in",[
    "Water and heat included","Electricity averages $60 a month","Internet billed separately",
    "Basement laundry takes quarters","Stop on the corner, two minutes on foot",
    "Bus downtown every fifteen minutes","Grocery store two blocks away"
  ]),.002,1900);
  flatPaper(R,3.523,Y,-4.603,-.093,.216,.28,(g,w,h)=>{
    g.fillStyle="#f8f6e8";g.fillRect(0,0,w,h);g.textAlign="left";g.textBaseline="middle";
    g.fillStyle="#364960";g.fillRect(0,0,w,.194*h);g.fillStyle=paper;
    fit(g,"Bank statement",w*.081,h*.106,w*.86,h*.081,SERIF,"700");
    g.fillStyle=ink;
    fit(g,"Checking account ending in 0421",w*.079,.258*h,.86*w,.043*h,"Arial","700");
    const rows=[["Opening balance","$4,129.28"],["Payroll deposit","$2,125.40"],["Withdrawals","−$1,770.00"],["Card payments","−$516.12"],["Closing balance","$3,968.56"]];
    rows.forEach(([label,n],i)=>{
      const y=(.371+.098*i)*h;
      g.fillStyle=i===4?"#c5dce1":"#bfc4bf";g.fillRect(.06*w,(i===4?-.036:-.048)*h+y,.88*w,h*(i===4?.082:.003));
      g.fillStyle=ink;g.textAlign="left";fit(g,label,.079*w,y,.478*w,.041*h,SERIF);
      g.textAlign="right";fit(g,n,.91*w,y,.355*w,.039*h,"Arial","700");
    });
    g.textAlign="left";fit(g,"Monthly summary   /   Page 1 of 1",.079*w,.924*h,.86*w,h*.035,"Arial");
  },.002);
  flatPaper(R,3.859,Y,-4.694,.082,.102,.056,notice("Mr. Patel",["Maple Street Apartments","207-555-0142"]),.008,2600);
  // A note on a square of paper held by a magnet.
  k.at(8.491,1.423,-6.1642,0,()=>{
    k.rect("pic",[-.086,0,0],[.172,0,0],[0,.144,0],{pic:R.pic(.172,.144,(g,w,h)=>{
      g.fillStyle="#f8eaca";g.fillRect(0,0,w,h);g.textAlign="center";g.textBaseline="middle";
      g.fillStyle="#29446a";
      ["Coffee on Sunday?","2 o’clock","Rita   ·   2C"].forEach((t,i)=>fit(g,t,w/2,(.32+i*.24)*h,.91*w,.172*h,hand));
    },1700),lm:7,noCast:true});
    k.tube("lacquer",[[.012,.133,-.001],[.012,.133,.008]],.013,9,{tint:C.madder,lm:2});
  });
}
