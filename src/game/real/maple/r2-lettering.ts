// Use a prop's existing print surface, including its light coordinates and phone setting.
// The small items from rooms/office, details and halls have unprinted faces in the shared kit.
import type { Piece } from "@/game/real/kit";
import type { RoomSet } from "@/game/real/rooms/set";
import { fit, SANS } from "@/game/real/rooms/letters";

export function imprint(p:Piece, pic:ReturnType<RoomSet["pic"]>, lit=false, reverse=false) {
  const [u,v,r,t]=pic;
  p.mat=lit?"pic-lit":"pic";
  p.o={...p.o,pic,tint:lit?[.39,.45,.44]:[1,1,1]};
  p.uv=p.st.map((s,i)=>{
    const a=reverse?1-s:s;
    return i%2?v+a*(t-v):u+a*(r-u);
  });
}

// The rounded reader in rooms/halls drops its raised keys on phones. Print
// the key wells on the casing so the pad is still visible at the counter.
// The front edge of the display gives us the local axes, even on a turned desk.
function keypad(R:RoomSet,parts:Piece[],screen:Piece) {
  const pic=R.pic(.078,.17,(g,w,h)=>{
    g.save();g.scale(w/78,h/170);
    g.fillStyle="#3c4145";g.fillRect(0,0,78,170);
    g.textBaseline="middle";g.textAlign="center";
    for(let i=0;i<12;i++){
      const x=19+i%3*20,y=85+Math.floor(i/3)*15;
      const key=(a:number,b:number,c:string)=>{
        g.beginPath();g.roundRect(x-a/2,y-b/2,a,b,2);g.fillStyle=c;g.fill();
      };
      key(15.7,11.8,"#1b2024");
      key(13,9,i<9?"#bdbeb5":["#ba4331","#d7ac35","#368150"][i-9]);
      g.fillStyle=i<9||i===10?"#19212b":"#fff7dd";
      fit(g,i<9?String(i+1):["×","0","✓"][i-9],x,y+.4,10,7,SANS,"800");
    }
    g.restore();
  },2080,"rounded-reader-pad");
  const [u,v,r,t]=pic, [x,,z,x1,,z1]=screen.pos;
  const length=Math.hypot(x1-x,z1-z),dx=(x1-x)/length,dz=(z1-z)/length;
  // Desktop uses the same legends on the tops of the raised rubber keys.
  for(const p of parts){
    const casing=p===parts[0];
    if(!casing&&(p.mat!=="rubber"||p.nor[1]<.99))continue;
    p.mat=casing?"pic-gloss":"pic";
    p.o={...p.o,pic,tint:[1,1,1]};
    p.uv=[];
    for(let i=0;i<p.pos.length;i+=3){
      const a=p.pos[i]-x,b=p.pos[i+2]-z;
      const across=a*dx+b*dz-.028,along=b*dx-a*dz-.02;
      p.uv.push(u+(r-u)*(.5+across/.078),v+(t-v)*(.5-along/.17));
    }
  }
}

// The screen is the only luminous rectangle on the card reader.
export function terminal(R:RoomSet, amount:string, build:()=>void) {
  const k=R.k, first=k.pieces.length;
  build();
  const parts=k.pieces.slice(first),screen=parts.find(p=>p.mat==="glow");
  if(!screen)return;
  if(parts[1]===screen)keypad(R,parts,screen);
  imprint(screen,R.pic(.06,.04,(g,w,h)=>{
    g.fillStyle="#113337";g.fillRect(0,0,w,h);
    g.textBaseline="middle";g.textAlign="center";g.fillStyle="#b9dbc3";
    fit(g,"TAP OR INSERT",w*.5,h*.235,w*.88,h*.152,SANS,"700");
    g.fillStyle="#fff6da";fit(g,amount,w*.5,h*.637,w*.89,h*.413,SANS,"800");
    g.fillStyle="#77caaa";g.fillRect(w*.08,h*.896,w*.84,h*.026);
  },1900,"reader-"+amount),true);
}
