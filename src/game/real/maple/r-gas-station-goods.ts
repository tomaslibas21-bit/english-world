// The foil packets, paper coffee bags and glass jars on the two red stands.
import { rng, type V3 } from "@/game/real/kit";
import { hex, mul, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { fit, SANS, SERIF, TALL } from "@/game/real/rooms/letters";
import type { Bag } from "@/game/real/rooms/botanas";

const cream="#f6e8cd", navy="#19364a", fir="#304b37", red="#8d352b", ochre="#c88a38", brown="#4c241c";
type Label = [string,string,string,string];
const chips:Label[] = [
  ["Cove","Sea Salt",navy,cream],["Pine","Sour Cream",fir,cream],["Cove","Barbecue",red,cream],
  ["Cove","Kettle Chips",cream,brown],["Pine","Sea Salt","#b9aa67",fir],["Cove","Salt & Vinegar","#396e85",cream],
  ["Pine","Cracked Pepper",cream,fir],["Cove","White Cheddar",ochre,brown],["Pine","Kettle Chips",fir,cream],
  ["Cove","Honey Mustard","#e7bc6c",brown],["Cove","Original",navy,cream],["Pine","Sweet Onion",cream,fir]
];
const nuts:Label[] = [
  ["Acorn","Cashews",ochre,brown],["Cairn","Trail Mix",cream,navy],["Acorn","Peanuts",brown,cream],
  ["Cairn","Almonds",navy,cream],["Acorn","Mixed Nuts",red,cream],["Cairn","Cranberry Mix",fir,cream]
];
const coffee:Label[] = [
  ["Keeper","House Blend",navy,cream],["High Pine","Dark Roast",fir,cream],["Keeper","Light Roast",cream,navy],
  ["High Pine","Decaf",cream,fir],["Keeper","Espresso",brown,cream],["High Pine","Medium Roast",red,cream]
];

function packet([name,taste,paper,ink]:Label,kind:"chips"|"nuts"|"coffee",seed:number):Draw {
  return (g,w,h)=>{
    const rand=rng(seed*311+31);
    g.save();g.scale(w/180,h/270);
    g.fillStyle=paper;g.fillRect(0,0,180,270);
    g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
    g.fillRect(18,18,144,1);
    fit(g,name,90,54,151,53,SERIF,"800");
    fit(g,kind==="coffee"?"COFFEE":kind==="chips"?"POTATO CHIPS":"MAPLE HARBOR",90,86,127,13,TALL,"700");
    // A little landscape with the white sail of a boat off the point.
    g.save();g.beginPath();g.rect(0,101,180,102);g.clip();
    const sky=g.createLinearGradient(0,101,0,181);
    sky.addColorStop(0,"#96b2bd");sky.addColorStop(1,"#e8c996");
    g.fillStyle=sky;g.fillRect(0,101,180,108);
    g.fillStyle="#fae8ae";g.beginPath();g.arc(104,130,19,0,7);g.fill();
    g.fillStyle="#41697c";g.fillRect(0,154,180,61);
    for(let i=0;i<55;i++){g.fillStyle=i%4?"#afc6c460":"#ffe6ad90";g.fillRect(rand()*185,155+rand()*40,rand()*17,rand()*2.2);}
    for(let i=0;i<59;i++){
      const x=rand()*180, y=158+rand()*9, size=(.32+Math.abs(90-x)/83)**3*rand()*27;
      g.fillStyle=[fir,"#465538","#594333","#9b502d","#c17f44"][i%5];
      g.beginPath();g.moveTo(x-9,y);g.lineTo(x,y-size-8);g.lineTo(x+10,y);g.closePath();g.fill();
    }
    g.fillStyle=cream;g.beginPath();g.moveTo(81,118);g.lineTo(81,160);g.lineTo(55,160);g.closePath();g.fill();
    g.beginPath();g.moveTo(84,127);g.lineTo(84,160);g.lineTo(100,160);g.closePath();g.fill();
    g.fillStyle=navy;g.fillRect(54,162,52,5);g.restore();
    // Gold curls of chips or a handful of nuts across the bottom of the picture.
    if(kind!=="coffee") for(let i=0;i<(kind==="chips"?10:32);i++){
      g.save();g.translate(30+rand()*120,175+rand()*28);g.rotate(rand()*3);
      if(kind==="chips")g.scale(1.82,1.42);
      g.fillStyle=["#e9b65c","#ffc762","#eda44e",kind==="nuts"?"#783623":"#fad792"][i%4];
      g.strokeStyle="#814217";g.lineWidth=.85;g.beginPath();g.ellipse(0,0,11,6,0,0,7);g.fill();g.stroke();
      g.fillStyle="#fff5c798";g.fillRect(-6,-3,9,1.3);g.restore();
    }
    g.fillStyle=ink;fit(g,taste,90,232,138,20,SANS,"900");
    fit(g,kind==="coffee"?"NET WT  1 LB":"NET WT  3 OZ",90,250,124,10,TALL,"600");
    for(let i=0;i<180;i+=3){g.fillStyle="#ffffff24";g.fillRect(i,0,1.2,11);g.fillRect(i,260,1.2,10);}
    g.restore();
  };
}

function candy(name:string,base:string,seed:number):Draw {
  return (g,w,h)=>{
    const r=rng(317+seed*3);
    g.fillStyle=brown;g.fillRect(0,0,w,h);
    for(let i=0;i<220;i++){
      g.fillStyle=[base,cream,ochre,"#d9965e","#be653d"][i%5];
      g.beginPath();g.ellipse(r()*w,r()*h,(r()*.065+.05)*h,h*.07,r()*3,0,7);g.fill();
    }
    if(!name)return;
    g.fillStyle=cream;g.fillRect(.31*w,.12*h,.38*w,.78*h);
    g.textBaseline="middle";g.textAlign="center";g.fillStyle=brown;
    fit(g,name,w*.5,h*.45,w*.35,h*.36,SERIF,"800");
    fit(g,"MAPLE HARBOR",w*.5,h*.73,w*.27,h*.142,SANS,"800");
  };
}

function wrapper(name:string,paper:string,ink:string):Draw {
  return (g,w,h)=>{
    g.fillStyle=paper;g.fillRect(0,0,w,h);
    g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
    for(const x of [.06,.92]) g.fillRect(w*x,0,w*.016,h);
    fit(g,name,w*.5,h*.53,w*.78,h*.79,SERIF,"800");
  };
}

export function snacks(R:RoomSet) {
  const bags=(labels:Label[],kind:"coffee"|"nuts"|"chips")=>labels.map((l,i):Bag=>{
    const paper=kind==="coffee",nut=kind==="nuts",w=paper?.115:nut?.148:.164, h=paper?.224:nut?.2:.232;
    return {pic:R.pic(w,h,packet(l,kind,i),1280),back:mul(hex(l[2]),.87),w:w*(paper?1:[1,.94,1.05,1][i%4]),
      h:h*(paper?1:[1,1.049,.94][i%3]),d:paper?.07:nut?.073:.084,mat:paper?"pic":"pic-gloss",fold:paper};
  });
  const jars=["Maple Nuts","Taffy","Toffee","Caramels","Mints","Pecans","Fudge","Almonds"].map((n,i)=>{
    const lid=[red,navy,ochre,fir][i%4];
    return {pic:R.pic(.24,.072,candy(n,lid,i),1150),lid:hex(lid),r:[.043,.05,.038,.046][i%4],h:[.115,.09,.13,.1][i%4]};
  });
  const bars=["Wharf Bar","Kite Rock","Salt Rock","Bell Buoy","Berry Hill","North Point"].map((n,i)=>{
    const paper=[brown,navy,red,fir,"#844456","#654355"][i];
    return {bar:R.pic(.12,.03,wrapper(n,paper,cream),1400),front:R.pic(.24,.05,wrapper(n,cream,paper),1100),
      card:hex(cream),end:hex(paper)};
  });
  const sweets=[red,ochre,fir].map((c,i)=>R.pic(.2,.15,candy("",c,i),840));
  return {crisps:bags(chips,"chips"),nuts:bags(nuts,"nuts"),paper:bags(coffee,"coffee"),bars,jars,sweets};
}

// A short wrap, with the name facing out through the cooler glass.
const drinks:Label[]=[
  ["Cove","Cola",red,"#3d231b"],["Gull","Ginger Ale",fir,"#879243"],["Sunfin","Orange",ochre,"#df892b"],
  ["Mooring","Iced Tea",brown,"#7f4823"],["Pine","Spring Water",navy,"#a0c1d4"],["Pine","Spring Water",navy,"#b2cad5"],
  ["Jetty","Lemonade",fir,"#d7c579"],["Gull","Seltzer","#356d89","#91abb0"]
];
export function drink(R:RoomSet,i:number,x:number,y:number,z:number,r:number,h:number,can:boolean) {
  const k=R.k, [name,kind,c,liquid]=drinks[i], color=hex(can?c:liquid);
  const band=can?r:r*.987, base=y+h*(can?.055:.12), ht=h*(can?.88:.421);
  k.lathe("gloss",x,y,z,can?[[r*.92,0],[r,.007],[r,h-.007],[r*.92,h]]:[
    [r*.86,0],[r,.009],[band,h*.108],[band,h*.57],[r,h*.591],[r*.413,h*.792],[r*.413,h*.92]
  ],10,{tint:color,lm:5});
  const cap=can?r*.92:r*.461;
  k.lathe(can?"steel":"lacquer",x,y,z,[[cap,can?h-.001:h*.915],[cap,h],[0,h+.0003]],10,{tint:hex(can?"#aab0b3":c),lm:3});
  const wrap=[base,base+ht].map(Y=>Array.from({length:6},(_,j):V3=>{
    const a=(j-2.5)*Math.PI/5;
    return [x+Math.sin(a)*(band+.0009),Y,z+Math.cos(a)*(band+.0009)];
  }));
  k.grid("pic-gloss",wrap,{lm:6,pic:R.pic(.088,.102,(g,w,H)=>{
    g.fillStyle=c;g.fillRect(0,0,w,H);
    g.fillStyle=cream;g.textAlign="center";g.textBaseline="middle";
    for(const t of [.09,.9]) g.fillRect(0,H*t,w,H*.026);
    fit(g,name,w*.5,H*.395,w*.814,H*.29,SERIF,"700");
    fit(g,kind,w*.5,H*.695,w*.76,H*.156,TALL,"700");
  },1350,"soda-"+kind)});
}

// Bags of ice behind a frosted lid.
export const frosted: Draw = (g, w, h) => { const r = rng(17), q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#a9bcc4"); q.addColorStop(0.5, "#c6d6dc"); q.addColorStop(1, "#93a9b3"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = w * (0.08 + (i % 5) * 0.2), y = h * (i < 5 ? 0.28 : 0.7), W = w * 0.17, H = h * 0.36; g.save(); g.translate(x + (r() - 0.5) * 8, y); g.rotate((r() - 0.5) * 0.4); g.fillStyle = "rgba(236,246,250,.75)"; g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, W * 0.18); g.fill(); g.fillStyle = "rgba(40,110,170,.55)"; g.font = `900 ${H * 0.26}px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ICE", 0, 0); for (let j = 0; j < 26; j++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.55)" : "rgba(120,160,180,.3)"; g.fillRect((r() - 0.5) * W * 0.9, (r() - 0.5) * H * 0.85, W * 0.1, W * 0.1); } g.restore(); } for (let i = 0; i < 1500; i++) { const e = r() ** 2.2, s = Math.floor(r() * 4), x = s === 0 ? e * w * 0.3 : s === 1 ? w - e * w * 0.3 : r() * w, y = s === 2 ? e * h * 0.4 : s === 3 ? h - e * h * 0.4 : r() * h; g.fillStyle = `rgba(250,253,255,${0.12 + r() * 0.3})`; g.beginPath(); g.arc(x, y, 1 + r() * h * 0.02, 0, 7); g.fill(); } for (const x of [0.2, 0.62]) { const s = g.createLinearGradient(w * x, 0, w * (x + 0.22), h); s.addColorStop(0, "rgba(255,255,255,0)"); s.addColorStop(0.5, "rgba(255,255,255,.4)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * (x + 0.14), 0); g.lineTo(w * (x + 0.05), h); g.lineTo(w * (x - 0.09), h); g.fill(); } };
