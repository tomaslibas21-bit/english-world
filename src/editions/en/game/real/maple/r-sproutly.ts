// Wednesday, week one. Tyler keeps the priorities in sight when he talks to the team.
import { rng } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HAND, SANS, SCRIPT, fit, plaque } from "@/game/real/rooms/letters";
import { clock, face } from "@/game/real/rooms/office";
import { laptop, pot, WHITE } from "@/game/real/rooms/furniture";
import { snake, aloe } from "@/game/real/rooms/greens";

const pine="#24493b", charcoal=hex("#26302d"), oak=hex("#936c47");
const group = [
  ["Leaf ID","Window light","Herb kits","Voice alerts","Pet safe?","Ask a gardener","Winter mode","Plant swap","Care tips"],
  ["Soil tests","Try basil","Sensor v2","Save water","Photo log","Plant names","Light meter","Gift codes","Local farms"],
  ["Bug reports","Code","Ben","Customer emails","Sales","Rachel","Print deck","Payroll","8 a.m.?"],
  ["Investor slides","Friday at noon","Budget","Launch party","Newsletter photo","Kevin","Cake order","Invite list","Party lights"],
];
const paper=["#ead98d","#ecd8ac","#eeeea4","#eba794","#f2ca8b","#cadb99","#edb392"];

// Leave a strip below the grid for the real, curled notes on the frame.
export const notes:Draw=(g,w,h)=>{
  const random=rng(60);
  g.fillStyle="#f1eee4";g.fillRect(0,0,w,h);
  for(let i=0;i<1400;i++){g.fillStyle="rgba(110,79,51,.028)";g.fillRect(random()*w,random()*h,3,2);}
  g.fillStyle=pine;g.textAlign="left";g.textBaseline="middle";
  fit(g,"Ideas",w*.045,h*.094,w*.33,h*.134,HAND);
  fit(g,"Launch",w*.552,h*.094,w*.359,h*.134,HAND);
  g.strokeStyle="#929882";g.lineWidth=h*.0031;
  g.beginPath();g.moveTo(w*.502,h*.046);g.lineTo(w*.499,h*.902);g.stroke();
  g.textAlign="center";
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    const t=group[j][i],s=w*(j===3 && i<=1?.068:.052+.01*random());
    const x=(j*.25+.049+(i%3)*.075+(random()-.5)*(j===3?.005:.015))*w,y=(.265+Math.floor(i/3)*.221+(random()-.5)*.036)*h;
    // A few ideas have already been taken down. Two marker sketches remain.
    if(["Voice alerts","Herb kits","Care tips","Sensor v2","Payroll","Sales","8 a.m.?"].includes(t)){
      if(t==="Herb kits"||t==="Sensor v2"){
        g.save();g.translate(x,y);g.scale(s,s);
        g.strokeStyle="#4a7662";g.lineWidth=.024;
        if(t==="Sensor v2"){
          g.rotate(.16);
          g.beginPath();g.roundRect(-.104,-.172,.208,.324,.045);g.stroke();
          g.beginPath();g.arc(0,-.076,.042,0,Math.PI*2);g.stroke();
          for(const q of [-1,1]){
            g.beginPath();g.moveTo(q*.056,.15);g.lineTo(q*.054,.37);g.stroke();
          }
          for(const r of [.19,.276]){
            g.beginPath();g.arc(0,-.08,r,-2.33,-.82);g.stroke();
          }
        }else{
          g.beginPath();g.moveTo(-.22,.04);g.lineTo(.22,.04);g.lineTo(.15,.35);
          g.lineTo(-.14,.36);g.closePath();g.moveTo(0,.12);g.lineTo(.04,-.23);g.stroke();
          for(const q of [-1,1]){
            g.beginPath();g.ellipse(.135*q,q===1?-.22:-.128,.17,.071,-q*.56,0,7);g.stroke();
          }
        }
        g.restore();
      }
      continue;
    }
    g.save();g.translate(x,y);g.rotate((random()-.5)*.214);
    g.fillStyle="rgba(66,49,21,.18)";g.fillRect(-s*.5+s*.021,-s*.5+s*.043,s,s);
    g.fillStyle=j===3 && i<2 ? "#f8d266" : j===3 && (i===3||i===4) ? "#c7ddca" : paper[Math.floor(random()*paper.length)];g.fillRect(-s/2,-s/2,s,s);
    g.fillStyle="rgba(255,255,255,.19)";g.fillRect(-s/2,-s/2,s,s*.19);
    g.fillStyle="#293336";const lines=t==="Friday at noon"?["Friday","at noon"]:t.length>9?t.split(/ (?=\S+$)/):[t];
    lines.forEach((v,a)=>fit(g,v,0,s*.276*(a-(lines.length-1)/2),s*.912,s*.25,HAND));
    if(j===3&&i<=1){
      g.strokeStyle="#b03924";g.lineWidth=s*.027;
      g.beginPath();g.moveTo(-.33*s,.307*s);g.lineTo(.34*s,.275*s);g.stroke();
    }else if(j===0&&[1,4,8].includes(i)){
      g.fillStyle=pine;fit(g,"✓",s*.344,s*.315,s*.265,s*.27,HAND);
    }
    g.restore();
  }
  g.lineWidth=h*.006;g.strokeStyle="#a03d26";g.lineCap="round";
  g.beginPath();g.ellipse(.836*w,.261*h,.088*w,.125*h,-.038,.39,6.73);g.stroke();
  g.beginPath();g.moveTo(.706*w,.09*h);g.quadraticCurveTo(.74*w,.082*h,.765*w,.15*h);
  g.lineTo(.747*w,.152*h);g.moveTo(.765*w,.15*h);g.lineTo(.756*w,.113*h);g.stroke();
};

