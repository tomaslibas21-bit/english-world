// The town seal, the flag beside the lost property cabinet and the report at the front desk.
import { rng } from "@/game/real/kit";
import { type Draw, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";

const blue = "#152e47", ivory = "#f8edd3", gold = "#deb673";
type G = CanvasRenderingContext2D;

function star(g: G, x: number, y: number, radius: number) {
  g.beginPath();
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI / 5, r = radius * (j % 2 ? .4 : 1);
    g.lineTo(x + r * Math.sin(a), y - r * Math.cos(a));
  }
  g.closePath(); g.fill();
}

/** The keeper's house and lantern above the ledges. */
export const seal: Draw = (g, w, h) => {
  g.fillStyle = blue; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w/2,h/2); g.scale(w/500,w/500);
  const disk = (r: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.fill();
  };
  const path = (c: string, ...p: number[]) => {
    g.fillStyle = c; g.beginPath();
    for (let i=0; i<p.length; i+=2) g.lineTo(p[i],p[i+1]);
    g.closePath(); g.fill();
  };
  disk(247, gold); disk(240,blue); disk(233,ivory); disk(177,blue); disk(172,gold); disk(168,"#9cb9be");
  g.save(); g.clip();
  const r = rng(4471);
  for (let i=0; i<36; i++) {
    const x = r()*340-170, y = -150+r()*145;
    path(i%2 ? "#ced3c2" : "#b6c8c0", x,y,x+r()*76,y-3,x+40,y+2);
  }
  path("#526e77",-180,10,-140,-3,-91,5,-58,1,16,18,150,0,180,4,180,24,-180,24);
  g.fillStyle="#25526b"; g.fillRect(-175,16,350,185);
  for (let i=0;i<200;i++) {
    const x=r()*356-184, y=19+r()*146;
    path([ivory,blue,"#6e9a9d"][i%3],x,y,x+12,y-2,x+r()*52,y);
  }
  for (let i=0;i<80;i++) {
    const x=r()*244-108, y=40+Math.abs(x)*.32+r()*45;
    path(["#504739","#87775b",blue,"#af9a78"][i%4],x-32,y,x,y-20,x+18,y-16,x+28,y+5);
  }
  path("#534e3f",-18,51,14,24,90,25,124,51,62,48,29,60);
  path(ivory,21,29,21,-6,86,-6,86,32);
  path("#c6ab84",21,-6,37,-24,52,-6,52,30,21,29);
  path("#8f3832",36,-25,75,-25,94,-5,50,-5);
  g.fillStyle=blue; for(const x of [32,58,74]) g.fillRect(x,1,8,14);
  path(blue,-57,46,-42,-78,-8,-78,9,47);
  path(ivory,-53,43,-39,-75,-12,-75,4,43);
  path("#b49b77",-52,42,-39,-75,-29,-75,-31,42);
  g.fillStyle=blue; g.fillRect(-49,-79,48,8); g.fillRect(-41,-108,32,28);
  g.fillStyle="#ffcc5e"; g.fillRect(-36,-104,22,17);
  path("#953c36",-47,-108,-25,-130,-3,-108);
  g.fillStyle=blue; g.fillRect(-27,-139,4,11);
  for(const x of [-48,-38,-26,-13,-4]) g.fillRect(x,-91,2,14);
  g.fillRect(-48,-92,46,2); g.fillRect(-25,20,12,22);
  for(const y of [-52,-17]) g.fillRect(-24,y,7,13);
  for (const [x,y] of [[48,-89],[86,-61],[78,-112]]) path(blue,x-16,y-7,x,y-3,x+16,y-7,x,y+2);
  g.restore();
  g.textAlign="center"; g.textBaseline="middle";
  const arc = (text:string,a:number,step:number,size:number) => {
    g.font="700 "+size+"px "+SERIF; g.fillStyle=blue;
    for (let i=0;i<text.length;i++) {
      g.save(); g.rotate(a+(i-(text.length-1)/2)*step);
      g.translate(0,-205); if(step<0)g.rotate(Math.PI); g.fillText(text[i],0,1); g.restore();
    }
  };
  arc("TOWN OF MAPLE HARBOR",0,.154,34); arc("MAINE",Math.PI,-.19,40);
  for(const s of [-1,1]) star(g,s*169,114,18);
  g.restore();
};

