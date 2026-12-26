// The Harborview keeps the brass keys and pigeonholes. Guests get cards in little paper sleeves.
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { fit, HAND, SERIF, SANS } from "@/game/real/rooms/letters";
import { keys, monitor, papers, pens, program } from "@/game/real/rooms/office";
import { imprint, terminal } from "./r2-lettering";
import { cardReader } from "@/game/real/rooms/halls";
import { framed, till } from "@/game/real/rooms/furniture";
import { bell } from "@/game/real/rooms/stay";
import { HARBOR as C } from "./in-parts";
import { dish } from "@/game/real/rooms/shapes2";
import { rng, type V3, type Kit } from "@/game/real/kit";

const blue = "#203643", paper = "#f4ead6", gold = "#b58b51";
function stationery(title: string, lines: string[], dark = false): Draw {
  return (g,w,h) => {
    g.fillStyle = dark ? blue : paper;
    g.fillRect(0,0,w,h);
    g.strokeStyle = gold;
    g.lineWidth = .006*w;
    g.strokeRect(.025*w,.025*w,.95*w,h-.05*w);
    g.textBaseline = "middle"; g.textAlign = "center";
    g.fillStyle = dark ? "#f6d69d" : blue;
    fit(g,title,w/2,.143*h,.86*w,.121*h,SERIF,"700");
    g.fillStyle = gold;
    g.fillRect(.31*w,.225*h,.38*w,.006*h);
    lines.forEach((s,i) => {
      g.fillStyle = dark ? paper : blue;
      fit(g,s,w/2,h*(.27+.66*(i+.5)/lines.length),.895*w,.53*h/lines.length,SANS,"700");
    });
  };
}

const guestCard:Draw=(g,w,h)=>{
  g.fillStyle=blue;g.fillRect(0,0,w,h);
  g.strokeStyle=gold;g.lineWidth=w*.004;g.strokeRect(.021*w,.031*h,.958*w,.938*h);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#f1ca8c";
  fit(g,"Guest Wi-Fi",w*.5,h*.135,w*.886,.125*h,SERIF,"bold");
  g.fillStyle=paper;g.textAlign="left";
  for(const [j,label] of ["Network","Password"].entries()){
    const y=h*(.291+.141*j);
    fit(g,label,w*.072,y,w*.268,h*.082,SANS,"500");
    fit(g,["Harborview Guest","harborview"][j],w*.37,y,w*.57,h*.098,SANS,"700");
  }
  g.fillStyle=gold;g.fillRect(.071*w,h*.548,w*.858,h*.005);
  g.textAlign="center";g.fillStyle="#f1ca8c";
  fit(g,"Breakfast included",w*.5,h*.657,w*.834,.102*h,SERIF,"bold");
  g.fillStyle=paper;fit(g,"6:30–10 a.m.   ·   Harbor Room",w*.5,h*.792,w*.864,h*.087,SANS,"bold");
  fit(g,"First floor",w*.5,h*.901,w*.75,h*.074,SANS);
};

const services:Draw=(g,w,h)=>{
  g.fillStyle=paper;g.fillRect(0,0,w,h);
  g.strokeStyle=gold;g.lineWidth=.004*w;g.strokeRect(.021*w,.031*h,.958*w,.938*h);
  g.textBaseline="middle";g.textAlign="center";g.fillStyle=blue;
  fit(g,"Guest services",.5*w,.141*h,.85*w,.124*h,SERIF,"bold");
  for(const [j,[a,b]] of [
    ["Check-in","3 p.m."],["Check-out","11 a.m."],["Late check-out","Ask us"],
    ["Noon   Free","2 p.m.   $30"],["Parking","$15 a night"]
  ].entries()){
    const y=h*(.291+.141*j);
    if(j===0||j===2||j===4){g.fillStyle=gold;g.fillRect(.066*w,y-.073*h,.868*w,.004*h);}
    g.fillStyle=j===3?"#775026":blue;
    g.textAlign="left";fit(g,a,w*.087,y,.5*w,.089*h,SANS,j===3?"600":"500");
    g.textAlign="right";fit(g,b,w*.913,y,.386*w,.089*h,SANS,"700");
  }
};

