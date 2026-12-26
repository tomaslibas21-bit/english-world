// The railway's signs use the same cream lettering as the old metal flaps.
import { rng, type Kit } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";

const cream="#f9edcf", ink="#1e322d", brass="#d6b273", pi=Math.PI;
export function enamel(title: string, sub="", background=ink): Draw {
  return (g,w,h)=>{
    g.fillStyle=background; g.fillRect(0,0,w,h);
    g.strokeStyle=brass; g.lineWidth=h*.012;
    g.strokeRect(h*.045,h*.045,w-h*.09,h*.91);
    g.textBaseline="middle"; g.textAlign="center";
    g.fillStyle=cream;
    fit(g,title,w/2,h*(sub?.37:.526),w-.38*h,h*(sub?.45:.74),SERIF,"700");
    if(sub){
      g.fillStyle=brass; fit(g,sub,w/2,h*.768,w-.35*h,.22*h,SANS,"700");
    }
    for(const x of [h*.105,w-h*.105])for(const y of [.11*h,.89*h]){
      g.beginPath(); g.arc(x,y,h*.018,0,2*pi);g.fill();
    }
  };
}

export const departures: Draw=(g,w,h)=>{
  const r=rng(113);
  g.fillStyle="#151616";g.fillRect(0,0,w,h);
  g.textAlign="center";g.textBaseline="middle";
  const line=(y:number)=>{
    g.fillStyle="#070807";g.fillRect(0,y*h,w,h*.016);
    g.fillStyle="#675541";g.fillRect(0,y*h,w,h*.003);
  };
  g.fillStyle="#222322";g.fillRect(0,0,w,h*.22);
  g.fillStyle=cream;fit(g,"Departures",w*.5,h*.117,w*.67,h*.181,SERIF,"700");
  line(.22);
  const rows=[
    ["10:15 a.m.","Seaside","Track 2","Direct"],
    ["10:40 a.m.","Portland","Track 3","Direct"],
    ["11:05 a.m.","Boston","Track 1","Direct"],
    ["11:05 a.m.","New York","Track 1","via Boston"],
    ["5:15 p.m.","Salem","Track 2","Direct"],
  ];
  rows.forEach((cols,i)=>{
    const y=.239+i*.15;
    for(let n=0;n<31;n++){
      const v=31+Math.floor(r()*7);
      g.fillStyle="rgb("+v+","+(v+1)+","+v+")";
      g.fillRect(w*(.014+n*.0315),h*y,.0298*w,.133*h);
      g.fillStyle="rgba(255,255,255,.042)";g.fillRect(w*(.014+n*.0315),h*y,.0298*w,.063*h);
    }
    for(const [j,label] of cols.entries()){
      g.fillStyle=j===3?brass:cream;
      g.textAlign=j===1?"left":"center";
      fit(g,label,w*[.127,.263,.665,.865][j],h*(y+.071),w*[.21,.29,.174,.196][j],h*[.095,.108,.073,.065][j],SERIF,"700");
    }
    g.fillStyle="rgba(0,0,0,.4)";g.fillRect(.014*w,h*(y+.065),.972*w,h*.002);
    line(y+.133);
  });
};

export function notice(title:string,lines:string[],bg="#f6ecd4",fg=ink):Draw{
  return (g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    g.fillStyle=fg;g.fillRect(0,0,w,h*.21);
    g.textAlign="center";g.textBaseline="middle";
    g.fillStyle=bg;fit(g,title,w/2,h*.114,w*.91,h*.14,SERIF,"700");
    const step=h*.73/lines.length;
    lines.forEach((s,i)=>{
      const y=h*.235+i*step;
      g.fillStyle=fg; fit(g,s,w/2,y+step*.52,w*.924,step*.64,SANS,"700");
      if(i+1<lines.length){g.globalAlpha=.23;g.fillRect(.055*w,y+step,.89*w,1);g.globalAlpha=1;}
    });
  };
}