const stripes: Draw = (g,w,h) => {
  g.fillStyle=ivory; g.fillRect(0,0,w,h);
  g.fillStyle="#a52737"; for(let i=0;i<13;i+=2) g.fillRect(w*i/13,0,w/13,h);
  g.fillStyle="#15284c"; g.fillRect(0,0,w*7/13,h*.4);
  g.fillStyle=ivory;
  for(let i=0;i<9;i++) for(let j=0;j<6-i%2;j++)
    star(g,(i+1)*w*7/130,(2*j+1+i%2)*h/30,w*.032);
  g.fillStyle=gold; g.fillRect(0,h*.985,w,h*.015);
  // Long creases of the cloth in the shadow of each pleat.
  for(let i=0;i<80;i++){
    const u=i/80;
    g.fillStyle="rgba(24,16,24,"+(.1+.093*Math.sin(18*u+1.6))+")";
    g.fillRect(w*u,0,w/80+.3,h);
  }
};

/** The cloth hangs in folds, gathered close to the top of the staff. */
export function flag(R:RoomSet,x:number,z:number,turn:number) {
  const k=R.k, brass={tint:C.brass,lm:4};
  k.at(x,0,z,turn,()=>{
    k.lathe("oak",0,0,0,[[.207,0],[.207,.033],[.184,.051],[.04,.061]],24,{tint:C.walnut,lm:6});
    k.lathe("brass",0,.06,0,[[.055,0],[.04,.04],[.022,.075],[.022,.16],[.015,.17]],14,brass);
    k.tube("oak",[[0,.225,0],[0,2.77,0]],.016,12,{tint:C.walnut,lm:4});
    k.lathe("brass",0,2.715,0,[[.022,0],[.028,.04],[.02,.067],[.052,.09],[.056,.125],[.037,.16],[0,.176]],14,brass);
    const rows=Array.from({length:10},(_,i)=>Array.from({length:25},(_,j):V3=>{
      const v=1-i/9, u=j/24, a=Math.sin(u*18+1.4*v+.44*Math.sin(6*v));
      return [(u-.48)*(.064+.43*Math.pow(v,.79))+.044*Math.sin(5*v),2.73-v*2.055+(.04*a+.29*(u-.5))*v,
        .052+.048*v+(.022+.042*v)*a];
    }));
    const pic=R.pic(.72,1.38,stripes,490,"station-flag");
    k.grid("pic",rows,{pic,lm:14});
    k.grid("pic",rows,{pic,lm:8,flip:true,noCast:true});
    k.tube("brass",[[0,2.721,0],[0,2.721,.08]],.006,8,brass);
  });
}

/** A two-part form. The pink copy goes home with the person who made the report. */
export const propertyForm = (numbered:boolean):Draw => (g,w,h) => {
  g.fillStyle="#f8f6ea"; g.fillRect(0,0,w,h);
  g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=blue;
  fit(g,"MAPLE HARBOR POLICE",w*.5,h*.058,w*.92,h*.061,SERIF,"700");
  g.fillRect(w*.045,h*.106,w*.91,h*.075);
  g.fillStyle="#fff"; fit(g,"Lost or stolen property",w*.5,h*.143,w*.86,h*.049,SANS,"800");
  g.fillStyle=blue; g.textAlign="left";
  fit(g,numbered?"Case number: 4471":"Case number  __________",w*.055,h*.225,w*.89,h*.048,SANS,"900");
  for (const [i,t] of ["Full name","Phone number","Where and when","Item, color and material","Contents and cash ($)","Signature"].entries()) {
    const y=h*(.31+i*.118);
    g.fillStyle=i===5?"#983126":blue;
    fit(g,t,w*.055,y,w*.87,h*.033,SANS,"800");
    g.fillRect(w*.055,y+h*.056,w*.89,Math.max(1,h*.003));
  }
};

