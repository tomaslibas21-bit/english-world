import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { SIGNS, board } from "@/game/real/town/parts";
import { parkBench } from "./street";
import { PAINT as P } from "./house";
import { dory } from "./s2-sheds";

// A head of mums or asters. A few petals break the outline in close views.
function bloom(k:Kit,x:number,y:number,z:number,r:number,c:RGB,i:number){
  const ring=(size:number,h:number,n:number)=>Array.from({length:8},(_,j):V3=>{
    const a=2*Math.PI*j/7+i;
    return [x+r*size*Math.cos(a),y+r*(h+n*Math.sin(3*a)),z-r*size*Math.sin(a)];
  });
  k.grid("buntingCloth",[ring(.32,-.54,0),ring(1,.3,.22),ring(.48,.65,.1),ring(.02,.58,0)],{lm:.6,tint:c,shade:[.31,1,1.3,.77].flatMap(a=>Array(8).fill(a)),noCast:true});
  if (i%2===0) k.lathe("buntingCloth",x,y+r*.53,z,[[r*.43,0],[r*.3,r*.176],[0,r*.231]],5,{tint:hex("#db9f43"),lm:.5,noCast:true});
  k.with({pc:true,fine:true,lm:.5,noCast:true},()=>{
    for(let j=0;j<7;j++){
      const a=i+j*Math.PI*2/7, u=Math.cos(a),v=Math.sin(a);
      const petal=(f:number,h:number,w:number):V3=>[x+r*(f*u+w*v),y+r*h,z+r*(f*v-w*u)];
      k.grid("buntingCloth",[[petal(.2,.52,-.082),petal(.2,.52,.082)],[petal(.93,.68,-.22),petal(1.13,.53,.13)]],{tint:mul(c,1.15)});
    }
  });
}

function clump(k:Kit,x:number,y:number,z:number,size:number,color:string,seed:number){
  const r=rng(seed), c=hex(color);
  k.at(x,y,z,seed,()=>{
    k.lathe("buntingCloth",0,0,0,[[.13,-.057],[.304,.063],[.351,.176],[.264,.304],[0,.352]],9,{tint:hex("#394529"),lm:2});
    for(let i=0;i<57;i++){
      const a=i*2.3999, u=Math.cos(a),v=Math.sin(a), t=r(), span=.364-.167*t+.12*r();
      const p=(d:number,h:number,w:number):V3=>[u*span*d+v*w,t*.23+h,v*span*d-u*w];
      k.grid("buntingCloth",[[p(.1,-.005,0),p(.1,-.006,.002)],[p(.762,.167,-.057),p(.807,.157,.046)],[p(1,.119,-.002),p(1,.121,0)]],
        {lm:.6,tint:hex(["#697036","#49602d","#97a24d","#475333"][i%4]),noCast:true,pc:i%3===0});
    }
    for(let i=0;i<43;i++){
      const a=i*2.3999, f=Math.sqrt((i+.5)/43), d=.346*f, y=.259+.17*Math.sqrt(1-f*f)+.072*r();
      k.with({pc:i%3===1},()=>bloom(k,d*Math.cos(a),y,d*Math.sin(a),.045+.033*r(),mul(c,.76+.47*r()),i));
    }
  },size);
}

export function harbourWalk(k:Kit){
  lemonade(k);
  // The stair at x=12 stays clear. The stern is on the other side of its cheek.
  k.at(15.47,.152,-65.15,-.146,()=>{
    for(const x of [-1.23,1.16]) {
      k.box("hammered",x,0,0,.285,.119,.996,{lm:4,bevel:.018});
      k.box("drift",x,.119,0,.227,.071,.886,{lm:4,bevel:.01});
    }
    k.at(0,.165,0,0,()=>{
      dory(k,hex("#efeada"),true);
      k.box("trim",0,.213,.537,1.723,.367,.115,{tint:hex(P.white),lm:6,bevel:.009,skip:""});
      SIGNS.push({...k.place([0,.398,.599]),w:1.689,h:.335,text:"Maple Harbor",font:"script",bg:P.white,fg:P.navy,edge:P.white});
      const colors=["#bc827a","#e9b87e","#9975a2","#b3422b","#e89d2c"];
      for(const [i,t] of [-1.672,-1.08,-.42,.258,.945,1.537].entries()){
        clump(k,t,.583+(i===5?.092:i===0?.054:0),i%2?.103:-.041,[.87,1.08,.96,1.18,1,.75][i],colors[Math.min(i,4)],31+i*11);
      }
      for(const [x,z,r] of [[-1.228,-.254,.684],[-.57,.304,.69],[.026,-.289,.879],[.826,.308,.666]]) clump(k,x,.579,z,r,colors[x>0?3:2],Math.round(r*54));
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
        k.tube("steel",[[s*.819,.98,a*.39],[s*.819,2.139,a*.39],[s*.819,2.275,0]],.016,6,{lm:1,tint:iron});
        k.at(s*.612,.308,a*.48,0,()=>{
          const point=(j:number,r:number):V3=>[r*Math.cos(Math.PI*j/12),r*Math.sin(Math.PI*j/12),0];
          k.tube("rubber",Array.from({length:25},(_,j)=>point(j,.286)),.022,6,{tint:iron,lm:1});
          for(let j=0;j<12;j++) k.tube("steel",[point(j,0),point(j*2,.281)],.008,4,{tint:iron,lm:1});
          k.tube("steel",[[0,0,-.045],[0,0,.045]],.047,8,{tint:iron,lm:2});
        });
      }
    }
    k.box("drift",0,2.246,0,1.993,.037,.039,{lm:1,skip:""});
    k.box("drift",.292,.981,0,.782,.088,.492,{lm:3});
    for(let i=0;i<18;i++) {
      const t=i%12;
      k.lathe("gloss",-.002+(t%4)*.187+(i<12?0:.066),i<12?1.069:1.209,-.153+.155*Math.floor(t/4)+(i<12?0:.068),
        [[.008,0],[.073,.041],[.078,.096],[.045,.139],[0,.152]],8,{tint:hex(i%3?"#e8ae24":"#f2c841"),lm:2});
    }
    k.lathe("gloss",-.453,.981,0,[[.139,0],[.161,.031],[.161,.34],[.126,.396]],14,{tint:hex("#dbb24f"),lm:3});
    k.lathe("steel",-.453,1.377,0,[[.132,0],[.139,.021],[.033,.048],[.032,.073],[0,.083]],14,{tint:hex("#a7a5a1"),lm:2});
    k.tube("lampBrass",[[-.453,1.065,.149],[-.453,1.065,.232],[-.453,1.027,.239]],.015,6,{tint:hex(P.brass),lm:1});
  });
}
