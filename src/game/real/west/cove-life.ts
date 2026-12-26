// The quiet end of the headland. This all goes away with the cove group. The same
// stage clock drives the sea, the birds' wing beats and the insects over the asters.
import * as THREE from "three";
import { Kit, rng, type RGB, type V3 } from "../kit";
import { type Look, MORE } from "../materials";
import { SEE } from "../see";
import { hex } from "../street";
import { bend } from "../town/swell";
import { asters, ledges, paintCove } from "./cove-green";

type Mats = (name: string) => THREE.Material;
const plumage = "coveFeather";
MORE[plumage] = { surf: "plain", two: true, env: .18, rough: 1.35, bump: .05, more: { key: plumage } };
const TAU = Math.PI*2;
const ease = THREE.MathUtils.smoothstep;

// A section across the bird, from tail to bill. The back is lighter than the belly.
function breast(k: Kit, tint: RGB, segments: number, rings: [number,number,number,number][], x=0) {
  const cols: number[] = [];
  k.grid(plumage, rings.map(([z,y,w,h]) => Array.from({length:segments+1}, (_,i): V3 => {
    const a=TAU*i/segments, b=Math.sin(a), g=.83+.19*b;
    cols.push(g,g,g);
    return [x+Math.cos(a)*w,y+b*h,z];
  })), { tint, cols });
}

// The joints are at the ankle, shoulder and base of the neck. Use folded primaries
// while resting. In flight the long black wingtips open into a fan.
function* bird(k: Kit, small: boolean, phone: boolean) {
  const n=phone ? 8 : 12, white=hex(small ? "#d4ad7e" : "#faf7ef"), grey=hex(small ? "#8f603d" : "#939da9");
  const black=hex(small ? "#493221" : "#29282a"), bill=hex(small ? "#5d452e" : "#f7b428");
  const feet=hex(small ? "#806142" : "#d59368");
  k.with({part:"body"}, () => {
    breast(k,white,n,[[-.267,.237,.008,.009],[-.16,.22,.076,.059],[-.04,.214,.108,.096],
      [.07,.219,.114,.111],[.137,.234,.087,.089],[.17,.264,.04,.05],[.175,.28,.001,.001]]);
    breast(k,grey,n,[[-.231,.246,.035,.01],[-.11,.265,.093,.052],[.01,.282,.1,.047],[.092,.296,.04,.019]]);
    const tip = small ? .43 : .25;
    k.grid(plumage, [[[-.052,.24,-.153],[.052,.24,-.153]],[[-.086,tip,-.351],[.086,tip,-.351]]], { tint: small ? black : white });
    if (small) for (let j=0; j<4; j++) {
      const z=-.335+j*.033, y=tip-(.351+z)*.95;
      k.rect(plumage,[-.068,y+.005,z],[.136,0,0],[0,-.013,.014],{tint:grey});
    }
  });
  k.with({part:"head"}, () => {
    breast(k,white,n,[[-.097,.058,.008,.014],[-.061,.05,.058,.078],[-.005,.045,.072,.089],
      [.045,.057,.068,.071],[.09,.064,.043,.039],[.103,.063,.01,.012]]);
    breast(k,bill,phone ? 5 : 8,[[.068,.064,.032,.024],[.137,.064,.02,.018],
      [small ? .158 : .184,.059,.013,.018],[small ? .166 : .198,.045,.002,.003]]);
    if (small) breast(k,grey,n,[[-.09,.085,.02,.025],[-.033,.108,.07,.046],[.049,.109,.066,.034],[.093,.082,.026,.014]]);
    for (const s of [-1,1]) {
      const eye = small ? .015 : .009;
      breast(k,hex("#191510"),6,[[.027-eye,.084,.001,.001],[.027,.084,eye,eye],[.027+eye,.084,.001,.001]],s*.063);
      if (small) k.tube(plumage,[[s*.061,.098,.067],[s*.075,.11,.015],[s*.06,.106,-.063]],.009,4,{tint:hex("#f1ddb2")});
      else k.tube(plumage,[[s*.014,.051,.157],[s*.011,.052,.175]],.005,4,{tint:hex("#bc4620")});
    }
  });
  yield;
  k.with({part:"legs"}, () => {
    for (const s of [-1,1]) {
      const x = s*.042;
      k.tube(plumage,[[x,0,0],[x,-.077,-.026],[x,-.155,.017]],.009,5,{tint:feet});
      for (let q=-1;q<2;q++) k.tube(plumage,[[x,-.155,.017],[x+.026*q,-.159,.062-.014*Math.abs(q)]],.006,4,{tint:feet});
    }
  });
  for (const s of [-1,1]) {
    k.with({part:small ? "body" : "fold"}, () => {
      breast(k,grey,n,[[-.25,.25,.013,.018],[-.143,.238,.035,.051],[-.015,.247,.037,.064],[.063,.256,.013,.021]],s*.081);
      breast(k,black,6,[[-.339,.252,.007,.004],[-.223,.248,.023,.028],[-.163,.257,.012,.019]],s*.069);
      if (small) for (let j=0;j<3;j++)
        k.tube(plumage,[[s*.113,.22+.019*j,-.06],[s*.102,.215+.019*j,-.172]],.005,4,{tint:white});
    });
    if (small) continue;
    k.with({part:s>0?"right":"left"}, () => {
      const chord = (d: number,y: number,f: number,b: number): V3[] =>
        [[s*d,y,b],[s*d,y+.034,(f+b)/2],[s*d,y,f]];
      k.grid(plumage,[chord(0,0,.03,-.214),chord(.18,.012,-.02,-.26),
        chord(.376,.021,.063,-.194),chord(.497,0,.051,-.144)],{tint:grey});
      for (let j=0; j<7; j++) {
        const d=.53+.13*Math.cos(j*.39), z=.044-j*.03;
        k.grid(plumage,[[[s*.389,.018,z-.047],[s*.389,.018,z]],
          [[s*d,-.009,z-.135],[s*(d+.009),-.009,z-.105]]],{tint:j<4 ? black : grey});
      }
    });
  }
  yield;
}

