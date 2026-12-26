// The dry goods, dairy case and window shelves. Shelf fronts face +z.
import { rng, type V3 } from "@/game/real/kit";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { boxed, labels, pouch } from "@/game/real/rooms/goods";
import { fit, SANS, SERIF } from "@/game/real/rooms/letters";
import { table } from "@/game/real/rooms/furniture";
import { HARBOR as C, panelDoor } from "./in-parts";
import { dark, metal, hanging, label, price } from "./r-market";
import { printFace } from "./r1-surfaces";

const P = Math.PI;
const packs = labels("bag"), boxes = labels("box");
const stock = {
  milk: ["Whole Milk","1 GALLON","#28547b","$3.99"], skim: ["Skim Milk","1 GALLON","#278178","$3.99"],
  eggs: ["Farm Eggs","ONE DOZEN","#735540","$3.49"], butter: ["Butter","SALTED","#ad6321","$3.19"],
  yogurt: ["Yogurt","BLUEBERRY","#574679","$1.29"], cheese: ["Cheddar","SHARP","#ac4827","$4.29"],
  rice: ["Rice","LONG GRAIN","#346447","$3.79"], pasta: ["Pasta","PENNE","#94362a","$2.49"],
  coffee: ["Coffee","DARK ROAST","#5c392a","$7.99"], tea: ["Tea","EARL GREY","#24445f","$3.49"],
  juice: ["Orange Juice","NO PULP","#bd591d","2 for $5"], water: ["Water","SPRING","#486783","$1.19"],
  chips: ["Chips","SEA SALT","#b03b29","2 for $5"], crackers: ["Crackers","SEA SALT","#314e76","$2.99"],
  tissue: ["Toilet Paper","6 ROLLS","#517e7c","$6.99"], towel: ["Paper Towels","TWIN PACK","#476781","$4.99"],
  red: ["Red Wine","HARBOR RED","#7e2936","$8.99"], white: ["White Wine","HARBOR WHITE","#517354","$8.99"],
  beer: ["Lager","AMBER","#875521","$2.99"],
};
type Item = keyof typeof stock;

/** A little striped light on every house label. */
function print(item: Item): Draw {
  return (g,w,h)=>{
    const [name,sub,ink] = stock[item];
    g.fillStyle="#fbf4df";g.fillRect(0,0,w,h);
    g.fillStyle=ink;g.fillRect(0,0,w,h*.36);g.fillRect(0,h*.88,w,h*.12);
    g.fillStyle="#f8e6ab";g.beginPath();g.arc(w*.5,h*.25,Math.min(w,h)*.15,0,2*P);g.fill();
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(w*.39,h*.38); g.lineTo(w*.455,h*.13);
    g.lineTo(w*.545,h*.13);g.lineTo(w*.61,h*.38);g.fill();
    g.fillStyle=ink;g.fillRect(w*.427,h*.23,w*.146,h*.044);
    g.fillStyle="#342a24";g.fillRect(w*.445,h*.116,w*.11,h*.056);
    g.textBaseline="middle";g.textAlign="center";g.fillStyle=ink;
    fit(g,name,w*.5,h*.54,w*(item==="red"||item==="white"?.748:.92),h*.265,SERIF,"700");
    fit(g,sub,w*.5,h*.775,w*.88,h*.108,SANS,"900");
  };
}

function carton(R:RoomSet,x:number,y:number,z:number,item:Item,w:number,h:number,d:number) {
  const k=R.k, ink=hex(stock[item][2]);
  k.box("paper",x,y,z,w,h,d,{lm:4,tint:item==="eggs"?C.putty:C.chalk,skip:"sb"});
  k.rect("pic",[x-w/2,y,z+d/2],[w,0,0],[0,h,0],{pic:R.pic(w,h,print(item),735,item),lm:7});
  if (item==="eggs") k.box("paper",x,y+h*.54,z,w+.006,.009,d+.004,{tint:C.putty,lm:3,skip:"tb"});
  if (item==="juice") k.box("lacquer",x,y+h,z,w*.76,.012,d*.46,{tint:ink,lm:3});
}