export const fares=notice("One-way  /  Round-trip",[
  "Seaside    $12   /   $24", "Portland    $19   /   $38", "Boston    $38   /   $76", "New York    $89   /   $178",
  "Change in Boston for New York","Business class   +$20 each way",
]);
export const service=notice("Union Station",[
  "Coach seats are unreserved", "Free Wi-Fi on board","Café car    ·    Snacks & coffee",
  "Senior   10% off    ·    Student   15% off", "Show ID for discounts", "Cash or card    ·    Tap or insert",
]);
export const stops=notice("7   Downtown",[
  "Riverside   ·   Main Street / Hotel", "Oak Avenue / Library   ·   Town Square",
  "Museum   ·   Water Street / Old Town","Hospital   ·   Pier   ·   Beach Road",
  "Every 20 min   ·   Last return 11:30 p.m.","Return stop across the street",
]);
export const transit=notice("City buses",[
  "7    Downtown     ·     12    Downtown", "20    Airport & Mall   ·   West side",
  "Single ride   $2.50     ·     Day pass   $5", "Exact change or tap a card or phone",
  "Free transfers for 2 hours with a card", "Pull the cord or press the red button",
]);

/** The wooded shore, from the harbor south to the city. */
export const railway:Draw=(g,w,h)=>{
  const r=rng(62);g.save();g.scale(w/1200,h/620);
  g.fillStyle="#9db8b7";g.fillRect(0,0,1200,620);
  const shore=[[1055,-30],[980,83],[862,156],[645,218],[567,300],[534,389],[381,451],[370,499],[212,555],[110,666]];
  g.beginPath();g.moveTo(-20,-20);
  for(let i=1;i<shore.length;i++){
    const [x,y]=shore[i-1],[u,v]=shore[i];
    for(let k=0;k<88;k++){
      const t=k/88,s=19*Math.sin(k*.42)+9*Math.sin(k*1.77)+r()*17-9;
      g.lineTo(x+(u-x)*t+s,y+(v-y)*t+s*.54);
    }
  }
  g.lineTo(-20,660);g.closePath();g.fillStyle="#e9dcc0";g.fill();
  g.strokeStyle="#59655e";g.lineWidth=2;g.stroke();
  g.save();g.clip();
  for(let i=0;i<180;i++){
    g.fillStyle=i%2?"#77865227":"#b6ad8436";
    g.beginPath();g.ellipse(r()*1100,r()*620,10+r()*87,7+r()*26,-.7,0,pi*2);g.fill();
  }
  for(let i=0;i<45;i++){
    const x=r()*1300,y=r()*630;
    g.strokeStyle=i%7?"#7d643e59":"#417b89a0";g.lineWidth=1.5;
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-97,y-220,x-186,y-110,x-510,-50);g.stroke();
  }
  g.restore();
  for(let i=0;i<360;i++){
    const x=r()*1200,y=r()*620;
    g.fillStyle="#58492d26";g.fillRect(x,y,r()*8,.72);
  }
  g.lineWidth=.9;g.strokeStyle="#314d4f4d";g.beginPath();
  for(let i=0;i<14;i++){g.moveTo(i*93,0);g.lineTo(i*93,620);g.moveTo(0,i*93);g.lineTo(1200,i*93);}g.stroke();
  const towns:[number,number,string][]=[[214,551,"New York"],[359,467,"Boston"],[442,407,"Salem"],[564,269,"Portland"],[756,166,"Seaside"],[934,88,"Maple Harbor"]];
  g.lineCap="round";
  for(const [j,color] of ["#fff7e6","#8a3e2e"].entries()){
    g.strokeStyle=color;g.lineWidth=j?6:11;g.beginPath();
    for(const [x,y] of towns)g.lineTo(x,y);
    g.stroke();
  }
  g.textAlign="right";g.textBaseline="middle";
  for(const [x,y,t] of towns){
    g.fillStyle=cream;g.strokeStyle="#632c1d";g.lineWidth=5;g.beginPath();g.arc(x,y,8,0,2*pi);g.fill();g.stroke();
    g.font="bold 32px Georgia, serif";g.lineWidth=5;g.strokeStyle="#eaddbd";g.strokeText(t,x-18,y);g.fillStyle="#382f21";g.fillText(t,x-18,y);
  }
  g.fillStyle="#ede3c9";g.fillRect(26,26,366,125);g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(32,32,354,113);
  g.textAlign="center";g.fillStyle=ink;fit(g,"Union Station",209,74,306,42,SERIF,"700");fit(g,"COASTAL RAIL SERVICE",209,118,270,18,SANS,"700");
  g.fillStyle="#40616b";fit(g,"G U L F   O F   M A I N E",853,362,363,21,SERIF);
  g.translate(1061,483);g.fillStyle=ink;
  g.beginPath();g.arc(0,0,61,0,2*pi);g.stroke();
  for(let i=0;i<16;i++){
    g.rotate(pi/8);g.beginPath();g.moveTo(0,0);g.lineTo(0,i%4===3?-70:-47);g.lineTo(8,-6);g.closePath();g.fill();
  }
  fit(g,"N",0,-83,32,24,SERIF,"700");g.restore();
};

