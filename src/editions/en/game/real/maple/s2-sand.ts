import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { groundY } from "@/game/real/town/ground";
import { PAINT as P } from "./house";

const oak = hex("#a07a54"), ivory = hex("#f4eddc"), brass = hex(P.brass);

// The canvas dips between the ribs. The last cream band turns down over the ends.
function umbrella(k:Kit, seed:number) {
  const h=2.57+(seed%3)*.035, r=1.448;
  const cut=seed%4, blue=hex(["#29496c","#537982","#374966","#607c97"][cut]);
  k.lathe("wood",0,-.08,0,[[.036,0],[.036,h+.12]],10,{rot:true,tint:oak,lm:3});
  k.lathe("lampBrass",0,h-.05,0,[[.073,0],[.072,.061],[.044,.074],[.065,.123],[.051,.174],[0,.204]],10,{tint:brass,lm:2});
  k.lathe("steel",0,h-.75,0,[[.037,0],[.064,.023],[.064,.088],[.037,.105]],8,{tint:brass,lm:1});
  // The round table is fixed to the pole on three short knees.
  k.lathe("drift",0,.6,0,[[.036,0],[.35,0],[.37,.014],[.36,.034],[.036,.036]],16,{lm:4,tint:[.83,.74,.62]});
  for(let i=0;i<3;i++){
    const a=2.0944*i, c=Math.cos(a), s=Math.sin(a);
    k.tube("wood",[[c*.029,.36,s*.029],[c*.29,.604,s*.29]],.013,5,{tint:oak,lm:1});
  }
  if(seed%4) k.lathe("gloss",-.21,.636,.06,[[.029,0],[.04,.126],[.037,.126],[0,.099]],9,
    {tint:seed%2?ivory:blue,lm:1,noCast:true,fine:true,pc:true});
  const rib=(i:number,d:number,down=0):V3=>{
    const a=i*Math.PI/16, sag=Math.sin(Math.PI*(i%4)/4), span=d*r*(1-.054*sag*d);
    return [span*Math.cos(a),h-.29*d-.28*d*d-.061*sag*d-down,span*Math.sin(a)];
  };
  const rings=[.03,.22,.37,.52,.65,.76,.85,.93,1];
  for(let n=0;n<8;n++){
    const row=(d:number,fall=0)=>Array.from({length:5},(_,i)=>rib(n*4+i,d,fall*(.55+.45*Math.sin(i*Math.PI/4))));
    for(let i=1;i<rings.length;i++) {
      const stripe=cut===0 ? i%2===0 : cut===1 ? n%2===0 :
        cut===2 ? i===2 || i===6 || i===7 : i<=5 || i===8;
      k.grid("buntingCloth",[row(rings[i-1]),row(rings[i])],{tint:stripe?blue:ivory,lm:4});
    }
    k.grid("buntingCloth",[row(1),row(1,.125)],{tint:ivory,lm:3});
    const p=(d:number)=>rib(n*4,d,.02);
    k.tube("wood",[p(.02),p(.37),p(.65),p(.85),p(1)],.014,5,{tint:oak,lm:1,rot:true});
    k.tube("wood",[[0,h-.68,0],p(.52)],.012,4,{tint:oak,lm:1,rot:true});
    k.tube("cloth",rings.map(d=>rib(n*4,d)),.008,4,{tint:ivory,pc:true,fine:true,lm:1,noCast:true});
  }
}

// A sawn board between two points, its width measured across the seat.
function plank(k:Kit,a:V3,b:V3,width:number,thick:number,c:RGB,mat="drift") {
  const dy=b[1]-a[1], dz=b[2]-a[2], f=thick*.5/Math.hypot(dy,dz);
  const end=([x,y,z]:V3)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]):V3=>[x+width*.5*u,y-dz*f*v,z+dy*f*v]);
  const start=end(a),stop=end(b);
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    k.grid(mat,[[start[i],start[j]],[stop[i],stop[j]]],{flip:true,rot:true,tint:c,lm:3});
  }
  for(const [j,e] of [start,stop].entries()) k.grid(mat,[[e[0],e[1]],[e[3],e[2]]],{flip:j===1,tint:c,lm:1});
}

function chair(k:Kit,seed:number){
  const c:RGB=[.669,.619,.545], u=(i:number)=>mul(c,.88+((seed+i*3)%7)*.036);
  // Wide arms and low sloping runners. The front feet reach the sand on the downhill side.
  for(const s of [-1,1]){
    const x=s*.304;
    plank(k,[x,.386,-.32],[x,.015,.608],.052,.105,c);
    k.box("drift",x+s*.012,-.026,-.22,.058,.638,.096,{tint:u(3),lm:3});
    plank(k,[x+s*.012,.215,.183],[x+s*.012,.621,.33],.058,.083,u(1));
    k.box("drift",s*.344,.607,.012,.144,.041,.738,{lm:4,tint:u(4),skip:"",bevel:.007});
    for(const z of [-.22,.297]) k.lathe("steel",x,.647,z,[[.007,0],[.007,.002],[0,.003]],6,{tint:hex(P.ink),lm:1,fine:true,pc:true});
  }
  for(let i=0;i<7;i++){
    const z=-.296+i*.075;
    k.box("drift",0,.306-.4*z,z,.557,.028,.069,{tint:u(i),lm:3,skip:""});
  }
  k.box("drift",0,.579,.373,.669,.071,.052,{tint:c,lm:2,skip:""});
  k.box("drift",0,.184,.223,.60,.075,.05,{tint:c,lm:2,skip:""});
  for(let i=-3;i<=3;i++){
    const h=1.064-.012*i*i;
    plank(k,[i*.074,.215,.194],[i*.082,h,.194+.39*(h-.215)],.069,.029,u(i+4));
  }
}

