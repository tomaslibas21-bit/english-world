// Wooden bins, loaves and the cut flowers by the front windows.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RoomSet } from "@/game/real/rooms/set";
import { table } from "@/game/real/rooms/furniture";
import { bouquet, crate, pile } from "@/game/real/rooms/produce";
import { soft } from "@/game/real/rooms/shapes";
import { apple, pumpkin } from "./in-garden";
import { HARBOR as C } from "./in-parts";
import { hanging, label, price } from "./r-market";
import { bagel } from "./in-food";
import { printFace } from "./r1-surfaces";

// The first fruit in the door bins has a yellow shoulder and streaks that
// run towards the stem. Three wraps, turned individually by the existing pile.
function orchard(R:RoomSet,variety:number) {
  return R.pic(.266,.14,(g,w,h)=>{
    const random=rng(43+37*variety);
    const blush=g.createLinearGradient(0,0,0,h);
    blush.addColorStop(0,"#562a19");
    blush.addColorStop(.14,["#bd7634","#a63720","#cf893a"][variety]);
    blush.addColorStop(.4,["#ac1d1b","#8d1523","#cb4a21"][variety]);
    blush.addColorStop(.78,["#98101a","#721626","#ac2c17"][variety]);
    blush.addColorStop(1,"#613124");
    g.fillStyle=blush;g.fillRect(0,0,w,h);
    const x0=w*(.32+.34*random());
    const sun=g.createRadialGradient(x0,.32*h,0,x0,.32*h,.31*w);
    sun.addColorStop(0,"rgba(255,154,51,.24)");
    sun.addColorStop(1,"rgba(255,154,51,0)");
    g.fillStyle=sun;g.fillRect(0,0,w,h);
    for(let i=0;i<226;i++) {
      const x=w*random(), y=h*random()*.38;
      g.strokeStyle=i%4?"rgba(111,11,14,.075)":"rgba(251,187,86,.106)";
      g.lineWidth=w*(.001+.009*random());
      g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+(random()-.5)*8,h*.25,x,h*(.45+random()*.47));g.stroke();
    }
    for(let i=0;i<1360;i++) {
      g.fillStyle=i%3?"rgba(92,30,4,.28)":"rgba(254,218,156,.65)";
      g.beginPath();g.arc(random()*w,random()*h,.3+random()*.81,0,Math.PI*2);g.fill();
    }
  },1370,"orchard-"+variety);
}

export function loaf(k:Kit,x:number,y:number,z:number,turn:number,size=1) {
  k.at(x,y,z,turn,()=>{
    const crust=mul(hex("#ad622b"),.94+.23*Math.sin(x*63+z*38+turn*5));
    soft(k,"pan",0,0,0,.24,.122,.152,{tint:crust,e:.8,ev:.8,seg:22,rows:10,lm:13});
    const crustPiece=k.pieces[k.pieces.length-1];
    crustPiece.o.shade=Array.from({length:crustPiece.pos.length/3},(_,n)=>.82+.19*Math.sin(crustPiece.st[2*n]*Math.PI*6+z*13)+.1*Math.cos(crustPiece.st[2*n+1]*7));
    // The flour left along the three cuts in the crust.
    for(const a of [-.055,0,.055]) {
      const strip = [-1,-.74,-.4,0,.4,.74,1].map(t=>[-1,0,1].map((s):V3=>{
        const X=a+t*.017+s*.009*(1-t*t), Z=-.053*t;
        const Y=.061+.061*Math.max(0,1-Math.abs(X/.12)**2.5-Math.abs(Z/.076)**2.5)**.4;
        return [X,Y+.0006+Math.abs(s)*.001,Z];
      }));
      k.grid("pan",strip,{tint:mul(hex("#d09556"),1+.25*Math.sin(a*50+turn*12)),lm:8,noCast:true,pc:a===0});
    }
  },size);
}