/** A pair of wide openings in the glazed screen, lined up with the two doors of the bus. */
export function platformGlass(R:RoomSet){
  const k=R.k,x=9.79,green=hex("#263e35"),paint={tint:green,lm:6,skip:""};
  k.box("steel",x,3.27,-3.5,.145,.12,11,{...paint,skip:"n"});
  k.box("steel",x,4.01,-3.5,.16,.15,11,{...paint,skip:"n"});
  k.box("brass",x-.081,3.274,-3.53,.018,.018,10.94,{tint:C.brass,lm:2});
  for(let i=0;i<27;i++)k.box("steel",x,3.39,-8.84+.409*i,.064,.62,.034,paint);
  for(const z of [-8.87,-6.8,-4.59,-2.73,-.84,1.97]){
    k.box("steel",x,.16,z,.126,3.86,.119,{...paint,skip:"tb"});
    k.box("steel",x,.16,z,.164,.19,.142,{...paint,skip:"b",bevel:.01});
    k.box("steel",x,3.18,z,.164,.12,.17,{...paint,bevel:.01});
  }
  for(const [a,b,n] of [[-8.87,-6.8,3],[-6.8,-4.59,3],[-2.73,-.84,2]]){
    const L=b-a,z=(a+b)/2;
    k.box("steel",x,.16,z,.092,.25,L-.11,paint);
    for(let i=1;i<n;i++)k.box("steel",x+.04,.41,a+i*L/n,.046,2.86,.046,paint);
    k.box("steel",x+.04,2.04,z,.044,.038,L-.12,paint);
    k.rect("pane",[x+.025,.41,a+.064],[0,0,L-.128],[0,2.86,0],{lm:.3,noCast:true});
  }
  // The fare and route cards are on the passenger side of the glass.
  for(const [z,p] of [[-2.27,transit],[-1.32,stops]] as const) {
    k.box("steel",x-.02,1.662,z,.06,.766,.818,paint);
    k.rect("pic",[x-.052,1.676,z-.394],[0,0,.788],[0,.738,0],{pic:R.pic(.788,.738,p,487),lm:10,noCast:true});
  }
}

