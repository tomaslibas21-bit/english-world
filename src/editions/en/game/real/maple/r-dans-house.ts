// The big room at Dan and Nora's. Dimensions are in metres.
import { rng } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";
import { cup, drumTable, framed, plate } from "@/game/real/rooms/furniture";
import { clock } from "@/game/real/rooms/office";
import { HARBOR as C } from "./in-parts";
import { cookie } from "./in-food";
import { asters } from "./in-garden";

const P = Math.PI;
const quilt: Draw = (g,w,h) => {
  const rand = rng(72), ink = ["#843c36","#b55742","#455468","#435342","#99623c","#2a414e"];
  g.fillStyle="#ede1c5"; g.fillRect(0,0,w,h);
  const a=w/3.5, b=a/4, patch=(x:number,y:number,d:number,t:string)=>{
    g.fillStyle=t; g.beginPath(); g.moveTo(x,y); g.lineTo(x+b*d,y);
    g.lineTo(x,y+b*d); g.fill();
  };
  // Each eight-pointed star is pieced from scraps of two prints.
  for(let j=0;j*a<h;j++) for(let i=0;i<3;i++) {
    g.save(); g.translate((i+.75)*a,(j+.5)*a);
    const t=ink[(i+2*j)%6], u=ink[(i+2*j+2)%6];
    for(let n=0;n<4;n++){
      patch(0,0,1,t); patch(b,b,-1,u);
      patch(b,b,1,t); patch(2*b,b,-1,t);
      g.rotate(P/2);
    }
    g.strokeStyle="#bda68b"; g.lineWidth=w*.0014; g.strokeRect(-2*b,-2*b,a,a);
    g.restore();
  }
  for(const x of [0,w-b]){
    g.fillStyle="#883934"; g.fillRect(x,0,b,h);
    g.fillStyle="#d6b37b"; for(const f of [.18,.78]) g.fillRect(x+b*f,0,b*.043,h);
    for(let j=0;j*b*.6<h;j++) {
      g.beginPath();g.arc(x+b*.5,b*.6*j,b*.075,0,2*P);g.fill();
    }
  }
  for(let i=0;i<17000;i++) {
    g.fillStyle=rand()<.5?"#fff8dd48":"#39201b20";
    g.fillRect(w*rand(),h*rand(),.004*w,.0016*w);
  }
  g.strokeStyle="rgba(80,48,31,.32)";g.lineWidth=.0018*w;g.setLineDash([.005*w,.004*w]);
  for(let x=-h;x<w;x+=b){
    g.beginPath();g.moveTo(x,0);g.lineTo(x+h,h);g.moveTo(x,h);g.lineTo(x+h,0);g.stroke();
  }
};