export const roster:Draw=(g,w,h)=>{
  g.fillStyle="#ece7d9";g.fillRect(0,0,w,h);
  g.fillStyle=pine;g.textBaseline="middle";g.textAlign="left";
  fit(g,"Sproutly",.056*w,.152*h,w*.29,h*.188,SCRIPT);
  fit(g,"Week one   /   Wednesday",w*.597,h*.142,w*.334,h*.066,SANS,"800");
  const jobs=[
    ["Tyler","Founder","Investor slides","Friday at noon"],
    ["Rachel","Sales","Budget","Payroll & snacks"],
    ["Kevin","Marketing","Launch party","Newsletter photo"],
    ["Ben","Developer","Code","Bug reports"],
  ];
  jobs.forEach(([name,job,a,b],i)=>{
    const x=w*(.053+.226*i);
    g.fillStyle=i%2?"#f5e3b1":"#d6dfcb";g.fillRect(x,.314*h,w*.215,h*.494);
    g.fillStyle=pine;
    fit(g,name,x+w*.014,h*.412,w*.185,h*.085,SANS,"900");
    fit(g,job,x+w*.014,h*.507,w*.185,h*.061,SANS,"700");
    g.fillStyle="#423825";fit(g,a,x+w*.014,h*.645,w*.185,h*.065,HAND);fit(g,b,x+w*.014,h*.737,w*.185,h*.065,HAND);
  });
  g.fillStyle="#77502e";fit(g,"Brad   /   Sales & ping-pong",w*.057,h*.902,w*.407,h*.064,HAND);
  fit(g,"Wi-Fi   /   Best employee",w*.598,h*.902,w*.355,h*.064,HAND);
};