// Two pieces of salt-glazed stoneware with bands of cobalt and a wave band.
export function decoratePot(R:RoomSet,light:boolean){
  const k=R.k,p=k.pieces[k.pieces.length-1];
  const pic=R.pic(.69,.30,(g,w,h)=>{
    const ink=light?"#2d4d74":"#ddb97c";
    g.fillStyle=light?"#e3d8bd":"#31505e";g.fillRect(0,0,w,h);
    g.strokeStyle=ink;g.fillStyle=ink;
    for(const y of [.23,.27,.54,.719,.754])g.fillRect(0,y*h,w,h*.017);
    for(let i=0;i<10;i++){
      const x=w*i/10;
      g.beginPath();g.moveTo(x,h*.416);
      g.bezierCurveTo(x+w*.04,h*.22,x+w*.055,h*.60,x+w*.1,h*.416);
      g.lineWidth=h*.018;g.stroke();
      g.beginPath();g.arc(x+w*.045,h*.392,h*.019,0,Math.PI*2);g.fill();
    }
  },690);
  imprint(p,pic);
  p.mat="pic-gloss";
}

const registration: Draw = (g,w,h) => {
  g.fillStyle = "#fffaf0"; g.fillRect(0,0,w,h);
  g.fillStyle = blue; g.textAlign = "center"; g.textBaseline = "middle";
  fit(g,"Harborview Hotel",w*.5,h*.085,.92*w,.086*h,SERIF,"700");
  fit(g,"GUEST REGISTRATION",w*.5,h*.157,.83*w,.039*h,SANS,"800");
  g.textAlign = "left";
  for (const [i,t] of ["Last name","First name","Nights","Photo ID  /  Passport","Credit or debit card","Signature"].entries()) {
    const y = (.26+i*.102+(i===5?.13:0))*h;
    fit(g,t,.07*w,y,.86*w,.041*h,SANS,"700");
    g.fillRect(.07*w,y+.05*h,.86*w,.003*h);
  }
  g.textAlign = "center";
  fit(g,"Incidentals   ·   $50 hold per night",.5*w,.776*h,.9*w,.034*h,SANS);
  fit(g,"or a $100 cash deposit",.5*w,.818*h,.9*w,.034*h,SANS);
};