/** Keep the seat under the two visitors. The cover falls between them. */
export function sittingRoom(R:RoomSet) {
  const k=R.k, navy=hex("#1c304c");
  k.at(-5,0,2.5,P,()=>{
    const q={tint:navy,lm:15,e:.24,ev:.46,seg:28,rows:10};
    for(const s of [-1,1]) {
      for(const z of [-.32,.32]) k.lathe("oak",s*1.04,0,z,[[.036,0],[.041,.076],[.056,.138]],10,{tint:C.walnut,lm:5});
      soft(k,"woolRug",s*1.066,.13,0,.19,.52,.86,{...q,ev:.28});
      soft(k,"woolRug",s*1.066,.54,.017,.23,.166,.872,{...q,e:.33,ev:.83});
    }
    soft(k,"woolRug",0,.125,0,2.056,.18,.84,q);
    soft(k,"woolRug",0,.293,-.375,2.208,.55,.119,q);
    for(const i of [-1,0,1]) {
      soft(k,"woolRug",i*.651,.295,.042,.65,.15,.677,{...q,cap:true,puff:.013});
      soft(k,"woolRug",i*.67,.419,-.236,.672,.462,.18,{...q,e:.32,at:([x,y,z])=>[x,y,z-(y-.42)*.177]});
    }
    // A folded quilt, over the back and down the front of the centre cushion.
    const path=[[.406,.273],[.406,.36],[.389,.421],[.35,.446],[.26,.461],[.02,.473],[-.103,.465],[-.142,.497],[-.169,.632],[-.214,.829],[-.236,.87],[-.277,.891],[-.35,.889],[-.422,.852],[-.448,.792],[-.45,.64],[-.45,.495]];
    const Q=path.map(([z,y],i)=>Array.from({length:17},(_,j):V3=>{
      const u=j/16-.5, f=.007*Math.sin(24*u+i*.23)+.004*Math.sin(47*u+i*.36);
      return [-.045+u*.44+.006*Math.cos(i*.47),y+(i>1&&i<7||i>9&&i<14?f*.48:0),z+(i<2||i>6&&i<11||i>13?f:0)];
    }));
    k.grid("pic",Q,{pic:R.pic(.44,1.52,quilt,740),lm:18});
    // The hem is high enough to see the lining from the side.
    const lining=Q.map((row,i)=>{
      const [za,ya]=path[Math.max(0,i-1)], [zb,yb]=path[Math.min(path.length-1,i+1)];
      const t=.003/Math.hypot(zb-za,yb-ya);
      return row.map(([x,y,z]):V3=>[x,y+t*(zb-za),z-t*(yb-ya)]);
    });
    k.grid("woolRug",lining,{flip:true,tint:C.cream,lm:5});
    for(const j of [0,16]) {
      k.tube("linen",Q.map(row=>row[j]),.005,5,{tint:C.madder,lm:4});
      k.tube("linen",Q[j].filter((_,i)=>i%2===0),.004,4,{tint:C.madder,lm:4});
    }
    soft(k,"linen",-.88,.445,-.007,.172,.181,.292,{...q,tint:C.putty,e:.46,ev:.55,at:([x,y,z])=>[x-.13*(y-.445),y,z]});
  });
  drumTable(k,-5,1,.5,.38,{mat:"oak",tint:C.walnut,foot:"oak"});
  const coffee=hex("#361b0e");
  cup(k,-5.24,.38,1.17,C.cream,{turn:2.44,fill:coffee,s:1.26});
  cup(k,-4.76,.38,1.15,C.navy,{turn:-.68,fill:coffee,s:1.16});
  plate(k,-5.01,.38,1.02,.115,C.cream,{rim:C.navy});
  for (const [j,[x,z]] of [[-.042,.026],[.041,.025],[0,-.045]].entries()) cookie(k,-5.01+x,.388,1.02+z,.83,j+15);
  // Dan's notes lying open next to the coffee.
  k.at(-5,.38,.746,-.1,()=>{
    k.box("linen",0,0,0,.293,.015,.187,{tint:C.fir,lm:5,bevel:.003});
    k.box("paper",0,.015,0,.283,.01,.183,{tint:C.cream,lm:4});
    k.rect("pic",[-.141,.0255,.091],[.282,0,0],[0,0,-.182],{pic:R.pic(.282,.182,plans,1300),lm:6,noCast:true});
    k.tube("lacquer",[[.116,.029,.063],[.089,.029,-.076]],.0033,6,{tint:hex("#de9c23"),lm:2});
  });
}