/** One bunch, lying on the belt or in a crate. */
export function bunch(k:Kit,x:number,y:number,z:number,angle:number) {
  k.at(x,y,z,angle,()=>{
    for(let i=0;i<5;i++) {
      const p=(i-2)*.037, h=i%2?.035:.019;
      const path:V3[]=[[p*.28,.058,-.084],[p*.76,h+.006,-.047],[p,h,.016],[p,h+.013,.083],[p*.97,h+.045,.119]];
      k.tube("fruta",[[p*.28,.058,-.086],...path,[p*.97,h+.047,.121]],t=>t===0||t===1?0:.005+.014*Math.sin(Math.PI*(t*6-1)/4)**.53,9,{tint:mul(hex("#e0c449"),.81+i*.054),lm:8});
      const peel=k.pieces[k.pieces.length-1];
      peel.o.shade=Array.from({length:peel.pos.length/3},(_,n)=>{
        const t=peel.st[n*2+1];
        return t<.06||t>.94?.34:.95+.11*Math.cos(peel.st[n*2]*Math.PI*6+i);
      });
      k.tube("wood",[path[4],[p*.97,h+.05,.124]],.004,6,{tint:C.walnut,lm:2});
    }
    k.tube("wood",[[0,.054,-.082],[.008,.078,-.118],[.009,.079,-.119]],t=>t===1?0:.014,8,{tint:hex("#8a8726"),lm:3});
  });
}

/** The cobs in a bin share a small mesh. Alternating tints pick out the rows of kernels. */
function sweetCorn(k:Kit,x:number,y:number,z:number,turn:number) {
  k.at(x,y,z,turn,()=>{
    const rows=Array.from({length:15},(_,j)=>Array.from({length:13},(_,i):V3=>{
      const a=i*Math.PI/6, r=(.029-.002*(j%2)-.002*(i%2))*(1-.64*(j/14)**7);
      return [(j-7)*.016,.029+Math.sin(a)*r,Math.cos(a)*r];
    }));
    for(const j of [0,14]) k.grid("gloss",[rows[j],rows[j].map(([X]):V3=>[X,.029,0])],{tint:hex("#e5be6a"),lm:5,flip:j===14});
    k.grid("gloss",rows,{tint:hex("#efbe48"),lm:11,flip:true,cols:rows.flatMap((r,j)=>r.flatMap((_,i)=>[1,.9,.78].map(c=>c*((i+j)%2?.806:1.13))))});
    for(const s of [-1,1]) k.grid("linen",[-.123,-.092,-.041,.039,.127].map((v,i):V3[]=>[
      [v,.001,.003*s],[v,.014,.025*s],[v,.02+.022*(1-i/4),s*(.026+.014*i/4)]
    ]),{tint:hex(s===1?"#86a04c":"#aaba61"),lm:8});
  });
}

// A pale heart and two circles of darker, crinkled leaves.
function lettuce(k:Kit,x:number,y:number,z:number,seed:number) {
  const rand=rng(seed*81);
  // Give the closed heart a minimum of room light. The folded leaves still show on both sides.
  soft(k,"clay",x,y,z,.17,.184,.171,{e:.88,tint:hex("#abca62"),seg:10,rows:6,lm:6});
  for(let n=0;n<2;n++) for(let i=0;i<5;i++) {
    const mid=i*Math.PI*.4+n*.73+.22*rand(), lift=rand()*.018;
    const ring=n?[.034,.081,.072,.032]:[.033,.099,.108,.103];
    const heights=n?[.017,.082,.143,.177]:[.01,.058,.099,.137];
    const leaf=ring.map((r,j)=>Array.from({length:8},(_,m):V3=>{
      const a=mid+(m/7-.5)*[.79,1.14,1.39,1.14][j], u=r+(rand()-.5)*j*.004;
      return [x+Math.cos(a)*u,y+heights[j]+j*(lift-.019*Math.abs(m/7-.5)+(rand()-.5)*.021)/3,z+Math.sin(a)*u];
    }));
    k.grid("leafy",leaf,{tint:mul(hex(n?"#94b955":"#60933a"),(.9+.26*rand())*(n?2.2:1)),lm:5,flip:true,
      shade:[.79,.93,.97,1.3,1.3,.97,.93,.79]});
  }
}

