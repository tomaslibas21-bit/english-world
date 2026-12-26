import type { Build } from "@/game/real/far/build";
import { gable } from "@/game/real/far/houses";
import { CHURCH, H, MILPAS, shoreAt } from "@/game/real/far/plan";
import { rng, type RGB, type V3 } from "@/game/real/kit";

const ivory:RGB=[.94,.935,.88],slate:RGB=[.12,.154,.18],iron:RGB=[.032,.044,.055];

function steeple(b:Build) {
  const {x,z,rot}=CHURCH;
  b.at(x,H(x,z),z,rot,()=>{
    b.box(0,-2.5,0,13,3,28,"block",[.76,.75,.73]);
    b.box(0,.5,-2,11,8.5,22,"plaster",ivory);
    b.at(0,0,-2,Math.PI/2,()=>gable(b,11,5.5,9,4.2,"tin",slate,"plaster",ivory,.38));
    for(const s of [-1,1]) for(let i=0;i<5;i++){
      const v=-10+4*i;
      b.quad([5.51*s,2,v+s],[5.51*s,2,v-s],[5.51*s,7.5,v-s],[5.51*s,7.5,v+s],
        "win1",ivory,[.75,.95],[0,0,1,1]);
    }
    b.box(0,.49,9.25,4.8,14.01,4.5,"plaster",ivory);
    for(const s of [-1,1]) {
      const x=3.88*s;
      b.box(x,2.1,9.05,1.58,4.7,.16,"plaster",slate,{skip:"n"});
      b.box(x,1.9,9.18,1.98,.2,.29,"plaster",ivory,{skip:"n"});
      b.box(x,2.1,9.18,.106,4.7,.09,"plaster",ivory,{skip:"n"});
      b.box(x,4.4,9.18,1.58,.12,.09,"plaster",ivory,{skip:"n"});
      b.box(s*2.15,.5,11.58,.34,13.97,.24,"plaster",ivory,{skip:"n"});
      b.box(s*.61,.5,11.55,1.16,3.54,.18,"plaster",[.141,.053,.041],{skip:"n"});
    }
    b.box(0,4.07,11.71,3.33,.29,.71,"plaster",ivory,{skip:"n"});
    b.box(0,8.77,11.62,5.04,.24,.52,"plaster",ivory,{skip:"n"});
    // The clock is a dark disc with two white hands, just visible down the street.
    const rim=(i:number):V3=>[1.41*Math.cos(i*Math.PI/8),11.82+1.41*Math.sin(i*Math.PI/8),11.56];
    for(let i=0;i<16;i+=2) b.quad([0,11.82,11.56],rim(i),rim(i+1),rim(i+2),"plaster",iron);
    b.bar([0,11.82,11.62],[.64,12.41,11.62],.1,"plaster",ivory);
    b.bar([0,11.82,11.62],[-.99,12.48,11.62],.095,"plaster",ivory);
    b.box(0,14.5,9.25,5.21,.35,4.9,"plaster",ivory,{skip:""});
    b.box(0,14.85,9.25,3.8,4.32,3.8,"plaster",ivory);
    for(let i=0;i<4;i++) b.at(0,14.85,9.25,i*Math.PI/2,()=>{
      b.box(0,.52,1.92,1.73,3.25,.04,"plaster",iron,{skip:"n"});
      for(let j=1;j<=6;j++) b.box(0,.57+.44*j,2.01,1.68,.112,.14,"plaster",ivory,{skip:"n"});
    });
    b.box(0,19.17,9.25,4.37,.39,4.37,"plaster",ivory,{skip:""});
    b.lathe(0,19.56,9.25,[[2.1,0],[1.84,.85],[1.8,3.2],[1.96,3.5],[1.57,4.8],[.08,14.8]],8,"plaster",ivory);
    b.bar([0,34.3,9.25],[0,36.4,9.25],.09,"plaster",iron);
    b.bar([-.62,35.86,9.25],[.64,35.86,9.25],.082,"plaster",iron);
  });
}

// A small light on the headland. A keeper's cottage sits lower, to the lee.
function point(b:Build) {
  const x=340,z=-192,y=H(x,z),r=rng(507);
  b.at(x,y,z,0,()=>{
    b.lathe(0,0,0,[[4,-3],[3.5,.81],[3.23,1.07],[2.21,15],[2.69,15.46],[2.69,15.7]],12,"plaster",ivory);
    b.lathe(0,15.7,0,[[2.81,0],[2.81,.38],[1.64,.42],[1.64,2.9],[1.97,2.96],[.32,4.12],[0,4.99]],10,"plaster",iron);
    b.lathe(0,16.56,0,[[1.664,0],[1.664,1.57]],10,"plaster",[.9,.605,.277]);
    for(let i=0;i<8;i++) b.at(0,0,0,i*Math.PI/4,()=>{
      b.bar([0,16.1,1.69],[0,18.64,1.69],.094,"plaster",iron);
      if(!(i%2)) b.box(0,7,2.82,.74,1.57,.14,"plaster",iron);
    });
  });
  const a=355,c=-182;
  b.at(a,H(a,c),c,-.51,()=>{
    b.box(0,-2,0,11,6,7,"plaster",ivory);
    gable(b,5.5,3.5,4,2.55,"tin",[.4,.102,.056],"plaster",ivory,.28);
    b.box(-3.3,5,0,.92,2.58,.81,"brick",[1,1,1]);
  });
  for(let i=0;i<60;i++) {
    const u=295+1.53*i,v=shoreAt(u)+r()*7.8,h=.63+2.35*r(),w=2.2+3.46*r();
    b.at(u,H(u,v)-.35,v,r()*6,()=>b.lathe(0,0,0,[[w,-2],[w*.87,.35*h],[w*.38,h],[0,1.04*h]],5,"slab",[.73,.79,.875]));
  }
}