function* perch(group: THREE.Group,mats: Mats,look: Look,x: number,y: number,z: number,id: number) {
  const small=id===0, k=new Kit();
  yield* k.during({noCast:true},bird(k,small,look.tier==="phone"));
  const body=yield* k.making(mats);
  yield;
  body.name=small ? "cove-wren" : "cove-gull-"+id;
  const joints: Record<string,THREE.Object3D>={};
  for (const o of body.children) joints[o.name.split("#")[1]]=o;
  const origin=new THREE.Vector3(x,y-.004,z);
  body.scale.setScalar(small ? .31 : id===2 ? .93 : 1);
  group.add(body);
  // Climb out toward the open water, circle offshore while the walker stays, then
  // brake into the original perch. All displacements are relative to the ledge.
  const path = (...points: V3[]) => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  // The bird beside the low beach must clear the boulders above the main cave.
  const climb=id===3 ? 1.65 : 0;
  const out=path([0,0,0],[2,1.87+.65*climb,-1.23],[5,4.36+climb,-6.8],
    [5,6.6+.5*climb,-14],[0,6.92,-21],[-7,7,-24]);
  // The western bird starts low, behind a shelf twelve metres above the water.
  // Bank inside that shelf on the way back and gain height before crossing the rocks.
  const home=path([-7,7,-24],[-11.5,10,-21],[-9,10.5,-11],[-5,7.88,-4],[-1.42,3.54,.72],[0,0,0]);
  const pos=new THREE.Vector3(), pace=new THREE.Vector3();
  let launch=Infinity, returning=Infinity, last=-1;
  function pose(clock: number, distance: number) {
    if (clock===last) return;
    last=clock;
    if (!small && distance<4.8+.28*id && launch===Infinity) launch=clock+.07*id;
    const age=clock-launch, circle=age-4, elapsed=clock-returning;
    if (elapsed>4.5) launch=returning=Infinity;
    const flying=age>0 && elapsed<4.5;
    let yaw=small ? 1.7 : 1.98+.24*id, pitch=0, bank=0, open=0, beat=0;
    pos.set(0,0,0);
    if (flying) {
      open=ease(age,0,.22)*(1-ease(elapsed,4.06,4.41));
      if (circle<0) {
        const u=(age/4)**1.17;
        out.getPoint(u,pos); out.getTangent(u,pace);
      } else if (elapsed<0) {
        const a=circle*TAU/7;
        pos.set(-7-9*Math.sin(a),7+Math.sin(2*a),-33+9*Math.cos(a));
        pace.set(-Math.cos(a),.22*Math.cos(2*a),-Math.sin(a));
        if (distance>7.5 && returning===Infinity) returning=clock+(Math.ceil(circle/7)*7-circle);
      } else {
        const u=Math.min(1,elapsed/4.15);
        home.getPoint(u,pos); home.getTangent(u,pace);
      }
      yaw=Math.atan2(pace.x,pace.z);
      pitch=-.39*pace.y-.51*ease(elapsed,3.33,4.03);
      bank=-.26*ease(age,.6,2.4)*(1-ease(elapsed,1,3.4));
      const effort=Math.max(1-ease(age,1.3,3.2),ease(elapsed,2.73,3.82));
      beat=.15+Math.sin(age*TAU*(3.46+id*.14))*(.08+effort*.83);
    }
    const t=clock+.82*id, head=(.68*Math.sin(t*2.7)+.29*Math.sin(t*.81))*(1-open);
    body.position.copy(origin).add(pos);
    if (small) {
      const hop=Math.max(0,1-Math.abs(t%5.1-2.7)*6);
      body.position.y+=.072*hop;
      yaw+=.5*Math.sin(1.23*t);
    }
    body.rotation.set(pitch,yaw,bank,"YXZ");
    joints.head.position.set(0,.29-.047*open,.116+.047*open);
    joints.head.rotation.set(.055*Math.sin(4*t)+.47*Math.max(0,Math.sin(t*1.83)-.8)*5*(1-open),head,0,"YXZ");
    joints.legs.position.set(0,.16,.002); joints.legs.rotation.x=1.31*open;
    if (!small) {
      joints.fold.scale.setScalar(Math.max(.0001,1-ease(open,.03,.49)));
      joints.fold.position.y=.246*(1-joints.fold.scale.y);
      for (const s of [-1,1]) {
        const wing=s>0 ? joints.right : joints.left;
        wing.position.set(.079*s,.268,.058);
        wing.rotation.set(.04,s*(1-open)*1.24,s*beat,"YXZ");
        wing.scale.setScalar(Math.max(.0001,open));
      }
    }
    for (const part of body.children) part.updateMatrix();
    body.updateMatrixWorld(true);
  }
  pose(look.time.value,Infinity);
  for (const part of body.children) {
    const mesh=part as THREE.Mesh;
    mesh.geometry.computeBoundingSphere();
    // Keep an offshore bird updating when the camera is back at its empty perch.
    if (!small) mesh.geometry.boundingSphere!.radius=50;
    mesh.onBeforeRender=(_r,_sc,camera) => {
      const me=SEE.me.value;
      const d=me.x<1e5 ? Math.hypot(me.x-x,me.y-z) : Math.hypot(camera.position.x-x,camera.position.z-z);
      pose(look.time.value,d);
    };
  }
  yield;
}

