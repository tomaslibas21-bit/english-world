// The Corner Pocket. The two old signs are gilded on the wall itself.
import { rng } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { framed } from "@/game/real/rooms/furniture";
import { fit, HAND, inner, SERIF, slate } from "@/game/real/rooms/letters";

export function lettering(R:RoomSet,x:number,y:number,width:number,rule=false) {
  const height=width*(rule?.259:.249);
  const draw:Draw=(g,w,h)=>{
    const rand=rng(317);
    const gold=g.createLinearGradient(0,.1*h,0,.68*h);
    gold.addColorStop(0,"#ffedbc"); gold.addColorStop(.52,"#f7d392"); gold.addColorStop(1,"#d4ad72");
    g.textBaseline="middle"; g.textAlign="center";
    for(let i=0;i<2;i++){
      const offset=i===0?h*.025:0;
      g.fillStyle=i===0?"#281d10":gold;
      if(rule){
        g.font="italic "+h*.616+"px "+SERIF;
        g.fillText("Call your shot",w*.5+offset,h*.39+offset,w*.956);
      }else{
        const letters="The Corner Pocket".split("");
        const sizes=letters.map(c=>h*(c===c.toUpperCase()?.562:.44));
        const widths=letters.map((c,j)=>{
          g.font="bold "+sizes[j]+"px "+SERIF;
          return g.measureText(c.toUpperCase()).width+h*.011;
        });
        const sum=widths.reduce((p,q)=>p+q,0);
        g.save(); g.scale(.958*w/sum,1);
        let a=sum*.022;
        for(const [j,c] of letters.entries()){
          const t=(a+widths[j]/2)/sum;
          g.save(); g.translate(a+widths[j]/2+offset,h*(.415+(t-.5)**2*.255)+offset);
          g.rotate((t-.5)*.117); g.font="bold "+sizes[j]+"px "+SERIF;
          g.fillText(c.toUpperCase(),0,0); g.restore(); a+=widths[j];
        }
        g.restore();
      }
    }
    g.strokeStyle="#f1c47e"; g.lineWidth=h*.016;
    for(const s of [-1,1]){
      g.save(); g.translate(w/2,h*.85); g.scale(s,1);
      g.beginPath(); g.moveTo(h*.242,0); g.lineTo(w*(rule?.31:.38),0); g.stroke();
      g.beginPath(); g.moveTo(h*.23,0);
      g.bezierCurveTo(h*.14,h*.095,h*.09,-h*.106,h*.05,-h*.015);
      g.bezierCurveTo(h*.114,h*.116,h*.162,-h*.075,h*.196,-h*.037); g.stroke();
      g.beginPath(); g.moveTo(0,-h*.105);g.lineTo(h*.061,0);g.lineTo(0,h*.105);g.stroke(); g.restore();
    }
    for(let i=0;i<w*1.25;i++)g.clearRect(rand()*w,rand()*h,rand()*2.2,rand()*1.8);
  };
  R.k.rect("pic-lit",[x-width/2,y-height/2,.006],[width,0,0],[0,height,0],{pic:inner(R.pic(width,height,draw,352)),lm:.6,noCast:true,tint:[.236,.222,.198]});
}