const plans:Draw=(g,w,h)=>{
  g.fillStyle="#f1e7cd";g.fillRect(0,0,w,h);
  g.scale(w/300,h/190);g.strokeStyle="#778d9e";g.lineWidth=.25;
  for(let i=0;i<300;i+=10){g.beginPath();g.moveTo(i,0);g.lineTo(i,190);g.moveTo(0,i);g.lineTo(300,i);g.stroke();}
  g.strokeStyle="#314e68";g.fillStyle="#314e68";g.lineWidth=1.6;
  g.beginPath();g.moveTo(18,44);g.quadraticCurveTo(165,69,279,37);g.lineTo(242,76);g.lineTo(24,78);g.closePath();g.stroke();
  g.beginPath();g.moveTo(27,102);g.lineTo(27,146);g.quadraticCurveTo(197,171,275,124);g.quadraticCurveTo(197,77,27,102);g.stroke();
  for(let i=0;i<8;i++){
    const x=42+i*27, a=25-13*(i/7)**4;
    g.beginPath();g.moveTo(x,124-a);g.lineTo(x,124+a);g.stroke();
    g.beginPath();g.moveTo(x,77);g.lineTo(x-3,49+5*Math.sin(i*.48));g.stroke();
  }
  g.font="bold 14px Georgia";g.fillText("Dan’s skiff",17,24);
  g.font="italic 12px Georgia";g.fillText("14 feet",215,23);g.fillText("Still to do",17,177);
  g.fillStyle="#9f4233";g.fillText("seat, rails and oars",90,177);
};

/** A pine bench under the model, with the ribs still showing at one end. */
export function skiff(R:RoomSet) {
  const k=R.k;
  R.wall("left",()=>{
    k.at(9.7,0,.33,0,()=>{
      k.box("oak",0,.726,0,2.1,.052,.63,{tint:C.oak,lm:14,bevel:.01,skip:""});
      for(const s of [-1,1]) {
        for(const z of [-.23,.23]) k.box("oak",s*.905,0,z,.096,.726,.094,{tint:C.walnut,lm:7,bevel:.006,rot:true,skip:"bt"});
        k.box("oak",0,.618,s*.231,1.72,.108,.072,{tint:C.walnut,lm:8,skip:"tew"});
      }
      k.box("oak",0,.778,0,1.24,.048,.048,{tint:C.walnut,lm:6,skip:""});
      for(const u of [-.46,.42]) k.box("oak",u,.752,0,.048,.026,.29,{tint:C.navy,lm:6});
      const keel = Array.from({length:17},(_,j):V3=>{
        const u=j/16;
        return [u*1.35-.665,.825+.033*u**5,0];
      });
      k.tube("oak",[...keel,[.8,1.052,0]],.014,8,{tint:C.walnut,lm:6});
      for(const s of [-1,1]){
        const frame=(u:number,t:number):V3=>[u*1.35-.665+.115*u*t,.826+.033*u**5+t*(.15+.043*u**5),s*(1-u**3)*(.013+.16*t**.61)];
        for(const u of [0,.12,.24,.36,.48,.6,.72,.84,.96]) k.tube("oak",[0,.15,.3,.57,.91,1].map(t=>frame(u,t)),.011,6,{tint:C.oak,lm:4});
        k.tube("oak",Array.from({length:17},(_,j)=>frame(j/16,1)),.013,7,{tint:C.walnut,lm:5});
        for(let i=0;i<5;i++){
          const a=i/5, b=a+.194;
          const rows=[a,b].map(t=>Array.from({length:16},(_,j)=>frame((i>2?.6:1)*j/15,t)));
          for(const flip of [true,false])k.grid("oak",rows,{flip,tint:mul(C.pine,1-.08*(i%2)),lm:9});
        }
      }
      k.box("oak",-.668,.826,0,.019,.15,.276,{tint:C.oak,lm:6,bevel:.007,skip:""});
      // A small block plane and spare stock beside the jig.
      for(let j=0;j<3;j++)k.box("oak",-.003,.752+j*.008,.224,1.31-j*.035,.008,.042,{tint:C.pine,lm:6});
      k.at(-.861,.752,.065,-.427,()=>{
        k.box("steel",0,0,0,.074,.026,.186,{tint:C.iron,lm:6,bevel:.005});
        k.box("oak",0,.026,-.036,.058,.045,.086,{tint:C.walnut,lm:6,bevel:.01});
        k.lathe("brass",0,.026,.05,[[.018,0],[.015,.026],[.023,.04],[.018,.054],[0,.057]],12,{tint:C.brass,lm:4});
      });
      const w=.818,h=.518; k.at(0,0,-.33,0,()=>framed(k,0,1.684,w,h,R.pic(w,h,plans,500),C.walnut,{mount:.04,f:.016}));
    });
  });
  R.solids.push([-7.99,-4.75,-7.34,-2.65]);
}

