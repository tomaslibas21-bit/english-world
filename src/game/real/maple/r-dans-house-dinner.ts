// Nora's lasagna and the things that get passed around the table.
import { printFace } from "./r3-surfaces";
import { rng } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";
import { jug, wineglass } from "@/game/real/rooms/eat";
import { cup, glass, plate } from "@/game/real/rooms/furniture";
import { handCard } from "@/game/real/rooms/details";
import { HARBOR as C } from "./in-parts";
import { hydrangeas } from "./in-garden";
import { pie } from "./in-food";

const P=Math.PI, cream=hex("#f1e7cf");
type K=RoomSet["k"];
// Broad pools of sauce, browned bubbles around the edges and scattered herbs.
// A few scales of interpolated noise keep the topping continuous across the cuts.
const baked=(spinach:boolean):Draw=>(g,w,h)=>{
  const random=rng(spinach?117:36);
  const field=Array.from({length:4096},()=>random());
  const noise=(x:number,y:number)=>{
    const u=Math.floor(x),v=Math.floor(y),t=x-u,s=y-v;
    const at=(i:number,j:number)=>field[(i&63)+64*(j&63)];
    return (at(u,v)*(1-t)+at(u+1,v)*t)*(1-s)+(at(u,v+1)*(1-t)+at(u+1,v+1)*t)*s;
  };
  const cheese=["#4e1b0e","#732514","#943618","#ab4717","#c26b27","#dc9649","#dbac6c","#e7c287","#ecd39b","#f1dbb0"];
  for(let y=0;y<h;y+=1.3)for(let x=0;x<w;x+=1.3){
    const u=x/w,v=y/h;
    const rim=Math.max(0,1-Math.min(u,1-u,v*.68,(1-v)*.68)*45);
    const n=.48*noise(u*12,v*8)+.3*noise(u*38,v*25)+.22*noise(u*96,v*65);
    const score=Math.floor(6+(n-.5)*18-5*rim+random()*1.7);
    g.fillStyle=cheese[Math.min(9,Math.max(0,score-1))];g.fillRect(x,y,1.7,1.7);
  }
  for(let i=0;i<220;i++){
    const x=random()*w,y=random()*h,a=random()*6,r=w*(.001+random()**3*.013);
    g.save();g.translate(x,y);g.rotate(a);
    g.fillStyle=i<(spinach?105:26)?"#384121":"#852509b0";
    g.beginPath();g.ellipse(0,0,r*1.6,r*.73,0,0,7);g.fill();
    g.fillStyle="#ffedd08c";g.fillRect(-r,-r,1.78*r,.9);g.restore();
  }
  for(const [x,y,dx,dy] of [[w/3,0,0,h],[2*w/3,0,0,h],[0,h*.5,w,0]]){
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<=32;i++)g.lineTo(x+i*dx/32+random()*2,y+i*dy/32+random()*2);
    g.strokeStyle="#65240f8a";g.lineWidth=.006*w;g.stroke();
  }
};
// Keep the ragged, browned edge all the way down to the cream lip.
const crust: Draw = (g,w,h) => {
  const rand = rng(625);
  g.fillStyle="#8d3215"; g.fillRect(0,0,w,h);
  for(let i=0;i<380;i++) {
    const x=rand()*w, y=rand()*h;
    g.fillStyle=["#5e1b0c","#af431c","#973611","#84290f","#c15921","#d78032"][i%6];
    g.beginPath();g.ellipse(x,y,1+rand()*12,.7+rand()*3,rand()*.45,0,7);g.fill();
  }
  for(let x=0;x<w;x++){
    g.fillStyle="#edb46e";g.fillRect(x,0,1.1,h*(.18+.1*Math.sin(x/8)+.11*rand()));
  }
};
const baguette=(i:number):Draw=>(g,w,h)=>{
  const rand=rng(731+17*i), burnt=i===2;
  const c=g.createLinearGradient(0,0,0,h);
  (burnt?["#9a5526","#58200f","#883614","#471809"]:["#b75d1c","#da8a37","#a35020","#6c3319"])
    .forEach((q,j)=>c.addColorStop(j/3,q));
  g.fillStyle=c;g.fillRect(0,0,w,h);
  for(let j=0;j<620;j++){
    const x=rand()*w, y=rand()*h;
    g.fillStyle=j%3?"#42170836":"#f5c07441";
    g.beginPath();g.ellipse(x,y,rand()**3*16+1,rand()*4,-.17+rand()*.34,0,7);g.fill();
  }
  for (let j=0;j<5;j++){
    const x=(j+rand()*.45)*w/5;
    g.lineWidth=1.6;g.strokeStyle="#39140270";g.beginPath();g.moveTo(x,4);
    for(let i=0;i<5;i++)g.lineTo(x+i*5+rand()*6,(i+rand())*h*.116);g.stroke();
    g.lineWidth=.9;g.strokeStyle="#ffcc8191";g.translate(0,1.5);g.stroke();g.translate(0,-1.5);
  }
  for(let j=0;j<3100;j++){
    const x=rand()*w,y=rand()*h;
    g.fillStyle=j%3?"#41180959":"#ffd28770";g.fillRect(x,y,rand()**3*4+1,1+rand());
  }
};
const toast=(i:number):Draw=>(g,w,h)=>{
  const r=rng(i+173),burnt=i===2;
  g.scale(w,h);
  const grad=g.createRadialGradient(.5,.46,.12,.5,.5,.55);
  grad.addColorStop(0,burnt?"#bb753c":"#f2d69d");grad.addColorStop(.71,burnt?"#863512":"#d79e55");
  grad.addColorStop(.9,burnt?"#58210d":"#bc6128");grad.addColorStop(1,burnt?"#56240d":"#9d4c17");
  g.fillStyle=grad;g.fillRect(0,0,1,1);
  for(let j=0;j<1750;j++){
    const x=r(),y=r(),a=.002+r()**4*.027;
    if(Math.hypot(x-.5,y-.5)>.457)continue;
    g.beginPath();g.ellipse(x,y,a,.58*a,r()*6,0,7);
    g.fillStyle=j%4?"#5e210e7a":"#fff7b779";g.fill();
    g.fillStyle="#fff3bd8f";g.fillRect(x-a,y+a*.5,2*a,.004);
  }
};
function lasagna(R:RoomSet,x:number,y:number,z:number,spinach=false){
  const k=R.k,tint=spinach?C.fir:C.navy;
  k.at(x,y,z,0,()=>{
    k.box("gloss",0,0,0,.35,.064,.238,{tint,lm:13,bevel:.018});
    k.box("gloss",0,.055,0,.359,.017,.247,{tint:cream,lm:13,bevel:.007});
    for(const s of [-1,1])k.tube("gloss",[[.172*s,.058,-.064],[.206*s,.073,-.06],[.206*s,.073,.06],[.172*s,.058,.064]],.01,8,{tint,lm:7});
    const side = k.pieces.length;
    k.box("gloss",0,.068,0,.342,.012,.231,{tint:hex("#963517"),lm:12,bevel:.004});
    for (const p of k.pieces.slice(side)) if (p.w>.16 && p.h<.02)
      printFace(p,R.pic(.33,.012,crust,1810,"lasagna-edge"));
    const rows=Array.from({length:13},(_,j)=>Array.from({length:21},(_,i):V3=>[
      (i-10)*.01668,.08065+.0042*Math.abs(Math.sin(i*2+j)*Math.sin(j*.786)*Math.sin(i*.471)),(6-j)*.0185
    ]));
    k.grid("pic",rows,{pic:R.pic(.336,.225,baked(spinach),1310),lm:16});
    for(const i of [0,1,2]) k.at(.067,.082,-.042,i*2.15,()=>{
      const leaf:V3[][]=[0,.37,.71,1].map(t=>[-1,0,1].map((s):V3=>[.012*Math.sin(P*t)*s,.007*Math.sin(P*t)+.002*t+.004*Math.abs(s)*Math.sin(P*t),.041*t]));
      k.grid("leafy",leaf,{tint:mul(hex("#79a639"),1+i*.36),
        shade:[.67,.88,.62,.65,1.47,.76,.92,1.27,.68,.71,.83,.76],lm:3});
    });
  });
}