// A reclining Adirondack with its footrest out. Keep the old seat height and back angle.
function recliner(k:Kit,seed:number){
  const c:RGB=[.71,.66,.58], u=(i:number)=>mul(c,.88+((seed+i*3)%7)*.036);
  for(const s of [-1,1]){
    const x=s*.313;
    plank(k,[x-s*.004,.249,-.536],[x-s*.004,.028,1.311],.067,.106,c);
    k.box("drift",x+s*.012,-.051,-.421,.061,.361,.089,{lm:2,tint:u(2)});
    // The feet rest at different levels on the slope. Keep the arms and seat fixed.
    k.box("drift",x+s*.012,-.044,.142,.061,.611,.089,{lm:2,tint:u(3)});
    plank(k,[x+s*.012,-.014,1.024],[x+s*.012,.588,.991],.056,.086,u(1));
    k.box("drift",s*.36,.562,.524,.156,.04,1.014,{lm:4,tint:u(4),skip:"",bevel:.007});
    k.box("drift",x,.216,.124,.06,.105,1.313,{lm:3,tint:c,skip:""});
  }
  k.box("trim",0,.233,-.51,.573,.073,.06,{tint:hex(seed%2?P.blue:P.white),lm:2,skip:"t"});
  for(let i=0;i<13;i++) k.box("drift",0,.306,-.502+i*.093,.574,.029,.087,
    {lm:3,tint:u(i),skip:"",off:[i*.181,seed*.39]});
  for(const [y,z] of [[.25,.693],[.414,.992]]) k.box("drift",0,y,z,.657,.081,.067,{lm:2,tint:c,skip:""});
  for(let i=-3;i<=3;i++){
    const t=1.09-.023*i*i;
    plank(k,[i*.074,.31,.711],[i*.081,.31+.47*t,.711+.60*t],.068,.034,u(i+4));
  }
}

export function shade(k:Kit,x:number,z:number,seed:number){
  k.at(x,groundY(x,z),z,seed*.67,()=>umbrella(k,seed));
  for (const s of [-1,1]) {
    const a=x+s*.95, b=z-.9;
    const extended=x===-6 || (s<0 ? x===3||x===76 : x===-64||x===31||x===42);
    if(extended) k.at(a,groundY(x,z),b,0,()=>recliner(k,seed+s));
    else k.at(a,groundY(a,b),b,0,()=>chair(k,seed+s));
  }
}

// A lookout above the east end of the beach. The ladder faces the water.
export function lookout(k:Kit,x:number,z:number){
  const paint=hex(P.white), red=hex(P.barn);
  k.at(x,groundY(x,z),z,.23,()=>{
    const front=(y:number)=>-.97+.32*y, rear=(y:number)=>.71-.24*y;
    const board=(u:number,y:number,v:number,w:number,h:number,d:number,tint=paint)=>
      k.box("trim",u,y,v,w,h,d,{tint,lm:3,skip:""});
    // The ladder stiles reach the arms. Both feet bite into the sloping sand.
    for(const s of [-1,1]){
      const a=s*.428;
      plank(k,[a,-.085,front(-.085)],[a,2.24,front(2.24)],.088,.102,paint,"trim");
      plank(k,[a,-.06,rear(-.06)],[a,1.61,rear(1.61)],.088,.102,paint,"trim");
      for(const d of [-1,1]) {
        const u=a+d*.066;
        plank(k,[u,.22,d<0?front(.22):rear(.22)],[u,1.51,d<0?rear(1.51):front(1.51)],.048,.081,ivory,"trim");
      }
      board(a,1.483,-.047,.118,.124,1.006);
      // A nearly upright back, joined to the platform, seat rails and arms.
      plank(k,[a,1.65,.093],[a,2.704,.197],.087,.083,paint,"trim");
      board(a,1.836,-.115,.096,.091,.582);
      board(a,2.24,-.092,.153,.049,.658);
    }
    for(let i=1;i<=5;i++){
      const y=i*.275;
      board(0,y-.052,front(y)-.048,.794,.052,.207);
      board(0,y-.05,front(y)-.159,.788,.044,.017,red);
    }
    for(let i=0;i<7;i++) board(0,1.607,-.47+i*.143,1.09,.043,.134);
    for(let i=0;i<5;i++) board(0,1.927,-.358+i*.11,.806,.04,.102,ivory);
    for(let i=0;i<4;i++) board(0,2.047+i*.163,.085+i*.016,.938,.133,.032,i===3?red:paint);
  });
}