export function boarding(R:RoomSet){
  const k=R.k;
  k.rect("pic",[.947,2.01,3.376],[0,0,.874],[0,.19,0],{pic:R.pic(.874,.19,enamel("Next stop   ·   Riverside"),385),lm:6,noCast:true});
  // Column from the dash, hub and three spokes.
  const hub:[number,number,number]=[.45,1.4,4.44];
  k.tube("rubber",[[.45,1.245,4.415],hub],.033,10,{tint:inkRGB,lm:2});
  soft(k,"rubber",...hub,.112,.087,.09,{tint:inkRGB,lm:3,e:.57,seg:12,rows:6});
  for(const a of [0,pi,pi*1.5]){
    k.tube("rubber",[hub,[.45+Math.cos(a)*.219,1.4+Math.sin(a)*.098,4.44-Math.sin(a)*.075]],.011,6,{tint:inkRGB,lm:2});
  }
  // The double doors fold back to reveal the change slot and tap reader.
  k.box("steel",-.35,1.55,4.16,.22,.022,.15,{tint:C.iron,lm:4});
  k.box("rubber",-.35,1.572,4.16,.119,.006,.02,{tint:inkRGB,lm:2});
  k.box("lacquer",-.494,1.365,4.16,.028,.163,.162,{tint:C.iron,lm:4,bevel:.009});
  k.rect("pic",[-.509,1.373,4.087],[0,0,.146],[0,.145,0],{pic:R.pic(.146,.145,notice("Tap",["Card or","phone"]),1150),lm:5,noCast:true});
  k.rect("pic",[-.482,1.164,4.069],[0,0,.182],[0,.137,0],{pic:R.pic(.182,.137,notice("$2.50",["Exact","change"]),1080),lm:5,noCast:true});
  k.tube("linen",[[-1.126,1.66,2.726],[-.65,1.634,2.766],[.925,1.66,2.728]],.006,6,{tint:C.brass,lm:2});
  k.box("lacquer",-.66,1.512,3.44,.07,.159,.059,{tint:inkRGB,lm:4,bevel:.009});
  k.tube("lacquer",[[-.695,1.587,3.44],[-.714,1.587,3.44]],.031,12,{tint:hex("#db2c1d"),lm:3});
  soft(k,"lacquer",-.714,1.587,3.44,.015,.062,.062,{tint:hex("#ec241e"),lm:3,e:1,seg:10,rows:6});
  k.tube("linen",[[-.65,1.634,2.766],[-.65,1.656,3.44]],.005,6,{tint:C.brass,lm:2});
  k.box("steel",-1.27,2.43,-1.16,.04,.325,1.51,{tint:C.iron,lm:6,bevel:.007});
  k.rect("pic-lit",[-1.292,2.445,-1.9],[0,0,1.48],[0,.295,0],{pic:R.pic(1.48,.295,enamel("7   Downtown","","#141913"),445),tint:[.43,.41,.38],lm:.5,noCast:true});
}
const inkRGB=hex("#1b2523");

export function urn(k:Kit,x:number,y:number,z:number){
  k.at(x,y,z,0,()=>{
    k.lathe("rubber",0,0,0,[[.13,0],[.13,.052],[.11,.07]],16,{tint:C.iron,lm:3});
    k.lathe("steel",0,.065,0,[[.106,0],[.123,.013],[.122,.41],[.129,.415],[.129,.427],[.06,.448],[0,.448]],20,{tint:C.putty,lm:5});
    k.lathe("rubber",0,.512,0,[[.015,0],[.03,.026],[.028,.034],[0,.035]],12,{tint:C.iron,lm:3});
    for(const s of [-1,1])k.box("rubber",s*.144,.391,0,.056,.03,.067,{tint:C.iron,lm:2,bevel:.008});
    k.tube("steel",[[0,.208,.111],[0,.208,.17],[0,.184,.17]],.013,8,{tint:C.putty,lm:2});
    k.box("rubber",0,.214,.162,.024,.048,.03,{tint:inkRGB,lm:2});
  });
}

export function windowCards(R:RoomSet){
  const k=R.k;
  for(const [x,p] of [[-8.23,fares],[-3.77,service]] as const) {
    for(const s of [-1,1])k.tube("brass",[[x+s*.411,2.4,-5.492],[x+s*.411,2.462,-5.492]],.004,6,{tint:C.brass,lm:1});
    k.box("brass",x,1.828,-5.49,1.107,.583,.018,{tint:C.brass,lm:4});
    k.rect("pic",[x-.54,1.84,-5.479],[1.08,0,0],[0,.559,0],{pic:R.pic(1.08,.559,p,568),lm:8,noCast:true});
  }
  k.rect("pic",[-6.2,1.085,-5.755],[.2,0,0],[0,0,-.09],{pic:R.pic(.2,.09,railFare,1810),lm:5,noCast:true});
}

/** One big dial over the ticket machines. */
export const clock:Draw=(g,w,h)=>{
  g.fillStyle=cream;g.fillRect(0,0,w,h);
  g.translate(w/2,h/2);g.fillStyle="#302b24";g.textBaseline="middle";g.textAlign="center";
  for(let i=1;i<=12;i++){
    const a=pi*i/6;
    fit(g,String(i),.326*w*Math.sin(a),-.326*h*Math.cos(a),.18*w,.116*h,SERIF,"700");
  }
  for(let i=0;i<60;i++){
    g.rotate(pi/30); g.fillRect(-w*.003,-.472*h,w*.006,(i+1)%5?.031*h:.062*h);
  }
  g.fillStyle="#675541"; fit(g,"UNION",0,h*.124,w*.27,h*.048,SERIF,"700");
  g.fillStyle=ink;g.beginPath();g.arc(0,0,w*.023,0,2*pi);g.fill();
};