// Old glass plate prints. One headland from shore, the other from the water.
function negative(seed:number):Draw {
  return (g,w,h)=>{
    const r=rng(seed*301+2),sun=seed%2===0;
    g.save();g.scale(w/900,h/630);
    const rect=(color:string,x:number,y:number,a:number,b:number)=>{g.fillStyle=color;g.fillRect(x,y,a,b);};
    const path=(p:number[][],color:string,l=0)=>{
      g.beginPath();g.moveTo(p[0][0],p[0][1]);for(const q of p.slice(1))g.lineTo(q[0],q[1]);
      if(l){g.strokeStyle=color;g.lineWidth=l;g.stroke()}else{g.fillStyle=color;g.closePath();g.fill()}
    };
    const sky=g.createLinearGradient(0,0,0,436);
    sky.addColorStop(0,sun?"#a99d87":"#948b7c");sky.addColorStop(.75,"#e0d3b6");sky.addColorStop(1,"#cec2a7");
    g.fillStyle=sky;g.fillRect(0,0,900,450);
    for(let i=0;i<160;i++) {
      const x=r()*920,y=r()*410;
      g.fillStyle="rgba(251,241,213,.047)";g.beginPath();g.ellipse(x,y,32+r()*152,5+r()*25,-.11,0,6.284);g.fill();
    }
    const coast=[[0,444]];
    for(let i=0;i<=120;i++) coast.push([i*7.5,414-8*Math.sin(i*.22)-27*Math.cos(i*.05+seed)-r()*9]);
    coast.push([900,448]); path(coast,"#948a74");
    for(let j=0;j<20;j++){
      const x=r()*900,y=410+r()*13;
      rect("#b3a78e",x,y,18,24); path([[x-4,y],[x+8,y-6],[x+21,y]],"#5b5143");
    }
    rect("#786f5f",0,435,900,210);
    for(let i=0;i<2300;i++){
      const y=436+194*r();
      rect(r()>.46?"rgba(243,225,199,.39)":"rgba(32,27,24,.34)",r()*900,y,3+r()*42,1+(y-435)*.009);
    }
    g.save();
    if(seed%3===0){g.translate(900,0);g.scale(-1,1)}
    const tar="#2e2923",rope="#514738",bone="#e3d3ad",n=seed%2?2:3;
    if(seed===7 || seed===10){
      // A light and keeper's cottage across the ledges. The lower print by
      // the door is cropped in on the outbuildings.
      if(seed===10){ g.translate(960,-216);g.scale(-1.64,1.52); }
      path([[-20,393],[190,370],[238,358],[424,343],[565,376],[615,396],[795,465],[816,482],[-15,526]],"#473f35");
      for(let j=0;j<68;j++){
        const x=r()*684, y=459-62*Math.sin(x/245)+74*r(), W=16+r()*109;
        path([[x-W,y+6],[x-W*.7,y-14],[x+2,y-18],[x+W*.56,y+8]],j%3?"#564c3e":"#2e2923");
        path([[x-W*.86,y-6],[x-W*.7,y-14],[x,y-18]],"#988870");
      }
      rect("#a5967b",130,273,201,87);rect(bone,130,273,83,87);
      path([[130,274],[171,232],[213,274]],bone);
      rect(rope,251,210,21,39);
      path([[167,229],[291,229],[340,277],[211,277]],tar);
      path([[123,279],[170,229],[217,278]],tar,7);
      for(const x of [142,183,234,273,308]){
        rect(tar,x,295,15,28);rect("#e8d1b3",x+7,295,2,28);rect("#e8d1b3",x,308,15,2);
      }
      rect(tar,161,319,19,41);
      path([[379,353],[406,146],[467,146],[498,353]],bone);
      path([[443,146],[467,146],[498,353],[451,353]],"#91836e");
      path([[391,254],[398,212],[478,212],[484,254]],rope);
      path([[398,212],[478,212]],tar,5);
      rect(tar,392,138,88,16);rect(rope,405,126,60,13);
      rect(tar,410,85,50,43);rect("#f6e8be",415,89,40,31);
      for(const x of [423,435,447])rect(rope,x,87,3,36);
      path([[401,87],[435,61],[470,87]],tar);
      rect(tar,433,44,4,26);rect(tar,391,115,89,4);
      for(const x of [391,405,465,476])rect(rope,x,115,3,24);
      for(const y of [177,276,320])rect(tar,418,y,13,y===320?32:22);
      for (let j=0;j<145;j++){
        const x=r()*840,y=510-x*.055+r()*43;
        rect("#f2dfc36e",x,y,r()*58,1+r()*4);
      }
    }else{
      for(let i=0;i<420;i++){
        const y=475+r()*155,spread=40+(630-y);
        rect("rgba(37,34,32,.31)",448+(r()-.53)*spread*3.1,y,8+r()*42,1+r()*4);
      }
      path([[119,397],[245,418],[351,424],[610,422],[758,405],[712,459],[624,478],[296,479],[197,455]],tar);
      path([[142,414],[314,437],[634,438],[735,421]],bone,5);
      for(let i=0;i<21;i++)rect("#b6a987",236+i*22,448,6,5);
      for(let i=0;i<29;i++)rect(tar,206+i*18,396+Math.sin(i*.113)*13,3,18);
      path([[182,394],[372,410],[566,410],[735,394]],tar,3);
      path([[69,360],[230,421]],rope,5);
      rect(rope,586,373,80,40);rect(tar,578,367,94,8);
      for(let i=0;i<4;i++)rect(bone,592+i*19,382,11,11);
      for(let i=0;i<n;i++){
        const X=284+i*311/(n-1),Y=106+26*r()-(i===1?48:0),a=302-X*.035;
        path([[X,426],[X+6,Y]],tar,6);
        path([[X+10,416],[X+6,Y],[X-a*.69,390]],rope,2.4);
        for(let j=0;j<4;j++)path([[X+6,Y+28],[X-57+j*15,420]],rope,2);
        path([[X+5,Y+45],[X+10+i*13,Y+41],[X+46,Y+56],[X+3,Y+62]],rope);
        if(!i){path([[79,362],[X+5,Y+46]],tar,2.5);path([[120,384],[X+5,Y+96]],rope,2);}
        if(seed%3===1) {
          for(let l=0;l<3;l++) {
            const y=Y+81+l*75,b=44+l*14;
            path([[X-b,y],[X+b,y+2]],tar,5);
            path([[X-b+4,y+2],[X+b-4,y+2],[X+b+6,y+65],[X-1,y+54],[X-b-7,y+65]],l===1?"#bdab8e":"#d6c6a9");
          }
        } else {
          const d=n===2?151:107;
          path([[X+6,Y+74],[X+d,Y+116],[X+d+13,390],[X+8,394]],sun?"#5d5344":"#ad9f89");
          path([[X+7,Y+76],[X+d,Y+117],[X+d+13,390],[X+8,394]],rope,3);
          for(let f=.16;f<1;f+=.16)path([[X+7+f*(d-7),Y+76+42*f],[X+8+f*d,393]],"rgba(42,34,26,.36)",2);
          if(!i)path([[105,356],[X-14,Y+77],[X-38,387]],sun?"#6a5e50":"#9d8c75");
        }
      }
    }
    g.restore();
    for(let i=0;i<14500;i++)rect(r()<.5?"rgba(244,221,182,.13)":"rgba(32,29,25,.15)",r()*900,r()*630,r()*3.5+1,r()*3+1);
    const fade=g.createRadialGradient(450,305,190,450,305,536);
    fade.addColorStop(0,"rgba(39,29,21,0)");fade.addColorStop(1,"rgba(45,28,12,.48)");
    g.fillStyle=fade;g.fillRect(0,0,900,630);g.restore();
  };
}
export function photo(R:RoomSet,x:number,y:number,w:number,h:number,seed:number){
  const start=R.k.pieces.length;
  framed(R.k,x,y,w,h,R.pic(w,h,negative(seed),490,"rig"+seed),hex("#452e21"),{mount:w*.061,f:.038});
  for(const p of R.k.pieces.slice(start))if(p.mat==="plaster") p.o.tint=hex("#d9c4a4");
}


