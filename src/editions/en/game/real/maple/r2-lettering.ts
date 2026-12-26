// Use a prop's existing print surface, including its light coordinates and phone setting.
// The small items from rooms/office, details and halls have unprinted faces in the shared kit.
import type { Piece } from "@/game/real/kit";
import type { RoomSet } from "@/game/real/rooms/set";
import { raised } from "@/game/real/rooms/office";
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

// The ATM and stamp machine share the same steel pad. Print the keys on its
// face for phones and carry the same numbers onto the raised keys on computers.
export function machineKeys(R:RoomSet, build:()=>void) {
  const k=R.k, first=k.pieces.length;
  build();
  const tops=k.pieces.slice(first).filter(p=>p.mat==="brushed" && p.nor[1]>.99 && p.pos[1]>.93 && p.pos[1]<.94);
  const plate=tops.find(p=>Math.abs(p.w-.21)<.001 && Math.abs(p.h-.16)<.001);
  if(!plate) return;
  const pic=R.pic(.21,.16,(g,w,h)=>{
    g.scale(w/210,h/160);
    g.fillStyle="#6a6d6c"; g.fillRect(0,0,210,160);
    g.textBaseline="middle"; g.textAlign="center";
    for(let i=0;i<16;i++){
      const row=i>>2, col=i%4, x=35+36*col+(col===3?12:0), y=32+32*row;
      const a=col===3?44:28, label=col===3?["Cancel","Clear","Enter",""][row]:["1","2","3","4","5","6","7","8","9","","0",""][3*row+col];
      const key=(extra:number,dy:number,c:string)=>{
        g.fillStyle=c; g.beginPath(); g.roundRect(x-a/2-extra,y-12-extra+dy,a+2*extra,24+2*extra,4); g.fill();
      };
      key(2,1,"#303133"); key(0,0,"#eeeeeb");
      key(-1,1,col===3?["#ae3027","#ecc445","#167334","#999d9c"][row]:"#c6cac8");
      g.fillStyle=col===3 && row!==1?"#ffffff":"#141c27";
      if(label) fit(g,label,x,y+1,a-5,col===3?10:17,SANS,"800");
    }
  },1500,"machine-pad");
  const [u,v,r,t]=pic, [x,,z,a,,b,c,,d]=plate.pos;
  for(const p of tops) {
    if(p!==plate && !p.o.pc) continue;
    const uv:number[]=[];
    for(let i=0;i<p.pos.length;i+=3) {
      const dx=p.pos[i]-x,dz=p.pos[i+2]-z;
      uv.push(u+(r-u)*(dx*(a-x)+dz*(b-z))/plate.w**2, v+(t-v)*(dx*(c-x)+dz*(d-z))/plate.h**2);
    }
    p.mat="pic"; p.o={...p.o,pic,tint:[1,1,1]}; p.uv=uv;
  }
}

// The fine serifs break up into dots at the door when the cutout shrinks.
// Keep the type and tracking chosen by cut, but thicken the hairlines.
export function lobbyLetters(...args:Parameters<typeof raised>) {
  const R=args[0], text=args[5], space=args[7]?.space??.06, first=R.pics.length;
  raised(...args);
  const title=R.pics[first];
  if(!title) return; // A repeated inscription shares the first print.
  const draw=title.draw;
  title.draw=(g,w,h)=>{
    draw(g,w,h);
    g.strokeStyle="#fff"; g.lineWidth=h*.043; g.lineJoin="round";
    if("letterSpacing" in g) g.letterSpacing=(h*space).toFixed(1)+"px";
    g.strokeText(text,w/2+h*space*.5,h*.52);
  };
}