/** Gallon jugs with a moulded handle, a blue or green cap and a paper label. */
export function gallon(R:RoomSet,x:number,y:number,z:number,item:"milk"|"skim"="milk") {
  const k=R.k, c=hex("#f7f5ed"), ink=hex(stock[item][2]);
  const ring=(r:number,h:number,dx:number):V3[]=>[[-.8,1],[.8,1],[1,.8],[1,-.8],[.8,-1],[-.8,-1],[-1,-.8],[-1,.8],[-.8,1]].map(([u,v])=>[x+dx+u*r,y+h,z+v*r]);
  k.grid("gloss",[ring(.075,0,0),ring(.078,.008,0),ring(.078,.173,0),ring(.071,.192,0),ring(.029,.24,.028),ring(.022,.247,.028)],{tint:c,lm:6});
  k.tube("gloss",[[x-.064,y+.186,z],[x-.064,y+.246,z],[x-.053,y+.253,z],[x+.014,y+.239,z]],.011,7,{tint:c,lm:4});
  k.lathe("lacquer",x+.028,y+.246,z,[[.024,0],[.024,.019],[0,.019]],10,{tint:ink,lm:4});
  k.rect("pic-gloss",[x-.054,y+.042,z+.079],[.108,0,0],[0,.116,0],{pic:R.pic(.108,.116,print(item),1200,item),lm:8,noCast:true});
}

function wine(R:RoomSet,x:number,y:number,z:number,item:"red"|"white"|"beer") {
  const k=R.k, h=item==="beer"?.245:.302, r=item==="beer"?.036:.043;
  k.lathe("gloss",x,y,z,[[r,0],[r,h*.64],[.016,h*.765],[.014,h*.97]],8,{tint:hex(item==="red"?"#331722":item==="white"?"#5b6435":"#5f341b"),lm:5});
  k.lathe("brass",x,y+h,z,[[.016,-.034],[.016,0],[0,0]],8,{tint:item==="red"?C.madder:C.brass,lm:3});
  k.grid("pic",[.13,.53].map(v=>Array.from({length:5},(_,i):V3=>[x+Math.sin((i-2)*P/4)*(r+.001),y+v*h,z+Math.cos((i-2)*P/4)*(r+.001)])),{pic:R.pic(.1,.127,print(item),930,item),lm:6,noCast:true});
}