// A bee backs away, hovers, then drops to the next flower head.
function* bees(group: THREE.Group,mats: Mats,look: Look) {
  for (let j=0; j<asters.length; j++) {
    const [x,z,h] = asters[j], k = new Kit();
    const ink=hex("#241e16"), gold=hex("#e99d17");
    k.with({noCast:true}, () => {
      breast(k,ink,6,[[-.019,0,.001,.001],[-.009,0,.008,.008],[.011,0,.007,.007],[.017,0,.001,.001]]);
      for (const q of [-.011,.002]) breast(k,gold,6,[[q,0,.0083,.0083],[q+.006,0,.0085,.0085]]);
      for (const s of [-1,1]) {
        k.grid(plumage,[[[0,.006,0],[0,.006,.007]],[[s*.019,.012,-.015],[s*.021,.015,-.004]]],{tint:hex("#eee6d4")});
      }
    });
    const m=(yield* k.making(mats)).children[0] as THREE.Mesh;
    m.name="cove-bee-"+j; group.add(m);
    const hover = () => {
      const t=look.time.value*1.95+j*5.25, move=ease(Math.sin(t),-.85,.83);
      const a=move*.24-.1+.03*Math.sin(5.3*t);
      m.position.set(x+a,0.111+h*.75+move*(1-move)*.52+.033*Math.sin(t*7.13),z+.11*Math.cos(t*1.12));
      m.rotation.set(.31+.26*Math.cos(t*3),t+.71*Math.sin(t*3.2),.18*Math.cos(23*t));
      m.updateMatrix(); m.updateMatrixWorld(true);
    };
    hover(); m.onBeforeRender=hover;
    yield;
  }
}

