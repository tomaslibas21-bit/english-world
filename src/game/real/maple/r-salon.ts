// The glass in both frames shares the view of the street behind the chairs.
import { rng, type Kit } from "@/game/real/kit";
import { hex, mul, type RGB, type Draw, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { board } from "@/game/real/rooms/shapes";
import { fit, SANS, SCRIPT, SERIF } from "@/game/real/rooms/letters";
import { glassIn } from "@/game/real/rooms/mirrors";
import { payment } from "./r1-payment";
import { cardReader, register } from "@/game/real/rooms/details";
import { BRASS, framed } from "@/game/real/rooms/furniture";
import { HARBOR as C } from "./in-parts";

const P=Math.PI, ink="#523a34", rose="#8c464a", paper="#fcf5e8";

export function oval(k:Kit,x:number) {
  const N=60, y=1.96;
  const outline=(dr:number):[number,number][]=>Array.from({length:N},(_,i)=>{
    const a=2*P*i/N;
    const curve=(q:number)=>Math.sign(q)*Math.abs(q)**.78;
    return [(.576+dr)*curve(Math.cos(a)),(.974+dr)*curve(Math.sin(a))];
  });
  const rim=(dr:number,z:number):V3[]=>{
    const row=outline(dr).map(([a,b]):V3=>[x+a,y+b,z]);
    return [...row,row[0]];
  };
  k.poly("lacquer",[x,y,.002],[1,0,0],[0,1,0],outline(.038),[],{tint:C.walnut,lm:3,flip:true});
  k.grid("oak",[rim(.038,.002),rim(.038,.038),rim(.03,.047),rim(.013,.05),rim(0,.044),rim(0,.002)],{tint:C.walnut,lm:9});
  k.grid("brass",[rim(.016,.05),rim(.012,.054),rim(.006,.054),rim(.002,.047)],{tint:BRASS,lm:5});
  glassIn(k,"back",[x,y,.036],[1,0,0],[0,1,0],outline(.001));
}

export const lettering:Draw=(g,w,h)=>{
  g.clearRect(0,0,w,h);
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=g.strokeStyle="#814041";
  fit(g,"Snip & Style",w*.5,h*.48,w*.732,h*.758,SCRIPT);
  for(const a of [-1,1]){
    g.save();g.translate(w*.5,h*.586);g.scale(a*w,h);
    g.beginPath();g.moveTo(.357,0);
    g.bezierCurveTo(.379,.033,.403,-.146,.464,-.056);
    g.bezierCurveTo(.498,-.009,.47,.038,.462,-.002);
    g.bezierCurveTo(.461,-.017,.47,-.025,.471,-.02);
    g.bezierCurveTo(.413,-.111,.384,.078,.357,0);
    g.fill();g.restore();
  }
};

const services:Draw=(g,w,h)=>{
  g.fillStyle=paper;g.fillRect(0,0,w,h);
  g.strokeStyle="#c1a17f";g.lineWidth=.004*w;g.strokeRect(.023*w,.031*h,.954*w,.938*h);
  g.fillStyle=rose;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Services",.5*w,.166*h,.7*w,.177*h,SERIF,"italic bold");
  g.fillStyle="#c7ac87";g.fillRect(.12*w,.28*h,.76*w,.005*h);
  const items=[["Haircut","$35"],["Bangs trim","$15"],["Wash","+$5"],["Blow-dry","+$5"]];
  items.forEach(([name,price],i)=>{
    const y=h*(.367+.136*i);
    g.fillStyle=ink;g.textAlign="left";
    fit(g,name,w*.09,y,w*.573,h*.105,SERIF,"bold");
    g.textAlign="right";g.fillStyle=rose;
    fit(g,price,w*.91,y,w*.216,h*.101,SANS,"800");
  });
  g.fillStyle=ink;g.textAlign="center";
  fit(g,"Walk-ins welcome",.5*w,.898*h,.81*w,h*.065,SANS,"700");
};

// Four samples for the question about length and style.
const styles:Draw=(g,w,h)=>{
  g.fillStyle=paper;g.fillRect(0,0,w,h);
  g.save();g.scale(w/1000,h/345);
  ["Straight","Waves","Layers","Bangs"].forEach((name,i)=>{
    const c=["#613823","#884220","#b18144","#3c2925"][i];
    g.save();g.translate(130+i*246,119);
    g.fillStyle=["#e5d6cc","#e7d8c1","#d7ded9","#e4d3d5"][i];g.fillRect(-107,-98,214,220);
    g.fillStyle=["#634d4b","#587076","#874957","#616853"][i];
    g.beginPath();g.moveTo(-92,122);g.bezierCurveTo(-88,73,88,73,92,122);g.closePath();g.fill();
    g.fillStyle="#c98d67";g.fillRect(-20,53,40,47);
    g.fillStyle=c;g.beginPath();g.ellipse(0,-6,57,72,0,0,7);g.fill();
    if(i===3){
      g.fillStyle="#edbf98";g.beginPath();g.ellipse(0,9,47,63,0,0,7);g.fill();
      for(const side of [-1,1]){
        g.beginPath();g.ellipse(20*side,13,9,3.8,0,0,7);g.fillStyle="#fff6e2";g.fill();
        g.beginPath();g.ellipse(20*side,13,3.8,4,0,0,7);g.fillStyle="#584339";g.fill();
        g.strokeStyle="#79543d";g.lineWidth=1.6;
        g.beginPath();g.moveTo(side*11,5);g.quadraticCurveTo(side*22,-1,side*30,5);g.stroke();
        g.fillStyle="#de916e99";g.beginPath();g.ellipse(29*side,29,8,4,0,0,7);g.fill();
      }
      g.strokeStyle="#c17b59";g.lineWidth=1.9;g.beginPath();g.moveTo(1,18);g.lineTo(-3,33);g.lineTo(3,34);g.stroke();
      g.fillStyle="#9f5247";g.beginPath();g.ellipse(0,48,11,3,0,0,7);g.fill();
    }
    for(let n=0;n<45;n++){
      const u=n/22-1;
      const end=i===3?(Math.abs(u)<.79?-6+5*Math.sin(n*2):72):i===2?100-54*Math.abs(u)+9*Math.sin(n):i===1?85+11*Math.sin(n*.64):92;
      g.lineWidth=i===3?5:6;
      g.strokeStyle=c;g.beginPath();
      g.moveTo(6*u,-66);
      g.bezierCurveTo(51*u,-68,55*u,-36,55*u,-24);
      if(i===1){
        g.bezierCurveTo(55*u+35,5,55*u-31,20,55*u,39);
        g.bezierCurveTo(55*u+29,59,55*u-29,66,55*u,Math.max(69,end));
      }else if(i===2)g.bezierCurveTo(63*u,14,44*u,end-23,72*u,end);
      else g.bezierCurveTo(57*u,Math.min(end-5,10),51*u,end-18,55*u,end);
      g.stroke();
      g.strokeStyle=n%4?"#fbe6b837":"#311c184d";g.lineWidth=1.65;g.stroke();
    }
    g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
    // The matte paper shows through at the edge of each old salon print.
    const wear=rng(i*977+413);
    for(let n=0;n<1600;n++) {
      g.fillStyle=n%3?"rgba(255,244,218,.12)":"rgba(62,34,32,.16)";
      g.fillRect(-107+214*wear(),-98+220*wear(),1.7,1.3);
    }
    g.fillStyle=ink;
    fit(g,name,0,167,216,47,SERIF,"bold");g.restore();
  });
  g.restore();
};

export function salonSigns(R:RoomSet){
  const k=R.k;
  k.rect("pic-lit",[2.8,2.966,.006],[4.4,0,0],[0,.772,0],{lm:.5,noCast:true,tint:[.225,.223,.22],pic:R.pic(4.4,.772,lettering,391)});
  framed(k,5,2.242,1.016,.972,R.pic(1.016,.972,services,660),C.walnut,{f:.024});
  framed(k,5,1.472,1.126,.388,R.pic(1.126,.388,styles,911),C.brass,{f:.016,mat:"brass"});
  // A twelve-inch rule on the edge of each worktop. The lower scale is in centimetres.
  const length=.3048, width=length+.035;
  const rule=R.pic(width,.024,(g,w,h)=>{
    g.fillStyle="#ecce97";g.fillRect(0,0,w,h);g.fillStyle=ink;g.textBaseline="middle";g.textAlign="center";
    for(const [unit,steps,spacing,y] of [["in",24,.0127,.29],["cm",30,.01,.727]] as const){
      const metric=unit==="cm",x=(at:number)=>w*(.024+spacing*at)/width;
      fit(g,unit,w*.035,h*y,w*.056,h*.405,SANS,"900");
      for(let i=0;i<=steps;i++){
        g.fillRect(x(i)-w*.0009,metric?h:0,w*.0018,(metric?-1:1)*h*(i%2?.13:.222));
        if(i>0&&i%2===0)fit(g,String(metric?i:i/2),x(i),h*y,w*.043,h*.366,SANS,"800");
      }
    }
  },1840);
  for(const x of [3,7])k.rect("pic",[x-width/2,.853,.411],[width,0,0],[0,.024,0],{pic:rule,lm:4,noCast:true});
}

export const products=["Shampoo","Conditioner","Hair oil","Curl cream","Sea salt spray","Hair mask"];
// The two carts use the same bottles as the shop. Only change the printed wraps in this room.
export function salonLabels(R:RoomSet){
  const labels=products.map((title,i)=>R.pic(.238,.088,(g,w,h)=>{
    g.fillStyle=[paper,"#f4ddd3","#f6eddb","#f0e2d6","#e3e7df","#e8d2cf"][i];g.fillRect(0,0,w,h);
    g.textBaseline="middle";g.textAlign="center";
    for(const x of [w*.25,w*.75]){
      g.fillStyle=rose;fit(g,"Snip & Style",x,h*.26,w*.38,h*.211,SERIF,"bold italic");
      g.fillStyle=ink;fit(g,title,x,h*.57,w*.364,h*.226,SANS,"800");
      g.fillStyle=rose;fit(g,"MAPLE HARBOR",x,h*.825,w*.306,h*.095,SANS,"800");
    }
  },1080));
  let n=0;
  for(const p of R.k.pieces){
    if(p.mat!=="goods-gloss"||p.wide!==15)continue;
    const pic=labels[Math.floor(n++/3)%labels.length];
    const [u,v,u2,v2]=pic;
    p.mat="pic-gloss";p.o={...p.o,pic};
    p.uv=p.st.map((t,i)=>i%2?v+(v2-v)*t:u+(u2-u)*t);
  }
}

// A framed study of beach roses.
export const wildRose:Draw=(g,w,h)=>{
  g.fillStyle="#f5ebd7";g.fillRect(0,0,w,h);g.save();g.scale(w/500,h/620);
  g.strokeStyle="#778156";g.lineWidth=5;
  for(const [x,y,r] of [[171,204,82],[341,285,70],[304,104,57]]){
    g.beginPath();g.moveTo(215,531);g.quadraticCurveTo(265,429,x,y);g.stroke();
    for(let j=0;j<4;j++){
      const s=j%2?1:-1;
      g.fillStyle=j%2?"#727c54":"#536641";
      const v=.19+.13*j,u=215+(x-215)*v+18;
      g.beginPath();g.ellipse(u+s*36,531+(y-531)*v,51,17,-s*.594,0,2*P);g.fill();
    }
    for(let j=0;j<13;j++){
      const a=j*2.4, d=j<8?.5*r:.2*r;
      g.fillStyle=["#b05f61","#c77b72","#df9583","#dc867e","#e8ac99"][j%5];
      g.beginPath();g.ellipse(x+d*Math.cos(a),y+d*Math.sin(a),r*.46,r*.332,a+1.23,0,2*P);g.fill();
    }
    for(let j=0;j<27;j++){
      const u=j*2.4,b=r*.036*Math.sqrt(j);
      g.fillStyle=j%2?"#edbe6b":"#88562f";g.beginPath();g.arc(x+b*Math.cos(u),y+b*Math.sin(u),3.7,0,7);g.fill();
    }
  }
  g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Beach rose",250,569,370,42,SERIF,"italic");
  g.restore();
};

// The customer sees the tip choices and the hairdresser sees the itemized bill.
const tips:Draw=(g,w,h)=>{
  g.fillStyle="#f8f6f1";g.fillRect(0,0,w,h);
  g.fillStyle="#293a40";g.textBaseline="middle";g.textAlign="center";
  fit(g,"Add a tip?",w*.5,h*.18,w*.84,h*.206,SANS,"800");
  ["15%","20%","Other"].forEach((label,i)=>{
    const x=(.051+i*.306)*w;
    g.fillStyle="#77444b";g.fillRect(x,.377*h,w*.28,h*.303);
    g.fillStyle="#fff";fit(g,label,x+.14*w,.529*h,.238*w,h*.16,SANS,"bold");
  });
  g.fillStyle="#293a40";fit(g,"No tip",.5*w,.84*h,.66*w,.148*h,SANS,"bold");
};
export function tipScreen(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  k.at(x,y,z,.117,()=>{
    k.box("lacquer",0,0,0,.132,.011,.106,{tint:C.iron,lm:6,bevel:.005});
    k.tube("brass",[[0,.01,-.015],[0,.081,-.015],[0,.103,.015]],.015,10,{tint:C.brass,lm:4});
    board(k,"lacquer",[[0,.047,.044],[0,.184,-.013]],[1,0,0],.213,.02,{tint:C.iron,lm:6});
    k.rect("pic-lit",[-.095,.06,.052],[.19,0,0],[0,.117,-.04868],{pic:R.pic(.19,.13,tips,1490),lm:.4,noCast:true,tint:[.72,.72,.72]});
  });
}

// The full cut, wash and blow-dry are on the till. The adjustment key is on the staff side.
export function salonTill(R:RoomSet,x:number,y:number,z:number){
  const k=R.k, first=R.pics.length;
  register(R,x,y,z,P,{tint:hex("#423935"),lines:["Snip & Style","Haircut|35.00","Wash|5.00","Blow-dry|5.00","Total|45.00"]});
  const bill=R.pics[first], receipt=bill.draw;
  bill.draw=(g,w,h)=>{
    receipt(g,w,h);
    g.fillStyle="#23323a";g.fillRect(w*.41,0,w*.59,h);
    g.textBaseline="middle";g.textAlign="center";
    ["Cut","Bangs","Wash","Dry","Nails","Style","Oil","Soap","Card","Cash","$10 off","Void"].forEach((label,i)=>{
      const x=w*(.425+(i%4)*.142),y=h*(.05+Math.floor(i/4)*.31);
      g.fillStyle=["#e5bcb1","#e5d6c3","#b6c8c0"][Math.floor(i/4)];
      g.beginPath();g.roundRect(x,y,w*.13,h*.278,2);g.fill();
      g.fillStyle="#222b32";fit(g,label,x+w*.065,y+h*.14,w*.121,h*.08,SANS,"800");
    });
  };
  const display:Draw=(g,w,h)=>{
    g.fillStyle="#19393b";g.fillRect(0,0,w,h);g.fillStyle="#cbf6e8";
    g.textAlign="center";g.textBaseline="middle";
    fit(g,"$45.00",w/2,h*.536,w*.849,h*.7,SANS,"800");
  };
  k.rect("pic-lit",[x-.055,y+.235,z+.0965],[.11,0,0],[0,.03,0],{pic:R.pic(.11,.03,display,1700),lm:.4,noCast:true});
  k.at(x-.31,y,z+.34,.15,()=>{
    const start=k.pieces.length;
    cardReader(k,0,0,0,0);
    payment(R,start);
    k.rect("pic-lit",[-.031,.04994,-.02],[.062,0,0],[0,.00676,-.039],{pic:R.pic(.062,.039,display,2150),lm:.4,noCast:true});
  });
}

export function wrappedBox(R:RoomSet,x:number,y:number,z:number) {
  const k=R.k;
  k.box("paper",x,y,z,.184,.056,.136,{tint:C.cream,lm:6,bevel:.003});
  k.rect("pic",[x-.091,y+.002,z+.0688],[.182,0,0],[0,.052,0],{lm:5,noCast:true,pic:R.pic(.182,.052,(g,w,h)=>{
    g.fillStyle=paper;g.fillRect(0,0,w,h);g.fillStyle=rose;g.textAlign="center";g.textBaseline="middle";
    fit(g,"Beach rose  •  Bar soap",w/2,h*.54,w*.904,h*.44,SERIF,"bold");
    g.strokeStyle="#c59a78";g.lineWidth=.016*h;g.strokeRect(.02*w,.074*h,w*.96,h*.852);
  },1020,"salon-rose-soap")});
}

export function booking(R:RoomSet,x:number,y:number,z:number){
  const k=R.k;
  k.at(x,y,z,-.139,()=>{
    k.box("paper",0,0,0,.149,.003,.092,{tint:C.chalk,lm:5});
    k.rect("pic",[-.074,.0037,.045],[.148,0,0],[0,0,-.09],{lm:8,noCast:true,pic:R.pic(.148,.09,(g,w,h)=>{
      g.fillStyle=paper;g.fillRect(0,0,w,h);g.fillStyle=rose;
      g.textAlign="center";g.textBaseline="middle";
      fit(g,"Snip & Style",w*.5,h*.193,w*.78,h*.248,SCRIPT);
      g.fillStyle=ink;
      fit(g,"Next appointment",w*.5,h*.472,w*.905,h*.149,SANS,"800");
      fit(g,"Jessie   •   3:00 pm",w*.5,h*.666,w*.89,h*.144,SANS,"800");
      fit(g,"In six weeks",w*.5,h*.865,w*.91,h*.14,SERIF,"italic");
    },1660)});
  });
}

// The last green leaves are starting to turn outside the high window.
export const mapleLeaves:Draw=(g,w,h)=>{
  const random=rng(439);
  g.clearRect(0,0,w,h);g.save();g.scale(w/900,h/225);
  const leaf=(x:number,y:number,d:number,a:number,c:string)=>{
    g.save();g.translate(x,y);g.rotate(a);g.scale(d,d*(.63+random()*.46));
    g.fillStyle=c;g.beginPath();g.moveTo(0,-1);
    const side=[[.16,-.58],[.35,-.67],[.26,-.19],[.64,-.42],[.59,-.19],[.87,-.13],[.4,.26],[.5,.47]];
    for(const [u,v] of side)g.lineTo(-u,v);
    g.lineTo(0,.35);
    for(const [u,v] of side.reverse())g.lineTo(u,v);
    g.closePath();g.fill();g.restore();
  };
  const branch=(x:number,y:number,dx:number,dy:number,n:number):void=>{
    g.lineCap="round";
    for(let i=0;i<8;i++){
      const X=x+(dx+random()*54-23)/8,Y=y+(dy+random()*56-28)/8;
      g.lineWidth=n?10-i:2.4-i*.2;g.strokeStyle=n?"#503928":"#6c4a31";
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
      if(n)branch(X,Y,dx*(.18+random()*.21),(i%2?1:-1)*(.28+random()*.5)*180,0);
      else{
        const colors=x>490&&x<815&&random()<.63?
          ["#7f482d","#aa4b31","#b06c2c","#db8039","#d99544"]:
          ["#374928","#596326","#697e2d","#90a03b","#b1a643"];
        for(let j=0;j<5;j++)leaf(x+random()*41-20,y+random()*37-17,8+random()*14,random()*6.3,colors[j]);
      }
      x=X;y=Y;
    }
  };
  branch(1010,190,-560,-50,1);branch(881,-16,-357,155,1);
  branch(967,-36,-704,126,1);branch(-50,93,327,-124,1);
  branch(1024,211,-427,-139,1);branch(-15,196,292,-87,1);
  g.restore();
};

// Closed blades with offset finger loops on the clean towel.
export function shears(k:Kit,x:number,y:number,z:number){
  k.at(x,y,z,-.11,()=>{
    const metal={tint:[.52,.57,.6] as RGB,lm:3};
    for(const a of [-1,1]){
      const ring:V3[]=Array.from({length:15},(_,i)=>{
        const u=P*i/7;
        return [.047+Math.sin(u)*.014,.003,a*.014+Math.cos(u)*.011];
      });
      k.tube("brushed",ring,.0025,6,metal);
      board(k,"brushed",[[.036,.003,a*.009],[.002,.004+a*.0012,0],[-.066,.004+a*.0012,-a*.002]],
        [0,0,1],t=>t===1?.0015:.006,.0024,metal);
    }
    k.lathe("brass",.002,0,0,[[.004,0],[.004,.008],[0,.008]],10,{tint:BRASS,lm:1});
  });
}

// Each roll rests in the space between the two below it.
export function towelPile(k:Kit,x:number,y:number,z:number){
  const r=.052, n=16;
  for(let j=0;j<4;j++)for(let i=0;i<7-j;i++){
    const tint=[C.chalk,hex("#ce948a"),hex("#dec9b3"),C.cream,hex("#b59592")][(i+j*2)%5];
    const X=x+r*(i*2+j-6),Y=y+r*(1+j*Math.sqrt(3)),Z=z+.003*((i+2*j)%3);
    const loop=(rad:number,d:number):V3[]=>Array.from({length:n+1},(_,a)=>{
      const u=2*P*a/n;
      return [X+rad*Math.cos(u),Y+rad*Math.sin(u),Z+d];
    });
    k.grid("wool",[loop(0,-.116),loop(r,-.113),loop(r,.108),loop(.048,.114),loop(0,.114)],{tint,lm:5});
    const turn:V3[]=Array.from({length:32},(_,a)=>{
      const u=a*.454+i+j,b=.004+.00122*a;
      return [X+b*Math.cos(u),Y+b*Math.sin(u),Z+.1145];
    });
    k.tube("linen",turn,.0013,4,{tint:mul(tint,.71),lm:2,pc:true,noCast:true});
  }
}

// A cut to show Jessie, on the little table by the sofa.
export const fallCover:Draw=(g,w,h)=>{
  g.fillStyle="#ece0cb";g.fillRect(0,0,w,h);
  g.save();g.scale(w/400,h/540);
  const r=rng(311);
  g.fillStyle="#92a698";g.fillRect(18,122,364,366);
  g.fillStyle="#e1c188";g.beginPath();g.arc(232,289,136,0,2*P);g.fill();
  g.fillStyle="#af624e";g.beginPath();g.moveTo(98,488);g.quadraticCurveTo(127,407,223,399);
  g.quadraticCurveTo(321,403,360,488);g.fill();
  g.fillStyle="#bf785b";g.fillRect(186,306,81,106);
  g.fillStyle="#833d31";g.fillRect(162,404,133,36);
  for(let i=0;i<23;i++){
    g.fillStyle=i%3?"#b65d47":"#a54b37";g.fillRect(165+i*5.6,405,3.8,31);
  }
  g.fillStyle="#542f21";g.beginPath();g.ellipse(227,275,96,116,0,0,2*P);g.fill();
  for(let i=0;i<190;i++){
    const u=i/95-1, a=226+u*92, b=334+(1-u*u)*54+12*r();
    g.beginPath();g.moveTo(206+26*u,164+4*r());
    g.bezierCurveTo(a+u*14,183,a+u*12,239,a,261);
    g.bezierCurveTo(a-u*24,294,a+u*44,318,a-u*12,b);
    g.strokeStyle=["#653020","#9f502c","#85432a","#b56a3e","#6e3925"][Math.floor(r()*5)];
    g.lineWidth=7;g.stroke();g.lineWidth=1;g.strokeStyle="#f1ca8c73";g.stroke();
  }
  g.fillStyle=rose;g.textAlign="center";g.textBaseline="middle";
  fit(g,"Snip & Style",200,60,355,77,SCRIPT);
  g.fillStyle=ink;
  fit(g,"FALL   •   SOFT LAYERS",200,516,351,26,SANS,"900");
  g.restore();
};