/** A clock in the kitchen reads a few minutes to eleven. */
const late:Draw=(g,w,h)=>{
  g.fillStyle="#ede5d0";g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle=g.strokeStyle="#302623";
  g.font="bold "+w*.087+"px Georgia";g.textBaseline="middle";g.textAlign="center";
  for(let i=1;i<=12;i++)g.fillText(String(i),w*.38*Math.sin(i*P/6),-h*.38*Math.cos(i*P/6));
  for(const [a,d,b] of [[-.56,.26,.026],[-.315,.39,.015]]){
    g.beginPath();g.lineWidth=b*w;g.moveTo(0,0);g.lineTo(w*d*Math.sin(a),-h*d*Math.cos(a));g.stroke();
  }
  g.fillStyle="#aa8844";g.beginPath();g.arc(0,0,w*.028,0,7);g.fill();
};

/** The brick hearth fits the old recess beside the garden doors. */
export function fireside(R:RoomSet){
  woodpile(R);
  const k=R.k;
  R.wall("back",()=>{
    clock(R,8.85,2.14,.238,{face:late,rim:C.walnut,mat:"oak"});
    k.at(6.5,0,0,0,()=>{
      k.box("soapstone",0,0,.324,1.534,.08,.648,{tint:hex("#626260"),lm:12,bevel:.009,skip:"nb"});
      const ash=hex("#241c19");
      k.box("oldBrick",0,.08,.044,1.425,.843,.088,{lm:12,tint:mul(ash,3.8),skip:"ntb"});
      for(const s of [-1,1]) {
        k.box("oldBrick",s*.566,.08,.223,.306,.845,.446,{lm:19,skip:"ntb"});
        k.box("steel",s*.273,.08,.302,.032,.088,.316,{tint:ash,lm:6,bevel:.005});
        k.lathe("steel",s*.273,.08,.447,[[.048,0],[.031,.031],[.014,.235],[.028,.24],[.018,.255],[0,.28]],10,{tint:ash,lm:5});
      }
      k.box("oldBrick",0,.925,.223,1.438,.223,.446,{lm:18,skip:"nt",off:[0,.845]});
      k.box("oldBrick",0,.881,.457,.99,.188,.027,{lm:14,rot:true,skip:""});
      for(const [y,z] of [[.228,.219],[.228,.341],[.334,.28]]){
        k.tube("bark",[[-.354,y,z],[.369,y,z]],.061,10,{tint:C.walnut,lm:7});
      }
      for(const [w,y,h,d] of [[1.465,1.148,.037,.473],[1.488,1.185,.044,.51],[1.543,1.229,.075,.558]]){
        k.box("oak",0,y,d/2,w,h,d,{lm:14,bevel:.006,skip:"n",tint:C.walnut});
      }
      asters(k,-.34,1.304,.276,1.54,8,C.madder);
      for(const x of [.306,.506]){
        k.lathe("brass",x,1.304,.29,[[.056,0],[.05,.011],[.024,.028],[.015,.071],[.01,.158],[.03,.168],[.03,.191],[0,.191]],14,{tint:C.brass,lm:6});
        k.lathe("wool",x,1.495,.29,[[.014,0],[.011,x*.25+.087],[0,x*.25+.087]],10,{tint:C.cream,lm:4});
      }
    });
  });
}