// The screen high behind the officer. One daylight frame from each camera.
export const harborCameras:Draw=(g,w,h)=>{
  const random=rng(43), ink="#20343b", light="#d8ddd5";
  g.fillStyle="#151919"; g.fillRect(0,0,w,h);
  for(const [i,name] of ["Town Pier","Town Square","Main Street","Waterfront"].entries()){
    g.save();
    g.translate(i%2*w/2+2,Math.floor(i/2)*h/2+2);
    g.scale((w/2-4)/320,(h/2-4)/190);
    g.beginPath();g.rect(0,0,320,190);g.clip();
    const box=(c:string,x:number,y:number,a:number,b:number)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
    const shape=(c:string,...p:number[])=>{
      g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
      g.fillStyle=c;g.closePath();g.fill();
    };
    box("#bdcbd0",0,0,320,190);
    for(let j=0;j<90;j++)box("#617073",j*4,32-random()*9,5,21);
    if(i===0||i===3){
      box("#697f89",0,38,320,152);
      for(let j=0;j<480;j++)box(random()<.5?"#81939a":"#586f79",random()*320,39+random()*150,random()*13,1);
      const boat=(x:number,y:number,s:number)=>{
        g.save();g.translate(x,y);g.scale(s,s);
        shape(ink,-23,10,26,10,9,16,-14,17);shape(light,-26,0,32,-3,20,10,-20,11);
        box(ink,-22,7,43,2);box(light,-12,-12,24,12);box(ink,-10,-10,17,6);box(ink,0,-29,1,18);
        g.restore();
      };
      boat(49,62,.61);boat(245,74,.81);
      if(!i){
        shape("#a39b88",24,190,122,56,159,56,189,190);
        for(let j=0;j<14;j++)box("#676961",119-j*6,59+j*(3+j*.44),42+j*8,1);
        for(const y of [63,78,100,132,170])for(const x of [165+(y-63)*.25,113-(y-63)*.73])box(ink,x,y-17,y*.06,24);
        boat(242,115,1.52);
      }else{
        shape("#c1bfad",0,75,320,150,320,190,0,190);
        for(let j=0;j<5;j++){box(ink,8+j*64,70+j*15,4,43);box(light,6+j*64,65+j*15,8,7);}
        shape(ink,0,87,320,162,320,165,0,90);
      }
    }else{
      box("#a9aba2",0,45,320,156);
      for(let j=0;j<9;j++){
        const x=j*44-20, y=18+random()*30;
        box(j%3===0?"#9a7771":light,x,y,44,84-y);
        box(ink,x,y,44,4);
        for(let q=0;q<3;q++)box("#445860",x+6+q*12,y+9,7,13);
        box("#44545a",x+6,67,30,17);
      }
      if(i===1){
        shape("#727f6c",0,112,134,91,340,132,340,190,44,190);
        for(const x of [47,156,270]){
          box(ink,x,67,5,86);
          for(let j=0;j<42;j++){g.fillStyle=["#414d42","#6b7152","#98705b"][j%3];g.beginPath();g.arc(x+random()*48-24,53+random()*46,9,0,Math.PI*2);g.fill()}
        }
        box("#403d34",86,125,70,6);box(ink,91,131,5,13);box(ink,146,131,5,13);
      }else{
        shape("#606568",0,95,320,106,320,190,0,190);
        for(let j=0;j<12;j++)box(light,17+j*24,141+j,15,3);
        for(const x of [25,156,246]){
          const y=x===156?157:115;
          box(ink,x,y,61,9);box(x===25?light:"#535f70",x,y-12,61,15);box(ink,x+12,y-21,35,12);box(light,x+12,y-22,35,3);
        }
      }
    }
    for(let q=0;q<1500;q++)box("rgba(10,25,29,.12)",random()*320,random()*190,2,1);
    for(let j=0;j<190;j+=3)box("rgba(14,32,36,.12)",0,j,320,1);
    box("#152022",0,162,320,28);g.textAlign="left";g.textBaseline="middle";g.fillStyle="#eef7f7";
    fit(g,"0"+(i+1)+"   "+name,9,177,204,17,SANS,"700");
    fit(g,"10:14:32",236,177,78,15,"monospace","600");
    box("#c45851",8,8,8,8);g.restore();
  }
};