/** Two railway posters in the narrow frames on either side of the hall. */
export function poster(light:boolean):Draw{
  return (g,w,h)=>{
    const r=rng(light?9:88),dark="#163642",water=light?"#32606b":"#30777d",paper="#f6e5bb",rust="#a44630";
    g.save();g.scale(w/460,h/650);g.fillStyle=paper;g.fillRect(0,0,460,650);
    g.beginPath();g.rect(12,12,436,626);g.clip();
    const poly=(fill:string,...pts:number[])=>{
      g.fillStyle=fill;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();
    };
    const rect=(fill:string,x:number,y:number,a:number,b:number)=>{g.fillStyle=fill;g.fillRect(x,y,a,b);};
    const sky=g.createLinearGradient(0,40,0,347);
    sky.addColorStop(0,light?"#5c97a1":"#d57842");sky.addColorStop(1,light?"#efe2ad":"#f5c27b");
    g.fillStyle=sky;g.fillRect(0,0,460,340);
    g.fillStyle=light?"#efb351":paper;g.beginPath();g.arc(light?328:126,146,69,0,pi*2);g.fill();
    for(let i=0;i<9;i++){
      const x=r()*395-56,y=65+r()*183;
      poly("#f6e5bb90",x,y,x+40,y-3,x+52,y-8,x+70,y-6,x+99,y-14,x+131,y-7,x+220,y);
    }
    for(let i=0;i<2;i++){
      const y=312+18*i;
      for(let j=0;j<20;j++){
        const x=26*j;
        poly(i?"#536a66":"#839787",x,y+8,x-52,y-4,x-26,y-11,x+16,y-13-r()*20,x+90,y+4);
      }
    }
    rect(water,0,323,460,206);
    for(let i=0;i<220;i++){
      const x=r()*460,y=326+r()*190;
      rect(Math.abs(x-(light?328:126))<r()*72?"#e6c477":"#ebfff535",x,y,4+r()*49,r()*3.4);
    }
    if(light){
      poly(dark,0,271,111,279,228,331,234,356,338,443,461,477,461,532,0,532);
      poly("#80634b",0,301,126,290,182,321,158,330,262,372,206,367,265,430,171,385,146,349,0,335);
      poly("#a08964",36,295,91,315,84,334,116,362,0,349);
      poly(paper,105,294,122,153,161,153,181,303);
      poly("#a0b4aa",155,153,161,153,181,303,145,298);
      rect(dark,111,142,63,13);rect(dark,122,110,41,38);rect("#e9ad50",128,113,28,24);
      rect(dark,140,111,3,28);rect(dark,141,72,3,34);
      poly(rust,111,110,142,85,174,110);
      for(const y of [177,216,255])rect(dark,134,y,9,17);
      rect(paper,7,251,87,46);poly(rust,0,254,5,230,78,230,103,254);
      for(let i=0;i<3;i++)rect(dark,18+24*i,261,10,19);
      poly(paper,340,380,381,344,382,378);poly(dark,339,386,404,379,392,391,348,391);
    }else{
      // The ochre smoke stack and swinging davits of a small passenger steamer.
      poly(dark,42,397,185,408,416,387,380,426,108,435,67,425);
      poly(rust,80,429,382,416,375,430,112,439);
      poly(paper,102,401,102,364,303,354,330,394);
      poly(paper,148,362,152,335,261,327,269,357);
      poly(dark,91,364,312,351,306,358,97,371);
      for(let i=0;i<10;i++)rect(dark,112+i*20,377-i,10,13);
      for(let i=0;i<5;i++)rect(dark,157+i*20,341-i,9,14);
      poly(rust,178,333,155,255,190,252,205,330);
      poly(dark,155,255,148,237,185,235,191,253);
      rect(dark,279,176,4,185);rect(dark,109,245,4,121);
      poly(dark,281,178,408,388,280,185);poly(dark,111,245,282,181,282,183,111,249);
      poly(rust,278,186,238,194,278,205);poly(dark,0,449,70,467,74,485,196,492,227,526,0,533);
      for(let i=0;i<8;i++){const x=149-i*20,y=224-i*6;rect("#3954559e",x,y,20+r()*12,7+r()*8);}
    }
    for(let i=0;i<5;i++){
      const x=light?217+r()*125:56+r()*160,y=94+r()*119;
      poly(dark,x-19,y-5,x-8,y-5,x,y,x+11,y-7,x+21,y-8,x+11,y-4,x,y+5,x-8,y-2);
    }
    rect(dark,0,515,460,135);rect(paper,0,523,460,2);
    g.fillStyle=paper;g.textAlign="center";g.textBaseline="middle";
    fit(g,light?"Portland":"Seaside",230,567,365,67,SERIF,"700");
    fit(g,"BY RAIL FROM MAPLE HARBOR",230,614,379,19,SANS,"700");
    for(let i=0;i<7900;i++)rect(i%2?"#faffd618":"#2e241a17",r()*460,r()*650,r()*3+1,r()*2+1);
    g.restore();
  };
}

