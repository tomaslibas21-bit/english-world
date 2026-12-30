import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { SIGNS, board } from "@/game/real/town/parts";
import { SURF_CHALKBOARD, SURF_SCHOOL_SIGN } from "../../../content/surf-signs";
import { HARBOR_SURF, SURF_SPOT } from "../../world/surf";
import { SURF_FLOOR } from "@/game/real/town/plan";
import { PAINT as P, gable, sign } from "./house";

// Harbor Surf at the west end of the beach. The hut, the counter and the places of the boards
// are the game's own (world/surf.ts). The floor lies level with the walk behind it.
const white=hex(P.white), teal=hex("#2f6f70"), pale=hex("#c9ab80"), rope=hex("#dcc79f"), dark:RGB=[.035,.037,.041];
const { shack, counter } = HARBOR_SURF, FLOOR=SURF_FLOOR.y;
const sand = (z:number) => .03+Math.min(0,z+66.3)*.014;

const unit=(a:V3):V3=>{ const l=Math.hypot(...a); return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/** A board from its tail at `foot` along `way`; `up` is the side of the deck. */
function surfboard(k:Kit,foot:V3,way:V3,up:V3,L:number,W:number,T:number,c:RGB,stripe:RGB,blunt=.5) {
  const D=unit(way), S=unit(cross(D,up)), N=cross(S,D), n=20;
  const half=(t:number)=>W/2*Math.min(1,Math.sin(Math.PI*Math.min(1,.08+t*1.05)*.5)**.6)*Math.sqrt(Math.max(0,1-Math.max(0,(t-.42)/.58)**(2+blunt*2)));
  const at=(t:number,u:number,h:number):V3=>{
    const w=half(t)*u, r=.052*(2*t-1)**2*L*.42+(t>.86?(t-.86)**2*2.1:0), e=T/2*h*(1-Math.abs(u)**3.4)*Math.min(1,.25+7*t*(1-t));
    return [0,1,2].map(i=>foot[i]+D[i]*t*L+S[i]*w+N[i]*(r+e+T/2)) as V3;
  };
  const row=(j:number,h:number,list:number[])=>list.map(u=>at(j/n,u,h));
  const wide=[-1,-.78,-.4,0,.4,.78,1];
  k.grid("gloss",Array.from({length:n+1},(_,j)=>row(j,1,wide)),{tint:c,lm:5});
  k.grid("gloss",Array.from({length:n+1},(_,j)=>row(j,-1,wide)),{tint:mul(c,.94),lm:3,flip:true});
  k.grid("trim",Array.from({length:n+1},(_,j)=>row(j,1.05,[-.035,.035])),{tint:stripe,lm:2,noCast:true});
  k.grid("trim",[.62,.66,.70].map(t=>wide.map(u=>at(t+.03*u*u,u,1.06))),{tint:stripe,lm:2,noCast:true});
  for(const u of [-.42,0,.42]) { // the fins
    const a=at(.075+.03*(u===0?0:1),u,-1), b=at(.15+.03*(u===0?0:1),u,-1), h=u===0?.12:.085;
    const c1=[0,1,2].map(i=>a[i]-N[i]*h-D[i]*.012) as V3;
    for(const f of [false,true]) k.grid("gloss",[[a,b],[c1,[0,1,2].map(i=>c1[i]+D[i]*.02) as V3]],{tint:dark,lm:1,flip:f,fine:true});
  }
}
/** A sea kayak on the sand, bow along `yaw`: hull, deck and the open cockpit with its seat. */
function kayak(k:Kit,x:number,z:number,yaw:number,c:RGB) {
  const L=3.35, n=18, w=(t:number)=>.335*Math.sin(Math.PI*Math.min(1,Math.max(.02,t)))**.72, y=(t:number)=>.17*Math.abs(2*t-1)**3.2;
  k.at(x,sand(z)-.015,z,yaw,()=>{
    const p=(t:number,a:number,h:number):V3=>[(t-.5)*L,y(t)+h,w(t)*a], hull=[[0,0],[.62,.018],[.96,.12],[1,.205],[.93,.235]];
    for(const s of [-1,1]) k.grid("gloss",hull.map(([a,h])=>Array.from({length:n+1},(_,i)=>p(i/n,a*s,h))),{tint:c,lm:4,flip:s<0});
    const hole=(t:number)=>Math.max(0,1-((t-.47)/.15)**2)**.5*.62;
    for(const s of [-1,1]) k.grid("gloss",[1,.5,0].map(q=>Array.from({length:n+1},(_,i)=>{ const t=i/n, a=hole(t)+(.93-hole(t))*q; return p(t,a*s,.235+.055*(1-a*a)); })),{tint:mul(c,1.05),lm:4,flip:s>0});
    const ring=(r:number,h:number):V3[]=>Array.from({length:21},(_,i)=>{ const a=i/20*Math.PI*2, t=.47+.15*r*Math.cos(a); return [(t-.5)*L,y(t)+.262+h,-w(.47)*.62*r*Math.sin(a)]; });
    k.grid("rubber",[ring(1.05,.0),ring(1.05,.028),ring(.95,.03),ring(.93,-.02),ring(.86,-.16),ring(0,-.19)],{tint:dark,lm:3});
    k.box("rubber",-.33,.13,0,.09,.25,.36,{tint:[.05,.052,.055],lm:2,bevel:.03,skip:""});
    for(const t of [.09,.91]) k.tube("rope",[p(t,-.2,.3),p(t+(t<.5?-.03:.03),0,.33),p(t,.2,.3)],.008,5,{tint:rope,lm:1});
    paddle(k,[-.95,.345,.05],[.95,.35,.12]);
  });
}
function paddle(k:Kit,a:V3,b:V3) {
  const d=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]), s=unit(cross(d,[0,1,0]));
  k.tube("rubber",[a,b],.016,7,{tint:dark,lm:2});
  for(const [q,e] of [[a,-1],[b,1]] as [V3,number][]) {
    const r=(t:number,w:number):V3[]=>[-1,0,1].map(u=>[q[0]+d[0]*e*t+s[0]*u*w,q[1]+d[1]*e*t+(u?.0:.012),q[2]+d[2]*e*t+s[2]*u*w]);
    for(const f of [false,true]) k.grid("gloss",[r(-.03,.018),r(.06,.075),r(.24,.095),r(.37,.06),r(.42,.012)],{tint:hex("#d8e2dd"),lm:2,flip:f});
  }
}
/** A wetsuit on its hanger; `s` its size, `t` the colour of its arms. */
function suit(k:Kit,x:number,y:number,z:number,s:number,t:RGB) {
  k.at(x,y,z,Math.PI/2,()=>{
    k.tube("steel",[[0,.09,0],[.03,.115,0],[0,.14,0],[0,.0,0]],.005,5,{tint:[.4,.4,.4],lm:.6,fine:true});
    k.box("wood",0,-.03,0,.38*s,.03,.03,{tint:pale,lm:1,skip:""});
    const body:[number,number,number][]=[[-.05,.2,.05],[-.16,.21,.06],[-.42,.165,.055],[-.62,.17,.055]];
    const ring=([h,w,d]:[number,number,number]):V3[]=>Array.from({length:13},(_,i)=>{ const a=-i/12*Math.PI*2; return [Math.cos(a)*w*s,h*s,Math.sin(a)*d*s]; });
    k.grid("rubber",[...body].reverse().map(ring),{tint:dark,lm:4});
    for(const e of [-1,1]) {
      k.tube("rubber",[[e*.17*s,-.08*s,0],[e*.235*s,-.27*s,.01],[e*.225*s,-.56*s,.012]],(q)=>(.056-.017*q)*s,8,{tint:t,lm:3});
      k.tube("rubber",[[e*.085*s,-.6*s,0],[e*.095*s,-.92*s,.01],[e*.09*s,-1.2*s,.014]],(q)=>(.075-.028*q)*s,8,{tint:dark,lm:3});
    }
    k.box("trim",0,-.31*s,.057*s,.11,.05,.004,{tint:white,lm:1,fine:true,skip:"b"});
  });
}

