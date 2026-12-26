import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { SIGNS, board } from "@/game/real/town/parts";
import { parkBench } from "./street";
import { PAINT as P } from "./house";
import { dory } from "./s2-sheds";
import { flowers, planter } from "./s2-sites";

// Small leaves below the flowers and a few vines trailing over the gunwale.
function vines(k:Kit){
  const r=rng(3914);
  for(const [x,z,,size] of flowers){
    for(let i=0;i<17;i++){
      const a=i*2.3999, u=Math.cos(a), v=Math.sin(a), f=.228*size*(.83+.67*r());
      const mark=(d:number,h:number,b:number):V3=>[x+f*(d*u+b*v),.692+h*size,z+f*(d*v-b*u)];
      k.grid("buntingCloth",[[mark(0,0,0),mark(0,0,.01)],[mark(.66,.121,-.196),mark(.72,.15,.218)],[mark(1,.085,.014),mark(1,.085,0)]],
        {lm:.6,noCast:true,tint:mul(hex("#65733a"),.69+.41*r()),pc:i%3===0});
    }
  }
  for(const [x,z,drop] of [[-1.621,.517,.379],[-1.435,.548,.224],[-1.104,.592,.51],
    [-.946,.61,.163],[.964,.605,.281],[1.073,.59,.409],[1.383,.55,.215],[1.61,.451,.338]]) {
    const vine=(t:number):V3=>[x+.044*Math.sin(x*11+t*4),.746-drop*t,z+.071-.168*Math.exp(-t*14)-t*t*.061];
    k.tube("wood",[vine(0),vine(.2),vine(.57),vine(1)],.004,4,{tint:hex("#505631"),lm:.5});
    for(let i=0;i<14;i++){
      const [a,b,c]=vine(i/14),d=i%2?1:-1,w=(.025+.042*r())*(1.12-i/31), turn=r()*1.34;
      const p=(u:number,v:number):V3=>[a+d*w*(u+.3+turn*v),b+w*(v-.5-turn*u*.39),c+w*(.51+u*.44-v*v*.23)];
      k.grid("buntingCloth",[[p(.22,-1.01),p(.23,-1.01)],[p(-.674,-.218),p(.73,-.345)],
        [p(-.744,.535),p(.882,.47)],[p(-.51,.741),p(.525,.852)]],
        {lm:.5,noCast:true,shade:[.94,.97,.611,.84,.54,.67,.67,.75],tint:mul(hex("#798139"),.55+.81*r())});
    }
  }
}

export function harbourWalk(k:Kit){
  lemonade(k);
  // The stair at x=12 stays clear. The stern is on the other side of its cheek.
  k.at(planter.x,.152,planter.z,planter.yaw,()=>{
    for(const x of [-1.23,1.16]) {
      k.box("hammered",x,0,0,.285,.119,.996,{lm:4,bevel:.018});
      k.box("drift",x,.119,0,.227,.071,.886,{lm:4,bevel:.01});
    }
    k.at(0,.165,0,0,()=>{
      dory(k,hex("#e7e1d3"),true);
      k.box("trim",0,.311,.511,1.712,.268,.12,{tint:hex(P.white),lm:6,bevel:.009,skip:""});
      SIGNS.push({...k.place([0,.445,.576]),w:1.682,h:.259,text:"Maple Harbor",font:"script",bg:"#e9e3d6",fg:P.navy,edge:P.white});
      // A red maple leaf on the strake below the name.
      k.poly("trim",[0,.142,.416],[1,0,0],[0,1,.295],
        [[-.005,0],[.005,0],[.004,.022],[.043,.014],[.037,.031],[.082,.064],[.064,.066],[.069,.093],
          [.046,.082],[.041,.095],[.023,.072],[.027,.118],[.013,.111],[0,.14],[-.016,.107],[-.029,.12],
          [-.023,.067],[-.052,.096],[-.052,.084],[-.073,.091],[-.064,.064],[-.078,.058],[-.038,.033],
          [-.044,.014],[-.004,.023]],[],{tint:hex(P.barn),lm:2,noCast:true});
      vines(k);
    });
  });
  for (const x of [3.42,7.36,19.315,25.79,31.12,39.23,51.25]) parkBench(k,x,-65.49,0);
}

