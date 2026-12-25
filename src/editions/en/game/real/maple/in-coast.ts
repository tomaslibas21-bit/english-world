// The same stretch of coast in morning light through a window and in the pictures people hang up.
import { rng } from "@/game/real/kit";
import type { Draw } from "@/game/real/rooms/set";
import { fit, SCRIPT } from "@/game/real/rooms/letters";
import { atOnce } from "@/game/real/turns";

type G = CanvasRenderingContext2D;
const leaves = [
  ["#30341e","#50562a","#77813b","#a9ac5b","#e1cc72"],
  ["#45241e","#76332b","#b44827","#df672b","#f3ab49"],
  ["#392d18","#714823","#a67529","#d5a237","#f5d477"],
  ["#172523","#334331","#52643b","#758945","#b5b95f"]
];
// A handful of painted sprays do the work of a hundred thousand separate leaves per view.
const sprays: HTMLCanvasElement[] = [];
function spray(index: number) {
  if (sprays[index]) return sprays[index];
  const r = rng(391 + index*124), inks = leaves[Math.floor(index/5)];
  const c = document.createElement("canvas"); c.width = c.height = 112;
  const g = c.getContext("2d")!;
  for (let i=0; i<70; i++) {
    const b=r()*6.283, t=Math.sqrt(r()), dx=Math.cos(b)*t, dy=Math.sin(b)*t;
    const light=Math.min(4,Math.max(0,Math.floor(r()*3.2-.95*dy-.38*dx+.35)));
    const e=1.6+r()*5.6;
    g.save();g.translate(56+dx*46,56+dy*38);g.rotate(b);
    g.fillStyle=inks[light];g.beginPath();g.moveTo(-e,0);g.lineTo(-e*.4,-e*.27);
    g.lineTo(-e*.52,-e*.9);g.lineTo(e*.24,-e*.45);g.lineTo(e,-e*.7);
    g.lineTo(e*.68,e*.12);g.lineTo(0,e*.65);g.closePath();g.fill();g.restore();
  }
  sprays[index] = c;
  return c;
}
function brushes(g: G, seed: number) {
  const r = rng(seed), detail = rng(seed + 3177);
  const stroke = (c: string, w: number, x: number, y: number, u: number, v: number) => {
    g.strokeStyle=c; g.lineWidth=w; g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
  };
  const rect = (c: string,x: number,y: number,w: number,h: number) => {g.fillStyle=c;g.fillRect(x,y,w,h);};
  const shape = (c: string, ...p: number[]) => {
    g.fillStyle=c; g.beginPath(); g.moveTo(p[0],p[1]); for (let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]); g.closePath(); g.fill();
  };
  const wash = (a: string,b: string,y: number,h: number) => {
    const grad=g.createLinearGradient(0,y,0,y+h); grad.addColorStop(0,a); grad.addColorStop(1,b); g.fillStyle=grad; g.fillRect(0,y,1600,h);
  };
  function house(x: number, y: number, w: number, red=false) {
    g.save(); g.translate(x,y);g.scale(w/100,w/100);
    const paint = red ? "#a15641" : r()<.5?"#eee6d0":"#c2cac8";
    rect("#525455",23,-55,38,55); rect(paint,-50,-54,74,54);
    for (let i=1;i<19;i++) {
      rect("#3f342536",-50,-3*i,74,.73);rect("#fff3c822",-50,1-3*i,74,.5);
      rect("#171b204f",24,-3*i,37,.69);
    }
    for (const X of [-50,21,59]) rect("#e7e2d6",X,-54,2.1,54);
    rect("#753c31",32,-83,9,38);rect("#484039",31,-84,11,3);
    shape("#45464a",-14,-93,27,-93,65,-54,22,-54);shape(paint,-51,-54,-14,-92,24,-54);
    for (const a of [-1,1]) stroke("#f5efdf",3,-14,-92,-14+a*42,-51);
    const shutters=detail()>.35, shutter=detail()>.5?"#283533":"#3f454e";
    for (const j of [-63,-39,-15]) for (const i of j===-63 ? [-14] : [-38,-14,10,41]){
      if (shutters && j>-60 && i<20 && !(i===-14 && j===-15)) {
        for (const sign of [-1,1]) {
          const X=i-1.6+7.3*sign;
          rect(shutter,X,j-7,3.2,15);
          for (let q=-6;q<8;q+=1.2) rect("#948e7c55",X,q+j,3,.44);
        }
      }
      rect("#181e2499",i-5,j-7,11,16);rect("#f5efdf",i-6,j+7,12,1.3);
      rect("#f5efdf",i-5,j-7,10,15);rect("#35424a",i-4,j-6,8,12);rect("#627680",i-3,j-5,6,5);
      stroke("#ebe6d3",.65,i,j-6,i,j+6);stroke("#ebe6d3",.7,i-4,j,i+4,j);
    }
    rect("#2e251f3d",-50,-54,74,3.8);
    rect("#3f332d49",-50,-4,111,4);
    rect("#eae2ca",-21,-22,14,22);rect(red?"#2d3230":"#613831",-19,-21,10,21);
    rect("#f3eee1",-24,-24,20,2);rect("#393530",-17,-19,6,6);rect("#dad6ca",-17,-16,6,.45);
    for (let i=0;i<3;i++)rect(i%2?"#544d46":"#9d9688",-22-i,-3+1.4*i,16+2*i,1.4);
    // Flickers of shade on the siding.
    for (let i=0;i<120;i++) {
      const px=detail()*107-49;
      rect("#27312721",px,-2-detail()*(22+Math.cos(.13*px)*12),.5+detail()*4,.4+detail()*2);
    }
    g.restore();
  }
  function maple(x: number, y: number, h: number, color: number) {
    function limb(X: number,Y: number,a: number,L: number,depth: number) {
      const vx=Math.sin(a)*L, vy=-Math.cos(a)*L, u=X+vx,v=Y+vy, w=L*(.019+depth*.013);
      const m=X+vx*.44+(r()-.5)*L*.16, n=Y+vy*.46;
      stroke("#362b23",w,X,Y,m,n); stroke("#443931",w*.77,m,n,u,v);
      stroke("#b6a68199",w*.18,X-w*.28,Y,m-w*.26,n);
      if (depth>=2) {
        for (let i=0;i<18;i++) {
          const t=detail(),X0=X+(m-X)*t+w*(detail()-.5)*.81, Y0=Y+(n-Y)*t;
          stroke(i%2?"#a59a7d65":"#191b1999",w*.092,X0,Y0,X0+(m-X)*.073,Y0+(n-Y)*.073);
        }
      }
      if (depth){
        for (const s of [-1,0,1]) limb(u,v,a+s*(.47+r()*.45)+(r()-.5)*.51,L*(.56+.21*r()),depth-1);
        if (depth>1) limb(m,n,a+(r()<.5?1:-1)*.84,L*.67,depth-1);
        return;
      }
      for (let j=0;j<4;j++) {
        const X=u+(r()-.5)*L*1.6,Y=v+(r()-.5)*L, d=L*(.28+r()*.48);
        const span=1.28*d;
        g.drawImage(spray(color*5+Math.floor(r()*5)),X-span,Y-span,span*2,span*2);
      }
    }
    g.lineCap="round"; limb(x,y,r()*.29-.145,h*.373,3); g.lineCap="butt";
  }
  function schooner(x: number,y: number,w: number,sail: boolean) {
    g.save();g.translate(x,y);g.scale(w/100,w/100);
    for (let i=0;i<90;i++) {const dy=r()*19; rect(i%3?"#27374754":"#efeee59c",-43+78*r()+Math.sin(dy)*3,dy,2+14*r(),.35+r()*1.7);}
    shape("#182935",-51,-12,49,-16,36,-2,-39,0);shape("#ddd6bd",-51,-13,49,-17,41,-10,-46,-6);
    stroke("#813f2d",1.3,-43,-5,40,-9);
    if (sail){
      for (const m of [-16,13]) {
        const Y=m<0?-112:-93;
        stroke("#47382c",1.6,m,-12,m-3,Y);stroke("#eae6d8",.65,m-3,Y,m+35,-18);
        shape("#e0d3b7",m-4,Y+3,m-3,-22,m-33,-25,m-28,-59);
        shape("#fffae5",m-5,Y+9,m-6,-23,m-27,-28);
        stroke("#5f5545",1,m+1,-22,m-34,-25);
      }
      shape("#f0e2c9",14,-83,16,-22,44,-25);shape("#8a3627",-19,-113,-32,-109,-19,-107);
    } else {
      rect("#ede5d0",-3,-33,30,18);rect("#383d42",-8,-35,38,3);
      for (let i=0;i<3;i++)rect("#1f3038",i*9,-31,7,9);
      stroke("#373634",1,5,-32,7,-63);stroke("#42423e",.6,7,-58,-47,-13);stroke("#343638",1.8,-19,-23,-9,-41);
      for (const i of [-33,-25,-14,6,23])stroke("#2e3031",1.3,i,-12,i,-6);
    }
    g.restore();
  }
  function bay(Y: number, sunset: boolean, sail: boolean) {
    wash(sunset?"#7791a1":"#6486a1",sunset?"#f4bd86":"#edf0e7",0,Y);
    for (let i=0;i<580;i++) {
      const x=r()*1600,y=Y*r();
      stroke(i%2?"#fff1d32d":"#4852640e",r()*9,x,y,x+170*r(),y+r()*6-3);
    }
    if (sunset){
      const sun=g.createRadialGradient(1270,Y-59,6,1270,Y-59,172);
      sun.addColorStop(0,"#fff9ce");sun.addColorStop(.045,"#ffdf95");sun.addColorStop(.067,"#fda4508a");sun.addColorStop(1,"#ffaa5a00");
      g.fillStyle=sun;g.fillRect(1090,Y-240,360,360);
    }
    wash("#879da8","#2b4453",Y,1170-Y);
    for (let i=0;i<3;i++) for (let x=0;x<1600;x+=3){
      const f=4+Math.pow(Math.abs(Math.cos(x*.004+i*.46)),2)*(53-i*14)+r()*8;
      rect(["#798184","#5b6d6c","#304744"][i],x,Y-f,4,f+1);
    }
    for (let i=0;i<360;i++){
      const x=r()*1250-80, t=Math.max(0,1-x/1120), h=r()*102*t+12;
      shape(["#424733","#263d37","#7e4f30","#656238"][i%4],x,Y-h-7,x+h*.32,Y,x-h*.27,Y);
    }
    for (let i=0;i<13;i++)house(i*79+20,Y+1,36+65*r(),i%4===0);
    for (let i=0;i<3800;i++) {
      const d=r()**2, y=Y+d*(1170-Y), x=r()*1600, e=2+r()*(15+42*d);
      stroke(sunset&&Math.abs(x-1270)<r()*(26+140*d)?"#ffde9e9c":i%3?"#f4efda47":"#192d3e61",.46+r()*(1.9+d*4),x,y,x+e,y+r()*2);
    }
    for (let i=0;i<28;i++) {
      const x=i*31;rect("#372d26",x,Y-10,6,34+r()*16);rect("#a88e72",x,Y-11,4,26);
    }
    rect("#64533f",0,Y-6,854,12);rect("#d7c6a9",0,Y-6,854,2);
    for (const [x,y,w] of [[1370,14,63],[1120,25,84],[828,42,128],[505,82,229],[247,144,332]]) schooner(x,Y+y,w,sail && (x===505||x===1120));
    for (let i=0;i<150;i++){
      const x=r()*1600,y=Y+120+r()*240,w=12+r()*85;
      if (x>500+(y-Y)*.98)continue;
      shape(["#565043","#403d37","#756653","#54463b"][i%4],x,y,x+w*.25,y-w*.5,x+w*.88,y-w*.47,x+w,y);
      shape("#ba9d798b",x,y,x+w*.25,y-w*.5,x+w*.88,y-w*.47,x+w*.35,y-w*.29);
    }
  }
  return {r,rect,stroke,wash,house,maple,bay};
}