// The six names are those the player hears, facing the table from the door.
export const rules:Draw=(g,w,h)=>{
  g.fillStyle="#19241d"; g.fillRect(0,0,w,h);
  const chalk="#eae1c9",gold="#e3c180",r=rng(14);
  for(let i=0;i<650;i++){
    g.fillStyle="rgba(213,205,186,.025)"; g.fillRect(w*r(),h*r(),w*.12,h*.008);
  }
  g.textAlign="center";g.textBaseline="middle";
  const line=(t:string,y:number,p:number,c=chalk,x=.5,max=.944)=>{
    g.font="bold "+h*p+"px "+SERIF;g.fillStyle=c;g.fillText(t,x*w,y*h,w*max);
  };
  line("Tina’s house rules",.087,.079,gold);
  line("Call the ball and the pocket.",.189,.051);
  line("Solids",.313,.047,gold,.187);
  line("Stripes",.313,.047,gold,.814);
  const a=w*.366,b=h*.281,d=w*.268,e=h*.374;
  g.fillStyle="#98714a";g.fillRect(a-w*.014,b-w*.014,d+w*.028,e+w*.028);
  g.fillStyle="#376a50";g.fillRect(a,b,d,e);
  for(const s of [-1,1]) {
    const X=s<0?a:a+d;
    for(let i=0;i<3;i++){
      const y=b+i*e/2;
      g.beginPath();g.arc(X,y,w*.014,0,2*Math.PI);g.fillStyle="#110f0d";g.fill();
      line(i===1?(s<0?"Left side pocket":"Right side pocket"):(i===0?"Far ":"Near ")+(s<0?"left":"right")+" corner",.508+.081*i,.034, chalk,.5+s*.313,.292);
    }
    for(let i=0;i<4;i++) {
      const t=["#eab83c","#3a629e","#b64a3b",s<0?"#803b2c":"#794688"][i],x=w*(.5+s*.313+(i-1.5)*.064),y=h*.406,f=w*.029;
      g.save();g.beginPath();g.arc(x,y,f,0,Math.PI*2);g.clip();g.fillStyle=s<0?t:chalk;g.fillRect(x-f,y-f,2*f,2*f);
      if(s>0){g.fillStyle=t;g.fillRect(x-f,y-.52*f,2*f,1.04*f)}
      g.fillStyle=chalk;g.beginPath();g.arc(x,y,.469*f,0,6.284);g.fill();
      line(String(s<0&&i===3?7:i+(s<0?1:9)),.408,.024,"#1b1715",x/w,.024);g.restore();
    }
  }
  g.strokeStyle="#f1da98";g.lineWidth=w*.0025;g.setLineDash([6,5]);
  g.beginPath();g.moveTo(.5*w,b+.81*e);g.lineTo(a+.018*w,b+.019*h);g.stroke();g.setLineDash([]);
  for(const [x,y,t] of [[.5,b/h+.81*e/h,"#f1ead6"],[.429,.427,"#803b2c"]] as [number,number,string][]){
    g.fillStyle=t;g.beginPath();g.arc(x*w,y*h,.021*w,0,6.284);g.fill();
  }
  line("7",.429,.032,"#fff8eb",.429);
  line("“Seven ball, corner pocket.”",.758,.05,gold);
  line("Sink your four balls, then the eight ball.",.87,.047);
  g.strokeStyle=gold;g.lineWidth=w*.0023;g.strokeRect(.016*w,.019*h,.968*w,.962*h);
};