export function harborSurf(k:Kit) {
  // ---- the floor: boards across, on joists that show above the sand
  const F=SURF_FLOOR, r=rng(412), n=22, step=(F.z1-F.z0)/n;
  k.box("drift",(F.x0+F.x1)/2,-.08,F.z0+.05,F.x1-F.x0,FLOOR+.045,.09,{tint:[.62,.55,.47],lm:4,skip:"b"});
  for(let i=0;i<n;i++) { const g=.86+r()*.3; k.box("drift",(F.x0+F.x1)/2,FLOOR-.036,F.z0+(i+.5)*step,F.x1-F.x0,.036,step-.011,{tint:[g*.98,g*.93,g*.86],lm:6,skip:"b",off:[r()*4,r()*3]}); }
  for(const x of [F.x0+.03,F.x1-.03]) k.box("drift",x,-.08,(F.z0+F.z1)/2,.06,FLOOR+.043,F.z1-F.z0,{tint:[.62,.55,.47],lm:3,skip:"b"});
  // a step down to the sand, wide enough for two boards
  k.box("hammered",-99.8,-.06,-67.58,2.9,.135,.4,{lm:5,bevel:.02});

  k.at(shack.x,FLOOR,shack.z,Math.PI,()=>{ // (from here on x runs to the west, z out to sea)
    const w=shack.w, d=shack.d, top=shack.eave-.02, X=w/2-.09, Z=d/2-.09;
    for(const x of [-X,X]) {
      for(const z of [-Z,Z]) k.box("trim",x,-.12,z,.16,top+.12,.16,{tint:white,lm:5});
      k.box("trim",x,top-.17,0,.12,.17,d-.1,{tint:white,lm:4,skip:""});
    }
    for(const z of [-Z,Z]) k.box("trim",0,top-.17,z,w-.1,.17,.12,{tint:white,lm:4,skip:""});
    // closed at the back and half way along both sides, clapboard outside, bare boards inside
    k.at(0,0,-Z-.02,Math.PI,()=>{ k.rect("clapboard",[-w/2+.1,-.1,.05],[w-.2,0,0],[0,top-.05,0],{tint:teal,lm:7}); });
    k.rect("drift",[-w/2+.1,-.02,-Z+.02],[w-.2,0,0],[0,top-.1,0],{lm:7,tint:[1.02,.95,.86]});
    for(const s of [-1,1]) {
      const y=1.68, l=d/2-.05;
      k.at(s*(X+.0),0,0,s*Math.PI/2,()=>{ k.rect("clapboard",s>0?[.08,-.1,.05]:[-l-.0,-.1,.05],[l-.08,0,0],[0,y+.1,0],{tint:teal,lm:6});
        k.box("trim",s>0?.08+(l-.08)/2:-l+(l-.08)/2,y-.02,0,l,.05,.15,{tint:white,lm:3,skip:""}); });
      k.at(s*X,0,0,-s*Math.PI/2,()=>k.rect("drift",s>0?[-l,-.02,.01]:[.08,-.02,.01],[l-.08,0,0],[0,y,0],{lm:5,tint:[1,.93,.84]}));
    }
    k.at(w/2,0,d/2,Math.PI/2,()=>gable(k,d,w,top,shack.ridge-shack.eave+.42,{roof:"cedar",mat:"clapboard",paint:"#3f7a79",over:.3}));
    // the name over the counter, a wave painted under it; a life ring in the gable
    sign(k,0,top-.03,2.9,.42,SURF_SCHOOL_SIGN.en,P.cream,P.pine,d/2+.115);
    k.at(0,top+.72,d/2+.02,0,()=>{ for(let q=0;q<8;q++) k.tube("gloss",Array.from({length:4},(_,i):V3=>{ const a=(q+i/3)*Math.PI/4; return [.24*Math.cos(a),.24*Math.sin(a),.06]; }),.056,9,{tint:q%2?hex("#c8452f"):white,lm:3}); });

    // ---- the counter, its boards upright, a thick top of driftwood
    const cz=-(counter.z-shack.z), cw=counter.w;
    k.box("trim",0,0,cz,cw,counter.top-.06,counter.d,{tint:teal,lm:7});
    for(let i=0;i<17;i++) k.box("trim",-cw/2+.09+i*(cw-.18)/16,.1,cz+counter.d/2+.012,.165,counter.top-.22,.024,{tint:mul(teal,.94+((i*7)%5)*.05),lm:4,bevel:.005,skip:"nb",off:[i*.3,0]});
    k.box("trim",0,0,cz+counter.d/2+.014,cw+.02,.1,.03,{tint:white,lm:3,skip:"nb"});
    k.box("drift",0,counter.top-.06,cz+.02,cw+.24,.06,counter.d+.24,{lm:9,bevel:.014,skip:"",tint:[1.1,1.02,.92]});
    // what lies on it: a jar of wax, sun cream, a clipboard, the bell
    const T=counter.top;
    k.with({fine:true},()=>{
      k.lathe("gloss",1.18,T,cz+.02,[[0,0],[.075,0],[.078,.02],[.078,.15],[.062,.17],[.062,.18],[.055,.18],[.055,.03],[0,.03]],14,{tint:hex("#cfe0dc"),lm:2});
      for(let i=0;i<5;i++) k.box("gloss",1.18+.034*Math.cos(i*1.9),T+.03+.028*i,cz+.02+.034*Math.sin(i*1.9),.055,.028,.055,{tint:hex(["#f2e7c9","#e9a9a0","#a9d3cf","#f0d27f","#d9e6d5"][i]),lm:1,skip:""});
      for(const [i,x] of [.86,.75].entries()) k.lathe("gloss",x,T,cz-.05+.05*i,[[0,0],[.028,0],[.028,.11],[.012,.13],[.012,.15],[0,.15]],10,{tint:hex(i?"#e8a53a":"#f4f0e4"),lm:1});
      k.at(-.62,T,cz+.0,.24,()=>{ k.box("wood",0,0,0,.24,.012,.33,{tint:hex("#8a6a42"),lm:3}); k.box("cloth",.0,.012,.01,.21,.004,.29,{tint:white,lm:2}); k.box("steel",0,.012,-.15,.07,.014,.03,{tint:[.6,.6,.6],lm:1}); });
      k.lathe("lampBrass",-1.2,T,cz+.04,[[.07,0],[.07,.008],[.015,.014],[.012,.05],[.058,.056],[.05,.085],[.012,.105],[0,.115]],14,{tint:hex(P.brass),lm:1});
    });

    // ---- the prices on slate, on the back wall to the right of who stands behind the counter
    const S=SURF_CHALKBOARD, bx=-1.24, bz=-Z+.05, by=1.0;
    k.box("wood",bx,by-.04,bz,1.92,1.36,.04,{tint:pale,lm:5,bevel:.008,skip:"n"}); k.rect("plain",[bx-.9,by,bz+.0215],[1.8,0,0],[0,1.28,0],{tint:[.055,.062,.064],lm:4});
    const row=(y:number,h:number,text:string,w0=1.7)=>{ const q=k.place([bx,by+y,bz+.024]); SIGNS.push({p:q.p,rot:q.rot,w:w0,h,text,bg:"#363d3f",fg:"#f3ecdc",edge:"#363d3f",font:"sans"}); };
    row(1.18,.15,S.rates.en,1.5); [S.board,S.paddle,S.kayak,S.kayak2,S.snorkel].forEach((q,i)=>row(1.02-i*.145,.125,q.en)); row(.27,.12,S.beginner.en); row(.1,.1,S.weather.en);
    // ---- wetsuits on a rail, boards standing in the corner, vests
    k.tube("steel",[[.35,1.86,-Z+.32],[2.12,1.86,-Z+.32]],.016,7,{tint:[.45,.46,.47],lm:2}); for(const x of [.42,2.05]) k.tube("steel",[[x,1.86,-Z+.32],[x,1.86,-Z+.03]],.012,6,{tint:[.45,.46,.47],lm:1});
    [["#c8452f",1],["#2f6f70",.94],["#23262b",1.03],["#e0a03a",.86],["#3d5f86",.9]].forEach(([c,s],i)=>suit(k,.56+i*.27,1.72,-Z+.32,s as number,hex(c as string)));
    surfboard(k,[1.72,.0,-Z+.62],[.02,1,-.16],[0,.16,1],2.02,.53,.062,hex("#efe7d6"),hex("#2f6f70"));
    for(const [i,c] of ["#e07b35","#d9b23c"].entries()) k.at(-2.18,1.02-.0,-.35-.34*i,Math.PI/2,()=>{ for(const s of [-1,1]) k.box("cloth",s*.088,-.02,.02,.15,.5,.09,{tint:hex(c),lm:3,bevel:.03,skip:""}); k.box("rubber",0,.14,.05,.35,.03,.05,{tint:dark,lm:1,skip:""}); k.box("wood",0,.5,0,.05,.03,.12,{tint:pale,lm:1,skip:""}); });
  });

  // ---- outside: the rack with two boards, two paddleboards on the walk, the kayak on the sand
  const [[ax,az],[bx,bz],[cx,cz]]=SURF_SPOT.boards, y=sand(az);
  for(const h of [.2,1.17]) k.box("drift",ax,y+h,az,2.42,.085,.09,{lm:3,skip:"",tint:[.95,.88,.8]});
  for(const s of [-1.12,1.12]) { k.box("drift",ax+s,y-.12,az,.12,1.45,.13,{lm:3,tint:[.95,.88,.8]}); k.tube("drift",[[ax+s,y+.98,az+.05],[ax+s,y-.05,az+.62]],.04,6,{lm:2,rot:true}); }
  // Keep the baked pieces in their original order and light-map slots, but
  // separate their draws so the lesson can borrow one board, fins and all.
  for(const [kind,s,L,W,c,t] of [["long",-.47,2.74,.58,"#f1e8d5","#d97a35"],["short",.46,1.98,.52,"#2f7f7c","#f1e8d5"]] as const)
    k.with({part:"surf-"+kind},()=>surfboard(k,[ax+s,y,az-.34],[.03,1,.2],[0,.2,-1],L,W,.07,hex(c),hex(t)));
  for(const [dx,a,L,W,c,t,up] of [[-.46,.12,2.85,.79,"#2f7f7c","#f1e8d5",.0],[.44,-.1,2.7,.77,"#f0e6d2","#2f7f7c",.12]] as [number,number,number,number,string,string,number][]) {
    const dir:V3=[Math.sin(a),0,-Math.cos(a)]; surfboard(k,[bx+dx-dir[0]*L/2,.195+up,bz+1.05-dir[2]*L/2],dir,[0,1,0],L,W,.105,hex(c),hex(t),1);
    for(const q of [-.85,.85]) k.box("drift",bx+dx+dir[0]*q,.152,bz+1.05+dir[2]*q,.95,.045+up,.09,{lm:2,tint:[.8,.72,.62]});
  }
  paddle(k,[bx-1.02,.3,bz+2.1],[bx-.86,.3,bz+.35]);
  kayak(k,cx,cz,.39,hex("#e2ab37"));

  // A loose orange ring painted on the sloping sand at the prompt. Sample
  // the existing sand patch's light at each point, without repacking it.
  const start = SURF_SPOT.start;
  const on = k.pieces.find(p => p.mat === "sand" && p.wide === 2 && p.pos[0] <= start.x && p.pos[3] >= start.x);
  if (on) {
    const ring = (radius:number):V3[] => Array.from({length:49}, (_,i) => {
      const a = i * Math.PI / 24, x = start.x + radius * Math.cos(a), z = start.z + radius * Math.sin(a);
      return [x, (z + 68.5) * .024 + .009, z];
    });
    k.grid("trim", [ring(.62),ring(.84)], {part:"surf-start", tint:hex("#fa822c"), noCast:true});
    const p = k.pieces.pop()!;
    for (let i=0; i<p.pos.length / 3; i++) {
      p.st[2*i] = (p.pos[3*i] - on.pos[0]) / (on.pos[3] - on.pos[0]);
      p.st[2*i+1] = (on.pos[2] - p.pos[3*i+2]) / (on.pos[2] - on.pos[on.pos.length-1]);
    }
    k.loose.push({p,on});
  }

  // The orange mark at the end of the beach. The rider sees the wave run past it.
  const m=SURF_SPOT.crestMarker; k.tube("drift",[[m.x,-1.1,m.z],[m.x,m.y+.1,m.z]],.06,8,{lm:2,rot:true}); k.box("trim",m.x,m.y-.2,m.z,.09,.42,.86,{tint:hex("#dd7b31"),lm:4,bevel:.01,skip:""}); k.box("trim",m.x,m.y-.05,m.z,.106,.12,.876,{tint:white,lm:3,skip:""});

  // ---- the finger-post for Slate Cove, where the walk ends
  k.at(-108.5,0,-61.5,Math.PI/2,()=>{
    for(const x of [-1.42,1.42]) k.box("drift",x,-.1,0,.13,2.95,.13,{lm:4,tint:[.72,.62,.52]});
    board(k,0,1.42,2.9,1.02,{text:"Old Stone Ring",sub:"Lookout & Cave  ·  On Foot",bg:"#5a4633",fg:"#f6ecd6",edge:"#3f3226",font:"serif"},.09);
    k.box("cedar",0,2.72,.0,3.3,.05,.34,{lm:3,skip:""});
    k.at(0,0,0,Math.PI,()=>k.box("drift",0,1.42,.0,3.02,1.14,.04,{lm:3,tint:[.7,.6,.5],skip:"n"}));
  });
}
