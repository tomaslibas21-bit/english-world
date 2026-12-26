// Brightline's presentation, handouts and the things Maria shows on the first day.
import { fit, SANS, SERIF, plaque } from "@/game/real/rooms/letters";
import { rng } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { cup, laptop } from "@/game/real/rooms/furniture";
import { harborPainting } from "./in-coast";
import { coastChart } from "./in-art";
import { soft, vessel } from "@/game/real/rooms/shapes";
import { espresso } from "@/game/real/rooms/machines";
import { papers } from "@/game/real/rooms/office";


// A single flitch of walnut cut into consecutive leaves. Every other leaf
// folds back on itself. The blotter is sewn leather laid under the papers.
export const meetingTop = (interviewSide: boolean): Draw => (g, w, h) => {
  const rand = rng(interviewSide ? 107 : 113);
  g.scale(w / 1200, h / 600);
  g.fillStyle = "#88593c";
  g.fillRect(0, 0, 1200, 600);
  for (let j = 0; j < 6; j++) {
    g.save();
    g.beginPath(); g.rect(0, 100*j, 1200, 100); g.clip();
    g.translate(0, 100*(j + j%2)); g.scale(1, j%2 ? -1 : 1);
    const grain = g.createLinearGradient(0, 0, 0, 100);
    ["#936748","#815137","#8f5c40","#7c5039","#906248","#976947"].forEach((s,i) => grain.addColorStop(i/5,s));
    g.fillStyle = grain; g.fillRect(0, 0, 1200, 100);
    for (let i = 0; i < 245; i++) {
      const t = rand()*120 - 10;
      g.lineWidth = .3 + rand()*1.8;
      g.strokeStyle = i%3 ? "#32160618" : "#ffd39529";
      g.beginPath();
      for (let x = -4; x < 1220; x += 8) {
        const y = t + 6*Math.sin(x/131 + t/40) + 2.8*Math.sin(x/63 - t/15) + rand()*.73;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.restore();
  }
  g.lineWidth = 9; g.strokeStyle = "#603e2f"; g.strokeRect(4,4,1192,592);
  g.lineWidth = 2; g.strokeStyle = "#c29a6b"; g.strokeRect(10,10,1180,580);
  if (!interviewSide) return;
  g.fillStyle = "#2c19128c"; g.beginPath(); g.roundRect(364,25,531,287,10); g.fill();
  g.fillStyle = "#28403f"; g.beginPath(); g.roundRect(365,22,527,284,10); g.fill();
  for(let i=0;i<8000;i++){
    g.fillStyle = i%2 ? "#adc4a912" : "#060b111e";
    g.fillRect(369+rand()*516,28+rand()*272,1.8,1.3);
  }
  g.setLineDash([3,3]); g.lineWidth = 1.4; g.strokeStyle="#ad9877";
  g.beginPath(); g.roundRect(371,28,515,272,7); g.stroke();
};

// The two screens on the studio desks share one project and two views.
export const projectView = (mail: boolean): Draw => (g, w, h) => {
  g.scale(w/560,h/315);
  const label = (t: string, x: number, y: number, width: number, color = "#cdd6d4", size = 14) => {
    g.textBaseline="middle"; g.textAlign="left"; g.fillStyle=color;
    fit(g,t,x,y,width,size,SANS,"600");
  };
  g.fillStyle="#192630"; g.fillRect(0,0,560,315);
  g.fillStyle="#293d4b"; g.fillRect(0,0,560,52);
  label("Brightline",17,27,110,"#fbf3e8",21);
  label(mail?"Inbox":"Web team",149,27,123,"#e2af77",17);
  label("App launch",412,27,132,"#b2d8d1",17);
  const work = [
    ["Sara","New photos","Select photos","Ready"],
    ["Kate","Friday demo","Test mobile","Review"],
    ["Paul","Web copy","Update copy","Ready"],
    ["Maria","New hire","Add account","Today"],
    ["Dave","Map","Check links","Today"],
    ["Sara","New logo","Export files","Review"],
    ["Kate","Team call","Share notes","Ready"]
  ];
  for (const [i,[name,subject,task,status]] of work.entries()) {
    const y = 74 + 35*i;
    g.fillStyle = i===1 ? "#365060" : i%2 ? "#1f303c" : "#1d2b35"; g.fillRect(0,y-16,560,32);
    label(mail?name:task,19,y,156,"#f5f4ec",16);
    label(mail?subject:name,205,y,153,"#b9d1db",16);
    if(mail) label(["10:20","10:12","9:41","9:06","Mon","Mon","Fri"][i],447,y,84);
    else {
      g.fillStyle=status==="Ready"?"#295b54":status==="Today"?"#7d4637":"#805f3d";
      g.beginPath();g.roundRect(405,y-12,106,24,7);g.fill();
      label(status,425,y,71,"#fff4dc",15);
    }
  }
};

const ink = "#233d54", blue = "#527a93", orange = "#be6a41", cream = "#faf8f1";
// The interview is open-ended. The form leaves space for the learner's own story.
export const interview:Draw=(g,w,h)=>{
  g.scale(w/300,h/420);g.fillStyle=cream;g.fillRect(0,0,300,420);
  g.fillStyle=ink;g.fillRect(0,0,300,81);
  g.textAlign="left";g.textBaseline="middle";
  g.fillStyle=cream;fit(g,"Brightline",21,24,120,23,SERIF,"bold");
  fit(g,"INTERVIEW     /     9:30",21,57,206,18,SANS,"800");
  g.fillStyle=orange;g.fillRect(21,80,74,5);
  for(const [i,t] of ["Resume   /   Experience","Strengths","Teamwork","Questions for us","Next steps"].entries()){
    const y=113+i*59;g.fillStyle=ink;fit(g,t,21,y,215,16,SANS,"700");
    g.strokeStyle="#b0b3b0";g.lineWidth=1.6;g.strokeRect(258,y-7,14,14);
    g.fillStyle="#b0b3b0";g.fillRect(21,y+30,251,1);
  }
  g.fillStyle=blue;fit(g,"Ms. Brooks    /    Human Resources",21,395,247,13,SANS,"700");
};

// A small camera feed in the meeting interface. Sara joins from home.
export const teamCall:Draw=(g,w,h)=>{
  g.scale(w/840,h/474);
  const gradient=(x:number,y:number,u:number,v:number,...colors:string[])=>{
    const a=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a;
  };
  const oval=(x:number,y:number,a:number,b:number,c:string|CanvasGradient,t=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,7);g.fill();
  };
  const path=(d:string,c:string|CanvasGradient)=>{g.fillStyle=c;g.fill(new Path2D(d));};
  g.fillStyle=gradient(0,0,780,140,"#f8edd3","#cfb8a2","#817061");g.fillRect(0,0,840,474);
  // Raking light from the sash and a bookcase over the shoulder.
  g.fillStyle="#f1ead6";g.fillRect(0,0,171,301);
  for(let i=0;i<4;i++){g.fillStyle=gradient(0,0,85,224,"#a3bcc9","#fbf3da");g.fillRect(i%2*92-21,Math.floor(i/2)*148-1,81,136);}
  g.fillStyle="#827265";g.fillRect(610,0,230,465);
  const r=rng(14);
  for(let j=0;j<3;j++){
    const y=j*130+125;
    for(let i=0;i<13;i++){
      const len=r()*45+64;g.fillStyle=["#3c4a4b","#92714b","#732d25","#ab9576","#4c3730"][Math.floor(r()*5)];
      g.fillRect(625+i*16,y-len,15,len);g.fillStyle="#ffffff55";g.fillRect(626+i*16,y-20,13,3);
    }
    g.fillStyle="#473328";g.fillRect(608,y,232,15);
  }
  const hair=gradient(253,108,547,166,"#99644a","#422c22","#211818","#171418");
  path("M270 391 Q328 325 297 218 C254 5 483 -33 527 122 Q545 154 536 241 Q527 371 595 415 Z",hair);
  path("M158 445 Q164 342 254 324 L361 292 L447 289 L571 326 Q659 339 692 445 Z",
    gradient(191,343,641,425,"#54888d","#265354","#162e38"));
  path("M359 229 L448 235 L457 299 Q408 416 347 300 Z",gradient(365,270,391,347,"#5b3324","#b17050"));
  const skin=gradient(318,100,507,169,"#f0b98a","#c9875f","#985438","#653328");
  oval(319,202,15,28,"#bc7756",-.18);oval(491,206,14,27,"#784834",.23);
  path("M316 161 C326 40 488 47 498 149 L478 239 Q452 291 406 298 Q376 301 340 251 Z",skin);
  path("M313 183 C321 140 411 149 434 86 Q441 138 502 171 C520 1 276 9 313 183",hair);
  path("M403 183 L386 231 L413 232 Z","#f1b08e70");
  path("M401 184 L416 227 L391 233 L415 237 L423 228 Z","#7133267a");
  for(const x of [365,447]){
    oval(x,188,23,10,"#6b322752");oval(x,192,17,5,"#e8cdb5");oval(x,191,6,6,"#33211a");
    oval(x-2,189,1.8,1.8,"#fff8dd");
    g.strokeStyle="#3c211a";g.lineWidth=5;g.beginPath();g.moveTo(x-25,172);g.quadraticCurveTo(x,161,x+24,173);g.stroke();
    g.lineWidth=2.6;g.beginPath();g.moveTo(x-18,192);g.quadraticCurveTo(x,181,x+17,191);g.stroke();
  }
  path("M377 251 Q405 258 435 248 Q407 283 377 251","#76322b");
  path("M379 252 Q406 257 432 250 Q405 266 379 252","#f4dac2");
  oval(321,228,4,7,"#ffedcb");oval(488,229,4,7,"#edcc92");
  // A low-resolution webcam image, with the interface drawn sharply over it.
  for(let i=0;i<11000;i++){g.fillStyle=i%2?"#1915100e":"#fff7e90d";g.fillRect(840*r(),414*r(),3,2);}
  g.fillStyle="#14292e";g.fillRect(0,404,840,70);
  g.fillStyle=cream;g.textAlign="left";g.textBaseline="middle";fit(g,"Sara",36,440,180,35,SANS,"800");
  g.fillStyle="#a63229";g.beginPath();g.roundRect(618,414,206,50,24);g.fill();
  g.fillStyle=cream;fit(g,"Muted",684,440,125,31,SANS,"800");
  g.strokeStyle=cream;g.lineWidth=3;g.strokeRect(650,425,10,19);
  g.beginPath();g.arc(655,439,11,0,Math.PI);g.moveTo(655,449);g.lineTo(655,455);
  g.moveTo(639,424);g.lineTo(670,454);g.stroke();
};

export const slide: Draw = (g, w, h) => {
  g.fillStyle = cream; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.fillRect(0, 0, w, h * .14);
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = cream;
  fit(g, "Brightline", .048*w, .08*h, .27*w, .093*h, SERIF, "700");
  fit(g, "WEBSITE LAUNCH    /    FRIDAY", .38*w, .077*h, .45*w, .04*h, SANS, "800");
  fit(g, "09", .913*w, .077*h, .06*w, .053*h, SANS, "800");
  g.fillStyle = ink;
  fit(g, "Conversion rate", .047*w, .26*h, .59*w, .1*h, SERIF, "700");
  g.strokeStyle = "#ccd2cf"; g.lineWidth = h*.003;
  for(let i=0;i<5;i++) {
    const y = (.38 + i * .12) * h;
    g.beginPath(); g.moveTo(w*.1,y); g.lineTo(w*.61,y); g.stroke();
    fit(g, (4-i)+"%", .046*w, y, .05*w, .034*h, SANS, "700");
  }
  g.textAlign = "center";
  [1.4,1.75,1.65,2.1,2.7,3.4].forEach((value,i)=>{
    const x = w*(.14+i*.085);
    g.fillStyle = i === 5 ? orange : blue;
    g.fillRect(x-w*.024,h*(.86-value*.12),w*.048,h*value*.12);
    g.fillStyle = ink;
    fit(g, ["Apr","May","Jun","Jul","Aug","Sep"][i], x, .915*h, w*.075, h*.038, SANS, "700");
  });
  const arc = (v:number, c:string) => {
    g.beginPath(); g.arc(.807*w,.452*h,.151*h,-Math.PI/2,2*Math.PI*(v-.25));
    g.strokeStyle=c; g.lineWidth=.043*h; g.stroke();
  };
  arc(1,"#e3dfd4"); arc(.6,orange);
  fit(g, "60%", .807*w, .46*h, .14*w, .097*h, SERIF, "700");
  fit(g, "of visitors use phones", .807*w, .68*h, .32*w, .047*h, SANS, "800");
  g.fillStyle = orange;
  fit(g, "Old site   $4,000 / month", .807*w, .84*h, .31*w, .047*h, SANS, "800");
};

export function handout(title:string, lines:string[]): Draw {
  return (g,w,h)=>{
    g.fillStyle=cream; g.fillRect(0,0,w,h);
    g.fillStyle=ink; g.fillRect(0,0,w,.175*h);
    g.textBaseline="middle"; g.textAlign="left";
    g.fillStyle=cream;
    fit(g, title, .065*w,.098*h,.87*w,.112*h,SERIF,"700");
    lines.forEach((s,i)=>{
      const y = (.26+i*.145)*h;
      g.fillStyle = orange; g.fillRect(w*.07, y-.024*h, .02*w,.048*h);
      g.fillStyle = ink;
      fit(g,s,.124*w,y,w*.8,.055*h,SANS,"800");
      g.fillStyle="#c8c3b9";
      for(let j=1;j<=2;j++) g.fillRect(w*.125,y+j*h*.036,w*.79,1);
    });
  };
}

// A quiet spreadsheet in Emily's office. The tab is visible from her side of the desk.
const review:Draw = (g,w,h)=>{
  g.fillStyle=cream; g.fillRect(0,0,w,h);
  g.fillStyle="#46716c"; g.fillRect(0,0,w,h*.16);
  g.fillStyle="#d2dfdb"; g.fillRect(0,.29*h,w,.085*h);
  g.fillStyle="#8fa3a0";
  for(let i=0;i<8;i++) g.fillRect(0,(.204+i*.084)*h,w,.006*h);
  for(let i=0;i<6;i++) g.fillRect((.28+.134*i)*w,.21*h,.003*w,.58*h);
  g.fillStyle="#2e665d"; g.fillRect(w*.04,h*.86,w*.28,h*.12);
  g.fillStyle="#bac6cb"; g.fillRect(w*.33,h*.86,w*.22,h*.12);
};
export function screen(R:RoomSet, x:number,y:number,z:number,rot:number,draw:Draw=review) {
  const k=R.k;
  laptop(k,x,y,z,rot,{screen:[.06,.07,.07]});
  k.at(x,y,z,rot,()=>{
    k.grid("pic-lit",[.012,.202].map(v=>[-.143,.143].map((u):V3=>[u,.013+Math.sin(1.92)*v,-.098+Math.cos(1.92)*v])),{
      pic:R.pic(.285,.19,draw,1060),lm:.4,noCast:true,tint:[.43,.43,.43]
    });
  });
}

// The end desk nearest the printer and the harbor window, facing the back of the room.
export function firstDay(R:RoomSet) {
  const k=R.k;
  screen(R,0,.74,.082,0,(g,w,h)=>{
    g.fillStyle=ink; g.fillRect(0,0,w,h); g.textAlign="center"; g.textBaseline="middle";
    g.fillStyle=cream; fit(g,"Brightline",w/2,.27*h,w*.8,.24*h,SERIF,"700");
    for (const [i,t] of ["Email","Password"].entries()) {
      g.fillStyle=blue; g.fillRect(.2*w,(.445+i*.2)*h,.6*w,.15*h);
      g.fillStyle=cream; fit(g,t,w/2,(.525+i*.2)*h,w*.56,.093*h,SANS,"800");
    }
  });
  const card:Draw = (g,w,h)=>{
    g.fillStyle=cream; g.fillRect(0,0,w,h);
    g.fillStyle=ink; g.fillRect(0,0,w,h*.3);
    g.fillStyle=cream; g.textAlign="left"; g.textBaseline="middle";
    fit(g,"Welcome to Brightline",.05*w,.16*h,.9*w,.19*h,SERIF,"700");
    for(const [i,t] of ["Login","Password","Wi-Fi"].entries()) {
      g.fillStyle=ink;
      fit(g,t,.05*w,h*(.45+i*.204),w*.29,h*.102,SANS,"800");
      fit(g,["staff@brightline.test","Harbor27","BlueJay6"][i],.38*w,h*(.45+i*.204),w*.59,h*.1,SANS,"700");
    }
  };
  papers(k,.286,.74,.184,-.065,1,{w:.18,h:.118,pic:R.pic(.18,.118,card,1430)});
  papers(k,.278,.74,.316,.04,1,{w:.102,h:.069,pic:R.pic(.102,.069,plaque("Brightline\nSTAFF",ink,cream,{font:SERIF,border:null}),1310)});
}

export function printPanel(R:RoomSet) {
  const k=R.k;
  k.grid("pic-lit",[[[-1.66,.814,-6.916],[-1.44,.814,-6.916]],[[-1.66,.888,-6.989],[-1.44,.888,-6.989]]],{
    pic:R.pic(.22,.104,plaque("Tap badge\nSelect document",ink,cream,{border:null}),910),noCast:true,lm:.4,tint:[.68,.7,.72]
  });
}

// Small green brew button beside the chrome pressure gauge.
export function brew(R:RoomSet) {
  const k=R.k, first=k.pieces.length, black=hex("#212627"), green=hex("#246b4c");
  espresso(k,9.35,1.08,5.4,Math.PI,{side:black,cups:[]});
  // Enamel on the large panels. Keep the steam wands, drip tray and rails in steel.
  for(const p of k.pieces.slice(first)) if(p.mat==="steel" && Math.max(...p.pos.filter((_,i)=>i%3===0))-Math.min(...p.pos.filter((_,i)=>i%3===0))>.6){
    p.o = { ...p.o, tint: black };
  }
  k.at(9.35,1.08,5.4,Math.PI,()=>{
    k.box("lacquer",0,.43,-.04,.664,.018,.296,{tint:black,lm:8,bevel:.003});
    for(let i=0;i<5;i++) for(let j=0;j<2;j++) {
      cup(k,-.263+.131*i,.448,-.105+.14*j,(i+j)%3===1 ? green : hex(cream),{saucer:false,turn:j*Math.PI+.4,s:.97});
    }
    k.box("lacquer",0,.321,.178,.577,.083,.02,{tint:hex("#11633d"),lm:5,bevel:.005,skip:"n"});
    k.rect("pic-gloss",[-.052,.338,.189],[.104,0,0],[0,.05,0],{pic:R.pic(.104,.05,plaque("BREW",ink,cream,{border:null}),1380),lm:4,noCast:true});
    for(const x of [-.17,.17]) {
      k.box("rubber",x,.338,.191,.142,.047,.012,{tint:hex("#252725"),lm:4,bevel:.004,skip:"n"});
      for(const d of [-.043,0,.043]) k.box("gloss",x+d,.349,.199,.029,.024,.009,{tint:d ? hex("#dbd8cb") : hex("#5bcc74"),lm:3,bevel:.003,skip:"n"});
    }
  });
}

// A thick diner mug. The printing goes round the curve of the glaze.
export function davesMug(R:RoomSet,x:number,y:number,z:number) {
  const k=R.k, tint=hex(cream);
  k.at(x,y,z,Math.PI+.09,()=>{
    vessel(k,"gloss",0,0,0,[[.036,0],[.045,.008],[.045,.097],[.046,.101]],.004,{tint,seg:22,lm:8});
    k.tube("gloss",[[.044,.078,0],[.06,.08,0],[.073,.07,0],[.073,.043,0],[.06,.029,0],[.044,.026,0]],.006,7,{tint,lm:6});
    k.grid("pic-gloss",[.028,.076].map(b=>Array.from({length:11},(_,i):V3=>{
      const a = (i-5)*.212;
      return [.046*Math.sin(a),b,.046*Math.cos(a)];
    })),{pic:R.pic(.096,.048,plaque("DAVE",ink,cream,{border:null,size:.54}),1700),noCast:true,lm:6});
    k.lathe("gloss",0,0,0,[[.0456,.087],[.0456,.09]],22,{tint:hex(ink),lm:2});
  });
}

// The same little field guides on the welcome desk and the rack beside it.
export function guides(R:RoomSet,x:number,y:number,z:number,turn:number) {
  const k=R.k;
  k.at(x,y,z,turn,()=>{
    if(!y) {
      k.box("steel",0,0,0,.43,.018,.34,{tint:hex(ink),lm:4,bevel:.005});
      k.box("steel",0,.018,-.1,.05,1.136,.03,{tint:hex(ink),lm:2,skip:"b"});
    }
    const names=["The Coast","Trail Map","Mill Pond","The Market","Lighthouse","Museum"];
    for(let j=0;j<(y?1:2);j++){
      const Y=y ? .006 : .62+j*.27, Z=y?0:.05-j*.05;
      if(!y) {
        k.box("steel",0,Y-.015,(Z-.126)/2,.048,.015,Z+.08,{tint:hex(ink),lm:3});
        k.box("oak",0,Y-.011,Z-.029,.408,.227,.014,{tint:hex("#906f51"),lm:4,bevel:.003});
      }
      k.box("lacquer",0,Y-.006,Z,.402,.006,.052,{tint:hex("#555861"),lm:3,skip:"b"});
      for(let i=0;i<3;i++){
        const X=(i-1)*.132,n=i+j*3, t=names[n], bg=[ink,blue,orange][i];
        const cover:Draw = (g,w,h)=>{
          g.fillStyle=bg; g.fillRect(0,0,w,h);
          g.save(); g.translate(0,h*.25); g.beginPath(); g.rect(0,0,w,h*.55); g.clip();
          (i===1 ? coastChart(t) : harborPainting("",11+n))(g,w,h*.55);
          g.restore(); g.fillStyle=cream; g.textAlign="center";g.textBaseline="middle";
          fit(g,t,w*.5,h*.146,w*.94,h*.115,SERIF,"700");
          fit(g,"MAPLE HARBOR",w*.5,h*.9,w*.9,h*.05,SANS,"800");
        };
        k.box("paper",X,Y,Z-.012,.106,.21,.019,{tint:hex(cream),lm:4,skip:"bs"});
        k.rect("pic",[X-.053,Y,Z-.0016],[.106,0,0],[0,.21,0],{pic:R.pic(.106,.21,cover,940,"guide-"+t),lm:5,noCast:true});
      }
      k.box("pane",0,Y,Z+.003,.4,.102,.045,{lm:.4,skip:"b",noCast:true});
    }
  });
}

// A spray of hydrangea florets, pale at the folded edges. The same small print
// breaks up the outside of each head, even when seen from the aisle on a phone.
const florets: Draw = (g,w,h)=>{
  g.scale(w/128,h/128);
  const r=rng(391);
  for(let i=0;i<6;i++){
    const a=i*2*Math.PI/5, d=i===5?0:34;
    g.save(); g.translate(64+d*Math.cos(a),64+d*Math.sin(a)); g.rotate(r()*3);
    for(let j=0;j<4;j++){
      g.rotate(Math.PI/2);
      const l=20+r()*9, c=g.createLinearGradient(0,0,l,5);
      c.addColorStop(0,"#78646d"); c.addColorStop(.54,j%2?"#eee3e6":"#decdd5"); c.addColorStop(1,"#fffaf0");
      g.fillStyle=c; g.beginPath(); g.moveTo(0,0);
      g.bezierCurveTo(l*.7,-23,l+5,-10,l,-1);
      g.bezierCurveTo(l+4,15,l*.45,14,0,0); g.fill();
      g.strokeStyle="#fff6"; g.lineWidth=1.5; g.beginPath(); g.moveTo(4,0); g.lineTo(l-3,-1); g.stroke();
    }
    g.fillStyle="#ffefac"; g.beginPath(); g.arc(0,0,3.8,0,Math.PI*2); g.fill(); g.restore();
  }
};

// Late hydrangeas in the steel box. The leaves start on the bent stem.
export function border(R:RoomSet,z:number,seed:number){
  const k=R.k,r=rng(981+seed),green=hex("#587743"),pic=R.pic(.1,.1,florets,1280,"hydrangea");
  k.at(-2.55,.575,z,0,()=>{
    for(let i=0;i<4;i++){
      const a=i*2.4+seed, x=Math.cos(a)*.177, b=Math.sin(a)*.217, y=.493+r()*.226;
      const tint=hex(["#d998ae","#ebcaba","#ad7997","#cb98a6","#e2bfad"][(i+seed)%5]);
      k.tube("leafy",[[x*.18,0,b*.25],[x*.33,y*.58,b*.4],[x,y,b]],.005,5,{tint:green,lm:3});
      for(let j=0;j<7;j++){
        const angle=a+j*2.4, h=.133+j*.051, l=.15+r()*.075;
        const t=h/y, low=Math.min(1,t/.58), high=Math.max(0,(t-.58)/.42);
        const X=x*(.18+.15*low+.67*high), Z=b*(.25+.15*low+.6*high);
        const p=(u:number,v:number,dy:number):V3=>[X+l*u*Math.cos(angle)+v*Math.sin(angle),h+dy,Z+l*u*Math.sin(angle)-v*Math.cos(angle)];
        k.grid("leafy",[[p(0,0,0),p(0,0,0)],[p(.46,-.064,.079),p(.46,.064,.07)],[p(.8,-.052,.083),p(.8,.046,.09)],[p(1,0,.053),p(1,0,.053)]],{lm:4,tint:mul(green,.65+r()*.7),flip:true,shade:[.72,1.16]});
      }
      const s=.8+r()*.35;
      soft(k,"paper",x,y-.052*s,b,.144*s,.112*s,.144*s,{e:1,seg:7,rows:3,lm:6,tint:mul(tint,.52)});
      // Face the flowers out, around a flattened crown. The wider ones overhang the rim.
      for(let n=0;n<32;n++){
        const v=1-1.6*(n+.2)/32,t=Math.sqrt(1-v*v),co=Math.cos(n*2.4+a),si=Math.sin(n*2.4+a);
        const d=(.072+r()*.019)*s,w=(.042+r()*.015)*s;
        const p=(u:number,q:number):V3=>[x+co*(d*t+q*v)-si*u,y+.76*d*v-q*t,b+si*(d*t+q*v)+co*u];
        k.grid("pic",[[p(-w,-w),p(w,-w)],[p(-w,w),p(w,w)]],{pic,lm:5,tint:mul(tint,.85+.4*v+r()*.48),noCast:true});
      }
    }
  });
}

// The water cooler beside the fridge. The dark recess has a drip tray and two taps.
export function cooler(R:RoomSet,x:number,z:number) {
  const k=R.k, body={ tint: hex("#e4e6e1"), lm: 7 }, trim={ tint:hex("#343b41"), lm:5 };
  k.at(x,0,z,Math.PI,()=>{
    k.box("rubber",0,0,0,.305,.039,.309,trim);
    k.box("lacquer",0,.039,0,.326,.542,.33,{...body,bevel:.01});
    k.box("lacquer",0,.581,-.07,.326,.252,.19,{...body,bevel:.006});
    k.box("rubber",0,.581,.026,.29,.238,.006,trim);
    k.box("steel",0,.581,.099,.279,.009,.121,trim);
    for(const a of [-1,1]) {
      k.box("lacquer",a*.15,.581,.09,.026,.25,.13,body);
      k.lathe("steel",a*.071,.752,.095,[[.012,0],[.014,.042],[.021,.053],[.021,.066]],12,trim);
      k.box("lacquer",a*.071,.807,.168,.072,.054,.024,{tint:hex(a>0?"#496a94":"#aa473a"),lm:4,bevel:.004});
    }
    k.box("lacquer",0,.819,0,.332,.119,.335,{...body,bevel:.009,skip:""});
    k.lathe("rubber",0,.938,0,[[.107,0],[.107,.018],[.045,.018]],18,trim);
    k.lathe("gloss",0,.956,0,[[.043,0],[.05,.043],[.129,.098],[.138,.118],[.136,.16],[.134,.34],[.14,.358],[.134,.402],[.113,.42],[0,.42]],22,{tint:hex("#8bb8ce"),lm:8});
    for(const y of [1.124,1.235,1.32]) k.lathe("gloss",0,y,0,[[.135,0],[.143,.007],[.135,.015]],22,{tint:hex("#76a1bd"),lm:3});
  });
}