function row(R:RoomSet,x:number,y:number,z:number,w:number,item:Item,seed:number) {
  const k=R.k, q=rng(122+seed*97);
  const step = {milk:.186,skim:.186,eggs:.323,butter:.158,cheese:.163,yogurt:.127,water:.116,juice:.132,
    rice:.168,pasta:.15,tea:.143,coffee:.166,red:.106,white:.106,beer:.097,chips:.197,crackers:.151,tissue:.343,towel:.274}[item];
  const n=Math.floor(w/step);
  for (let i=0;i<n;i++) {
    const X=x+(i-(n-1)*.5)*w/n, Z=z-q()*.019-(q()<.117?.079:0);
    const alt=(Math.floor(i/4)+seed)%2;
    const start=k.pieces.length;
    switch(item) {
      case "milk": case "skim": gallon(R,X,y,Z,item);break;
      case "red": case "white": case "beer": wine(R,X,y,Z,item);break;
      case "water": {
        const h=alt?.269:.288;
        k.lathe("gloss",X,y,Z,[[.045,0],[.045,.17],[.04,.189],[.016,h-.046],[.016,h-.015]],8,{tint:hex(alt?"#a8c7d7":"#699ba4"),lm:5});
        k.lathe("lacquer",X,y+h,Z,[[.019,-.017],[.019,0],[0,0]],8,{tint:C.chalk,lm:3});
        k.grid("pic",[.033,.149].map(v=>[-P/2,-P/4,0,P/4,P/2].map((a):V3=>[X+.046*Math.sin(a),y+v,Z+.046*Math.cos(a)])),{pic:R.pic(.105,.116,print(item),960,item),lm:6,noCast:true});
        break;
      }
      case "chips": case "coffee": pouch(k,packs[item==="chips"?4:(seed+Math.floor(i/3))%4],X,y,Z,step-.012,.258+alt*.026,.109);break;
      case "eggs": case "cheese": case "butter": {
        const h=item==="eggs"?.076:.088;
        for (let j=0;j<((i*5+seed)%7<2?2:3);j++) carton(R,X,y+h*j,Z-j*.003,item,step-.018,h,.145);
        break;
      }
      case "yogurt": {
        for(let j=0;j<((i+seed)%6===1?1:2);j++) {
          const Y=y+j*.115;
          k.lathe("gloss",X,Y,Z,[[.041,0],[.053,.107],[.056,.107],[.056,.115],[0,.115]],8,{lm:5,tint:C.chalk});
          k.grid("pic",[.018,.092].map(v=>[-P/2,-P/4,0,P/4,P/2].map((a):V3=>[X+Math.sin(a)*(.042+.111*v),Y+v,Z+Math.cos(a)*(.042+.111*v)])),{pic:R.pic(.105,.076,print(item),860,item),lm:5});
        }
        break;
      }
      case "tissue":case "towel": {
        const W=step-.012, rolls=item==="tissue"?3:2;
        carton(R,X,y,Z,item,W,.254,.181);
        for(let j=0;j<rolls;j++) k.lathe("paper",X+(j-(rolls-1)/2)*W/rolls,y+.254,Z,[[W/rolls*.48,0],[W/rolls*.48,.009],[.018,.009],[.018,0]],10,{lm:4,tint:C.chalk});
        break;
      }
      default: {
        const box=item==="tea"?3:item==="rice"?5:item==="pasta"?7:1;
        if(item==="juice"||alt) carton(R,X,y,Z,item,step-.015,item==="tea"?.18:.26,.105);
        else boxed(k,boxes[box],X,y,Z,step-.015,item==="tea"?.197:.282,.102);
      }
    }
    // The shelf lip shades the packets pushed back almost 8 cm. Keep the print legible in that recess.
    const bag=item==="chips"||item==="coffee", lift=(bag?2.9:1.55)*(z-Z>.07?2.6:1);
    for(let j=start;j<k.pieces.length;j++) {
      const p=k.pieces[j];
      if(p.o.pic) p.o.lift=[lift,lift,lift];
    }
  }
  const [name,,,cost] = stock[item];
  for (const s of [-1,1]) price(R,x+s*w*.268,y-.023,z+.131,name,cost,.172,.042);
}

// The perforated liner catches a strip of cool light at the top of each shelf.
function liner(bays:number,levels:number): Draw {
  return (g,w,h)=>{
    const step=h*.36/(.116+.36*levels);
    g.fillStyle="#29383e";g.fillRect(0,0,w,h);
    for(let i=0;i<levels;i++) {
      const y=i*step, light=g.createLinearGradient(0,y,0,y+step);
      light.addColorStop(0,"#91b6c4");light.addColorStop(.24,"#597783");light.addColorStop(1,"#303f48");
      g.fillStyle=light;g.fillRect(0,y,w,step);
      g.fillStyle="rgba(13,32,41,.51)";
      for(let v=y+5;v<y+step-2;v+=6) for(let u=4;u<w;u+=8) g.fillRect(u,v,3,1.5);
    }
    g.fillStyle="#364750";
    for(let i=1;i<bays;i++) g.fillRect(i*w/bays-2,0,4,h);
  };
}