/** The horizon is at zero elevation in the room's half panorama. */
export const outside = (...a: Parameters<typeof painted>) => atOnce(painted(...a));
/** (bit by bit: a street with its maples takes a tenth of a second, and a room can be made while one flies or walks) */
export function* painted(g: G,w: number,h: number,seed: number,water: boolean): Generator<void, void> {
  g.save();g.scale(w/1600,h/1170);
  const {r,rect,stroke,wash,house,maple,bay}=brushes(g,seed);
  if (water) bay(532,false,true);
  else {
    wash("#658baa","#edf4fa",0,576);wash("#838049","#b5a36d",576,594);
    for (let i=0;i<460;i++) {
      const x=r()*1600,y=573-r()*105;
      rect(["#535731","#8f753b","#565e44","#42543c"][i%4],x,y,r()*43,579-y);
    }
    const dapple = rng(seed + 184);
    for (let i=0;i<12;i++) {
      const X=i*148+r()*51, W=98+r()*92;
      yield; house(X,576,W,i%5===0);
      rect("#36312977",X-W*.5,576,W*1.12,2.4);
      // A walk to the door between two hedges.
      for (let y=578;y<608;y++) rect("#b3a78a",X-.14*W-8-.13*(y-578),y,16+.26*(y-578),1.2);
      for (const side of [-1,1]) for (let j=0;j<20;j++) {
        const x=X-.14*W+side*(20+dapple()*42), z=dapple()*14+5;
        g.drawImage(spray((j%5===0?0:15)+j%5),x-z,580-z*1.82,z*2,z*2);
      }
    }
    yield;
    for (let j=0;j<450;j++) {
      const x=dapple()*1600,y=578+dapple()*29;
      stroke("#25251e44",dapple()*4,x,y,x+8+32*dapple(),y-1.4);
    }
    for (let i=0;i<5;i++) {
      const X=i*356+dapple()*76;
      rect("#d2caba",X,586,201,2);rect("#9d9787",X,594,201,2);
      for (let j=0;j<34;j++) {
        const u=X+j*6, top=580+dapple()*1.4;
        rect("#444438",u+.5,top,4.1,19);rect("#dfddce",u,top,3.3,18);
        stroke("#f6f2da",1,u,top,u+2,top-1.3);
      }
    }
    rect("#aaa39a",0,609,1600,158);rect("#777575",0,618,1600,112);rect("#685f52",0,728,1600,6);
    for (let j=0;j<9;j++) {
      const X=j*213+r()*62;
      stroke("#1e212288",4,X-6,606,X+44,602);
      yield; maple(X,606,240+r()*243,[3,0,1,2,0,1,3,2,1][j]);
    }
    for (let j=0;j<2600;j++) {
      if (j%600===0) yield;
      const x=r()*1600,y=578+r()*462;
      stroke(j%5?"#43352728":"#e6b35c77",r()*3,x,y,x+r()*14,y+1);
    }
    for (let j=0;j<240;j++){
      const x=r()*1600,y=596+r()*102;
      stroke("#352a2524",r()*7,x,y,x+12+76*r(),y+10*r());
    }
    // Long broken shadows under the nearest maples.
    for (let j=0;j<3;j++){
      const X=130+j*528+r()*86;
      g.fillStyle="#32312f4d";g.beginPath();g.ellipse(X+42,699,76,6,0,0,Math.PI*2);g.fill();
      stroke("#352d2644",11,X,700,X+298,654);
      yield; maple(X,699,562+r()*117,[1,0,1][j]);
    }
  }
  yield;
  // The glass expects the square root of the light, with headroom for the sky.
  rect("#16192375",0,0,1600,1170);
  for (let i=0;i<14000;i++) { if (i%3000===2999) yield; rect(i%2?"#efeacd1b":"#2d242322",r()*1600,220+r()*523,r()*2,1.35); }
  g.restore();
}

/** Oil on linen. The name belongs in the open sky of the café mural. */
export function harborPainting(name="", seed=14): Draw {
  return (g,w,h)=>{
    g.save();g.scale(w/1600,h/900);
    const {bay,rect,r,stroke}=brushes(g,seed);
    bay(554,!!name,!name);
    for (let i=0;i<19000;i++){
      const x=r()*1600,y=r()*900;
      stroke(i%2?"#faf0cb20":"#24170819",.5+r()*2.9,x,y,x+r()*14,y-3+r()*7);
    }
    for (let i=0;i<1600;i+=2.8) rect("#291e1710",i,0,1,900);
    if (name){g.textAlign="center";g.textBaseline="middle";g.fillStyle="#302f2b";fit(g,name,807,305,602,123,SCRIPT);}
    g.restore();
  };
}