/** Lettuce leaves with curled edges, tomatoes, slivers of onion. */
function salad(k:K,x:number,y:number,z:number) {
  k.at(x,y,z,0,()=>{
    k.lathe("oak",0,0,0,[[.046,0],[.095,.025],[.132,.091],[.134,.109],[.125,.109],[.109,.077],[0,.077]],26,{tint:C.oak,lm:12});
    const r=rng(14);
    for(let i=0;i<26;i++){
      const a=i*2.4, d=.103*Math.sqrt(i/26), u=Math.cos(a)*d,v=Math.sin(a)*d;
      k.at(u,.113-d*.28,v,a,()=>{
        const rows=[0,.5,1].map(t=>[-1,-.5,0,.5,1].map((s):V3=>[s*(.016+.011*t),t*.049+.016*s*s+.006*r(),(t-.55)*.046+.01*r()]));
        for(const flip of [true,false])k.grid("linen",rows,{tint:mul(hex(i%2?"#a5cb6b":"#d4df76"),1.4+r()*.82),lm:5,flip});
      });
      if(i%3===0)soft(k,"gloss",u,.131-d*.25,v,.036,.03,.035,{e:.95,tint:hex(i%2?"#c13620":"#e74c24"),seg:9,rows:5,lm:5});
    }
    for(let i=0;i<5;i++){
      const a=i*2.4;
      k.tube("gloss",Array.from({length:9},(_,j):V3=>[.068*Math.cos(a)+.03*Math.sin(j/2),.148+.01*Math.sin(j*.4),.072*Math.sin(a)+.033*Math.cos(j/2)]),.0025,4,{tint:hex("#e6bcbe"),lm:2});
    }
  });
}