export const carbonCopy:Draw=(g,w,h)=>{
  g.fillStyle="#f2cac1";g.fillRect(0,0,w,h);
  g.fillStyle=blue;g.textAlign="left";g.textBaseline="middle";
  fit(g,"MAPLE HARBOR POLICE",w*.045,h*.154,w*.765,h*.145,SANS,"800");
  g.fillRect(w*.044,h*.277,w*.906,h*.014);
  fit(g,"Case number",w*.047,h*.503,w*.5,h*.188,SANS,"600");
  g.fillStyle="#812e25";fit(g,"4471",w*.583,h*.513,w*.388,h*.303,"monospace","bold");
  g.fillStyle=blue;g.fillRect(w*.044,h*.69,w*.906,h*.007);
  fit(g,"Keep this copy for your records",w*.047,h*.838,w*.891,h*.135,SANS,"600");
  for(let i=0;i<14;i++)g.fillRect(w*(i*.071+.015),h*.965,w*.04,h*.01);
};

export function bulletin(title:string,lines:string[],accent=blue):Draw {
  return (g,w,h)=>{
    g.fillStyle="#f6f1e4";g.fillRect(0,0,w,h);
    g.textBaseline="middle";g.textAlign="left";
    g.fillStyle=accent;g.fillRect(0,0,w,h*.211);
    g.fillStyle="#fff6e3";fit(g,title,.066*w,.113*h,w*.877,h*.125,SERIF,"bold");
    const a=.694/lines.length;
    lines.forEach((s,j)=>{
      const y=h*(.239+a*(j+.5)),pair=s.split("|");
      g.fillStyle=j%2===0?"#dfdfd1":"#efeadd";g.fillRect(w*.042,y-h*a*.5,w*.916,h*a);
      g.fillStyle=blue;g.textAlign="left";
      fit(g,pair[0],w*.082,y,w*(pair[1]?.55:.845),h*a*.55,SANS,"600");
      if(pair[1]){g.textAlign="right";fit(g,pair[1],w*.92,y,w*.253,h*a*.55,SANS,"700")}
    });
    g.fillStyle=accent;g.fillRect(.048*w,h*.951,w*.896,h*.008);
  };
}

// The two public notices need to be distinguishable from across the counter.
export const terrier:Draw=(g,w,h)=>{
  g.save();g.scale(w/180,h/126);
  const brown="#885339",dark="#482e27";
  const oval=(c:string,x:number,y:number,a:number,b:number,q=0)=>{
    g.beginPath();g.ellipse(x,y,a,b,q,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  g.fillStyle="#d6e0d9";g.fillRect(0,0,180,126);
  oval("#aebba6",93,126,126,44);
  oval("#7e8976",88,117,64,5);
  for(const x of [51,67,109,123]){oval(x===67||x===123?dark:brown,x,94,7,23,.06);oval(dark,x+3,114,10,4)}
  g.strokeStyle=brown;g.lineWidth=10;g.lineCap="round";
  g.beginPath();g.moveTo(50,68);g.quadraticCurveTo(19,60,27,34);g.stroke();
  oval(brown,85,71,47,24);oval(brown,121,53,20,32,.48);
  oval("#a13527",121,51,19,6,.47);oval("#dda850",133,61,4,5);
  oval(brown,132,34,22,18);oval("#b47852",148,38,19,9);
  oval(dark,163,34,5,4);oval(dark,118,35,10,18,.24);
  oval(dark,141,28,3.8,4);oval(ivory,142,27,1.3,1.3);
  g.restore();
};
export const billfold:Draw=(g,w,h)=>{
  g.fillStyle="#e1dcc8";g.fillRect(0,0,w,h);
  g.fillStyle="#42677b";g.fillRect(.31*w,.124*h,.48*w,.35*h);
  g.fillStyle="#916c51";g.fillRect(.16*w,.221*h,.68*w,.606*h);
  g.fillStyle="#593527";g.fillRect(.16*w,.283*h,.68*w,.596*h);
  g.strokeStyle="#c09967";g.lineWidth=.009*w;
  g.setLineDash([.022*w,.014*w]);g.strokeRect(.19*w,.324*h,.618*w,.508*h);
  g.fillStyle="#bb945b";g.fillRect(.62*w,.507*h,.22*w,.156*h);
  g.fillStyle=blue;g.beginPath();g.arc(w*.68,h*.582,h*.039,0,Math.PI*2);g.fill();
};