// A picture on the wall for Tina's story of playing on her father's table.
export const garage:Draw=(g,w,h)=>{
  const r=rng(77);
  g.save();g.scale(w/520,h/400);
  const poly=(p:number[][],color:string)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(p[0][0],p[0][1]);for(const a of p.slice(1))g.lineTo(a[0],a[1]);g.closePath();g.fill();
  };
  g.fillStyle="#b59a75";g.fillRect(0,0,520,400);
  for(let i=0;i<25;i++){
    g.fillStyle=i%3?"#8c7050":"#947652";g.fillRect(i*22,0,21,400);
  }
  g.fillStyle="#4a3c2d";g.fillRect(0,274,520,126);g.fillRect(0,0,520,34);
  g.fillStyle="#cdad7b";g.fillRect(17,9,444,4);
  for(let i=0;i<9;i++){
    g.fillStyle="#281f18";g.fillRect(14+i*60,0,11,330);
  }
  g.fillStyle="#34291e";g.fillRect(316,63,148,128);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle="#f3d9a8";g.fillRect(327+32*i,73+36*j,28,32)}
  poly([[326,183],[452,183],[277,400],[15,400]],"rgba(248,215,155,.35)");
  for(const x of [70,392]){g.fillStyle="#38271c";g.fillRect(x,222,15,104)}
  poly([[36,235],[141,196],[419,196],[456,235],[451,269],[49,269]],"#3a271b");
  poly([[41,234],[142,195],[420,195],[451,234]],"#dbbb81");
  poly([[65,228],[149,200],[413,200],[437,228]],"#304d3c");
  g.fillStyle="#392d21";g.fillRect(238,0,5,111);
  poly([[187,148],[227,104],[252,104],[293,148]],"#2c342e");
  g.fillStyle="#ffe6aa";g.fillRect(189,148,103,4);
  for(let i=0;i<10;i++){g.fillStyle=i%3?"#f4dfbb":"#241c16";g.beginPath();g.arc(161+r()*199,209+r()*17,3.8,0,7);g.fill()}
  for(let i=0;i<4100;i++){g.fillStyle="rgba(255,230,190,.16)";g.fillRect(r()*520,r()*400,1.9,1.5)}
  g.fillStyle="#e5d7b8";g.fillRect(0,340,520,60);g.font="italic 30px "+SERIF;g.fillStyle="#4e3929";g.textAlign="center";g.fillText("Dad’s garage • Tina, age 10",260,378,481);
  g.restore();
};