function inbox(heading:string,rows:string[],dark=false):Draw {
  return (g,w,h)=>{
    g.fillStyle=dark?"#1b2c2a":"#e4e6dc";g.fillRect(0,0,w,h);g.textAlign="left";g.textBaseline="middle";
    g.fillStyle="#293b3b";g.fillRect(0,0,w,.085*h);
    for(let i=0;i<3;i++){g.beginPath();g.arc(.042*w+.03*w*i,.042*h,.014*h,0,7);g.fillStyle=["#cf674c","#e2b14e","#78a66d"][i];g.fill();}
    g.translate(0,h*.085);g.scale(1,.915);
    g.fillStyle=pine;g.fillRect(0,0,w,h*.227);g.fillStyle="#fbf8e9";
    fit(g,heading,w*.058,h*.116,w*.888,h*.109,SANS,"800");
    rows.forEach((t,i)=>{
      const y=h*(.228+i*.752/rows.length);
      g.fillStyle=i%2?"#76916a1c":"#ffffff26";g.fillRect(0,y,w,h*.752/rows.length);
      g.fillStyle=i===0?"#cc6b3e":"#557868";g.beginPath();
      g.arc(.059*w,y+h*.38/rows.length,.018*w,0,7);g.fill();
      g.fillStyle=dark?i===0?"#f9b9a2":"#dce2c9":pine;
      fit(g,t,w*.105,y+h*.38/rows.length,w*.85,h*.386/rows.length,SANS,"700");
    });
  };
}
export const incident=inbox("Bug reports",["#12   Duplicate alerts","Cactus   ·   Water me!","1,000,000 messages","Ben   /   Check the code","Roll back update","Notify customers"],true);
export const mail=inbox("Customer emails",["Today   /   Support","Too many texts","Pause alerts?","My plant is fine","Can you help?"]);
// Kevin has used a sketch of Wi-Fi until someone sends a photograph.
export const newsletter:Draw=(g,w,h)=>{
  g.fillStyle="#f8f2de";g.fillRect(0,0,w,h);
  g.fillStyle=pine;g.fillRect(0,0,w,h*.24);
  g.fillStyle="#fbf8e9";g.textBaseline="middle";g.textAlign="left";
  fit(g,"Newsletter",w*.045,h*.127,w*.56,h*.17,SANS,"900");
  g.textAlign="right";fit(g,"Kevin",w*.95,h*.13,w*.25,h*.11,HAND);
  g.fillStyle=pine;g.textAlign="left";
  fit(g,"Launch party",w*.05,h*.38,w*.53,h*.11,SANS,"900");
  for(const [i,t] of ["Marketing","Order cactus cake","Check guest list"].entries())
    fit(g,t,w*.05,h*(.558+i*.136),w*.535,h*.085,SANS,"700");
  g.save();g.translate(w*.786,h*.538);g.rotate(-.083);g.scale(h,h);
  const oval=(x:number,y:number,a:number,b:number,c:string,r=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
  };
  g.fillStyle="#e4b580";g.fillRect(-.225,-.223,.45,.444);
  oval(0,.175,.146,.043,"#a4734d");
  oval(0,.114,.104,.081,"#747270");oval(0,.058,.099,.034,"#a23229");
  oval(0,-.045,.139,.118,"#88817b");
  for(const side of [-1,1]){
    oval(side*.126,-.08,.054,.096,"#4c4541",-side*.49);
    oval(side*.052,-.057,.017,.02,"#29292a");
    oval(side*.046,-.066,.005,.006,"#fff");
    oval(side*.033,.008,.058,.055,"#e7dccc");
    oval(side*.09,.148,.055,.034,"#e7dccc");
  }
  oval(0,-.006,.032,.021,"#302929");g.restore();
  g.fillStyle="#94402b";g.textAlign="center";fit(g,"Photo needed",w*.795,h*.877,w*.36,h*.105,HAND);
};
export const slides=inbox("Sproutly   /   Investors",["01    A plant that talks","02    Soil sensors","03    Monthly sales","04    Customer stories","Draft   /   Friday at noon"]);
const code:Draw=(g,w,h)=>{
  g.fillStyle="#152632";g.fillRect(0,0,w,h);
  g.fillStyle="#254354";g.fillRect(0,0,w,.185*h);
  g.fillStyle="#c7e4da";g.textBaseline="middle";g.textAlign="left";
  fit(g,"Ben   /   Plant alerts",.066*w,.099*h,.832*w,.108*h,SANS,"800");
  const rows=["if (soil.dry) {","queueReminder(plant)","recordLastAlert()","}"];
  rows.forEach((v,i)=>{
    const y=h*(.293+.13*i);g.fillStyle="#8399a2";
    fit(g,String(27+i),.04*w,y,w*.118,h*.07,"monospace","500");
    g.fillStyle=["#ebbf89","#8fceb1","#cac6ef","#ebbf89"][i];
    fit(g,v,w*((i===0||i===3) ? .154 : .228),y,w*.731,h*.083,"monospace","600");
  });
  g.fillStyle="#193c3f";g.fillRect(0,h*.794,w,h*.206);
  g.fillStyle="#b6e2bb";fit(g,"41 passed",w*.068,h*.897,w*.426,h*.104,SANS,"800");
  g.fillStyle="#ff987e";fit(g,"1 failed",w*.638,h*.897,w*.317,h*.104,SANS,"800");
};