export function shade(R:RoomSet){
  const k=R.k;
  k.at(1.5,1.98,-1.5,0,()=>{
    const brass={tint:hex("#ad7938"),lm:8};
    k.tube("brass",[[0,.217,0],[0,R.h-1.98,0]],.008,7,brass);
    k.lathe("brass",0,R.h-1.98-.079,0,[[.009,0],[.028,.002],[.032,.04],[.091,.055],[.098,.07],[.098,.079]],16,brass);
    k.lathe("brass",0,0,0,[[.063,.193],[.061,.257],[.044,.268],[.034,.292],[.011,.303],[0,.303]],18,brass);
    k.lathe("brass",0,0,0,[[.411,0],[.421,.012],[.404,.031],[.315,.089],[.176,.139],[.111,.145],[.095,.177],[.095,.194],[0,.204]],36,brass);
    k.lathe("gloss",0,0,0,[[0,.133],[.184,.128],[.331,.066],[.411,0]],32,{tint:C.cream,lm:5});
    soft(k,"milk",0,-.035,0,.134,.143,.134,{tint:[.68,.54,.39],lm:.4,e:1,seg:16,rows:8,noCast:true});
    R.lamp([0,.024,0],30,[1,.86,.65],.176);
  });
}

// An oil sketch of the point in a swell, one of the paintings by Dan's sister.
export const point:Draw=(g,w,h)=>{
  const rand=rng(208),pick=(list:string[])=>list[Math.floor(rand()*list.length)];
  g.save();g.scale(w/600,h/400);
  const mark=(x:number,y:number,u:number,v:number,t:string)=>{
    g.strokeStyle=t;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const wash=(x:number,y:number,a:number,b:number,c:string,d:string)=>{
    const l=g.createLinearGradient(0,y,0,y+b);l.addColorStop(0,c);l.addColorStop(1,d);g.fillStyle=l;g.fillRect(x,y,a,b);
  };
  const shape=(c:string,...path:number[][])=>{
    g.beginPath();for(const [x,y] of path)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill();
  };
  wash(0,0,600,219,"#708499","#e5d7bc");
  for(let i=0;i<19;i++){
    const X=rand()*600,Y=rand()*181;
    for(let j=0;j<90;j++){
      const d=(rand()-.5)*140, x=X+d,y=Y+rand()*(17-Math.abs(d)*.18)+d*.051;
      g.lineWidth=rand()*5+.2;mark(x,y,x+rand()*53,y+rand()*2,"#fff4d824");
    }
  }
  wash(0,219,600,185,"#425868","#2b4045");
  for(let i=0;i<2600;i++){
    const x=600*rand(),y=219+rand()*185;
    g.lineWidth=1+rand()*3;mark(x,y,x+rand()*46,y-.034*(y-219),pick(["#9aafb294","#3e5e6f98","#c4c6bc80","#14283179"]));
  }
  // Pines on the headland and a light keeper's cottage.
  for(let x=0;x<357;x+=3){
    const y=108+.279*x+8*Math.sin(.072*x),d=23+rand()*41-.059*x;
    g.fillStyle="#313c31";g.fillRect(x,y-1,4,236-y);
    for(let j=0;j<38;j++){
      const t=rand(),u=x+(rand()-.5)*t*d*.64;
      g.lineWidth=1+rand()*5;mark(x,y-d+t*d,u,y-d+t*d+4,pick(["#566041","#4c4a31","#2e3934","#263e38","#2f3c2b"]));
    }
  }
  g.fillStyle="#eadabe";g.fillRect(220,154,74,38);
  shape("#a14c30",[208,157],[232,133],[288,133],[307,157]);
  shape("#b0a896",[208,157],[232,133],[252,157],[252,191],[208,191]);
  for(const x of [219,240,265,280]){g.fillStyle="#373738";g.fillRect(x,165,5,8);}
  shape("#ede0c5",[302,205],[313,99],[333,99],[346,206]);
  shape("#a69d89",[302,205],[313,99],[320,99],[319,206]);
  g.fillStyle="#30383a";g.fillRect(306,99,34,6);g.fillRect(312,78,22,22);
  shape("#72362b",[305,79],[323,64],[341,79]);
  g.fillStyle="#ffeaae";g.fillRect(320,82,8,12);g.fillStyle="#313c42";g.fillRect(322,127,5,10);
  // Exposed granite breaks into slate, umber and ochre planes.
  for(let j=0;j<7;j++)for(let i=0;i<20;i++){
    const x=i*27-22+rand()*15,y=174+15*j+.00048*x*x+rand()*24;
    if(x>420||x>179&&y>304-x*.097)continue;
    const a=26+rand()*32,b=18+rand()*36;
    shape(pick(["#483f39","#30373a","#4a4848","#5a4d42"]),[x,y],[x+a*.73,y-8],[x+a,y+8],[x+a*.83,y+b],[x-11,y+b+15]);
    shape(pick(["#a57f61","#c0a183","#837263","#b09372"]),[x,y],[x+a*.73,y-8],[x+a,y+8],[x+a*.18,y+13]);
    g.lineWidth=2;mark(x+2,y+2,x+a*.64,y-6,"#d1b894");
  }
  for(let j=0;j<7;j++){
    const y=273+j*24;
    for(let i=0;i<390;i++){
      const x=40+rand()*605,b=y+Math.sin(x*.044+j)*8-x*.047+rand()*18;
      g.lineWidth=rand()*3.4;mark(x,b,x+rand()*19,b-3,pick(["#f6eedcc9","#c2c7c875","#fffae7ad"]));
    }
  }
  for(let i=0;i<15300;i++){
    g.fillStyle=pick(["#f4e3bf30","#321e1520","#eee7dd31"]);g.fillRect(rand()*600,rand()*400,rand()*5,rand()*2.2);
  }
  g.restore();
};
/** Fresh split ends facing the room, bark on one side of each stick. */
function woodpile(R:RoomSet){
  const k=R.k,r=rng(141);
  k.at(-.463,0,-5.7,0,()=>{
    k.box("steel",0,0,0,.423,.034,.365,{tint:C.iron,lm:6});
    for(const s of [-1,1])k.tube("steel",[[.204*s,.028,-.122],[.204*s,.447,-.122],[.204*s,.49,-.085],[.204*s,.49,.085],[.204*s,.447,.122],[.204*s,.028,.122]],.009,6,{lm:4,tint:C.iron});
    for(let i=0;i<13;i++) {
      const x=i===12?-.02:((i%3)-1)*.126, y=.034+Math.floor(i/3)*.10, z=.159+r()*.053;
      const shape:[number,number][]=[[-.032,0],[.045,0],[.06,.029+r()*.024],[.024+r()*.02,.1],[-.016,.1],[-.058,.061+r()*.018]];
      const pic=R.pic(.12,.10,(g,w,h)=>{
        const random=rng(945+i),cx=w*random(),cy=h*(i%2?.1:1);
        g.fillStyle=["#b37d55","#c89967","#c38a59","#d1a26d"][i%4];g.fillRect(0,0,w,h);
        for(let l=.05;l<1.6;l+=.07+.053*random()){
          g.strokeStyle="#55291068";g.lineWidth=.016*w;g.beginPath();g.ellipse(cx,cy,l*w,l*h*1.1,.19,0,7);g.stroke();
        }
        g.beginPath();g.moveTo(cx,cy);g.lineTo(w*.37,h*.52);g.lineTo(.22*w,h*.41);g.strokeStyle="#583421";g.stroke();
      },490);
      k.poly("pic",[x,y,z],[1,0,0],[0,1,0],shape,[],{pic,lm:9});
      k.poly("oak",[x,y,-.177],[1,0,0],[0,1,0],shape,[],{tint:C.oak,flip:true,lm:4});
      shape.forEach(([a,b],j)=>{
        const [c,d]=shape[(j+1)%shape.length],bark=j===(i%2?2:4);
        k.grid(bark?"bark":"oak",[-.177,z].map(u=>[[x+a,y+b,u],[x+c,y+d,u]]),{lm:7,tint:bark?C.walnut:C.pine,rot:true});
      });
    }
  });
  R.solids.push([-.677,-5.9,-.249,-5.485]);
}