export const gazette:Draw=(g,w,h)=>{
  const random=rng(219);
  g.fillStyle="#ede7d7";g.fillRect(0,0,w,h);g.textAlign="center";g.textBaseline="middle";
  g.fillStyle="#252620";fit(g,"The Harbor Gazette",w/2,h*.103,w*.9,h*.16,SERIF,"700");
  g.fillRect(w*.04,h*.188,w*.92,h*.009);
  fit(g,"FALL FERRY SCHEDULE",.5*w,h*.265,.84*w,.092*h,SANS,"700");
  for(let col=0;col<4;col++)for(let row=0;row<22;row++){
    g.fillStyle="#4a4941";g.fillRect(w*(.05+col*.232),h*(.346+.028*row),w*(.182+random()*.03),h*.009);
  }
  g.fillStyle="#c8c0aa";g.fillRect(.277*w,.34*h,.45*w,.414*h);
  g.fillStyle="#706e5e";g.fillRect(.277*w,.581*h,.45*w,.173*h);
  g.fillStyle="#efeee0";g.beginPath();g.moveTo(.39*w,.582*h);g.lineTo(w*.553,h*.375);g.lineTo(w*.551,h*.58);g.fill();
  g.fillStyle="#34342c";g.fillRect(.38*w,.601*h,.23*w,.036*h);
};

// A leather insert in a spun change tray. Map the ink across the whole dish,
// not around its circumference, so the polished center has no radial seam.
export function changeTray(R:RoomSet,x:number,y:number,z:number){
  const pic=R.pic(.34,.34,(g,w,h)=>{
    const glow=g.createLinearGradient(0,0,w,h);
    ["#70512f","#ebd294","#a7783c","#edcd84","#725332"].forEach((c,j)=>glow.addColorStop(j/4,c));
    g.fillStyle=glow; g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);
    const circle=(r:number)=>{g.beginPath();g.arc(0,0,w*r,0,2*pi);};
    circle(.38);g.fillStyle="#233d36";g.fill();
    for(const rad of [.47,.40,.359,.34,.147]){
      circle(rad);g.strokeStyle=rad>.38?"#694f35":"#c3a569";g.lineWidth=.004*w;g.stroke();
    }
    const fleck=rng(411);
    for(let i=0;i<5800;i++){
      g.fillStyle=i%2?"#fbeac81c":"#241c1228";
      g.fillRect((fleck()-.5)*w,(fleck()-.5)*h,fleck()*3,1);
    }
    g.fillStyle="#e4cc94";g.textBaseline="middle";g.textAlign="center";
    for(const sign of [-1,1]){
      g.save(); if(sign===1)g.rotate(pi);
      fit(g,"UNION STATION",0,-w*.216,w*.42,h*.049,SERIF,"700");
      g.restore();
    }
    fit(g,"MH",0,.004*h,w*.219,h*.115,SERIF,"700");
  },1070,"change-liner");
  const [u,v,r,t]=pic, uvs:number[]=[], n=22;
  const profile:[number,number][]=[[.17,0],[.17,.008],[.14,.01],[.12,.003],[0,.002]];
  for(const [radius] of profile)for(let i=0;i<=n;i++){
    const a=2*pi*i/n;
    uvs.push(u+(r-u)*(.5+Math.cos(a)*radius/.34),v+(t-v)*(.5+Math.sin(a)*radius/.34));
  }
  const k=R.k;
  k.lathe("pic",x,y,z,profile,n,{uvs,lm:3});
  // The old radial unwrap has a dark wedge at the seam. Keep its exact bake slot
  // and draw this same tray once, with light from the slab under it.
  const base=k.pieces[k.pieces.length-1];
  const slab=k.pieces.find(p=>p.mat==="marble"&&p.nor[1]>.99&&Math.abs(p.pos[1]-(y-.001))<.0001
    &&p.pos[0]<x&&p.pos[3]>x&&p.pos[2]>z&&p.pos[8]<z);
  if(!slab)return;
  const [x0,,z0,x1,,,,,z1]=slab.pos;
  // Light from the exposed marble at the inner edge. The area directly below
  // the liner is in the tray's own shadow, especially at the counter lip.
  const st:number[]=[];
  for(let i=0;i<base.pos.length;i+=3){
    const sampleZ=z-.18+(base.pos[i+2]-z)*.36;
    st.push((base.pos[i]-x0)/(x1-x0),(sampleZ-z0)/(z1-z0));
  }
  k.loose.push({p:{...base,st},on:slab});
  base.o={...base.o,gone:true};
}

