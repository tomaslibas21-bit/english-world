// The old mill advertisement on Wharf Street and two old wall paintings by the lanes.
import { rng } from "@/game/real/kit";

type X = CanvasRenderingContext2D;
export interface Mural { w: number; h: number; px: number; paint: (x: X, w: number, h: number) => void }
const navy="#324346",cream="#ffefc9",wheat="#f2ca81",ochre="#c68752",tau=2*Math.PI;

function lettering(x:X,text:string,a:number,b:number,width:number,h:number,color:string) {
  x.save();
  x.translate(a,b);
  x.font="900 112px Georgia, serif";
  x.scale(width/x.measureText(text).width,h/78);
  x.textAlign="center";
  x.fillStyle=color;
  x.fillText(text,0,0);
  x.restore();
}

function rose(x:X,a:number,b:number,r:number) {
  x.save(); x.translate(a,b); x.scale(r,r);
  for(const d of [.68,.87,.94]) {
    x.strokeStyle=d===.87?ochre:cream;
    x.lineWidth=d===.87?.082:.024;
    x.beginPath(); x.arc(0,0,d,0,tau); x.stroke();
  }
  for(let i=0;i<32;i++) {
    x.rotate(tau/32);
    x.fillStyle=navy;
    x.fillRect(-.013,.813,.026,.103);
    if(i%2) continue;
    const d=i%4?.655:i%8?.825:1.034,t=.113*d;
    for(const s of [-1,1]) {
      x.fillStyle=s>0?cream:navy;
      x.beginPath(); x.moveTo(0,0); x.lineTo(t*s,.282); x.lineTo(0,d); x.fill();
    }
  }
  x.fillStyle=ochre; x.beginPath(); x.arc(0,0,.097,0,tau); x.fill();
  lettering(x,"N",0,-1.082,.159,.164,cream);
  x.restore();
}

// Gaff sails, two jibs, shrouds, the bowsprit and a stripe above the waterline.
function schooner(x:X,a:number,b:number,scale:number) {
  x.save(); x.translate(a,b); x.scale(scale,scale);
  const stroke=(color:string,d:number,points:number[][])=>{
    x.strokeStyle=color; x.lineWidth=d; x.beginPath();
    for(const [u,v] of points) x.lineTo(u,v);
    x.stroke();
  };
  const sail=(foot:number,head:number,u:number,v:number,length:number)=>{
    x.fillStyle=cream; x.strokeStyle=wheat; x.lineWidth=.014;
    x.beginPath(); x.moveTo(foot,-.49); x.lineTo(foot,head); x.lineTo(u,v);
    x.quadraticCurveTo(foot-length*.73,-1,foot-length,-.476);
    x.quadraticCurveTo(foot-.5*length,-.573,foot,-.49);
    x.fill(); x.stroke();
    stroke(navy,.023,[[foot-length-.05,-.469],[foot,-.469]]);
    stroke(navy,.022,[[u-.021,v-.025],[foot,head]]);
    for(let i=1;i<5;i++) {
      const t=i*.18;
      stroke("#dcbb86",.008,[[foot-length*t,-.521],[foot+t*(u-foot),head+(v-head)*t]]);
    }
  };
  x.fillStyle=navy;
  x.beginPath(); x.moveTo(-1.85,-.246); x.quadraticCurveTo(-.1,-.101,1.77,-.32);
  x.lineTo(1.58,-.043); x.quadraticCurveTo(.83,.13,-1.47,-.027); x.fill();
  stroke(wheat,.03,[[-1.733,-.166],[-.42,-.093],[.55,-.109],[1.661,-.22]]);
  stroke(navy,.038,[[1.31,-.207],[2.12,-.414]]);
  stroke(navy,.013,[[-1.68,-.197],[-.389,-2.262],[.622,-2.05],[2.104,-.41]]);
  for(const [u,v] of [[-.389,-2.262],[.622,-2.05]]) {
    x.fillStyle=navy; x.fillRect(u-.019,v,.038,-v-.141);
    for(const d of [-.24,-.17,.102]) stroke(navy,.011,[[u+d,-.16],[u,v+.108]]);
  }
  sail(-.429,-1.883,-1.24,-2.14,1.322);
  sail(.584,-1.634,-.063,-1.937,.912);
  for(const [u,v,out] of [[.692,-1.891,1.302],[.744,-1.842,1.951]]) {
    x.fillStyle=cream; x.beginPath(); x.moveTo(u,v); x.lineTo(out,-.45);
    x.lineTo(out===1.302?.692:1.381,-.511); x.closePath(); x.fill();
  }
  x.fillStyle=ochre; x.fillRect(-1.198,-.325,.619,.13);
  x.fillStyle=cream; x.fillRect(-1.25,-.345,.718,.044);
  const r=rng(509);
  for(let i=0;i<62;i++) {
    x.fillStyle=[cream,navy,wheat][i%3];
    x.fillRect(3.76*(r()-.53),.025+r()*.238,.094+.276*r(),.011+r()*.026);
  }
  x.restore();
}

