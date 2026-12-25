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
export const report: Draw = (g,w,h) => {
  g.fillStyle="#f8f6ea"; g.fillRect(0,0,w,h);
  g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=blue;
  fit(g,"MAPLE HARBOR POLICE",w*.5,h*.058,w*.92,h*.061,SERIF,"700");
  g.fillRect(w*.045,h*.106,w*.91,h*.075);
  g.fillStyle="#fff"; fit(g,"Lost or stolen property",w*.5,h*.143,w*.86,h*.049,SANS,"800");
  g.fillStyle=blue; g.textAlign="left";
  fit(g,"Case number: 4471",w*.055,h*.225,w*.89,h*.048,SANS,"900");
  for (const [i,t] of ["Full name","Phone number","Where and when","Item, color and material","Contents and cash ($)","Signature"].entries()) {
    const y=h*(.31+i*.118);
    g.fillStyle=i===5?"#983126":blue;
    fit(g,t,w*.055,y,w*.87,h*.033,SANS,"800");
    g.fillRect(w*.055,y+h*.056,w*.89,Math.max(1,h*.003));
  }
};