// Print the routing sticker directly on the kraft wrapper. Each parcel is
// offset within its own cubby, so the sticker must follow the actual carton.
export function dispatchLabel(R:RoomSet,row:number,col:number,bw:number,bh:number,stock:number) {
  return R.pic(bw,bh,(g,W,H)=>{
    const r=rng(543+row*8+col);
    g.fillStyle=["#c9a273","#efe4d0","#b8925f"][stock];g.fillRect(0,0,W,H);
    for(let i=0;i<1800;i++){
      g.fillStyle=i%2?"#51361919":"#fff7dd36";
      g.fillRect(r()*W,r()*H,1+2*r(),1);
    }
    const w=W*.104/bw,h=H*.062/bh;
    g.save();g.translate((W-w)*.5+(r()-.5)*W*.19,(H-h)*.5);
    g.rotate((r()-.5)*.064);
    g.fillStyle="#f2e7cb";g.fillRect(0,0,w,h);
    g.fillStyle=row%2?"#943c29":"#244139";g.fillRect(0,0,w,.17*h);
    g.fillStyle="#362b23";g.textAlign="center";g.textBaseline="middle";
    fit(g,["BOS","POR","SEA","NYC"][row]+"   "+(col+1),.5*w,.48*h,.87*w,.31*h,SANS,"800");
    for(let j=0;j<21;j++)g.fillRect(w*(.1+.038*j),.71*h,j%3===0?2:1,h*.186);
    g.restore();
  },850);
}

