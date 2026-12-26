// Wall pieces. x,y is the centre of the visible picture, in R.wall. The hanging sign takes a point in the room.
import { rng } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { framed } from "@/game/real/rooms/furniture";
import { fit, HAND, SERIF, slate } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";
import { harborPainting } from "./in-coast";

export function shipPainting(R: RoomSet,x: number,y: number,w=1.1,h=w*.6,seed=8) {
  framed(R.k,x,y,w,h,R.pic(w,h,harborPainting("",seed),490),C.walnut,{f:.032,mount:.023});
}

/** A survey chart, with tidal flats, soundings in fathoms and the buoyed channel. */
export function coastChart(title="Maple Harbor"): Draw {
  return (g,w,h)=>{
    const rand=rng(508);
    g.save(); g.scale(w/1000,h/670);
    g.fillStyle="#a2b9bc";g.fillRect(0,0,1000,670);
    const line=(x: number,y: number,u: number,v: number,c: string,e=1)=>{
      g.lineWidth=e;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    };
    const shore=(X: number,Y: number,A: number,B: number,phase: number)=>{
      g.beginPath();
      for (let i=0;i<=540;i++){
        const a=i/540*6.2831853;
        const r=.9+.146*Math.sin(a*4+phase)+.095*Math.sin(a*15)+.04*Math.sin(37*a+phase)+.038*rand();
        g.lineTo(X+Math.cos(a)*r*A,Y+Math.sin(a)*r*B);
      }
      g.closePath();
      for (const [e,c] of [[85,"#7598a5"],[82,"#aec5c4"],[45,"#7f9da1"],[43,"#cad3c6"],[16,"#eadaba"],[3,"#625647"]] as const){
        g.strokeStyle=c;g.lineWidth=e;g.lineJoin="round";g.stroke();
      }
      g.fillStyle="#eadcc0";g.fill();
      g.save();g.clip();g.lineWidth=.85;g.strokeStyle="#88755c88";
      for (let i=0;i<31;i++){
        g.beginPath();g.ellipse(X,Y+Math.sin(i*.14)*B*.17,A*(.08+i*.029),B*(.06+i*.029),.031*i,0,7);g.stroke();
      }
      g.restore();
    };
    shore(-37,50,646,341,3);shore(942,103,276,202,5);shore(137,671,325,209,1);shore(591,338,62,47,2);shore(493,390,17,14,9);
    for (let i=0;i<1000;i+=83)line(i,0,i,670,"#473c2d42");
    for (let j=0;j<670;j+=83)line(0,j,1000,j,"#473c2d42");
    for (let i=0;i<650;i++){
      const x=rand()*1000,y=rand()*670;
      if (y<302+72*Math.cos(x*.023)||x<390&&y>456||x>760&&y>394)continue;
      const depth=1+Math.floor(rand()*7+(y-243)*.016);
      if(x<10||x>986||y>660)continue;
      g.font="10px Georgia, serif";g.fillStyle="#354952";g.fillText(String(depth),x,y);
    }
    for (let j=0;j<10;j++) {
      const x=439+j*34,y=288+28*j+34*Math.sin(j*.73);
      g.fillStyle=j%2?"#7a2d24":"#205247";g.beginPath();g.arc(x,y+(j%2?7:-7),3,0,7);g.fill();
    }
    g.fillStyle="#43362b";g.textBaseline="middle";g.textAlign="center";
    for (const [x,y,t] of [[302,270,"FERRY LANDING"],[807,166,"NORTH POINT"],[192,574,"Old Light"],[591,338,"Gull Isle"],[668,596,"The Narrows"]] as const){
      g.font="italic 15px Georgia, serif";g.fillText(t,x,y);
    }
    g.fillStyle="#e9dcc0";g.fillRect(37,39,303,116);g.strokeStyle="#665440";g.lineWidth=1.4;g.strokeRect(42,44,293,106);
    g.fillStyle="#43362b";fit(g,title,189,90,265,38,SERIF,"700");fit(g,"SOUNDINGS IN FATHOMS",189,129,247,13,SERIF);
    g.translate(862,510);
    for (let i=0;i<32;i++){
      const l=i%8===7?94:i%4===3?58:39;
      g.rotate(Math.PI/16);line(0,35,0,74,"#483a304d");
      g.beginPath();g.moveTo(-5,9);g.lineTo(0,l);g.lineTo(5,9);g.fillStyle=i%4?"#f4eed6":"#443628";g.fill();
      if (i%8===7){g.fillStyle="#382f25";g.font="bold 22px Georgia, serif";g.save();g.translate(0,111);g.rotate(-(i+1)*Math.PI/16);g.fillText("WNES"[(i-7)/8],0,0);g.restore();}
    }
    g.restore();
    g.lineWidth=2;g.strokeStyle="#513e2c";g.strokeRect(7,7,w-14,h-14);
    for (let i=0;i<5500;i++){g.fillStyle=i%2?"#63493022":"#fdf8e231";g.fillRect(rand()*w,rand()*h,rand()*3,rand()*3);}
  };
}
export function coastMap(R: RoomSet,x: number,y: number,w=1.4,h=w*.67,title="Maple Harbor") {
  framed(R.k,x,y,w,h,R.pic(w,h,coastChart(title),450),C.walnut,{f:.035,mount:.037,gloss:true});
}
export function chalkboard(R: RoomSet,x: number,y: number,w: number,h: number,words: string[],px=390) {
  const [title,...rows]=words;
  const draw=slate(title,rows,{bg:"#202223",accent:"#f2dfbe",seed:title.length});
  framed(R.k,x,y,w,h,R.pic(w,h,draw,px),C.walnut,{f:.05});
}