export function checkIn(R: RoomSet) {
  const k = R.k, top = 1.08, P = Math.PI;
  const form = R.pic(.21,.297,registration,1550);
  const scr = R.pic(.52,.3,program(3,{bar:blue,title:"Harborview Hotel   /   Reservations"}),820);
  const requests = R.pic(.52,.3,(g,w,h)=>{
    g.fillStyle=blue; g.fillRect(0,0,w,h);
    g.textBaseline="middle"; g.textAlign="left"; g.fillStyle=paper;
    fit(g,"Harborview    /    Guest requests",w*.045,h*.086,w*.92,h*.085,SANS,"800");
    const rows=[["Maintenance","Air conditioning","In progress"],["Maintenance","Hot water","Open"],
      ["Maintenance","TV","Done"],["Housekeeping","Minibar","Open"],["Front desk","Earplugs","Done"],
      ["Housekeeping","Extra pillow","Done"],["Front desk","New key card","Done"]];
    rows.forEach((row,i)=>{
      const y=h*(.16+.12*i);
      g.fillStyle=i%2?"#e0e6ea":"#faf8f3"; g.fillRect(0,y,w,.12*h);
      row.forEach((s,j)=>{
        g.fillStyle=j===2?(s==="Done"?"#376449":"#965324"):blue;
        fit(g,s,w*[.045,.39,.76][j],y+.06*h,w*(j===2?.21:.313),h*.059,SANS,"700");
      });
    });
  },890);
  monitor(k,-.78,top,-4.72,P+.25,{pic:scr}); keys(k,-.42,top,-4.98,P+.1);
  monitor(k,3.02,top,-4.75,P-.2,{pic:requests}); keys(k,2.62,top,-5,P);
  till(k,.95,top,-4.72,P);
  // Leather blotter, a fountain pen and the form with its signature line nearest the guest.
  k.box("leather",.033,top,-4.25,.752,.006,.44,{tint:hex("#59332a"),lm:15,bevel:.002});
  for (const z of [-4.448,-4.052]) k.box("brass",.033,top+.006,z,.72,.001,.002,{tint:C.brass,lm:4,noCast:true});
  k.at(.354,top+.012,-4.24,-.1,()=>{
    k.tube("lacquer",[[0,0,-.077],[0,0,.048]],.006,9,{tint:C.iron,lm:3});
    k.tube("brass",[[0,0,.048],[0,0,.066]],t=>.006-.005*t,9,{tint:C.brass,lm:3});
    k.tube("brass",[[0,0,-.043],[0,0,-.038]],.0065,9,{tint:C.brass,lm:3});
  });
  papers(k,.19,top+.006,-4.24,.06,4,{pic:form}); pens(k,.51,top,-4.34,C.brass);
  papers(k,2.02,top,-4.45,-.1,3,{pic:form,seed:3});
  terminal(R,"READY",()=>cardReader(k,1.22,top,-4.3,.15)); bell(k,1.5,top,-4.28);
  k.at(-.257,top+.006,-4.27,.09,()=>{
    k.box("leather",0,0,0,.094,.006,.132,{tint:C.navy,lm:8,bevel:.002});
    k.rect("pic",[-.046,.0063,.065],[.092,0,0],[0,0,-.13],{lm:8,pic:R.pic(.092,.13,(g,w,h)=>{
      g.fillStyle="#182d46"; g.fillRect(0,0,w,h);
      g.textBaseline="middle"; g.textAlign="center"; g.fillStyle="#e8c98d";
      fit(g,"PASSPORT",w/2,.2*h,.88*w,.124*h,SERIF,"700");
      g.strokeStyle=g.fillStyle; g.lineWidth=w*.011;
      for (const a of [1,.59,.12]) {
        g.beginPath(); g.ellipse(.5*w,.51*h,w*.219*a,w*.219,0,0,2*Math.PI); g.stroke();
      }
      for (const t of [-1,0,1]) g.fillRect(w*.308,h*.51+t*.066*h,.384*w,.009*h);
    },1920)});
  });
  k.at(-.25,top+.006,-4.126,-.13,()=>{
    k.box("gloss",0,0,0,.086,.001,.054,{tint:C.fir,lm:4});
    k.rect("pic",[-.043,.0013,.027],[.086,0,0],[0,0,-.054],{lm:6,pic:R.pic(.086,.054,(g,w,h)=>{
      g.fillStyle="#26483e"; g.fillRect(0,0,w,h);
      g.textAlign="right"; g.textBaseline="middle"; g.fillStyle=paper;
      fit(g,"CREDIT",.929*w,.24*h,.62*w,.18*h,SANS,"700");
      fit(g,"••••   ••••   ••••   0124",.93*w,.804*h,.87*w,.143*h,SANS);
      g.fillStyle="#d7ae63"; g.fillRect(.12*w,.29*h,.155*w,.206*h);
    },1780)});
  });
  // A second key under the first, the room in ink on the sleeve.
  const key = R.pic(.086,.054,(g,w,h)=>{
    g.fillStyle=blue;g.fillRect(0,0,w,h);
    g.strokeStyle="#cda263";g.lineWidth=.014*w;
    for(let i=0;i<5;i++){
      g.beginPath();g.moveTo(-2,h*(.78+.045*i));
      g.bezierCurveTo(w*.37,h*(.37+.079*i),w*.73,h*(.97+.026*i),w+2,h*(.426+.069*i));g.stroke();
    }
    g.textBaseline="middle";g.textAlign="center";g.fillStyle=paper;
    fit(g,"Harborview",w*.5,h*.215,w*.882,h*.238,SERIF,"bold");
    fit(g,"KEY CARD",w*.501,h*.465,w*.77,h*.15,SANS,"700");
  },2390);
  k.at(-.115,top+.006,-4.23,-.14,()=>{
    k.box("paper",0,0,0,.112,.002,.146,{tint:C.cream,lm:8});
    k.rect("pic",[-.056,.0024,.073],[.112,0,0],[0,0,-.146],{lm:9,pic:R.pic(.112,.146,(g,w,h)=>{
      stationery("",[])(g,w,h);
      g.fillStyle=blue; fit(g,"ROOM",w/2,h*.669,w*.64,h*.071,SANS,"700");
      fit(g,"412",w/2,h*.83,w*.7,h*.235,HAND);
    },1800)});
    for (const i of [0,1]) k.at(-.005*i,.0026+i*.0017,-.015-i*.017,.12*i,()=>{
      k.box("gloss",0,0,0,.086,.0015,.054,{tint:C.chalk,lm:5});
      k.rect("pic",[-.043,.0017,.027],[.086,0,0],[0,0,-.054],{pic:key,lm:7});
    });
  });
  const tent = (x:number,z:number,print:Draw) => {
    const w=.43,h=.28;
    k.at(x,top,z,x<0?.12:-.12,()=>{
      k.box("oak",0,0,0,w+.03,.026,.13,{tint:C.walnut,lm:6,bevel:.005});
      k.box("brass",0,.026,0,w+.012,h+.01,.012,{tint:C.brass,lm:5,bevel:.003});
      k.rect("pic",[-w/2,.031,.0066],[w,0,0],[0,h,0],{lm:12,pic:R.pic(w,h,print,1290)});
    });
  };
  tent(-.78,-4.205,guestCard);
  tent(.826,-4.206,services);
  tent(-1.54,-4.27,stationery("Nightly rates",["Queen   $129      King   $159","Two queens   $179","Ocean view   +$20 per night","Plus tax   ·   All rooms non-smoking"]));
  tent(2.69,-4.26,stationery("Concierge",["Luggage storage   ·   Taxis","Wake-up calls   ·   Extra towels","Room service until 10 p.m.","Gym   ·   Floor 2   ·   Open 24 hours"],true));
}

