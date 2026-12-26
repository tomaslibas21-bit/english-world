// The clothes in Threads. A wool dress, a pullover and a rain jacket all fit the same linen form.
import { printFace } from "./r1-surfaces";
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type Draw } from "@/game/real/rooms/set";
import { form, loft, sleeve, type Ring } from "@/game/real/rooms/clothes";
import { soft } from "@/game/real/rooms/shapes";
import { plaque, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";

const P = Math.PI, ink = hex("#252529"), gray = hex("#78797a"), red = hex("#872f32"), yellow = hex("#dfad38");
const flax = hex("#cabb9d"), blue = hex("#51647b"), oat = hex("#e2d5be"), moss = hex("#62674b");
const B = { tint: C.brass, lm: 4 };
// Soft rolled edges, flatter where the next garment presses down. Keep the
// exposed shoulders even on the lower layers so that a turn can't open a gap.
export function folded(k: Kit,x:number,y:number,z:number,turn:number,tints:RGB[],
  o:{w?:number,d?:number,h?:number,mat?:string,knit?:ReturnType<RoomSet["pic"]>}={}) {
  const h=o.h??.034, mat=o.mat??"linen", w=o.w??.3, d=o.d??.24;
  k.at(x,y,z,turn,()=>tints.forEach((tint,i)=>{
    const top=i===tints.length-1, a=13*x+5*i+2*z+tints.length;
    const W=w*(top?.5:.49+.018*Math.sin(a)), D=d*(top?.5:.49+.02*Math.cos(a));
    const full=top && (o.knit || mat==="tartan"), r=Math.min(h*(full?.78:.41),.039);
    k.at(top?0:.009*Math.cos(a),i*h*.97,top?0:.006*Math.sin(a),top?0:.058*Math.sin(a),()=>{
      const edge=(q:number,height:number):V3[]=>{
        const row:V3[]=[];
        for(const [sx,sz] of [[1,-1],[-1,-1],[-1,1],[1,1]]) {
          const u=W-q, v=D-q, back=sx===sz, lift=height>0 && height<1;
          const point=(x:number,z:number)=>{
            const f=Math.sin(38*x+17*z+a);
            row.push([sx*x,h*height+(lift?.006*f:0),sz*(z+(lift?.004*f:0))]);
          };
          point(back?u-r:u,back?v:v-r);
          if(full) point(u-.28*r,v-.28*r);
          point(back?u:u-r,back?v-r:v);
          if(full && !back) point(0,v+.004);
        }
        row.push(row[0]); return row;
      };
      const knit=top?o.knit:undefined;
      const rim=edge(h*.31,1), base=edge(h*.26,0);
      const rows=knit?[base,edge(h*.06,.23),edge(h*.19,.39),edge(0,.68),edge(h*.1,.88),rim]:[base,edge(0,.46),rim];
      const tone=knit?[.4,.85,.39,1,.98,.91]:[.48,1,.91];
      k.grid(mat,rows,{tint,lm:11,pic:[i*.17,0,i*.17+(w+d)*5.2,h*2.6],
        cols:rows.flatMap((row,j)=>new Array(row.length*3).fill(tone[j]))});
      k.poly(knit?"pic":mat,[0,h,0],[1,0,0],[0,0,-1],
        rim.slice(0,-1).map(([X,,Z])=>[X,-Z]),[],{tint,lm:16,pic:knit??[0,0,w*2.6,d*2.6]});
    });
  }));
}

const rings = (a: number[][]): Ring[] => a.map(([y,w,d,f,z]) => ({ y,w,d,f,z }));

export function display(R: RoomSet, x: number, z: number, turn: number, style: "dress" | "sweater" | "jacket", tint: RGB) {
  const k = R.k;
  const coat = style === "jacket", knit = style === "sweater", mat = coat ? "linen" : "wool";
  const cloth = { tint, lm: 13 }, edge = { tint: mul(tint,.81), lm: 10 };
  form(k,x,z,turn,{ wood:C.walnut });
  k.at(x,0,z,turn,()=>{
    if (knit) loft(k, "wool", rings([[.23,.29,.26,.026],[.42,.27,.232,.023],[.743,.214,.165,.009],[.817,.18,.139,.002],[.937,.154,.118,.001]]),
      { tint:blue, lm:10, n:24, q:15, hem:.008 });
    const low = coat ? [[.65,.241,.179,.01],[.69,.238,.179,.008],[.88,.222,.16,.006],[1.06,.185,.14,.003]]
      : knit ? [[.844,.202,.152,.003],[.899,.204,.155,.003],[.934,.205,.152,.008],[1.06,.177,.133,.006]]
      : [[.235,.345,.302,.038],[.46,.307,.261,.033],[.79,.224,.177,.021],[.952,.179,.131,.009],[1.06,.143,.111,.002]];
    const top = [[1.155,.17,.128,.002,.003],[1.263,.188,.155,.002,.01],[1.36,.196,.13,.002,.005],[1.41,.2,.102],[1.446,.151,.078],[1.473,.076,.064]];
    loft(k,knit?"pic":mat,rings([...low,...top]),{...cloth,n:22,e:.96,hem:.01,q:12,
      front:knit?R.pic(.58,.65,cable,600,"cables"):undefined});
    for (const s of [-1,1]) {
      sleeve(k,mat,[[s*.127,1.389,0],[s*.188,1.355,0],[s*.213,1.26,.004],[s*.237,1.093,.012],[s*.253,.99,.028],[s*.258,.876,.059],[s*.253,.862,.066],[s*.25,.817,.07]],
        [.034,.062,.067,.054,.052,.054,.046,.044],[.055,.084,.085,.064,.066,.059,.054,.052],{...cloth,seg:13});
      sleeve(k,mat,[[s*.253,.862,.066],[s*.25,.818,.07]],[.047,.045],[.055,.053],{...edge,seg:12});
    }
    loft(k,mat,rings([[1.46,.089,.073],[1.48,.079,.065],[coat?1.542:1.494,.077,.064],[coat?1.543:1.495,.047,.044]]),{...edge,n:15,e:1});
    if (knit) {
      loft(k,mat,rings([[.837,.208,.161],[.9,.208,.16]]),edge);
      return;
    }
    // A row of brass snaps down the front, with a folded collar and a narrow belt on the dress.
    const facing = [...low.slice(coat?0:4),...top].map(([y,,d,,z])=>[y,d+(z||0)+.004]);
    k.grid("linen",facing.map(([y,z])=>[-.014,.014].map((x):V3=>[x,y,z])),edge);
    const buttonCount = coat?8:5;
    for (let i=0;i<buttonCount;i++) {
      const h = 1.392-i*(coat ? .094 : .073), j = facing.findIndex(([y])=>y>h);
      const [a,b]=facing[j-1], [c,d]=facing[j];
      soft(k,"brass",0,h-.007,b+(d-b)*(h-a)/(c-a)+.002,.014,.014,.008,{...B,e:1,seg:8,rows:4});
    }
    for (const s of [-1,1]) k.grid("linen",[
      [[s*.096,1.321,.14],[s*.056,1.355,.142],[s*.017,1.396,.123]],
      [[s*.105,1.36,.129],[s*.065,1.384,.129],[s*.015,1.413,.113]],
      [[s*.119,1.407,.096],[s*.068,1.43,.101],[s*.012,1.442,.093]],
      [[s*.066,1.488,.043],[s*.041,1.49,.059],[s*.008,1.493,.071]]
    ],{...edge,tint:mul(tint,.71)});
    if (coat) for (const s of [-1,1]) {
      const corners = (y:number,front:number):V3[]=>[[s*.064,y,front],[s*.158,y+.014,front-.036]];
      k.grid("linen",[corners(.739,.18),corners(.925,.16)],cloth);
      k.grid("linen",[corners(.888,.169),corners(.937,.165)],edge);
      soft(k,"brass",s*.109,.903,.153,.015,.015,.006,{...B,e:1,seg:8,rows:4});
    }
    if (!coat) {
      loft(k,"leather",rings([[1.041,.155,.121],[1.08,.156,.122]]),{tint:mul(tint,.68),n:16,e:1,lm:8});
      k.box("brass",0,1.04,.123,.064,.042,.008,{...B,bevel:.003});
      k.box("leather",0,1.047,.128,.048,.028,.004,{tint:mul(tint,.55),lm:4});
    }
  });
}

// The hooks are bent round the 25 mm brass bar. The shirts are cut a little shorter than the coats.
type Piece = "shirt" | "coat" | "jacket" | "dress" | "flannel" | "tee";
export function onHanger(R: RoomSet, x: number, y: number, z: number, turn: number, kind: Piece, tint: RGB, index: number) {
  const k = R.k;
  const dress = kind==="dress", long = dress || kind==="coat", tee = kind==="tee";
  const mat = kind==="flannel" ? "tartan" : long ? "wool" : "linen";
  const hem = -(long ? (dress ? 1.13 : 1.04) : kind==="jacket" ? .86 : .749) - (index*7%5)*.024, r = rng(index*71+91);
  const cloth = {tint,lm:9}, depth = .034+r()*.009, sleeveEnd = tee ? -.389 : -.78-r()*.08;
  k.at(x,y,z,turn,()=>{
    k.tube("brass",[[0,-.116,0],[0,-.04,0],[-.017,-.021,0],[-.021,0,0],[-.014,.011,0],[0,.015,0],[.016,.01,0],[.021,-.006,0]],.0028,5,B);
    k.tube("oak",[[-.2,-.164,0],[-.043,-.092,0],[.043,-.092,0],[.2,-.164,0]],.009,6,{tint:C.pine,lm:4});
    loft(k,mat,rings([[hem,dress?.286:.233,depth,.017],[hem+.037,dress?.285:.231,depth,.015],
      [hem*.64,dress?.214:.225,depth*.84,.006],[hem*.43,dress?.175:.222,depth*.74,.005],
      [-.231,.219,.026,.004],[-.152,.213,.026],[-.087,.071,.023],[-.083,.004,.004]]),
      {...cloth,n:8,hem:.013,e:.69,seed:index+1});
    for (const s of [-1,1]) {
      const sway = r()*.022, end = s*(.25+sway);
      sleeve(k,mat,[[.146*s,-.151,0],[.207*s,-.179,0],[.244*s,-.264,.005],[end+s*.014,sleeveEnd+.092,.009],[end,sleeveEnd+.047,.01],[end,sleeveEnd,.011]],
        [.026,.055,.052,.059,.052,.047],[.017,.034,.033,.036,.034,.033],{...cloth,seg:7});
      if (!tee) sleeve(k,mat,[[end,sleeveEnd+.047,.01],[end,sleeveEnd,.011]],[.055,.049],[.037,.035],{tint:mul(tint,.72),lm:8,seg:7});
      if (!tee) k.grid("linen",[[[s*.104,-.219,.025],[s*.004,-.124,.033]],[[s*.068,-.084,.018],[s*.003,-.085,.024]]],
        {tint:kind==="flannel"?C.fir:mul(tint,.9),lm:7});
    }
    if (!tee) {
      const strip = [[hem+.018,depth+.003],[-.47,depth*.84+.004],[-.22,.029],[-.102,.028]];
      k.grid("linen",strip.map(([h,d])=>[[-.011,h,d],[.011,h,d]]),{tint:kind==="flannel"?C.fir:mul(tint,.76),lm:6});
      if (index%4===0) for (let i=0;i<5;i++) {
        const h = -.208-.09*i, j = strip.findIndex(([y])=>y>h);
        const [a,b]=strip[j-1], [c,d]=strip[j];
        soft(k,"brass",0,h-.006,b+(d-b)*(h-a)/(c-a)+.001,.012,.012,.006,{...B,e:1,seg:6,rows:3});
      }
    }
    if (index%4===0) {
      const p = {tee:1999,shirt:3499,flannel:3499,dress:6999,jacket:5999,coat:12999}[kind];
      const pic = R.pic(.058,.081,plaque("Threads\n$"+(p/100).toFixed(2),"#f9efdc","#293037",
        {font:SERIF,size:.42,sub:.22,border:null}),1360,"tag-"+p);
      k.tube("linen",[[.277,sleeveEnd+.018,.025],[.318,sleeveEnd-.019,.023]],.001,4,{tint:oat,lm:2});
      for (const s of [1,-1]) k.rect("pic",[.318+s*.0006,sleeveEnd-.099,.023+.029*s],[0,0,-.058*s],[0,.081,0],{pic,lm:6});
    }
  });
}

// Clip a size tab to the rail. The two sides read the same from the two aisles.
function sizes(R: RoomSet, x: number, z: number) {
  const k = R.k;
  for (const [i,s] of ["S","M","L","XL"].entries()) {
    const a = x+(i-1.5)*.57;
    const pic = R.pic(.106,.075,plaque(s,"#f7ecd5","#22313c",{font:SERIF,border:null,size:.86,worn:0}),690,"size-"+s);
    k.box("brass",a,1.619,z,.014,.009,.087,B);
    for (const s of [1,-1]) {
      k.box("brass",a,1.545,z+s*.044,.116,.085,.009,{...B,bevel:.002,skip:""});
      k.rect("pic",[a-s*.053,1.55,z+s*.0495],[s*.106,0,0],[0,.075,0],{pic,lm:8});
    }
  }
}

export function racks(R: RoomSet) {
  const k = R.k;
  for (const [i,[x,z]] of [[-4,-1],[-4,2.5],[1,.5]].entries()) {
    // The legs and feet keep the footprint of the old rail.
    k.tube("brass",[[x-1.23,1.62,z],[x+1.23,1.62,z]],.0125,10,B);
    for (const Y of [.125,.238]) k.tube("brass",[[x-1.23,Y,z],[x+1.23,Y,z]],.014,9,B);
    for (const s of [-1,1]) {
      const a = x+s*1.23;
      k.tube("brass",[[a,.057,z],[a,1.69,z]],.018,10,B);
      k.tube("brass",[[a,.06,z-.286],[a,.06,z+.286]],.018,9,B);
      for (const sign of [-1,1]) {
        k.lathe("brass",a,0,z+sign*.262,[[.031,0],[.03,.024],[.02,.035],[.018,.057]],12,B);
        k.tube("brass",[[a,.06,z+sign*.216],[a,.26,z]],.009,7,B);
      }
      k.lathe("brass",a,1.591,z,[[.018,0],[.024,.006],[.025,.054],[.018,.061]],12,B);
      k.lathe("brass",a,1.68,z,[[.032,0],[.032,.014],[.018,.021],[.033,.048],[.023,.069],[0,.078]],12,B);
    }
    if (i!==1) sizes(R,x,z);
    if (i===1) {
      // The scarves double over the bar. Each loose end hangs to a different length.
      for (const [j,tint] of [red,gray,yellow,C.fir,C.cream].entries()) {
        const X = x-1.045+j*.245;
        const drape = [[.81,.041],[1.21,.022],[1.621,.018],[1.641,0],[1.621,-.018],[1.16,-.024],[.71,-.046]];
        // A short fringe under the ends.
        for (let i=0;i<16;i++) {
          const u = i/15, h = .71+.008*Math.cos(u*6+j)+j*.021, d = z-.046+.0107*Math.sin(u*19.2+j);
          const a = X+(u-.5)*.204+(h-1.6)*Math.sin(j)*.019;
          k.rect("linen",[a-.0024,h-.041,d],[.0048,0,0],[.003*Math.cos(i),.046,0],{tint:j===4?C.fir:tint,lm:4});
        }
        // Two woven borders on the heaviest wool. Follow the ridges of the
        // folds so the folds keep their depth against the shop window.
        const border=j===0||j===3;
        const cols=border?drape.flatMap(([y,d])=>Array.from({length:13},(_,n)=>{
          const inlay=j===0?n===2||n===10:n===1||n===3;
          const ridge=1+.25*(d>0?1:-1)*Math.sin(n*1.6+j)*Math.min(1,1.66-y);
          return mul(inlay?(j===0?flax:C.brass):tint,ridge*(n===0||n===12?.64:.97));
        }).flat()):undefined;
        k.grid(j===4?"tartan":"linen",drape.map(([y,d])=>Array.from({length:13},(_,n):V3=>[
          X+(n-6)*.017+(y-1.6)*Math.sin(j)*.019,y+(y<1?.008*Math.cos(n*.5+j)+j*.021:0),
          z+d+Math.max(1.6-y,0)*.012*Math.sin(n*1.6+j)])),{tint:j===4||border?[1,1,1]:j===2?hex("#c38d35"):tint,lm:13,cols});
      }
    }
    const items: [Piece,RGB][] = i===2
      ? [["flannel",oat],["flannel",C.chalk],["shirt",C.chalk],["shirt",gray],["coat",flax],["coat",oat],["coat",C.putty],["coat",flax],["jacket",moss],["jacket",C.fir],["jacket",C.fir],["coat",moss],["coat",ink],["jacket",C.navy],["coat",gray],["coat",oat],["dress",blue],["dress",ink],["dress",red],["dress",red]]
      : i===1 ? [["tee",C.chalk],["tee",gray],["tee",ink],["flannel",oat],["flannel",C.chalk],["jacket",ink],["jacket",C.navy],["jacket",yellow]]
      : [["coat",ink],["jacket",C.navy],["shirt",blue],["jacket",C.fir],["jacket",moss],["coat",moss],["shirt",C.chalk],["shirt",hex("#d9aaa6")],["shirt",blue],["flannel",C.chalk],["flannel",oat],["jacket",C.navy],["coat",gray],["coat",ink],["coat",C.walnut],["coat",flax],["coat",oat],["coat",flax]];
    const start = i===1?.19:-1.095;
    for (const [j,[kind,tint]] of items.entries()) {
      const X = x+start+(1.095-start)*j/(items.length-1)+.01*Math.sin(j*1.32);
      onHanger(R,X,1.62,z,P/2-.245+Math.sin(j*1.34)*.067,kind,tint,j);
    }
  }
}

// A flannel shirt on the front table, with a folded collar and a row of pearl buttons.
export function flannel(k: Kit, x: number, y: number, z: number, turn: number, tint: RGB, checked: boolean, n: number) {
  const mat = checked ? "tartan":"linen", q = {tint,lm:14};
  k.at(x,y,z,turn,()=>{
    folded(k,0,0,0,0,Array.from({length:n},()=>tint),{w:.309,d:.307,h:.041,mat});
    const top = .041*(1+.97*(n-1));
    k.box(mat,0,top-.001,0,.03,.004,.279,{...q,tint:mul(tint,.85),bevel:.001,skip:"b"});
    for (const Z of [-.045,.013,.071,.129]) k.lathe("gloss",0,top+.003,Z,[[.006,0],[.006,.002],[0,.003]],9,{tint:C.cream,lm:3,pc:Z===-.045});
    const a = -.083;
    soft(k,"linen",0,top-.001,a,.117,.006,.097,{tint:mul(tint,.25),e:1,seg:16,rows:4,lm:5});
    for (const s of [-1,1]) {
      const at = (u: number,h: number,b: number): V3 => [s*u,top+h,a+b];
      const collar=[[at(.013,.003,-.05),at(0,.036,-.042)],[at(.066,.001,-.034),at(.052,.037,-.026)],
        [at(.077,.002,.013),at(.051,.031,.011)],[at(.046,.002,.085),at(.002,.016,.035)]];
      k.grid(mat,collar,{...q,flip:s<0});
      // The upright band lines the fold when seen over the shoulder.
      k.grid("linen",collar.map(([,p])=>[p,[p[0],top,p[2]]]),
        {tint:mul(tint,.48),flip:s<0,lm:8});
    }
    k.box("linen",0,top+.003,-.114,.038,.002,.019,{tint:C.cream,lm:4});
  });
}

// A pair of shoes on the wall shelves. The same last fits a leather shoe and a canvas sneaker.
export function shoes(R: RoomSet, x: number, y: number, z: number, turn: number, tint: RGB, sport: boolean) {
  const k=R.k;
  // Follow the last around each shoe. The welt and stitches wrap the toe
  // on the same rings as the leather, with a herringbone tape on the canvas pair.
  const upper=R.pic(.42,.123,(g,w,h)=>{
    const rand=rng(31);
    g.fillStyle="#edeae6"; g.fillRect(0,0,w,h);
    for(let i=0;i<9600;i++){
      g.fillStyle=i%2?"rgba(70,50,33,.13)":"rgba(255,255,255,.52)";
      g.fillRect(w*rand(),h*rand(),sport?.9:1.75,sport?3:1.23);
    }
    const edge=(t:number)=>{
      const toe=Math.cos(t*Math.PI*2);
      return h*(.455+.075*toe+.092*Math.cos(t*4*Math.PI));
    };
    g.fillStyle="#8b7967";g.fillRect(0,h*.93,w,h*.07);
    for(let i=0;i<w;i++){
      const v=edge(i/w);
      g.fillStyle="#716050";g.fillRect(i,v,1,h*.023);
      if(i%9<6) {
        g.fillStyle="#fff";g.fillRect(i,v+h*.04,1,h*.02);
        g.fillStyle="#654f3f";g.fillRect(i,v+h*.062,1,h*.016);
        g.fillRect(i,h*.879,1,h*.019);
      }
    }
    if(sport) {
      for(const x of [.1,.425,.595,.926]) {
        g.strokeStyle="#afaeaa";g.lineWidth=.021*w;
        g.beginPath();g.moveTo(x*w,.45*h);g.lineTo((x-.044)*w,.94*h);g.stroke();
      }
    }
  },1370,sport?"canvas-toe":"leather-welt");
  const sole = sport?C.cream:hex("#392e28"), lace = sport?(tint===C.chalk?C.iron:C.cream):mul(tint,.46);
  k.at(x,y,z,turn,()=>{
    for (const s of [-1,1]) k.at(s*.064,0,s*.01,s*.055,()=>{
      const section = (Y: number, a: number, b: number, dz: number): V3[]=>Array.from({length:13},(_,i)=>{
        const t = -i*P/6, v = Math.sin(t);
        return [a*Math.cos(t)*(1+.23*v),Y,b*v+dz];
      });
      const base = sport?.024:.016;
      k.grid("rubber",[section(0,.049,.138,0),section(base,.052,.142,0)],{tint:sole,lm:8});
      k.grid(sport?"linen":"leather",[section(base,.052,.142,0),section(base+.025,.05,.135,0),section(base+.045,.047,.122,-.009),
        section(base+.081,.042,.08,-.053),section(base+.096,.039,.064,-.07),section(base+.097,.031,.055,-.071)],{tint,lm:10});
      const shoe=k.pieces[k.pieces.length-1];
      printFace(shoe,upper,sport?"pic":"pic-gloss");
      shoe.o.tint=mul(tint,1.12);
      k.grid("linen",[section(base+.097,.031,.055,-.071),section(base+.044,.001,.002,-.071)],{tint:mul(tint,.19),lm:3});
      // The laces rest across the sloping tongue.
      const rise = (z:number) => base+.095-z*.423;
      k.grid("linen",[-.005,.027,.059].map((z)=>[[-.023,rise(z)-.012,z],[0,rise(z)+.001,z],[.023,rise(z)-.012,z]]).reverse() as V3[][],
        {tint:mul(tint,.72),lm:6});
      for (let j=0;j<4;j++) {
        const Z = .003+j*.014, h = rise(Z);
        k.tube("linen",[[-.026,h-.015,Z],[0,h+.003,Z+.001],[.026,h-.016,Z+.003]],.0028,4,{tint:lace,lm:3});
      }
    });
  });
}

// The back pocket and double rows of stitching on folded jeans.
const pocket: Draw = (g,w,h)=>{
  const r = rng(301);
  g.fillStyle="#445b74"; g.fillRect(0,0,w,h);
  for (let i=0;i<w*h/9;i++) {
    g.fillStyle = r()>.5?"rgba(12,21,26,.17)":"rgba(235,240,240,.12)";
    g.fillRect(r()*w,r()*h,2,1.1);
  }
  g.fillStyle="#3a526a"; g.strokeStyle="#daad6e"; g.lineWidth=w*.004;
  g.setLineDash([w*.011,w*.007]);
  for (const m of [0,.018]) {
    g.beginPath(); g.moveTo(w*(.205+m),h*(.265+m)); g.lineTo(w*(.824-m),h*(.247+m));
    g.lineTo(w*(.773-m),h*(.759-m)); g.lineTo(w*.512,h*(.874-m));
    g.lineTo(w*(.26+m),h*(.77-m)); g.closePath();
    if (!m) g.fill();
    g.stroke();
  }
  for(const y of [.109,.128,.312,.33]) {
    g.beginPath(); g.moveTo(y<.3?0:w*.225,h*y); g.lineTo(y<.3?w:w*.8,h*(y-.016)); g.stroke();
  }
  g.fillStyle="#b88556"; g.fillRect(w*.56,h*.013,w*.31,h*.09);
  g.fillStyle="#4a2a19"; g.font="italic bold "+h*.077+"px "+SERIF;
  g.textAlign="center"; g.fillText("Threads",w*.715,h*.083,w*.28);
};
export function jeans(R:RoomSet,x:number,y:number,z:number,turn:number) {
  const k = R.k;
  k.at(x,y,z,turn,()=>{
    folded(k,0,0,0,0,[ink,gray,blue],{w:.34,d:.308,h:.054});
    k.rect("pic",[-.148,.1603,.131],[.296,0,0],[0,0,-.262],{lm:14,pic:R.pic(.296,.262,pocket,920,"jeans")});
  });
}

// The customer side of the counter. A rewards card and the three ways to get a receipt.
export function checkout(R: RoomSet, x: number, y: number, z: number) {
  const k = R.k;
  const code: Draw = (g,w,h)=>{
    const r = rng(33);
    g.fillStyle="#fbf4df"; g.fillRect(0,0,w,h);
    g.textAlign="center"; g.fillStyle="#252d3a"; g.font="bold "+h*.123+"px "+SERIF;
    g.fillText("Rewards",w/2,h*.147,w*.9);
    const step = w*.74/21;
    for (let j=0;j<21;j++) for (let i=0;i<21;i++) {
      const d = Math.min(Math.max(Math.abs(i-3),Math.abs(j-3)),Math.max(Math.abs(i-17),Math.abs(j-3)),Math.max(Math.abs(i-3),Math.abs(j-17)));
      if (d<2 || d===3 || (d>4&&r()<.46)) g.fillRect(w*.13+i*step,h*.202+j*step,step+.25,step+.25);
    }
    g.font="bold "+h*.079+"px "+SERIF; g.fillText("Scan to join",w/2,h*.94,w*.93);
  };
  const pic = R.pic(.123,.164,code,1630);
  k.at(x,y,z,-.112,()=>{
    k.box("oak",0,0,0,.138,.016,.063,{tint:C.oak,lm:8,bevel:.004});
    for (const s of [1,-1]) k.rect("pic",[-.0615*s,.015,.001*s],[.123*s,0,0],[0,.164,-.019],{pic,lm:9});
  });
  const receipt: Draw = (g,w,h)=>{
    g.fillStyle="#192e3d"; g.fillRect(0,0,w,h);
    g.textAlign="center"; g.fillStyle="#fff7e2"; g.font="bold "+h*.217+"px "+SERIF;
    g.fillText("Receipt",w/2,h*.26,w*.97);
    for(const [i,t] of ["Print","Email","Gift"].entries()){
      const X = w*(.195+i*.305);
      g.fillStyle=i===0?"#496e68":"#435569";
      g.fillRect(X-w*.139,h*.405,w*.278,h*.44);
      g.fillStyle="#fff7e2"; g.font="bold "+h*.174+"px "+SERIF;
      g.fillText(t,X,h*.679,w*.237);
    }
  };
  k.at(x-.261,y,z-.025,.06,()=>{
    k.box("lacquer",0,0,0,.144,.012,.097,{tint:ink,lm:7,bevel:.003});
    k.box("lacquer",0,.012,0,.04,.095,.025,{tint:ink,lm:4,bevel:.003});
    const rows = (w:number,y:number,d:number,h:number,b:number):V3[][]=>[[[-w,y,d],[w,y,d]],[[-w,y+h,d-b],[w,y+h,d-b]]];
    k.grid("lacquer",rows(.111,.04,.069,.101,.072),{tint:ink,lm:7});
    k.grid("lacquer",rows(.111,.04,.0685,.101,.072),{tint:ink,lm:7,flip:true});
    k.grid("pic-lit",rows(.103,.047,.065,.087,.062),{pic:R.pic(.206,.107,receipt,1400),tint:[.68,.7,.71],lm:.4,noCast:true});
  });
}

// Twisted cables on ribbing, drawn once for the pullovers and folded wool.
const cable: Draw = (g,w,h)=>{
  const random = rng(153);
  g.fillStyle="#dfdfdf"; g.fillRect(0,0,w,h);
  const yarn = (x:number,y:number,n:number,l:number,light:number)=>{
    const shade = g.createLinearGradient(x-n*.5,0,x+n*.5,0);
    for (const [at,v] of [[0,light*.74],[.35,light*1.07],[.61,light],[1,light*.76]]) {
      const t = Math.round(v); shade.addColorStop(at,"rgb("+t+","+t+","+t+")");
    }
    g.fillStyle=shade;g.fillRect(x-n*.5,y,n,l);
  };
  const n = w/70;
  for(let i=0;i<70;i++) yarn((i+.5)*n,0,n,h,215+random()*17);
  for(const x of [.2,.35,.5,.65,.8]) {
    const a = w*.023,b = w*.052;
    for(let i=-1;i<=h/(2*b);i++) for(const s of [-1,1]) {
      const y = i*b*2;
      for(const [width,col] of [[1.03,"#9b9b9b"],[.89,"#b8b8b8"],[.72,"#d4d4d4"],[.41,"#f1f1f1"]] as const){
        g.lineWidth=a*width; g.strokeStyle=col; g.beginPath();
        g.moveTo(x*w-s*a,y);
        g.bezierCurveTo(x*w-s*a,y+b*.51,x*w+s*a,y+b*.48,x*w+s*a,y+b);
        g.bezierCurveTo(x*w+s*a,y+b*1.51,x*w-s*a,y+b*1.48,x*w-s*a,y+2*b);
        g.stroke();
      }
    }
  }
  g.lineWidth = Math.max(1,w*.0025);
  for(let i=0;i<w*h/9;i++){
    const x = w*random(), y = h*random();
    g.strokeStyle=random()<.5?"rgba(255,255,255,.43)":"rgba(32,32,32,.14)";
    g.beginPath(); g.moveTo(x,y); g.lineTo(x+n*.31,y+n*.66); g.stroke();
  }
  // Raglan seams and the dark inside of the neck. The ribbing and size tab
  // sit above it, so they also read across the table at a low angle.
  g.save();
  g.scale(w,h);
  for(const s of [-1,1]) {
    g.beginPath(); g.moveTo(.5+s*.18,.24);
    g.quadraticCurveTo(.5+s*.33,.3,.5+s*.55,.72);
    g.strokeStyle="rgba(64,64,64,.55)"; g.lineWidth=.016; g.stroke();
    g.setLineDash([.009,.006]); g.strokeStyle="#fff"; g.lineWidth=.005; g.stroke(); g.setLineDash([]);
  }
  g.beginPath(); g.ellipse(.5,.244,.193,.165,0,0,2*P);
  const neck=g.createLinearGradient(0,.1,0,.4);
  neck.addColorStop(0,"#363636"); neck.addColorStop(1,"#919191");
  g.fillStyle=neck; g.fill(); g.restore();
};
export function sweaterStack(R:RoomSet,x:number,y:number,z:number,turn:number,tints:RGB[],w=.403,d=.288,h=.056,side=0) {
  const k=R.k, top=h*(1+.97*(tints.length-1)), tint=tints[tints.length-1];
  const knit=R.pic(.42,.28,cable,1120,"cables");
  k.at(x,y,z,turn,()=>{
    folded(k,0,0,0,0,tints,{w,d,h,mat:"woolRug",knit});
    const W=w-.62*h, D=d-.62*h+.008, a=-D*.256;
    const rib=(u:number,v:number,Y:number)=>Array.from({length:21},(_,j):V3=>{
      const t=j*P/10;
      return [W*u*Math.cos(t),top+Y,a+D*v*Math.sin(t)];
    });
    k.grid("woolRug",[rib(.174,.132,.001),rib(.183,.148,.014),rib(.224,.211,.001)],
      {tint:mul(tint,.74),lm:14,shade:Array.from({length:21},(_,i)=>i%2?.55:1.22)});
    k.rect("linen",[-.021,top+.001,a+.002],[.042,0,0],[0,0,-.021],{tint:C.cream,lm:5});
    k.rect("linen",[-.014,top+.002,a-.006],[.028,0,0],[0,0,-.004],{tint:C.navy,lm:3});
    // Leave one sleeve across the chest on the shop samples. Start under
    // the side fold, roll over it and tuck the ribbed end down to the wool.
    if(!side) return;
    const cuff=R.pic(.12,.31,(g,w,h)=>{
      g.scale(w,h);
      g.fillStyle="#dedede"; g.fillRect(0,0,1,1);
      for(let i=0;i<32;i++) {
        g.fillStyle=i%2?"#fafafa":"#b9b9b9";
        g.fillRect(i/32,0,.016,.195);
        g.fillStyle="rgba(90,90,90,.18)"; g.fillRect(i/32,.21,.012,.79);
      }
      for(const y of [.04,.08,.19]) {
        g.fillStyle="#737373"; g.fillRect(0,y,1,.014);
        g.fillStyle="#eeeeee"; g.fillRect(0,y+.014,1,.008);
      }
    },1080,"wool-cuff");
    const path=[[.46,-.018,-.015,.057],[.51,.002,-.015,.059],[.47,.026,0,.06],
      [.35,.031,.047,.061],[.18,.023,.14,.054],[.02,.024,.195,.049],[-.008,.021,.206,.043],
      [-.142,.018,.218,.042],[-.148,.001,.218,.041]];
    const across=[1,.94,.64,.24,-.26,-.67,-.94,-1];
    k.grid("pic",path.map(([X,Y,Z,b],j)=>across.map((u):V3=>[
      side*(X*w+(j>2?u*.009:0)),top+Y-(j>1&&j<8?.014*u**6:0)+.002*Math.cos(8*u+j),Z*d+u*b])),
      {pic:cuff,tint,lm:15,flip:side<0,shade:[.31,.63,1,.89,1,.92,.72,.3]});
  });
}

// The braid goes round a long straight centre. Each turn adds the same width, even at the ends.
export function runner(k:Kit) {
  const end = .644, radius = .936, n = 24;
  const row = (r:number):V3[]=>{
    const point = (i:number,s:number):V3 => [-1.5+s*r*Math.cos(i*P/n),.004,.556+s*(end+r*Math.sin(i*P/n))];
    return [1,-1].flatMap(s=>Array.from({length:n+1},(_,i)=>point(i,s))).concat([point(0,1)]);
  };
  const path = [0,.16,.34,.54,.73,.863,radius];
  const uvs:number[]=[];
  for(const r of path) {
    const circumference = 2*P*radius+end*4;
    for(const s of [0,1]) for(let i=0;i<=n;i++) uvs.push(9.6*(s/2+i*P*radius/n/circumference),1.145*r);
    uvs.push(9.6,1.145*r);
  }
  k.grid("braid",path.map(row),{tint:[.55,.59,.63],lm:14,noCast:true,uvs});
}