function garlicBread(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  plate(k,x,y,z,.135,cream,{rim:C.navy});
  const r=rng(28);
  for(let i=0;i<4;i++) k.at(x+(i%2-.5)*.084,y+.008,z+(Math.floor(i/2)-.5)*.071,(r()-.5)*.18,()=>{
    soft(k,"pan",0,0,0,.081,.036,.069,{tint:hex(i===2?"#582c17":["#ab723b","#8a4721","#753722","#a95f2d"][i]),e:.72,ev:.34,seg:14,rows:6,lm:7});
    printFace(k.pieces[k.pieces.length-1],R.pic(.247,.052,baguette(i),1480));
    const st:number[]=[];
    soft(k,"pan",0,.033,0,.07,.008,.057,{e:.75,ev:.5,seg:13,rows:5,lm:6,
      at:p=>{st.push(.5+p[0]/.07,.5-p[2]/.057);return p;}
    });
    printFace(k.pieces[k.pieces.length-1],R.pic(.07,.057,toast(i),2500),st);
    for(let j=0;j<12;j++){
      const u=(r()-.5)*.052,v=(r()-.5)*.038;
      k.box("pan",u,.0394+.00011*j,v,.003+r()*.004,.0022,.003,{tint:j%3===0?C.fir:hex(j%2?"#ffd98e":"#99521c"),lm:1,noCast:true});
    }
  });
}