// A two-masted schooner on its way home, painted for the mantel.
const schooner: Draw = (g,w,h)=>{
  g.save(); g.scale(w/1000,h/700);
  const r=rng(87);
  function stroke(col:string,size:number,...p:number[]){
    g.beginPath(); g.strokeStyle=col; g.lineWidth=size; g.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
    g.stroke();
  }
  function fill(c:string,...p:number[]){
    g.beginPath(); g.fillStyle=c; g.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
    g.closePath(); g.fill();
  }
  function wash(y:number,b:number,top:string,base:string) {
    const grad=g.createLinearGradient(0,y,0,b);
    grad.addColorStop(0,top); grad.addColorStop(1,base);
    g.fillStyle=grad; g.fillRect(0,y,1000,b-y);
  }
  wash(0,505,"#707d85","#f6dbac");
  for(let i=0;i<1300;i++) {
    const x=r()*1090-90, y=75+330*r()+43*Math.sin(x*.009);
    stroke(i%2?"#5444370a":"#fff7ce17",r()*22,x,y,x+30+r()*110,y-20+r()*17);
  }
  for(let i=0;i<1000;i+=4) {
    const y=455+31*Math.sin(i/305)-13*Math.sin(i/44)-r()*7;
    stroke("#555a58",5,i,y,i,505);
  }
  wash(498,700,"#57676b","#253944");
  const spar="#433225", line="#484039", light="#ecdbb9";
  fill("#1d282c",176,482,430,502,690,500,852,472,805,526,728,548,289,543,212,532);
  stroke("#caa565",6,179,486,430,506,690,504,850,476);
  stroke("#95452b",8,229,533,698,548,785,533);
  stroke(spar,7,745,494,919,452);
  for(const [x,y,t] of [[443,72,178],[657,123,459]]){
    stroke(spar,8,x+13,503,x,y);
    stroke(spar,5,x,y+128,t+21,y+59);
    stroke(spar,6,t-5,448,x+11,459);
    stroke(line,2,x,y,t+21,y+59,x+4,y+139,x+70,497);
    fill("#c5ad89",t,444,t+22,y+62,x-7,y+131,x+3,454);
    fill(light,t+5,437,t+22,y+62,x-7,y+131,x-12,421,t+46,445);
    for(let i=0;i<9;i++){
      const u=i/9,a=t+22+(x-29-t)*u,b=y+62+69*u;
      stroke("#80573549",2,a,b,a-8,b+(440-b)*.5,t+u*(x-t),443+10*u);
    }
    fill("#f7eccd",t+26,y+54,x-10,y+6,x-7,y+114);
    for(const a of [-58,-39,45]) stroke(line,1.9,x+5,y+103,x+a,494);
    stroke(spar,5,x-36,y+98,x+29,y+98);
    fill("#884238",x,y,x-86,y+12,x,y+20);
  }
  stroke(line,2,443,72,657,123,920,452);
  fill(light,670,156,908,452,702,449);
  fill("#b8a78d",672,264,806,438,688,423);
  stroke(line,2,670,203,862,481);
  for(let i=0;i<16;i++) stroke("#ae8959",3,271+i*29,501,271+i*29,513);
  for(let i=0;i<2400;i++){
    const x=r()*1010-24,y=498+r()*202;
    if(y<550&&x>185&&x<811) continue;
    stroke(i%3?"#d3d9cd55":"#161b2470",r()*4,x,y,x+r()*42,y+2-r()*7);
  }
  for(let i=0;i<170;i++){
    const x=r()*160+726,y=538+r()*16-23*(x-716)/160;
    stroke("#ffeec99a",r()*6,x,y,x+r()*28,y-6);
  }
  for(let i=0;i<9600;i++){
    const x=r()*1000,y=r()*700;
    stroke(i%2?"#fff0c52d":"#311c171e",.6+r()*3,x,y,x+14*r(),y+5*r()-3);
  }
  g.restore();
};