// Breakers follow the town's swell (town/swell.ts). The front arrives at the ledge
// at phase pi/2. Only crests with a strong long wave behind them send water over it.
// Droplets follow a parabola. The finer spray spreads and blows inland as it falls.
MORE.coveSpray = {
  surf:"plain", bump:0, rough:1.55, env:.12,
  more: {
    key:"coveSpray", head:"varying float vMist;", alb:"alb = vec3(.81,.90,.96);",
    edit(sh) {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          uniform float uTime;
          attribute vec4 spray;
          attribute vec2 drift;
          varying float vMist;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float age = mod(1.36*uTime-spray.x, 6.2831853)/1.36;
          float strong = smoothstep(.20,.80,sin(spray.y*.69-(uTime-age)*.46));
          float t = max(0.,age-drift.y);
          float up = spray.z * (.75+.25*strong);
          float h = (up-4.91*t)*t;
          float diameter = spray.w*(1.+t*1.1);
          vMist = strong * smoothstep(.05,.4,t) * (1.-smoothstep(.72,2.4,t));
          vMist *= mix(.78,.21,smoothstep(.05,.36,spray.w));
          vec2 offset = uv-.5;
          transformed.xy -= offset*.1;
          transformed += vec3(t*drift.x+.61*t*t,h,.17*t+.34*t*t);
          transformed += (vec3(offset*vec2(1.,1.4),0.)*mat3(viewMatrix))*diameter;
          if (vMist < .002) transformed.y = -10.;`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
        vec2 puff = vMapUv-.5;
        float foam = 1.-smoothstep(.03,.49,length(puff));
        diffuseColor.a = vMist*foam*(.51+.99*mn(vMapUv*9.+vW.xy*3.));
        #include <opaque_fragment>`);
    }
  }
};
function* spray(group: THREE.Group,mats: Mats,phone: boolean) {
  const k=new Kit(), r=rng(70231), p: number[]=[], wind: number[]=[];
  // Follow the seaward lip of each shelf. Starting farther inland hides the fan
  // behind the vertical face until only the last few drops clear it.
  for (const [x,z,speed] of [[-150.44,-73.85,13.8],[-154.1,-75.52,16.3],[-161.75,-76.82,17.1]]) {
    const front=z*.62+bend(x,z)-Math.PI/2;
    for (let i=0; i<(phone ? 90 : 172); i++) {
      const px=x+(r()-.5)*2.1, pz=z+(r()-.5)*.81;
      const d=i%3 ? .042+.091*r() : .37+.63*r();
      const v=speed*(.57+r()*.5), dx=r()*4.6-2.3, delay=.38*r();
      k.rect("coveSpray",[px-.05,.05,pz],[.1,0,0],[0,.1,0],{pic:[0,0,1,1],noCast:true});
      for (let j=0; j<4; j++) { p.push(front,x,v,d); wind.push(dx,delay); }
      if (i%32===31) yield;
    }
  }
  const m=(yield* k.making(mats)).children[0] as THREE.Mesh;
  m.geometry.setAttribute("spray",new THREE.Float32BufferAttribute(p,4));
  m.geometry.setAttribute("drift",new THREE.Float32BufferAttribute(wind,2));
  m.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-156,7,-73),17);
  const material=m.material as THREE.Material;
  material.transparent=true; material.depthWrite=false;
  group.add(m);
  yield;
}

export function* coveLife(group: THREE.Group, k: Kit, mats: Mats, look: Look) {
  yield* paintCove(mats);
  const homes: [number,number][] = [[-135.46,-58.56],[-135.67,-65.89],[-140.33,-54.39]];
  const rock=yield* ledges(k,homes);
  yield;
  for (let i=0; i<homes.length; i++) yield* perch(group,mats,look,homes[i][0],rock[i],homes[i][1],i+1);
  const [cap]=yield* ledges(k,[[-119.5,-52.17]],true);
  yield;
  yield* perch(group,mats,look,-119.5,cap,-52.17,0);
  yield* bees(group,mats,look);
  yield* spray(group,mats,look.tier==="phone");
}