export function supper(R:RoomSet){
  const k=R.k;
  k.at(0,.76,-1.5,0,()=>{
    k.box("linen",1.5,0,0,1.752,.003,.36,{tint:hex("#b58362"),lm:15,skip:"b"});
    for(const s of [-1,1]) for(const q of [.148,.163])k.box("linen",1.5,.003,s*q,1.752,.0008,.006,{tint:C.madder,lm:3,skip:"b",noCast:true});
    const places=[[.86,.37,0],[2.14,.37,0],[.82,-.37,P],[2.2,-.37,P],[.42,0,-P/2],[2.58,0,P/2]];
    places.forEach(([x,z,a],i)=>k.at(x,0,z,a,()=>{
      plate(k,0,0,0,.144,cream,{rim:C.navy});
      plate(k,0,.008,0,.096,i%2?C.chalk:hex("#c7d2ca"),{rim:C.oak});
      // Fork and knife, with the tines clear of the napkin.
      k.at(.207,0,.008,.03*(i-2),()=>{
        k.box("linen",0,0,0,.091,.005,.205,{tint:i%2?hex("#4a5a52"):hex("#465465"),lm:8,bevel:.002});
        const steel={tint:hex("#bfc1ba"),lm:2,noCast:true};
        for(const s of [-1,1])k.box("steel",s*.019,.005,.033,.011,.003,.113,{...steel,bevel:.0013});
        k.box("steel",-.019,.005,-.0335,.021,.003,.02,steel);
        for(let j=0;j<4;j++) k.box("steel",-.028+j*.006,.006,-.063,.0029,.002,.039,steel);
        k.box("steel",.015,.005,-.055,.019,.002,.063,{...steel,bevel:.001});
      });
      if (i===1||i===2) wineglass(k,-.153,0,-.139,i===1?hex("#64192b"):hex("#edc678"));
      else glass(k,-.146,0,-.137,.034,.121,i%2?hex("#f0cd6a"):hex("#adcad0"));
    }));
    k.at(0,.003,0,0,()=>{
      lasagna(R,1.5,0,.023);
      garlicBread(R,.832,0,0);
      salad(k,1.906,0,.012);
      jug(k,2.214,0,.003,hex("#aac6ce"),-.31,1.25);
      hydrangeas(k,1.155,0,-.064,1.37,5,hex("#985653"));
      for(const i of [0,1]){
        const x=1.054+i*.068;
        k.lathe("gloss",x,0,.101,[[.023,0],[.025,.01],[.022,.067],[.015,.083],[0,.083]],14,{tint:i?hex("#3c251a"):C.chalk,lm:6});
        k.lathe("steel",x,.075,.101,[[.023,0],[.022,.016],[.016,.02],[0,.021]],12,{tint:C.putty,lm:3});
        for(let j=0;j<4;j++) k.lathe("steel",x+.008*Math.cos(j*1.57),.096,.101+.008*Math.sin(j*1.57),[[.0017,0],[0,.0007]],6,{tint:C.iron,lm:1});
      }
      plate(k,1.227,0,.095,.067,C.chalk);
      k.box("gloss",1.227,.008,.095,.073,.026,.038,{tint:hex("#f8d888"),lm:4,bevel:.004});
      for(const i of [0,1]){
        const x=2.094,z=i?.092:-.089;
        k.lathe("gloss",x,0,z,[[.036,0],[.058,.046],[.059,.063],[.055,.063],[.051,.045],[0,.028]],16,{tint:i?C.cream:C.sage,lm:7});
        k.lathe(i?"pan":"gloss",x,.049,z,[[.052,0],[0,i?.024:.002]],16,{tint:i?hex("#f9e3b2"):hex("#9e2b14"),lm:5});
        if(i)for(let j=1;j<=16;j++){
          const a=j*2.4,d=.045*Math.sqrt(j/16);
          k.box("pan",x+d*Math.cos(a),.07-d*.45,z+d*Math.sin(a),.014,.004,.003,{tint:cream,lm:2});
        }
      }
    });
  });
}

function bottle(R:RoomSet,x:number,y:number,z:number,name:string,tone:string,h:number){
  const wine=name.endsWith("wine")||name==="Sparkling";
  const accent=wine ? (name==="Red wine"?"#873728":"#77723e") : name==="Beer"?"#724221":name==="Juice"?"#ba562b":"#23544e";
  const k=R.k,r=.042,tint=hex(tone),p=R.pic(.12,.085,(g,w,H)=>{
    g.fillStyle=wine?"#e9dcbf":accent;g.fillRect(0,0,w,H);
    g.strokeStyle=g.fillStyle=wine?accent:"#f5e9d3";g.lineWidth=H*.02;
    g.strokeRect(.055*w,.06*H,.89*w,.88*H);g.textAlign="center";g.textBaseline="middle";
    g.font="bold "+H*.142+"px Georgia";g.fillText(wine?"NORTH POINT":name==="Beer"?"WHARF":"ORCHARD",w/2,H*.215,w*.72);
    g.beginPath();g.moveTo(.39*w,.535*H);g.lineTo(.484*w,.32*H);g.lineTo(.484*w,.535*H);g.fill();
    g.beginPath();g.moveTo(.511*w,.535*H);g.lineTo(.511*w,.349*H);g.lineTo(.588*w,.535*H);g.fill();
    g.fillRect(.38*w,.556*H,.24*w,.03*H);
    g.font="bold "+H*.208+"px Georgia";g.fillText(name,w/2,H*.76,w*.72);
  },1490);
  k.lathe("gloss",x,y,z,[[.036,0],[r,.009],[r,h*.556],[.036,h*.659],[.015,h*.729],[.014,h*.91],[.015,h],[0,h]],14,{tint,lm:8});
  k.lathe("lacquer",x,y+h*.89,z,[[.016,0],[.016,h*.114],[0,h*.114]],10,{tint:C.brass,lm:3});
  k.grid("pic",[.036,.121].map(t=>Array.from({length:7},(_,j):V3=>{
    const a=(j-3)*P/7; return [x+.0435*Math.sin(a),y+t,z+.0435*Math.cos(a)];
  })),{pic:p,lm:8});
}