// The canopy and axles sit over the same space as the old pushcart.
function lemonade(k:Kit){
  const iron=hex(P.ink),white=hex(P.white),blue=hex("#344b6b");
  k.at(-14,.152,-63.6,0,()=>{
    k.box("trim",0,.472,0,1.7,.457,.848,{tint:white,lm:6,bevel:.018,skip:""});
    k.box("drift",0,.928,0,1.806,.053,.935,{lm:6,bevel:.012,skip:""});
    for(const s of [-1,1]) {
      k.at(0,0,0,s===1?0:Math.PI,()=>{
        board(k,0,.544,1.253,.227,{text:"Lemonade",font:"script",bg:P.cream,fg:P.navy,edge:P.navy},.479);
        for(let i=0;i<8;i++){
          const a=-1+i*.25, c=i%2?white:blue;
          const row=(t:number):V3[]=>[[a,2.284-.234*t,.632*t],[a+.25,2.284-.234*t,.632*t]];
          k.grid("buntingCloth",[row(0),row(.47),row(1)],{tint:c,lm:4,flip:true});
          const edge=(t:number):V3[]=>[0,.25,.5,.75,1].map(f=>[a+.25*f,2.05-t*(.101+.048*Math.sin(Math.PI*f)),.632]);
          k.grid("buntingCloth",[edge(1),edge(0)],{tint:c,lm:2});
        }
      });
      k.tube("steel",[[s*.612,.308,-.509],[s*.612,.308,.509]],.029,6,{lm:1,tint:iron});
      k.box("steel",s*.612,.311,0,.108,.166,.081,{lm:2,tint:iron});
      for(const a of [-1,1]){
        k.tube("steel",[[s*.819,.98,a*.39],[s*.819,2.119,a*.39],[s*.819,2.258,0]],.016,6,{lm:1,tint:iron});
        k.at(s*.612,.308,a*.48,0,()=>{
          const point=(j:number,r:number):V3=>[r*Math.cos(Math.PI*j/12),r*Math.sin(Math.PI*j/12),0];
          k.tube("rubber",Array.from({length:25},(_,j)=>point(j,.286)),.022,6,{tint:iron,lm:1});
          for(let j=0;j<12;j++) k.tube("steel",[point(j,0),point(j*2,.281)],.008,4,{tint:iron,lm:1});
          k.tube("steel",[[0,0,-.045],[0,0,.045]],.047,8,{tint:iron,lm:2});
        });
      }
    }
    k.box("drift",0,2.246,0,1.993,.037,.039,{lm:1,skip:""});
    k.box("drift",.292,.981,0,.782,.088,.531,{lm:3});
    for(const a of [-1,1]){
      k.box("drift",.292,1.069,a*.26,.801,.096,.019,{lm:2});
      k.box("drift",.292+a*.39,1.069,0,.018,.096,.504,{lm:2});
    }
    for(const z of [-.209,.208]) k.lathe("trim",-.72,.981,z,
      [[.033,0],[.052,.171],[.052,.211],[.054,.225],[.045,.225],[.027,.101],[0,.09]],10,{tint:white,lm:1});

    for(let i=0;i<18;i++) {
      const t=i%12, col=t%(i<12?4:3),row=Math.floor(t/(i<12?4:3));
      k.lathe("gloss",-.002+col*.187+(i<12?0:.093),i<12?1.069:1.155,-.153+.155*row+(i<12?0:.077),
        [[.008,0],[.073,.041],[.078,.096],[.045,.139],[0,.152]],8,{tint:hex(i%3?"#e9c855":"#e9ce64"),lm:2});
    }
    k.lathe("gloss",-.453,.981,0,[[.139,0],[.161,.031],[.161,.274],[0,.276]],14,{tint:hex("#e3c677"),lm:3});
    k.lathe("gloss",-.453,1.255,0,[[.161,0],[.161,.066],[.126,.122]],14,{tint:hex("#ced7d2"),lm:2});
    k.lathe("steel",-.453,1.377,0,[[.132,0],[.139,.021],[.033,.048],[.032,.073],[0,.083]],14,{tint:hex("#a7a5a1"),lm:2});
    k.tube("lampBrass",[[-.453,1.065,.149],[-.453,1.065,.232],[-.453,1.027,.239]],.015,6,{tint:hex(P.brass),lm:1});
  });
}