const prices = {
  Apples:"$1.69 / lb", Tomatoes:"$2.49 / lb", Lettuce:"$1.99", Corn:"59¢ each", Bread:"$2.99", Bananas:"$1.29",
  Oranges:"$1.79 / lb", Potatoes:"99¢ / lb", Onions:"$1.39 / lb"
};
type Bin = keyof typeof prices;
export function tray(R:RoomSet,x:number,y:number,z:number,w:number,d:number,item:Bin,seed:number) {
  const k=R.k,q=rng(seed*57);
  const riser=item==="Bread"?.05:item==="Corn"||item==="Bananas"?.073:0;
  if(riser) k.box("oak",x,y+.012,z,w-.027,riser,d-.027,{tint:C.oak,lm:5});
  const Y=y+.018+riser;
  k.box("oak",x,y,z,w-.003,.012,d-.003,{tint:C.oak,lm:5,skip:"t"});
  crate(k,x,y+.006,z,w,d,.112,{tint:C.pine,seed});
  price(R,x,y+.088,z+d/2+.0015,item,prices[item],.217,.041);
  const fill=(a:number,b:number,put:(X:number,Z:number,i:number)=>void)=>{
    const nx=Math.floor((w-.03)/a),nz=Math.floor((d-.03)/b);
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) put(x+(i-(nx-1)/2)*(w-.03)/nx,z+(j-(nz-1)/2)*(d-.03)/nz,i+nx*j);
  };
  // Only the deep bins behind the checkouts and the shaded side stand.
  const start=k.pieces.length;
  switch (item) {
    case "Apples": {
      const nx=Math.floor((w-.032)/.096), nz=Math.floor((d-.032)/.096);
      for(let j=0;j<2;j++) for(let u=0;u<nx-j;u++) for(let v=0;v<nz-j;v++) {
        const X=x+(u-(nx-j-1)/2)*.096, Z=z+(v-(nz-j-1)/2)*.096;
        const tint=mul(hex(["#8c1720","#be3822","#9e2224","#b4562e","#b22b24"][Math.floor(q()*5)]),.89+q()*.2);
        if(!j&&u>0&&u<nx-1&&v>0&&v<nz-1) {
          soft(k,"fruta",X,Y-.006,Z,.095,.092,.095,{tint,e:.85,lm:4,seg:7,rows:4,pc:true});
        } else {
          const skin=k.pieces.length;
          k.at(X,Y-.006+j*.066,Z,q()*6,()=>apple(k,0,0,0,tint,1.205+q()*.065));
          printFace(k.pieces[skin],orchard(R,(u+v*5+j*4+seed)%3));
          k.pieces[skin].o.lift=[.94+.14*Math.sin(X*59+Z*34),1,1];
        }
      }
      break;
    }
    case "Bread": fill(.28,.183,(X,Z)=>loaf(k,X,Y-.006,Z,q()*.244-.122,1.055+q()*.085)); break;
    case "Lettuce": fill(.241,.241,(X,Z,i)=>lettuce(k,X,Y-.006,Z,i+seed)); break;
    case "Bananas": fill(.2,.257,(X,Z)=>bunch(k,X,Y-.006,Z,q()*.08)); break;
    case "Corn": fill(.086,.29,(X,Z)=>sweetCorn(k,X,Y-.006,Z,Math.PI/2+.03*(q()-.5)));break;
    default: {
      const kind=({Oranges:"orange",Tomatoes:"tomato",Onions:"onion",Potatoes:"potato"})[item];
      pile(k,kind,x,Y-.004,z,w-.051,d-.05,{layers:3,seed,near:item==="Tomatoes"});
    }
  }
  if(seed<=5 || seed>=32&&seed<=36 || seed>=11&&seed<=18&&z<0 || seed===62) {
    for(const p of k.pieces.slice(start)) p.o.noCast=true;
  }
}