// A wool throw over the back of an empty chair.
export function throwRug(k:Kit,x:number,z:number,angle:number) {
  k.at(x,0,z,angle,()=>{
    const path = [[.61,-.23],[.81,-.252],[.985,-.283],[1.1,-.311],[1.157,-.341],
      [1.173,-.405],[1.172,-.472],[1.138,-.511],[1.055,-.541],[.86,-.534],[.72,-.527]];
    const point=(i:number,u:number):V3=>{
      const [y,d]=path[i], t=u-.5, wave=Math.sin(21*u+i*.32);
      return [.04+t*(.373+.016*wave), y+(i===5||i===6?.004:.01)*t+.002*(wave+1)+(i===0?.025*Math.sin(u*6):0),
        d+.054*(t+.11)**2+.005*wave];
    };
    k.grid("tartan",path.map((_,i)=>Array.from({length:25},(_,j)=>point(i,j/24))),{lm:14});
    for (let j=0;j<28;j++) {
      const [u,v,w]=point(0,(j+.5)/28);
      k.tube("wool",[[u,v,w],[u+.003,v-.036-.013*Math.sin(j),w+.009]],.0022,4,{tint:j%3?C.fir:C.cream,lm:3,pc:true});
    }
  });
}

// A loan fan waiting on the back counter. The grille has a ring on either side of the blades.
export function loanFan(R:RoomSet,x:number,y:number) {
  const k=R.k, q={tint:C.fir,lm:6}, wire={tint:C.iron,lm:4};
  k.at(x,y,.29,-.25,()=>{
    k.lathe("lacquer",0,0,0,[[.094,0],[.094,.013],[.07,.023],[.023,.031],[.019,.14]],22,q);
    k.tube("lacquer",[[0,.13,0],[0,.227,-.066],[0,.276,-.066]],.019,9,q);
    dish(k,"lacquer",0,.276,-.102,[[0,0],[.043,.006],[.057,.029],[.057,.08],[.02,.101],[.02,.146],[0,.151]],18,q);
    for(const z of [-.018,.06]) {
      const ring=Array.from({length:33},(_,i):V3=>[.171*Math.cos(i*Math.PI/16),.276+.171*Math.sin(i*Math.PI/16),z]);
      k.tube("steel",ring,.004,6,wire);
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,u=.17*Math.cos(a),v=.17*Math.sin(a);
      k.tube("steel",[[.33*u,.276+.33*v,-.03],[u,.276+v,-.018],[u,.276+v,.06],[.16*u,.276+.16*v,.082]],.0019,4,wire);
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2, c=Math.cos(a),s=Math.sin(a);
      k.poly("brass",[0,.276,.021],[c,s,0],[-s,c,0],[[0,-.012],[.099,-.057],[.144,-.045],[.155,-.008],[.136,.045],[.08,.039],[0,.014]],[],{tint:C.brass,lm:6});
    }
    dish(k,"lacquer",0,.276,.071,[[0,0],[.032,0],[.033,.013],[.025,.018],[0,.022]],16,q);
  });
}