// The newsstand carries three issues of each periodical. Printed in two or three inks.
export function publication(index:number):Draw {
  const title=index%6,issue=Math.floor(index/6);
  const fields=["#305f6c","#813831","#384f3b","#604c3e","#223e54","#855328"];
  const story=[
    ["Under sail","The Atlantic Cup","Island towns"],
    ["Orchard suppers","Apple season","Pie from scratch"],
    ["The back roads","Fall color","Into the woods"],
    ["Old houses","On the Cape","Front doors"],
    ["The pennant","Extra innings","The fall pennant race"],
    ["Beacon trail","Lights of Maine","The outer islands"],
  ][title][issue];
  return (g,w,h)=>{
    g.save();g.scale(w/240,h/310);
    const night=fields[(title+issue*2)%6], pale="#fbedd2", rust="#b54932", dark="#223b3b";
    const rect=(c:string,x:number,y:number,a:number,b:number)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
    const round=(c:string,x:number,y:number,r:number)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()};
    const shape=(c:string,...p:number[])=>{g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
    rect(night,0,0,240,310);
    g.save();g.beginPath();g.rect(8,72,224,171);g.clip();
    const r=rng(695+index);
    rect(["#9bada3","#c9875a","#6f939f"][issue],7,72,226,172);
    round("#edd196",58+issue*61,119,38);
    if(title===1||title===4){
      rect(title===1?"#c59267":"#718474",0,72,240,175);
      g.translate(120,156);g.rotate(-.27+issue*.41);
      if(title===1){
        round(pale,0,0,79);round("#823a21",0,0,68);
        for(let i=0;i<36;i++)round(i%3?"#c46c36":"#df9342",r()*76-38,r()*70-35,15);
        for(let j=-54;j<=54;j+=22){
          const a=Math.sqrt(4000-j*j);rect("#e9b568",j-5,-a,10,2*a);rect("#f3c27b",-a,j-5,2*a,10);
        }
      }else{
        round("#413e34",4,9,71);round(pale,0,0,72);
        for(const s of [-1,1])for(let t=-1.24;t<=1.24;t+=.108){
          const x=s*(100-71*Math.cos(t)),y=71*Math.sin(t);
          if(x*x+y*y>4500)continue;
          g.save();g.translate(x,y);g.rotate(.66-s*t);rect(rust,-7,-2,14,4);g.restore();
        }
      }
    }else{
      shape("#47615d",0,192,50,154,120,190,204,138,240,170,240,275,0,275);
      if(title===2){
        for(let q=0;q<55;q++){
          const x=230*r(),y=131+r()*106;
          rect(dark,x,y,3,106);
          round(["#924835","#da9843","#c16330","#475541"][q%4],x,y,10+r()*19);
        }
        shape("#e5c69c",124,181,125,181,164,244,62,244);
      }else if(title===3){
        rect(pale,42,146,153,87);shape(night,30,149,67,103,170,103,208,149);
        shape(pale,90,153,120,119,150,153);rect(night,111,135,17,14);
        rect(rust,106,191,26,43);
        for(const x of [51,80,139,168])for(const y of [157,193])rect(dark,x,y,17,26);
      }else{
        rect("#3f6b77",0,184,240,60);
        for(let q=0;q<60;q++)rect("#a2b9b1",r()*240,187+r()*57,4+r()*29,1.3);
        if(title===0){
          rect(dark,112,89,3,117);shape(pale,117,96,189,193,118,193);shape(pale,109,119,62,191,109,190);
          shape(rust,46,200,209,196,184,215,68,215);
        }else{
          shape(dark,0,216,110,192,155,192,240,241,0,260);
          shape(pale,101,204,114,117,137,117,149,204);rect(rust,110,150,31,20);
          rect(dark,107,112,38,10);rect(dark,112,98,28,14);rect(pale,118,101,15,9);shape(dark,108,98,126,82,145,98);
        }
      }
    }
    g.restore();g.textAlign="center";g.textBaseline="middle";
    g.fillStyle=pale;fit(g,["The Coast","Kitchen","New England","Home","Baseball","Travel"][title],120,37,220,53,title%2?SANS:SERIF,"800");
    fit(g,story,120,266,212,26,SERIF,"bold");
    fit(g,["SEPTEMBER","OCTOBER","FALL SPECIAL"][issue],108,294,145,13,SANS,"700");
    rect(pale,190,282,40,21);for(let i=0;i<13;i++)rect(ink,193+i*2.7,284,r()*2.2,17);
    g.restore();
  };
}

const railFare:Draw=(g,w,h)=>{
  g.fillStyle="#f8eed5";g.fillRect(0,0,w,h);
  g.fillStyle=ink;g.fillRect(0,0,w,h*.241);g.fillRect(w*.788,0,w*.212,h);
  g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
  fit(g,"UNION STATION    /    ONE-WAY",w*.394,h*.126,w*.735,h*.146,SANS,"700");
  fit(g,"TRACK",w*.895,h*.23,w*.185,h*.147,SANS,"700");
  fit(g,"1",w*.895,h*.588,w*.16,h*.526,SERIF,"bold");
  g.fillStyle=ink;
  fit(g,"Maple Harbor to Boston",w*.395,h*.4,w*.728,h*.212,SERIF,"bold");
  fit(g,"11:05 a.m.   Arrives 1:50 p.m.",w*.395,h*.641,w*.727,h*.167,SANS,"800");
  fit(g,"COACH    /    $38.00",w*.395,h*.871,w*.726,h*.145,SANS,"bold");
  g.fillStyle="#a45434";for(let j=0;j<13;j++)g.fillRect(.766*w,h*(.252+.06*j),w*.004,h*.032);
};