export function farm(R:RoomSet) {
  const k=R.k, P=Math.PI;
  // The deep bins below the shelves.
  k.box("beadboard",-2.6,0,-.685,6.52,.679,.907,{tint:C.fir,lm:8});
  k.box("oak",-2.6,.679,-.685,6.54,.047,.912,{tint:C.pine,lm:9,bevel:.005,skip:""});
  const row: Bin[]=["Oranges","Potatoes","Lettuce","Tomatoes","Onions","Bananas","Corn","Bread"];
  row.forEach((v,i)=>tray(R,-5.43+i*.808,.726,-.67,.798,.789,v,11+i));
  // Corner crates beside the lane, with the original clear aisle all around them.
  k.box("rubber",1.25,0,.85,1.2,.085,.78,{tint:C.iron,lm:4});
  for(let i=0;i<4;i++) k.box("oak",1.25,.085+.091*i,.85,1.26,.09,.86,{tint:mul(C.pine,.8+.04*i),bevel:.005,lm:7});
  for(const s of [-1,1]) {
    const z=.85+s*.439;
    for(const x of [.708,1.792]) {
      k.box("oak",x,.085,z,.08,.363,.02,{tint:C.oak,rot:true,bevel:.005,lm:7});
      for(const y of [.119,.397]) k.box("steel",x,y,z+s*.011,.014,.014,.003,{tint:C.iron,lm:3});
    }
    k.at(1.25,.265,z,s<0?P:0,()=>{
      k.box("lacquer",0,-.076,0,.62,.152,.02,{tint:C.fir,bevel:.004,lm:7,skip:""});
      label(R,0,0,.011,.605,.141,"Local Apples");
    });
  }
  tray(R,1.25,.448,.85,.958,.846,"Apples",27);
  for(const s of [-1,1]) {
    const x=1.25+s*.554;
    k.box("oak",x,.448,.85,.148,.115,.84,{tint:C.oak,lm:5});
  }
  for(let i=0;i<4;i++) k.box("oak",1.32,i*.212,-1.45,.64,.212,.46,{tint:mul(C.pine,.78+i*.06),bevel:.008,lm:7});
  tray(R,1.32,.848,-1.45,.64,.46,"Lettuce",3);
  R.solids.push([.98,-1.7,1.68,-1.2]);
  // The stand on the left faces the main aisle.
  k.at(-9,0,.4,P/2,()=>{
    k.box("beadboard",0,0,0,3.54,.803,1.345,{tint:C.fir,lm:9});
    k.box("oak",0,.803,0,3.58,.054,1.392,{tint:C.pine,lm:11,bevel:.006,skip:""});
    k.box("oak",0,.857,-.346,3.535,.159,.665,{tint:C.oak,lm:6});
    (["Lettuce","Apples","Tomatoes","Corn","Bread"] as Bin[]).forEach((v,i)=>tray(R,-1.4+i*.7,.857,.337,.688,.648,v,i+1));
    // Leave the rim clear for the shopper on the far side.
    k.at(-1.4,1.016,-.237,P,()=>tray(R,0,0,0,.686,.43,"Bananas",32));
    (["Oranges","Lettuce","Potatoes","Onions"] as Bin[]).forEach((v,i)=>tray(R,-.7+i*.7,1.016,-.346,.686,.65,v,33+i));
  });
  hanging(R,-9,2.77,.4,2.5,.51,"Fresh Produce",P/2);
  for(let i=0;i<4;i++) {
    const z=-1.05+i*.58;
    k.box("oak",-10.11,0,z,.62,.56,.564,{lm:6,tint:C.oak,bevel:.006});
    pumpkin(k,-10.11,.56,z,1.66+.2*(i%2));
  }
  // Bread, rolls and bagels at the front.
  table(k,-8.6,5,0,1.7,.9,C.pine,{h:.8,turned:true});
  tray(R,-8.92,.8,5,1.009,.88,"Bread",7);
  k.box("oak",-8.1,.8,5,.579,.038,.86,{tint:C.walnut,lm:7});
  for(let i=0;i<4;i++) for(let j=0;j<5;j++) {
    const x=-8.303+.136*i,z=4.676+.162*j;
    if(j<3) {
      const first=k.pieces.length;
      bagel(k,x,.838,z,1,7+i+3*j);
      // A few sesame seeds read even at arm's length.
      k.pieces.slice(first+6).forEach(p=>p.o.pc=true);
    }
    else soft(k,"pan",x,.838,z,.12,.081,.128,{e:.9,tint:hex("#c88846"),seg:11,rows:6,lm:6});
  }
  hanging(R,-8.6,2.43,5,1.8,.43,"Bakery",P/2);
  k.box("oak",-10.35,0,5.75,.72,.47,.72,{tint:C.oak,lm:5,bevel:.01});
  pumpkin(k,-10.35,.47,5.75,2.05);
  R.solids.push([-10.75,5.35,-9.95,6.15]);
  // Sunflowers, asters and roses near the street windows.
  const flowers=k.pieces.length;
  for(let j=0;j<3;j++) {
    const z=5.1-j*.5, h=.2+j*.27;
    k.box("oak",7.6,0,z,2.66,h,.5,{tint:mul(C.oak,.9+.07*j),lm:7,bevel:.008});
    for(let i=0;i<5;i++) bouquet(k,6.56+.52*i,h,z,(["rose","gerbera","sun"] as const)[j],hex(["#b25555","#f5e1c0","#efa324"][(j+i)%3]),{seed:i+7*j+5,n:10,r:.135,h:.418});
  }
  for(let i=0;i<3;i++) bouquet(k,9.33,0,3.997+i*.595,"sun",hex("#eaab35"),{seed:i+31,n:13,r:.174,h:.5});
  // Keep the cast outline of the buckets and leaves, skip the overlapping petals.
  for(const p of k.pieces.slice(flowers)) {
    if(p.mat==="clay" || p.mat==="leafy" && p.h<.2) p.o.noCast=true;
    if(p.mat==="clay") p.o.lift=[1.54,1.35,1.24];
  }
  hanging(R,7.63,2.62,4.55,1.79,.415,"Cut Flowers",-P/2);
  R.solids.push([9,3.75,9.65,5.45]);
}