/** A run of shelves in bays. A glazed bay has a light under its cornice. */
function shelves(R:RoomSet,x:number,y:number,z:number,w:number,bays:Item[][],cold=false,turn=0) {
  const k=R.k, n=bays.length, L=(w-.044)/n, levels=bays[0].length, H=.162+.36*levels, D=cold?.57:.42;
  const frame=cold?"brushed":"oak", tint=cold?metal:C.walnut;
  k.at(x,y,z,turn,()=>{
    const back=k.pieces.length;
    k.box(frame,0,0,-D/2+.02,w,H-.046,.04,{lm:5,tint:cold?tint:C.pine,skip:"bt"});
    if(cold) printFace(k.pieces[back],R.pic(w,H-.046,liner(n,levels),175),"pic-lit");
    k.box("rubber",0,0,.014,w-.02,.11,D-.055,{lm:4,tint:dark});
    for(let i=0;i<=n;i++) k.box(frame,L*(i-n/2),0,.017,.041,H-.046,D-.046,{lm:7,tint,bevel:.003,skip:"bt"});
    k.box(frame,0,H-.046,.02,w+.026,.046,D+.025,{lm:8,tint:cold?metal:C.oak,bevel:.005,skip:""});
    bays.forEach((items,i)=>{
      const X=L*(i-(n-1)/2);
      items.forEach((item,j)=>{
        const Y=.159+j*.36;
        k.box("brushed",X,Y-.049,.018,L-.041,.049,D-.048,{lm:7,tint:cold?metal:C.putty,skip:""});
        k.box("lacquer",X,Y-.048,D/2+.003,L-.043,.047,.018,{tint:dark,lm:6,skip:"n"});
        // The recessed stock gets its contact shade from the bake. The shelving casts the sun shadow.
        k.with({noCast:true,lift:cold?[1.86,2.25,2.75]:undefined},()=>row(R,X,Y,D/2-.117,L-.073,item,i*7+j));
      });
      if(!cold) return;
      // Ribbed kick plate below each glass door.
      for(let j=0;j<5;j++) k.box("rubber",X,.018+.016*j,D/2-.012,L-.136,.007,.009,{tint:dark,lm:3,skip:"n"});
      const F=D/2+.038;
      k.rect("pane",[X-L/2+.018,.114,F],[L-.036,0,0],[0,H-.162,0],{noCast:true,lm:.5});
      for(const s of [-1,1]) k.box("gloss",X+s*(L/2-.018),.105,F,.035,H-.15,.036,{tint:hex("#708490"),lm:4});
      k.box("glow",X,H-.058,.23,L-.05,.012,.02,{tint:[4.8,4.7,4.4],lm:.5,skip:"",noCast:true});
      k.tube("gloss",[[X-L*.421,.86,F],[X-L*.421,.876,F+.058],[X-L*.421,1.35,F+.058],[X-L*.421,1.366,F]],.014,8,{tint:C.chalk,lift:[1.7,1.9,2.1],lm:4});
      R.lamp([X,1.66,.25],4,[.96,.98,1]);
    });
  });
}

