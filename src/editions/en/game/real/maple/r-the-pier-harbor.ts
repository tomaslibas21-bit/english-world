// One stretch of coast for all three sides of the dining room. Keep the land at eye level.
import { rng, type V3 } from "@/game/real/kit";
import type { Draw, RoomSet } from "@/game/real/rooms/set";

const water: Draw = (g,w,h) => {
  const rand = rng(731);
  g.save(); g.scale(w/3840,h/640);
  const fill=(c:string,x:number,y:number,a:number,b:number)=>{ g.fillStyle=c; g.fillRect(x,y,a,b); };
  const path=(c:string,width:number,...p:number[])=>{
    g.beginPath(); g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
    if(width){ g.strokeStyle=c; g.lineWidth=width; g.stroke(); }
    else { g.fillStyle=c; g.fill(); }
  };
  const wash=(a:string,b:string,y:number,d:number)=>{
    const q=g.createLinearGradient(0,y,0,y+d);
    q.addColorStop(0,a); q.addColorStop(1,b); g.fillStyle=q; g.fillRect(0,y,3840,d);
  };
  wash("#597ea9","#d4e2eb",0,301);
  for(let i=0;i<630;i++){
    const x=rand()*3840,y=24+rand()*248;
    fill("#fffdf51b",x,y,rand()*136,rand()*2);
  }
  wash("#465d71","#314859",297,343);
  // Distant ledges and spruces. A little red and gold among them.
  for(let x=0;x<3840;x+=1.3){
    const y=281+Math.sin(x*.021)*5+Math.cos(x*.033)*5-rand()*3;
    fill("#697f8a",x,y,2,298-y);
  }
  for(let j=0;j<3400;j++) {
    const x=rand()*3840,d=Math.sin(x*.008)+Math.sin(x*.031), y=302-rand()*6;
    if(d>1.3 || (x>1430 && x<1710)) continue;
    const H=10+rand()*18-8*d,b=2+H*.09;
    const palette=["#344845","#425852","#344648","#706d45","#535b43","#96563b","#ba8549"];
    path(palette[Math.floor(rand()**1.6*7)],0,x-b,y,x,y-H,x+b,y);
    path("#d1bc8e3c",.7,x-b,y-2,x,y-H);
  }
  for(let j=0;j<620;j++){
    const x=rand()*3840,y=292-rand()*12-5*Math.sin(x*.021);
    if((x>1400&&x<1700)|| Math.sin(x*.008)+Math.sin(x*.031)>1.4) continue;
    const c=["#b37b49","#916036","#797643","#364941","#8d4030","#9e6030"][j%6], r=3+rand()*5;
    for(let i=0;i<11;i++){
      g.beginPath();g.arc(x+(rand()-.5)*r*1.52,y+(rand()-.5)*r,r*.28,0,7);g.fillStyle=c;g.fill();
    }
  }
  // The keeper's cottage and the light at the end of the point.
  g.save();g.translate(2170,297);
  fill("#eee3c7",-31,-15,21,14);
  path("#573630",0,-36,-15,-24,-23,-13,-23,-7,-15);
  for(const x of [-28,-22,-16])fill("#384047",x,-12,3,6);
  path("#f2e4ce",0,-8,0,-5,-49,5,-49,8,0);
  fill("#8d382b",-6,-36,12,9);fill("#8d382b",-7,-16,14,9);
  path("#343b42",2,-8,-49,8,-49);fill("#44505b",-5,-57,10,8);
  fill("#c7cace",-4,-56,6,5);path("#232a2f",0,-7,-57,0,-63,7,-57);
  g.restore();
  // Facets of granite along the breakwater.
  for(let j=0;j<3;j++) for(let x=0;x<3840;x+=6+rand()*8){
    const y=302+j*4+Math.sin(x*.094)*1.5, W=9+rand()*15,H=3+rand()*8;
    path(["#786f65","#686663","#565457","#42464b"][Math.floor(rand()*4)],0,x-3,y,x+1,y-H*.7,x+W*.45,y-H,x+W*.79,y-H*.8,x+W,y);
    path("#e1d7bcad",0,x-3,y,x+1,y-H*.7,x+W*.45,y-H,x+W*.79,y-H*.8,x+W*.16,y-H*.3);
  }
  // Fine, broken light over the chop.
  for(let i=0;i<31000;i++){
    const x=rand()*3840,d=rand()**1.8,y=312+330*d,a=1+rand()*(8+29*d);
    path(["#152e4899","#c2e0eb5c","#99aebb69","#e6efee5c"][i%4],.38+rand()*(1.15+d),x,y,x+a,y+rand()-.5);
  }
  function boat(x:number,y:number,s:number,hull:string) {
    g.save(); g.translate(x,y); g.scale(s,Math.abs(s));
    for(let i=0;i<96;i++)fill(i%2?"#dae4e455":"#122638aa",rand()*73-37,rand()*23,rand()*8,rand()*2);
    // Flat aft deck, a high bow and a wheelhouse well forward.
    path(hull,0,-43,-15,-19,-10,5,-9,41,-10,39,-2,32,0,-34,0);
    path("#242f38",1.4,-42,-14,-19,-9,3,-8,41,-9);
    path("#903c32",1.1,-35,-1,35,-1);
    path("#ede9de",0,-28,-11,-24,-26,-4,-26,1,-9);
    path("#f2f1e8",0,-4,-25,8,-23,10,-10,-4,-9);
    path("#253b4c",0,-25,-17,-23,-24,-15,-24,-16,-17);
    fill("#182d3e",-14,-24,8,7); fill("#4b6579",-3,-23,9,6);
    path("#293746",1.9,-27,-26,-5,-26,11,-24);
    path("#4b5155",1,-9,-26,-10,-49);
    path("#eae7db",1,-12,-25,-12,-39,-4,-39);
    path("#383d45",.8,25,-10,22,-34,11,-34,8,-26);
    path("#2a3c48",.7,-10,-44,23,-29,41,-12);
    fill("#a13c30",19,-19,5,9); fill("#ebeadd",19,-16,5,2);
    for(const i of [-32,4,30])fill("#31353b",i,-10,3,7);
    g.restore();
  }
  for(const [x,y,s] of [[172,321,.77],[652,352,1.44],[967,321,-.64],[1210,333,.99],[1517,328,-.93],[1802,322,-.68],[2046,342,1.17],[2322,322,-.64],[2621,338,1.2],[3120,324,-.84],[3252,350,1.54],[3620,328,.8]]) boat(x,y,s,s<0?"#376278":"#f2eee2");
  for(let i=0;i<57;i++){
    const x=rand()*3840,y=347+rand()*68;
    fill("#152834",x-3,y,7,1.8);
    g.beginPath();g.arc(x,y-1.6,2.4,0,Math.PI*2);g.fillStyle=i%4?"#f3edde":"#bd4537";g.fill();
  }
  g.restore();
};

/** The water comes up to the pilings. The sky turns back over the roof. */
export function moorings(R:RoomSet) {
  const k=R.k;
  const pic=R.pic(6.0,1,water,640);
  // Leave the street at the door. The openings still let the sunlight through.
  for(const p of k.pieces) if(/^view-(back|left|right)$/.test(p.mat)) p.o.gone=true;
  const uvs:number[]=[];
  const rows = [[1,-.15,640],[11.7,-.15,519],[24,.53,329],[24,1.55,296],[24,9,105],[1,11,0]].map(([r,y,v])=>
    Array.from({length:97},(_,i):V3=>{
      const a=i/96*2*Math.PI-Math.PI;
      uvs.push(pic[0]+(pic[2]-pic[0])*i/96,pic[3]-(pic[3]-pic[1])*v/640);
      return [r*Math.sin(a),y,-r*Math.cos(a)];
    }));
  k.grid("pic-lit",rows,{uvs,tint:[.38,.42,.46],lm:.016,noCast:true,part:"harbor"});
}