// Low, uneven courses follow the ground on either side of the pasture gates.
function walls(b:Build,pc:boolean) {
  const r=rng(3121);
  for(const [x,z,w,d,a] of MILPAS) {
    const C=Math.cos(a),S=Math.sin(a);
    const at=(u:number,v:number):V3=>{
      const X=x+C*u+S*v,Z=z-S*u+C*v;
      return [X,H(X,Z),Z];
    };
    for(const side of [-1,1]) {
      const n=Math.ceil(w/(pc?3.5:6));
      for(let j=0;j<n;j++){
        if(j===Math.floor(n/2)&&side===-1) continue;
        const A=at(-w/2+w*j/n,side*(d/2+.63)),B=at(-w/2+w*(j+1)/n,side*(d/2+.63));
        const tone=.61+r()*.31;
        b.at((A[0]+B[0])/2,Math.min(A[1],B[1])-.39,(A[2]+B[2])/2,a,()=>{
          const h=1.09+Math.abs(A[1]-B[1])+.18*r();
          b.box(0,0,0,w/n,h,.76,"block",[tone,tone,tone*.96]);
          if(pc) b.box(.02,h,0,w/n-.07,.19,.68,"slab",[tone,.81,.82]);
        });
      }
    }
  }
}

// The old pasture wall at the end of Main Street. The stones are chipped
// at the corners, long ones across the top. The meadow lies at -.14.
function pasture(b:Build,pc:boolean) {
  const r=rng(509);
  b.at(-114.2,-.14,-8,Math.PI/2,()=>{
    for(const s of [-1,1]) {
      for(let j=0;j<4;j++) {
        const n=pc?[11,13,14,9][j]:[7,9,8,7][j],w=8.4/n;
        const edge=(i:number)=>s*(1.93+(i===0?0:i===n?8.4:w*(i+.33*(r()-.5))));
        let u=edge(0);
        for(let i=0;i<n;i++) {
          const v=edge(i+1),y=j*.202,h=j===3?.135+.083*r():.202,jitter=r(),back=.303-j*.02+.026*jitter;
          // The next course must sit behind the 12 mm bevel. Keep the rear face in place.
          const d=.314-j*.02+.004*jitter;
          const tone=.61+.34*r(),c:RGB=[tone*.98,tone,tone*1.065];
          const l=Math.min(u,v),a=Math.max(u,v),cut=.024+.046*r();
          const A:V3=[l,y,d],B:V3=[a,y,d],C:V3=[a-cut,y+h,d-.012],D:V3=[l+cut,y+h,d-.012];
          b.quad(A,B,C,D,"slab",c,[.56,.86]);
          const E:V3=[a-cut,y+h,-back],F:V3=[l+cut,y+h,-back];
          b.quad(D,C,E,F,"slab",c);
          if(!i || i===n-1) {
            b.quad(B,[a,y,-back],E,C,"slab",c,[.49,.72]);
            b.quad([l,y,-back],A,D,F,"slab",c,[.49,.72]);
          }
          u=v;
        }
      }
      b.box(s*6.13,-.04,0,8.396,.758,.384,"block",[.32,.36,.33]);
      b.box(1.812*s,0,0,.222,1.31,.229,"planks",[.71,.68,.59]);
      b.box(1.812*s,1.31,0,.23,.054,.24,"planks",[.78,.74,.66]);
    }
    const wood:RGB=[.76,.7,.62];
    for(const u of [-1.62,1.62]) b.box(u,.184,0,.122,.954,.075,"planks",wood,{skip:""});
    for(const y of [.22,.49,.76,1.03]) b.box(0,y,.067,3.376,.098,.058,"planks",wood,{skip:""});
    b.bar([-1.57,.246,0],[1.57,1.065,0],.059,"planks",wood);
    for(const y of [.244,1.075]) b.box(-1.65,y,.113,.52,.048,.036,"plaster",iron,{skip:""});
    b.box(1.71,1,.113,.27,.078,.041,"plaster",iron,{skip:""});
  });
}

export function country(b:Build,pc:boolean) {
  steeple(b); point(b); walls(b,pc); pasture(b,pc);
}