export function aisles(R:RoomSet) {
  const k=R.k;
  // Left, middle and right as the shopper faces the cashier. The other side opens on the cross aisle.
  const bays:Item[][]=[["coffee","coffee","tea","coffee"],["tea","coffee","tea","tea"],["water","juice","chips","chips"],
    ["crackers","water","juice","chips"],["rice","rice","pasta","rice"],["pasta","pasta","rice","pasta"]];
  for(const s of [-1,1]) shelves(R,-2.6,0,-1.59+s*.218,6.51,s>0?bays:[...bays].reverse(),false,s>0?0:P);
  hanging(R,-4.78,2.696,-1.58,1.415,.583,"Aisle 4\nCoffee  Tea");
  hanging(R,-.994,2.696,-1.58,1.358,.583,"Aisle 3\nRice  Pasta");
  hanging(R,-2.866,2.696,-1.58,1.492,.583,"Aisle 5\nDrinks  Snacks");
  // The table in the middle aisle.
  table(k,-2.6,-4.55,0,2.9,1.05,C.pine,{h:.78});
  for(const s of [-1,1]) shelves(R,-2.6,.78,-4.55+s*.22,2.83,[["juice","water"],["chips","chips"],["crackers","juice"]],false,s>0?0:P);
  label(R,-2.6,1.634,-4.085,.76,.045,"Chips   $4.49 each   ·   2 for $5","#a43624",undefined,870);
  R.solids.push([-4.1,-5.13,-1.1,-3.97]);
  // Dairy, the pharmacy window and the restrooms.
  shelves(R,2.6,0,-7.65,7.99,[
    ["milk","milk","skim","milk","skim","yogurt"],["skim","milk","milk","skim","cheese","skim"],
    ["eggs","eggs","butter","eggs","eggs","cheese"],["cheese","butter","eggs","cheese","butter","yogurt"],
    ["yogurt","butter","yogurt","butter","eggs","butter"],["milk","skim","yogurt","eggs","skim","milk"]
  ],true);
  R.solids.push([-1.5,-8,6.7,-7.4]);
  hanging(R,3.37,3.07,-7.02,2.154,.808,"Aisle 7\nDairy  Eggs");
  panelDoor(R,"back",8.13);
  R.wall("back",()=>{
    k.box("lacquer",8.13,1.512,.035,.67,.216,.019,{tint:C.fir,lm:6,skip:"n"});
    label(R,8.13,1.62,.046,.64,.193,"Restrooms");
    k.box("beadboard",5.45,0,.793,2.94,1.04,.732,{tint:C.fir,lm:9});
    k.box("marble",5.45,1.04,.79,2.99,.048,.8,{tint:C.chalk,lm:12,bevel:.008,skip:""});
    k.box("oak",5.45,1.088,.14,2.96,1.47,.14,{tint:C.walnut,lm:6});
    const medicine=labels("carton");
    for(let j=0;j<4;j++) {
      const y=1.145+j*.276;
      k.box("oak",5.45,y-.034,.332,2.91,.034,.244,{tint:C.pine,lm:6,skip:"n"});
      for(let i=0;i<20;i++) boxed(k,medicine[(j+Math.floor(i/3))%medicine.length],4.08+.143*i,y,.37,.11,.14+.027*((i+j)%3),.07);
    }
    label(R,5.45,2.397,.212,2.93,.276,"Pharmacy");
  });
  // The paper goods are at the far end. Wine and beer line the windows.
  shelves(R,8.98,0,-4.788,1.65,[["tissue","towel","tissue","towel"],["towel","tissue","tissue","tissue"]]);
  shelves(R,8.98,0,-5.225,1.65,[["towel","tissue","tissue","tissue"],["tissue","towel","tissue","towel"]],false,P);
  hanging(R,8.69,2.578,-5.77,1.749,.704,"Aisle 9\nPaper Goods");
  R.solids.push([8.1,-5.55,9.85,-4.5]);
  shelves(R,10.72,0,-1.9,8.44,[
    ["red","red","white","red","white"],["white","white","red","white","red"],["red","red","red","red","white"],
    ["white","red","white","white","white"],["beer","beer","beer","beer","beer"],["beer","beer","beer","beer","beer"]
  ],false,-P/2);
  hanging(R,10,2.64,-.85,1.91,.688,"Aisle 11\nWine  Beer",-P/2);
  k.at(10.46,0,-2.712,-P/2,()=>{
    k.box("oak",0,1.87,-.008,1.452,.275,.018,{tint:C.walnut,lm:6,bevel:.005,skip:""});
    label(R,0,2.008,.003,1.425,.253,"Wine   $8.99\nPlease have your ID ready","#702f33");
  });
  R.solids.push([10.35,-6.25,11,2.45]);
}