export function ben(R:RoomSet,x:number,y:number) {
  // Two small portrait panels share the existing monitor stand.
  const k=R.k;
  k.box("steel",x,y+.294,.127,1.013,.028,.021,{tint:charcoal,lm:3,skip:""});
  for(const s of [-1,1]){
    k.box("steel",x+s*.467,y+.272,.154,.034,.064,.057,{tint:charcoal,lm:3,skip:""});
    k.at(x+s*.467,y,.195,-s*.186,()=>{
      k.box("lacquer",0,.111,0,.252,.411,.026,{tint:charcoal,bevel:.005,lm:5,skip:""});
      k.rect("pic-lit",[-.118,.122,.014],[.236,0,0],[0,.387,0],{pic:R.pic(.236,.387,s<0?incident:mail,984),tint:[.46,.51,.5],lm:.4,noCast:true});
    });
  }
  return code;
}

export function workPhone(R:RoomSet) {
  const k=R.k;
  k.box("lacquer",0,0,0,.074,.009,.15,{tint:charcoal,lm:3,bevel:.003});
  k.rect("pic-lit",[-.032,.0096,.069],[.064,0,0],[0,0,-.138],{pic:R.pic(.064,.138,inbox("Sproutly",["6 p.m.","Cactus alert","Water me!","Water me!","Water me!"],true),1980,"sprout-phone"),tint:[.53,.61,.55],lm:.4,noCast:true});
}

export function notices(R:RoomSet) {
  R.wall("back",()=>clock(R,12.90,3.928,.24,{rim:charcoal,face:face(6,0)}));
  // The dog sleeps on the floor under his own name card.
  R.k.at(-8.4,.729,6.968,0,()=>{
    R.k.rect("pic",[.236,0,0],[-.472,0,0],[0,.154,0],{pic:R.pic(.472,.154,plaque("Quiet · Wi-Fi asleep",pine,"#fff8df",{font:SANS,wt:"800",size:.37}),642),lm:8,noCast:true});
  });
}

// The iron anchors on the west wall carry the nursery's hanging shelves.
export function nursery(R:RoomSet) {
  const k=R.k;
  k.at(-11,0,3,Math.PI/2,()=>{
    for(const s of [-1,1]){
      k.box("steel",s*1.8,2.4,.05,.068,.11,.1,{tint:charcoal,lm:4,skip:"n"});
      for(const depth of [.104,.479]){
        k.tube("steel",[[s*1.8,2.456,.09],[s*1.436,2.22,depth],[s*1.436,.798,depth]],.009,6,{tint:charcoal,lm:3});
        for(const y of [.799,1.57])k.lathe("brass",s*1.436,y,depth,[[.022,0],[.022,.026],[.014,.028]],9,{tint:hex("#bb945c"),lm:2});
      }
    }
    for(const [row,y] of [.827,1.598].entries()){
      k.box("oak",0,y,.294,3.054,.049,.491,{tint:oak,lm:8,bevel:.004,skip:""});
      for(let j=0;j<6;j++){
        const x=-1.108+j*.442, z=.269+.04*Math.sin(j+row);
        pot(k,x,z,.103,.155,j%3===0?WHITE:j%3===1?charcoal:hex("#88917d"),{y:y+.049,mat:"gloss"});
        if((j+row)%2)snake(k,x,y+.193,z,.334+.075*(j%3),2+j+row*6);
        else aloe(k,x,y+.193,z,.202+(j%3)*.013,j+row*6);
      }
    }
    k.rect("pic",[-1.28,2.302,.003],[2.56,0,0],[0,.54,0],{pic:R.pic(2.56,.54,plaque("Plant Care Lab",pine,"#f4f3df",{font:SANS,size:.489}),232),lm:8,noCast:true});
  });
  R.solids.push([-11,1.2,-10.25,4.8]);
}