export function hangingSign(R: RoomSet,x: number,y: number,z: number,w: number,h: number,text: string,turn=0,bg="#1e3530",top=R.h) {
  const k=R.k;
  const pic = R.pic(w,h,(g,W,H)=>{
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    const leaf=g.createLinearGradient(0,.15*H,0,.92*H);
    for (const [d,c] of [[0,"#bb8e4a"],[.36,"#f7e3ab"],[.55,"#eac073"],[1,"#aa773b"]] as const) leaf.addColorStop(d,c);
    g.textBaseline="middle";g.textAlign="center";g.fillStyle=g.strokeStyle=leaf;
    g.strokeRect(.034*H,.034*H,W-.068*H,H-.068*H);g.lineWidth=.012*H;g.strokeRect(.079*H,.079*H,W-.158*H,H-.158*H);
    g.shadowColor="#140e09";g.shadowOffsetY=.022*H;fit(g,text,W/2,H*.54,W-.38*H,H*.64,SERIF,"700");
  },345);
  k.at(x,y,z,turn,()=>{
    k.box("oak",0,-h/2-.036,0,w+.072,h+.072,.064,{lm:10,tint:C.walnut,skip:"",bevel:.01});
    for (const s of [-1,1]) {
      k.rect("pic",[-s*w/2,-h/2,s*.034],[s*w,0,0],[0,h,0],{pic,lm:14});
      k.tube("brass",[[s*w*.358,h*.5+.034,0],[s*w*.358,top-y,0]],.008,7,{tint:C.brass,lm:3});
    }
  });
}

/** A small folded card, in dollars and cents. */
export function priceCard(R: RoomSet,x: number,y: number,z: number,text: string,cents: number,turn=0) {
  const k=R.k,w=.134,h=.064;
  const pic=R.pic(w,h,(g,W,H)=>{
    g.fillStyle="#f1e7d4";g.fillRect(0,0,W,H);g.fillStyle="#35291f";g.textAlign="center";g.textBaseline="middle";
    fit(g,text,W*.5,H*.32,W*.92,H*.46,HAND);
    fit(g,"$"+(cents/100).toFixed(2),W*.5,H*.745,W*.9,H*.43,HAND);
  },1400,"price:"+text+cents);
  k.at(x,y,z,turn,()=>{
    k.rect("pic",[-w/2,0,.022],[w,0,0],[0,h,-.022],{pic,lm:14});
    k.rect("paper",[w/2,0,-.022],[-w,0,0],[0,h,.022],{tint:hex("#ebdabf"),lm:10});
  });
}
