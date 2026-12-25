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

const ink = "#233d54", blue = "#527a93", orange = "#be6a41", cream = "#faf8f1";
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

// Late hydrangeas in the steel box. Each flower head has a broken rim of small petals.
export function border(R:RoomSet,z:number,seed:number){
  const k=R.k,r=rng(981+seed),green=hex("#59613c");
  k.at(-2.55,.575,z,0,()=>{
    for(let i=0;i<4;i++){
      const a=i*2.4+seed, x=Math.cos(a)*.177, b=Math.sin(a)*.217, y=.493+r()*.226;
      const tint=hex(["#b28487","#c8ad94","#996477","#bf959b","#cfac98"][(i+seed)%5]);
      k.tube("leafy",[[x*.18,0,b*.25],[x*.33,y*.58,b*.4],[x,y,b]],.006,5,{tint:green,lm:3});
      for(let j=0;j<7;j++){
        const angle=a+j*2.4, h=.133+j*.051, l=.17+r()*.085;
        const p=(u:number,v:number,t:number):V3=>[x*h/y*.74+l*u*Math.cos(angle)+v*Math.sin(angle),h+t,b*h/y*.74+l*u*Math.sin(angle)-v*Math.cos(angle)];
        k.grid("leafy",[[p(0,0,0),p(0,0,0)],[p(.46,-.064,.079),p(.46,.064,.07)],[p(.8,-.052,.083),p(.8,.046,.09)],[p(1,0,.053),p(1,0,.053)]],{lm:4,tint:mul(green,.65+r()*.7)});
      }
      soft(k,"paper",x,y-.101,b,.213,.205,.211,{e:.92,seg:8,rows:5,lm:6,tint:mul(tint,.81),puff:.013});
      for(let n=0;n<51;n++){
        const v=1-1.68*(n+.2)/51, t=Math.sqrt(1-v*v), co=Math.cos(n*2.4+a), si=Math.sin(n*2.4+a);
        const p=(u:number,q:number,d:number):V3=>[x+co*(d*t+q*v)-si*u,y+d*v-q*t,b+si*(d*t+q*v)+co*u];
        const shade=mul(tint,.76+r()*.61), d=.094+r()*.009;
        const ring=(s:number)=>Array.from({length:9},(_,j)=>{
          const w=(j%2?.42:1)*s,angle=j*Math.PI/4+a;
          return p(Math.cos(angle)*w,Math.sin(angle)*w,d+.25*w);
        });
        k.grid("linen",[ring(0),ring(.027)],{lm:2,tint:shade,noCast:true,pc:n%11!==0});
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