export function kettle(R:RoomSet) {
  const k=R.k;
  k.lathe("brushed",0,0,0,[[.091,0],[.092,.014],[.096,.18],[.075,.23],[0,.23]],16,{tint:hex("#b7bab1"),lm:6});
  k.lathe("lacquer",0,.228,0,[[.083,0],[.068,.022],[.027,.023],[.02,.04],[0,.041]],16,{tint:charcoal,lm:4});
  k.tube("lacquer",[[.071,.184,0],[.142,.177,0],[.156,.128,0],[.144,.053,0],[.093,.041,0]],.013,7,{tint:charcoal,lm:4});
  k.tube("brushed",[[-.072,.143,0],[-.103,.174,.019],[-.132,.219,.066]],.021,10,{tint:hex("#d4d7d1"),lm:4});
}

// Print on the original glass. Keep the screen, hinge and keyboard together.
export function page(R:RoomSet,x:number,y:number,z:number,turn:number,draw:Draw) {
  const k=R.k,start=k.pieces.length;
  laptop(k,x,y,z,turn);
  k.at(x,y,z,turn,()=>{
    k.box("brushed",0,.009,-.104,.286,.012,.014,{tint:charcoal,lm:3,bevel:.002});
    // A slim edge joins the two faces of the lid.
    const a=1.92, t=(v:number,d:number,u:number):[number,number,number]=>[u,.013+Math.sin(a)*v,-.105+Math.cos(a)*v+d];
    for(const s of [-1,1])k.grid("brushed", [.006,.205].map(v=>[t(v,0,s*.15),t(v,-.004,s*.15)]),{tint:charcoal,lm:4,flip:s<0});
    k.grid("brushed", [0,-.004].map(d=>[t(.205,d,-.15),t(.205,d,.15)]),{tint:charcoal,lm:4});
    for(let i=0;i<4;i++)k.rect("lacquer",[-.128,.014,.011-i*.022],[.255,0,0],[0,0,-.018],{tint:hex("#50565c"),lm:2,noCast:true,pc:true});
  });
  const screen=k.pieces.slice(start).find(p=>p.mat==="glow");
  if(!screen)return;
  const pic=R.pic(.287,.188,draw,1120);
  screen.mat="pic-lit";screen.o.pic=pic;screen.o.tint=[.36,.39,.38];
  screen.uv=screen.st.map((v,i)=>pic[i%2]+v*(pic[i%2+2]-pic[i%2]));
}

export function printOut(R:RoomSet) {
  const lines=["Investor slides","Launch party","Newsletter photo"];
  const k=R.k;
  for(let i=0;i<3;i++){
    const x=3.85+i*.1,z=2.38+(i%2)*.06;
    k.rect("pic",[x-.037,.7846,z+.037],[.074,0,0],[0,0,-.074],{pic:R.pic(.074,.074,(g,w,h)=>{
      g.fillStyle=["#f1dea0","#f8efdb","#ebb494"][i];g.fillRect(0,0,w,h);
      g.fillStyle=pine;g.textAlign="center";g.textBaseline="middle";
      lines[i].split(" ").forEach((t,j)=>fit(g,t,w*.5,h*(.35+j*.32),w*.9,h*.29,HAND));
    },1680),lm:4,noCast:true});
  }
}