// The guest by the window has kept the tide table.
export const tides = stationery("Harbor Tides",["Gull Isle","High     7:15 a.m.","Low     1:27 p.m.","High     7:38 p.m.","Maple Harbor"]);

// The thin, torn edges of a wood fire. Paint it once, between the logs and the brick.
const firelight: Draw = (g,w,h) => {
  g.clearRect(0,0,w,h);
  for(let i=0;i<31;i++){
    const a=2.37*i, x=w*(.5+.366*Math.sin(a)), f=1-Math.abs(2*x/w-1.04);
    const height=h*(.23+f*f*(.47+.31*Math.cos(a*4.3))), width=w*(.031+.038*Math.sin(i*.62)**2);
    const grad=g.createLinearGradient(0,h,0,h-height);
    grad.addColorStop(0,"#ed4818"); grad.addColorStop(.24,"#ffca65"); grad.addColorStop(.44,"#ff9b27");
    grad.addColorStop(.74,"#e3480c"); grad.addColorStop(1,"#ba3b0d");
    g.fillStyle=grad; g.beginPath();
    for(const s of [-1,1]) for(let j=0;j<=40;j++){
      const t=s<0?j/40:1-j/40;
      const dx=width*(t*(Math.sin(t*7+a)+.43*Math.sin(t*15+i))+.58*t*Math.sin(i)+s*(1-t)**1.43*(.79+.18*Math.sin(t*31+a)));
      g.lineTo(x+dx,h-t*height);
    }
    g.fill();
  }
};