export function buffet(R:RoomSet){
  const k=R.k;
  // The drinks tray rests on the iron bands of the old sea chest.
  k.at(.95,.58,-5.66,0,()=>{
    k.box("oak",-.198,0,.001,.779,.02,.387,{tint:C.oak,lm:10,bevel:.006,skip:""});
    for(const s of [-1,1]){
      k.box("oak",-.198,.02,.001+s*.187,.775,.014,.012,{tint:C.walnut,lm:5,bevel:.003});
      k.box("oak",-.198+s*.383,.02,.001,.012,.014,.362,{tint:C.walnut,lm:5,bevel:.003});
    }
    const drinks:[string,string,number][]=[["Red wine","#372123",.329],["White wine","#708347",.316],["Sparkling","#6993a4",.254],["Beer","#683918",.261],["Juice","#be6d26",.257],["Soda","#34514c",.239]];
    drinks.forEach(([name,t,h],i)=>bottle(R,-.502+i*.111,.02,-.074,name,t,h));
    for(let i=0;i<4;i++) glass(k,-.505+i*.115,.02,.093,.037,.113);
    jug(k,.096,.02,.081,hex("#f1cc65"),2.82);
    pie(k,.395,-.005,-.021,"apple",1.17);
  });
  // Another pan for anyone who doesn't eat meat.
  lasagna(R,4.889,.92,-5.473,true);
  handCard(R,4.92,.92,-5.268,"Veggie lasagna",{w:.174,h:.058,rot:-.09});
  // A layer cake with chocolate frosting, on a footed plate.
  k.at(6.631,.92,-5.475,0,()=>{
    const chocolate=hex("#542719");
    k.lathe("gloss",0,0,0,[[.079,0],[.081,.007],[.041,.023],[.036,.069],[.151,.089],[.153,.103],[0,.103]],26,{tint:C.cream,lm:8});
    k.lathe("pan",0,.103,0,[[.124,0],[.126,.045],[.123,.057],[.126,.072],[.126,.116],[.12,.126],[0,.13]],28,{tint:chocolate,lm:10});
    k.lathe("gloss",0,.103,0,[[.126,.044],[.127,.057],[.126,.065]],28,{tint:hex("#ad6e45"),lm:5});
    for(let i=0;i<18;i++) {
      const a=i*P/9;
      soft(k,"gloss",.102*Math.cos(a),.226,.102*Math.sin(a),.036,.022,.035,{tint:mul(chocolate,1.33),lm:5,e:.9,seg:8,rows:5});
      if(i%3===0) soft(k,"gloss",.102*Math.cos(a),.244,.102*Math.sin(a),.018,.017,.018,{tint:C.madder,lm:4,e:1,seg:7,rows:4});
    }
  });
  cup(k,6.925,.92,-5.383,C.sage,{s:1.26,turn:-.5,fill:hex("#914921")});
  // Nora's old index card on top of the recipe box.
  k.box("oak",3.494,.92,-5.742,.236,.13,.159,{tint:C.walnut,lm:8,bevel:.007});
  k.box("oak",3.494,1.05,-5.742,.246,.035,.163,{tint:C.oak,lm:6,bevel:.005});
  handCard(R,3.491,1.085,-5.742,"Nora’s lasagna\nTomato sauce, beef\nRicotta, Parmesan",{w:.192,h:.123,rot:.03});
  k.box("paper",3.489,.92,-5.361,.215,.051,.152,{tint:C.madder,lm:5,bevel:.007});
  k.box("linen",3.437,.971,-5.361,.033,.002,.152,{tint:C.cream,lm:3});
  const label=R.pic(.1,.081,(g,w,h)=>{
    g.fillStyle="#f0ddab";g.fillRect(0,0,w,h);g.fillStyle="#682821";g.textAlign="center";
    g.font="bold "+h*.219+"px Georgia";g.fillText("Chocolates",w/2,h*.57,w*.9);
  },960);
  k.rect("pic",[3.472,.9715,-5.32],[.1,0,0],[0,0,-.081],{pic:label,lm:4});
}