// The other side of the rolling board has this week's deadlines.
export const calendar:Draw=(g,w,h)=>{
  g.fillStyle="#fbfbf8";g.fillRect(0,0,w,h);
  g.textBaseline="middle";g.textAlign="left";
  g.fillStyle="#293a34";
  fit(g,"This week",.063*w,.105*h,.41*w,.146*h,HAND);
  g.strokeStyle="#4a5855";g.lineWidth=.004*h;
  g.beginPath();g.moveTo(.052*w,.191*h);g.lineTo(.937*w,.184*h);g.stroke();
  const dates=[
    ["Wed","6 p.m.","Launch check"],
    ["","9 p.m.?","Paid overtime"],
    ["Thu","8 a.m.?","Touch base"],
    ["Fri","Noon","Slides due"],
    ["","2 p.m.","Investors arrive"],
  ];
  dates.forEach(([day,time,task],i)=>{
    const y=h*(.278+i*.152);
    g.fillStyle=i===3?"#b23a2d":"#22634f";fit(g,day,.06*w,y,.17*w,.115*h,HAND);
    g.fillStyle=i===3?"#b23a2d":"#29497a";fit(g,time,.266*w,y,.21*w,.1*h,HAND);
    g.fillStyle=i===3?"#b23a2d":"#272e33";fit(g,task,.527*w,y,.444*w,.108*h,HAND);
  });
  g.strokeStyle="#b23a2d";g.lineWidth=.008*h;
  g.beginPath();g.moveTo(.255*w,.8*h);g.quadraticCurveTo(.474*w,.818*h,.806*w,.787*h);g.stroke();
};

// Glass drinks jars with narrow paper labels round their bellies.
export function kombucha(R:RoomSet,y:number) {
  const k=R.k;
  for(const [i,name] of ["Cranberry","Apple","Ginger"].entries()){
    const color=["#8a2937","#d0a151","#e2bf7b"][i];
    k.at(-.42+.27*i,y,-.22+(i%2)*.05,0,()=>{
      k.lathe("gloss",0,.008,0,[[.089,0],[.098,.013],[.098,.239],[0,.24]],20,{tint:hex(color),lm:8});
      k.lathe("pane",0,0,0,[[.091,0],[.106,.013],[.106,.241],[.094,.265]],20,{lm:.4,noCast:true});
      k.lathe("brushed",0,.237,0,[[.093,0],[.109,.002],[.109,.022],[.099,.034],[.102,.044],[.101,.062],[.017,.064],[.014,.083],[0,.083]],20,{tint:hex("#bcc2be"),lm:6});
      k.grid("pic",[.119,.179].map(h=>Array.from({length:9},(_,j):[number,number,number]=>{
        const angle=(j-4)*.188;
        return [.108*Math.sin(angle),h,.108*Math.cos(angle)];
      })),{pic:R.pic(.162,.06,(g,w,h)=>{
        g.scale(w/180,h/66);g.fillStyle="#f1e4c4";g.fillRect(0,0,180,66);
        g.fillStyle=["#843347","#485830","#a45125"][i];g.fillRect(0,0,180,6);g.fillRect(0,60,180,6);
        g.textBaseline="middle";g.textAlign="center";fit(g,"HARBOR  •  KOMBUCHA",90,18,159,12,SANS,"800");
        g.fillStyle="#2a332c";fit(g,name,90,42,158,28,"Georgia","bold");
      },1680),lm:7,noCast:true});
      k.tube("brass",[[0,.054,.096],[0,.054,.143],[0,.035,.149]],.011,8,{tint:hex("#ae8855"),lm:4});
      k.box("lacquer",0,.063,.131,.014,.032,.018,{tint:charcoal,lm:3,bevel:.003});
    });
  }
}