// A shallow hearth with a wide, stepped mantel. The grate stands inside the old corner by the windows.
export function hearth(R:RoomSet,x:number) {
  const k=R.k, white={tint:C.chalk,lm:12,bevel:.008,skip:"n"}, iron={tint:hex("#37312d"),lm:6};
  k.at(x,0,0,0,()=>{
    k.box("soapstone",0,0,.288,2.58,.075,.576,{...white,tint:hex("#685c54")});
    k.box("oldBrick",0,.075,.03,2.18,1.45,.06,{tint:hex("#6b5950"),lm:16,skip:"n"});
    for (const s of [-1,1]) {
      k.box("oldBrick",s*.862,.075,.186,.39,1.14,.37,{lm:16,skip:"bn"});
      k.box("lacquer",s*1.013,.075,.202,.263,1.398,.402,white);
      for (const i of [-1,0,1]) k.box("lacquer",s*1.013+i*.058,.306,.41,.026,.939,.019,white);
      for (const y of [.075,1.25]) k.box("lacquer",s*1.013,y,.221,.313,.225,.44,white);
      for (const y of [.28,1.242,1.457]) k.box("lacquer",s*1.013,y,.229,.348,.03,.458,white);
      k.box("steel",s*.47,.075,.207,.04,.113,.242,iron);
      k.lathe("brass",s*.47,.145,.339,[[.025,0],[.018,.19],[.036,.205],[.022,.244],[0,.252]],10,{tint:C.brass,lm:6});
    }
    k.box("oldBrick",0,1.215,.185,1.76,.25,.37,{lm:16,skip:"n"});
    for(const [y,w,h,d] of [[1.45,2.35,.098,.441],[1.548,2.43,.038,.472],[1.586,2.5,.075,.495]])
      k.box("lacquer",0,y,d/2,w,h,d,white);
    for(const [y,z] of [[.25,.134],[.25,.26],[.357,.197]])
      k.tube("bark",[[-.55,y,z],[.55,y,z]],.063,11,{tint:hex("#513626"),lm:9});
    // The coal bed is dark at the edges, with small glints between the cinders.
    const random=rng(824);
    k.box("bark",0,.075,.216,1.095,.019,.237,{tint:hex("#37302e"),lm:10,bevel:.007});
    for(let i=0;i<117;i++) {
      const a=i%13,b=Math.floor(i/13), x=-.49+a*.081+random()*.017, z=.115+.024*b+random()*.012;
      const r=.012+random()*.021, lit=random()<.42 && b<8;
      k.lathe(lit?"glow":"bark",x,.094,z,[[r*.78,0],[r,r*.48],[r*.53,r*.85],[0,r*.91]],6,
        {tint:lit?mul([1,.074,.006],.14+random()*.82):hex("#42312c"),lm:3,noCast:lit});
    }
    k.rect("pic-lit",[-.55,.29,.118],[1.10,0,0],[0,.82,0],{pic:R.pic(1.1,.82,firelight,425),lm:1,tint:[2.6,.69,.19],noCast:true});
    R.lamp([0,.52,.245],4.6,[1,.38,.115],.26);
    for (const s of [-1,1]) {
      const X=s*.955;
      k.lathe("brass",X,1.661,.26,[[.077,0],[.074,.015],[.029,.04],[.018,.108],[.033,.125],[.018,.15],[.017,.247],[.047,.25],[.047,.268],[0,.268]],14,{tint:C.brass,lm:6});
      k.lathe("wool",X,1.929,.26,[[.019,0],[.018,.159],[0,.16]],12,{tint:C.cream,lm:5});
    }
    framed(k,0,2.65,2.02,1.42,R.pic(2.02,1.42,schooner,535),C.walnut,{f:.064});
    for (const s of [-1,1]) {
      k.box("brass",0,2.65+s*.727,.034,2.08,.017,.012,{tint:C.brass,lm:6});
      k.box("brass",s*1.029,1.93,.034,.017,1.44,.012,{tint:C.brass,lm:6});
    }
    for(const a of [-.3,.3]) k.tube("brass",[[a,3.545,0],[a,3.596,.145],[a,3.51,.247]],.011,7,{tint:C.brass,lm:4});
    k.tube("brass",[[-.595,3.51,.247],[.595,3.51,.247]],.046,12,{tint:C.brass,lm:6});
    R.lamp([0,3.45,.246],4,[1,.77,.48]);
  });
}