// Thin paint follows the joints in the brick. Chips show the colour underneath.
function brick(x:X,w:number,h:number,paint:()=>void) {
  const r=rng(1908);
  x.fillStyle="#a66146"; x.fillRect(0,0,w,h);
  x.save(); x.globalAlpha=.88; paint(); x.restore();
  x.save();
  for(let j=0;j<h/.075;j++) {
    const y=.075*j;
    x.fillStyle="rgba(210,186,154,.26)"; x.fillRect(0,y,w,.006);
    for(let i=0;i<w/.2+1;i++) {
      const u=i*.2-((Math.round(h/.075)-j-1)%2)*.1;
      x.fillStyle="rgba(201,176,139,.16)"; x.fillRect(u,y,.009,.075);
      x.fillStyle=r()<.27?"#572918":"#ce9266";
      x.globalAlpha=.028+.195*r();
      x.fillRect(u+.008,y+.007,.193,.068);
      x.globalAlpha=1;
    }
  }
  for(let i=0;i<w*h*235;i++) {
    const u=r()*w,v=r()*h,size=.004+.023*r()**4;
    x.fillStyle=i%4?"#a35942":"#543a2d";
    x.globalAlpha=.12+.48*r();
    x.fillRect(u,v,size*1.72,size);
  }
  x.restore();
}

const harbor:Mural["paint"]=(x,w,h)=>brick(x,w,h,()=>{
  x.lineWidth=.024; x.strokeStyle=wheat; x.strokeRect(.072,.072,w-.144,h-.144);
  schooner(x,w*.355,h*.747,Math.min(w*.14,h*.283));
  rose(x,w*.808,h*.489,Math.min(w*.125,h*.264));
  lettering(x,"MAPLE   HARBOR",w*.5,h*.912,w*.553,h*.07,cream);
});

const compass:Mural["paint"]=(x,w,h)=>brick(x,w,h,()=>{
  x.lineWidth=.024; x.strokeStyle=wheat; x.strokeRect(.072,.072,w-.144,h-.144);
  rose(x,w/2,h/2,.845);
  for(const s of [-1,1]) {
    x.fillStyle=ochre;
    for(const d of [-.227,.227]) x.fillRect(w/2+s*1.382-.325,h/2+d,.65,.022);
    lettering(x,s<0?"WEST":"EAST",w/2+s*1.382,h/2+.088,.772,.199,cream);
  }
  lettering(x,"S",w/2,h/2+1.052,.132,.137,cream);
});

const mill:Mural["paint"]=(x,w,h)=>brick(x,w,h,()=>{
  x.fillStyle="#8b422f"; x.fillRect(.04,.04,w-.08,h-.08);
  x.lineWidth=.03; x.strokeStyle=wheat; x.strokeRect(.073,.073,w-.146,h-.146);
  for(const [a,b,color] of [[.031,.037,navy],[0,0,cream]] as const) {
    lettering(x,"HARBOR MILLS",w/2+a,.755+b,5.59,.563,color);
    lettering(x,"FLOUR  ·  1908",w/2+a,1.359+b,3.456,.41,color);
  }
  for(const s of [-1,1]) {
    x.save(); x.translate(w*.5+s*2.381,1.137); x.scale(s,1);
    x.fillStyle=wheat; x.fillRect(-.432,0,.837,.024);
    for(let i=0;i<7;i++) for(const side of [-1,1]) {
      x.beginPath(); x.ellipse(-.306+i*.11,.012+.069*side,.091,.028,.704*side,0,tau); x.fill();
    }
    x.restore();
  }
});

export const MURALS:Mural[]=[
  {w:6,h:2.85,px:177,paint:harbor},
  {w:6.2,h:1.575,px:185,paint:mill},
  {w:3.8,h:2.4,px:181,paint:compass},
];

export function paintMural(m:Mural,k=1):HTMLCanvasElement {
  const c=document.createElement("canvas"),px=m.px*k;
  c.width=Math.round(m.w*px/4)*4; c.height=Math.round(m.h*px/4)*4;
  const x=c.getContext("2d")!;
  x.scale(c.width/m.w,c.height/m.h);
  m.paint(x,m.w,m.h);
  return c;
}