export const road:Draw=(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#233247");sky.addColorStop(.65,"#ebb574");sky.addColorStop(1,"#e7502d");g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle="#fee4a1";g.beginPath();g.arc(w*.63,h*.36,w*.18,0,6.29);g.fill();
  for(let j=0;j<3;j++){
    g.fillStyle=["#8e5a56","#674356","#332a42"][j];g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=32;i++)g.lineTo(w*i/32,h*(.495+j*.079-.074*Math.sin(i*.39+j*.68)-.038*Math.sin(i*.97)));
    g.lineTo(w,h);g.fill();
  }
  g.fillStyle="#f6bf7d";g.beginPath();g.moveTo(.51*w,.643*h);g.bezierCurveTo(.59*w,.745*h,.24*w,.751*h,.898*w,h);g.lineTo(.11*w,h);g.bezierCurveTo(.274*w,.769*h,.52*w,.72*h,.51*w,.643*h);g.fill();
};

// A race to five. A slash across four chalk strokes marks a win.
export const scores:Draw=(g,w,h)=>{
  slate("Thursday pool",[],{bg:"#19221e",accent:"#f0d7a1"})(g,w,h);
  const chalk=rng(43),yellow="#f5d894",cream="#f9f0d8";
  g.textBaseline="middle";
  const rule=(x:number,y:number,u:number,v:number,p:number,c:string)=>{
    g.strokeStyle=c;g.lineWidth=h*p;g.lineCap="round";
    g.beginPath();g.moveTo(x*w,y*h);g.lineTo(u*w,v*h);g.stroke();
  };
  rule(.5,.253,.5,.677,.003,"#d1c7b1");
  rule(.047,.708,.953,.708,.004,"#d1c7b1");
  g.textAlign="center";g.fillStyle=yellow;fit(g,"Final",w*.5,h*.786,w*.25,h*.08,HAND);
  const name=(x:number,y:number,who:string,n:number)=>{
    g.textAlign="left";g.fillStyle=n===5?yellow:cream;
    fit(g,who,w*x,h*y,w*.16,h*.103,HAND);
    g.textAlign="center";fit(g,String(n),w*(x+.193),h*y,w*.08,h*.097,HAND);
    for(let i=0;i<Math.min(n,4);i++){
      const u=x+.281+i*.027;
      rule(u,y-.037-chalk()*.014,u-.005+chalk()*.006,y+.043+chalk()*.009,.007,cream);
    }
    if(n===5)rule(x+.254,y+.042,x+.374,y-.047,.008,yellow);
  };
  name(.05,.35,"Tina",5); name(.565,.35,"Lee",3);
  name(.05,.565,"Kit",4); name(.565,.565,"Sam",5);
  name(.05,.88,"Tina",5); name(.565,.88,"Sam",4);
};
