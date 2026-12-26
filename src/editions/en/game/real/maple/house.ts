import { display } from "./display";
// Look at the house from the street. x runs to the right, y up, z out of the wall.
// Dimensions of an opening are to the cut in the siding. The casing overlaps it.
import type { Kit, RGB, V3, PieceOpts } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/parts";

export const PAINT = {
  white: "#f6f1e7", cream: "#e5d6bb", blue: "#536c7d", sage: "#829080", barn: "#934337",
  pine: "#233e34", green: "#304a40", ink: "#20292c", black: "#1c2123", navy: "#233348",
  brass: "#d7a353", gilt: "#efce91", walnut: "#623925", wine: "#642e34", copper: "#c76532",
};
const P = PAINT, white = hex(P.white), brass = hex(P.brass), both = [-1, 1], natural: RGB = [1,1,1];
type Point = [number, number];
export type Siding = "clapboard" | "cedar" | "redbrick" | "granite" | "hammered";
export interface Finish { mat?: Siding; paint?: string; corners?: string | false; base?: number; lm?: number; lower?: [number, Siding]; eaves?: string | false; brackets?: boolean }
export interface Opening { x: number; y: number; w: number; h: number; fit?: (k: Kit) => void }
const board = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, o: PieceOpts & { skip?: string; bevel?: number } = {}) =>
  k.box("trim", x,y,z,w,h,d, { tint:c, lm:4, rot:h>w, off:[x*.38+y,z+x*.1], skip:"n", ...o });

/** Siding, split stone below it, and holes that go right through. A lower storey can be a different material. */
export function front(k: Kit, W: number, H: number, holes: Opening[], o: Finish = {}) {
  const { mat = "clapboard", base = .32, lm = 9 } = o;
  const strip = (from: number, to: number, material: Siding, z = 0, tint = natural) => {
    if (to <= from) return;
    const edge: Point[] = [[-z,from]], top: Point[] = [], cuts: Point[][] = [];
    for (const {x,y,w,h} of holes.slice().sort((a,b) => a.x-b.x)) {
      if (y >= to || y+h <= from) continue;
      const a = x-w/2, b = x+w/2;
      if (y <= from && y+h >= to) {
        k.poly(material,[0,0,z],[1,0,0],[0,1,0],[...edge,[a,from],[a,to],...top,[edge[0][0],to]],cuts,{tint,lm});
        edge.splice(0,edge.length,[b,from]); cuts.length = top.length = 0;
      } else if (y <= from) edge.push([a,from],[a,y+h],[b,y+h],[b,from]);
      else if (y+h >= to) top.unshift([b,to],[b,y],[a,y],[a,to]);
      else cuts.push([[a,y],[a,y+h],[b,y+h],[b,y]]);
    }
    k.poly(material,[0,0,z],[1,0,0],[0,1,0],[...edge,[W+z,from],[W+z,to],...top,[edge[0][0],to]],cuts,{tint,lm});
  };
  if (base > 0) {
    strip(0,base,"granite",.043,[.67,.66,.65]);
    let a = -.043;
    for (const q of [...holes.filter(q=>q.y<base), {x:W+.043,w:0,y:0}].sort((a,b)=>a.x-b.x)) {
      const b = q.x-q.w/2;
      k.rect("hammered",[a,base,.043],[b-a,0,0],[0,0,-.043],{lm:2});
      for (const s of both) if (q.w) k.rect("granite",[q.x+s*q.w/2,q.y,s>0?0:.043],[0,0,s*.043],[0,base-q.y,0],{lm:2});
      a = q.x+q.w/2;
    }
  }
  if (o.lower) strip(base,o.lower[0],o.lower[1]);
  strip(o.lower?.[0] ?? base,H,mat,0,o.paint ? hex(o.paint) : natural);
  if (o.corners !== false && (o.corners || mat === "clapboard" || mat === "cedar")) {
    for (const x of [.078,W-.078]) board(k,x,base,.019,.194,H-base,.038,hex(o.corners || P.white),{lm:6, skip:"nb"});
  }
  for (const a of holes) if (a.fit) k.at(a.x,a.y,0,0,()=>a.fit!(k));
  if (o.eaves !== false) cornice(k,W,H,o.eaves,o.brackets);
}

/** A shadow line, bed mould, brackets and projecting cap. */
export function cornice(k: Kit, w: number, h: number, paint: string = P.white, brackets = true) {
  // The return overlaps the front at both corners. Step all its mouldings together.
  if (Math.abs(Math.sin(k.place([0,0,0]).rot)) > .707) h -= .008;
  const c = hex(paint);
  board(k,w/2,h-.32,.034,w+.168,.26,.084,c);
  board(k,w/2,h-.34,.052,w+.24,.048,.12,mul(c,.88));
  board(k,w/2,h-.136,.099,w+.428,.098,.214,c);
  board(k,w/2,h-.042,.129,w+.548,.064,.274,c);
  if (brackets) {
    const n = Math.round((w-.6)/.78);
    for (let i=0;i<=n;i++) {
      const x = .3+i*(w-.6)/n;
      board(k,x,h-.277,.121,.106,.141,.09,c,{fine:true,skip:"nt"});
      board(k,x,h-.192,.172,.13,.056,.054,c,{fine:true,pc:true,skip:"nt"});
    }
  }
}

function glass(k: Kit, x: number, y: number, z: number, w: number, h: number, mx: number, my: number, shop = false, clear=false) {
  PANES.push({...k.place([x,y,z]),w,h,mx,my,top:h,shop});
  k.rect(clear?"pane":"glass",[x-w/2,y,z],[w,0,0],[0,h,0],{lm:.5,noCast:true});
}

// A bead across the glass. The sides meet the glass so it works from the end of the street too.
function bead(k: Kit, x: number, y: number, z: number, w: number, h: number, c: RGB, d=.025) {
  board(k,x,y,z+d/2,w,h,d,c,{skip:h>w?"nbt":"new",lm:2,noCast:true});
}
function casing(k: Kit, w: number, h: number, c: RGB, depth: number, sill: boolean) {
  for (const s of both) {
    board(k,s*(w/2+.033),0,(.049-depth)/2+.006,.136,h,depth+.049,c,{skip:"nbt",lm:5});
    board(k,s*(w/2+.083),0,.064,.027,h,.018,mul(c,.91),{skip:"nbt",fine:true,pc:true});
  }
  board(k,0,h-.04,(.06-depth)/2,w+.21,.13,depth+.06,c,{lm:5});
  board(k,0,h+.09,.046,w+.28,.048,.113,c);
  if (sill) {
    board(k,0,-.042,.016,w+.18,.042,.032,mul(c,.82));
    board(k,0,0,(.121-depth)/2,w+.32,.066,depth+.121,c,{lm:6});
  }
}

export function sash(x: number, y: number, w=1.12, h=1.76, panes: 2|6 = 6, shutters?: string, paint: string = P.white): Opening {
  return {x,y,w,h,fit(k) {
    const c = hex(paint), z = -.111, n = panes===6 ? 3 : 2, rows = panes===6 ? 4 : 2;
    casing(k,w,h,c,z*-1,true);
    glass(k,0,0,z,w,h,n,rows);
    for (let i=1;i<n;i++) bead(k,(i/n-.5)*(w-.09),.055,z,.025,h-.085,c);
    for (let i=1;i<rows;i++) {
      const mid = i===rows/2;
      bead(k,0,.035+(h-.07)*i/rows-(mid?.032:.012),z,w-.065,mid?.064:.024,c,mid?.06:.031);
    }
    for (const s of both) bead(k,s*(w/2-.055),.06,z,.045,h-.09,mul(c,.88),.044);
    if (!shutters) return;
    const dark = hex(shutters), a = Math.min(.51,w*.435);
    for (const s of both) {
      const u = s*(w/2+.12+a/2);
      k.box("louver",u,.034,.042,a,h-.042,.072,{tint:dark,lm:4,skip:"n"});
      for (const t of both) board(k,u+t*(a/2-.026),.034,.095,.052,h-.042,.034,dark,{skip:"nbt"});
      for (const v of [.034,h/2-.04,h-.088]) board(k,u,v,.095,a-.104,.08,.034,dark,{skip:"new"});
      for (const v of [.2,h-.23]) board(k,u-s*a*.43,v,.115,.086,.04,.019,hex(P.ink),{fine:true,pc:true});
    }
  }};
}

function field(k: Kit, x: number, y: number, z: number, w: number, h: number, c: RGB, keepFace=false, showPanel=false) {
  const start = k.pieces.length;
  board(k,x,y,z+.009,w,h,.018,mul(c,.55));
  const panel = k.pieces.length;
  board(k,x,y+.019,z+.024,w-.04,h-.038,.02,mul(c,.92),{bevel:.008,fine:true,pc:true});
  // Both boxes start with their front quad. The backing is in the raised panel's
  // baked shadow. Keep the lit face instead when dropping the bevel on phones.
  if (showPanel) {
    k.pieces[start].o.pc = k.pieces[start].o.fine = true;
    k.pieces[panel].o.pc = k.pieces[panel].o.fine = false;
  }
  if (!keepFace) return;
  // The board behind the raised panel is in its baked shadow. On phones trade the board's
  // four narrow edges for the lit front and its two upright bevels.
  const n = k.pieces[start].nor;
  for (const p of k.pieces.slice(start+1,panel)) p.o.pc = true;
  for (const p of k.pieces.slice(panel)) {
    if (p.h > h/2 && n[0]*p.nor[0]+n[2]*p.nor[2] > .5) p.o.pc = false;
  }
}

/** One or two leaves under a transom. The door fills the cut without changing its width. */
export function door(x: number, w: number, h=2.75, paint: string = P.walnut, style:boolean|"clear"|"panelled"=false, y=0, casingPaint: string = P.white, keepFace=false): Opening {
  const panelled = style==="panelled", glazed = panelled ? false : style;
  return {x,y,w,h,fit(k) {
    const c = hex(paint), z = -.14, light = Math.min(.56,h*.17), t = h-light, N = w>1.45 ? 2 : 1, a = w/N;
    casing(k,w,h,hex(casingPaint),-z,false);
    glass(k,0,t,z,w,light,4,1,true,glazed==="clear");
    for (const i of [-1,0,1]) bead(k,i*(w-.09)/4,t,z,.029,light-.034,c);
    board(k,0,t-.05,z+.042,w,.091,.084,c);
    for (let i=0;i<N;i++) {
      const u = (i-(N-1)/2)*a;
      board(k,u,0,z-.02,a,glazed==="clear"?.823:t,.04,mul(c,.72),{skip:"nbtew"});
      for (const s of both) board(k,u+s*(a/2-.065),0,z+.022,.121,t-.05,.044,c,{skip:"nbt"});
      for (const v of [0,.69,t-.18]) board(k,u,v,z+.022,a-.25,v===0?.146:.136,.044,c,{skip:"new"});
      const b = (a-.33)/2;
      for (const s of both) {
        field(k,u+s*(b/2+.017),.18,z,b,.47,c,keepFace,panelled);
        if (!glazed) {
          field(k,u+s*(b/2+.017),.86,z,b,t-1.6,c,keepFace,panelled);
          field(k,u+s*(b/2+.017),t-.68,z,b,.46,c,keepFace,panelled);
        }
      }
      if (glazed) {
        glass(k,u,.82,z+.008,a-.244,t-1.,2,1,true,glazed==="clear");
        bead(k,u,.82,z+.008,.026,t-1.,c);
      }
      const handle = u+(i===0?1:-1)*(a/2-.071);
      k.box("lampBrass",handle,.92,z+.052,.054,.31,.016,{tint:brass,lm:2,skip:"n"});
      k.tube("lampBrass",[[handle,.984,z+.06],[handle,1,z+.122],[handle,1.18,z+.122],[handle,1.2,z+.06]],.016,6,{tint:brass,lm:1});
    }
    k.box("hammered",0,0,.004,w,.029,.31,{lm:3,skip:"bn"});
  }};
}

export function steps(k: Kit,x: number,w: number,count: number,height: number,tread=.36) {
  for (let i=0;i<count;i++) {
    const d = (count-i)*tread;
    k.box("hammered",x,i*height/count,d/2,w,height/count,d,{lm:7,bevel:.009,skip:"nb",off:[i*.72,0]});
  }
}

/** Lettering uses the town's one sheet. y is the bottom of the board. */
export function sign(k: Kit, x: number, y: number, w: number, h: number, text: string, bg: string = P.pine, fg: string = P.gilt, z=.094) {
  const c = hex(bg);
  const d = z>.25 ? .073 : z;
  board(k,x,y,z-d/2,w,h,d,c,{lm:4});
  for (const v of [y,y+h-.035]) board(k,x,v,z+.007,w+.026,.035,.038,c);
  SIGNS.push({...k.place([x,y+h/2,z+.006]),w:w-.036,h:h-.07,text,bg,fg,edge:bg,font:text==="Sunny Cup"?"script":"serif"});
}

/** Curved brass arm, a bell shade or a glazed lantern with a pierced cap. */
export function wallLamp(k: Kit,x: number,y: number,lantern=false) {
  const c = brass, z = lantern?.285:.52;
  k.tube("lampBrass",[[x,y,.0],[x,y,.105]],.066,9,{tint:c,lm:2});
  k.tube("lampBrass",[[x,y,.071],[x,y+.03,.17],[x,y+.169,z*.61],[x,y+.18,z*.86],[x,y+.13,z],[x,y-.006,z]],.016,6,{tint:c,lm:1});
  k.lathe("lampBrass",x,y,z,[[.171,-.166],[.169,-.145],[.112,-.077],[.04,-.048],[.04,.002],[0,.006]],10,{tint:c,lm:2});
  if (!lantern) {
    k.lathe("milk",x,y-.214,z,[[0,0],[.086,.026],[.146,.05]],9,{tint:[1.15,.85,.53],lm:.5,noCast:true});
    return;
  }
  k.lathe("gloss",x,y-.53,z,[[.095,.0],[.145,.37]],6,{tint:[.68,.46,.24],lm:2});
  k.lathe("lampBrass",x,y-.64,z,[[0,0],[.036,.022],[.044,.064],[.122,.096],[.12,.122]],8,{tint:c,lm:2});
  for (let i=0;i<6;i++) {
    const a = i*Math.PI/3, p = (r:number,v:number): V3 => [x+Math.cos(a)*r,y+v,z-Math.sin(a)*r];
    k.tube("lampBrass",[p(.10,-.53),p(.15,-.16)],.01,4,{tint:c,lm:1,fine:true});
  }
}

export function awning(k: Kit,x: number,w: number,y: number,stripe: string,out=1.31,drop=.53) {
  const n = Math.round(w/.39)*2+1, d=w/n, z=out+.105;
  for (let i=0;i<n;i++) {
    const a=x-w/2+i*d, b=a+d, tint=hex(i%2?P.white:stripe);
    const fold = (v:number):V3[]=>[a,(a+b)/2,b].map(u=>[u,y-drop*v-.039*Math.sin(v*Math.PI),.219+(z-.219)*v]);
    k.grid("buntingCloth",[fold(1),fold(.5),fold(0)],{tint,lm:5});
    k.poly("buntingCloth",[a,y-drop,z],[1,0,0],[0,1,0],[[0,0],[0,-.11],[d*.24,-.151],[d*.55,-.16],[d*.79,-.149],[d,-.112],[d,0]],[],{tint:mul(tint,.9),lm:3});
  }
  k.tube("steel",[[x-w/2,y-drop-.025,z-.042],[x+w/2,y-drop-.025,z-.042]],.019,6,{tint:hex(P.ink),lm:2});
  for (const a of [x-w/2+.026,x+w/2-.026]) {
    k.tube("steel",[[a,y-.86,.136],[a,y-drop-.026,z-.042],[a,y-drop*.5-.056,(z+.219)/2],[a,y-.02,.11]],.017,6,{tint:hex(P.black),lm:2});
    for(const v of [y-.866,y-.034]) k.box("lampBrass",a,v-.04,.142,.06,.085,.064,{lm:1,tint:brass});
  }
}

/** A whole shop bay. Its recessed windows and door take the place of one large cut. */
export function shopFront(k: Kit,W: number,x: number,dw: number,name: string,o: {paint?: string; stripe?: string; fg?: string; board?: string; width?: number} = {}): Opening[] {
  const paint=o.paint ?? P.pine,c=hex(paint),bg=o.board??paint;
  const holes: Opening[] = [door(x,dw,2.966,paint,true,0,paint)];
  for (const [a,b] of [[.5,x-dw/2-.27],[x+dw/2+.27,W-.5]]) {
    const w=b-a,n=Math.max(2,Math.round(w/1.49));
    holes.push({x:(a+b)/2,y:.53,w,h:2.44,fit(q) {
      glass(q,0,0,-.52,w,2.44,n,1,true);
      display(q,w,n,name,a>x);
      for (let i=0;i<=n;i++) {
        const u=(i/n-.5)*w;
        board(q,u,0,-.021,.067,2.44,.108,c,{skip:"nbt"});
        if (i<n) {
          bead(q,u+w/n/2,1.919,-.075,.034,.52,c,.067);
          field(q,u+w/n/2,.095-.53,.083,w/n-.135,.314,c);
        }
      }
      board(q,0,1.87,-.015,w,.076,.12,c);
      board(q,0,-.53,.042,w,.53,.084,c);
      board(q,0,-.087,.058,w+.15,.1,.22,c);
      board(q,0,2.365,.04,w,.08,.23,c);
    }});
  }
  for (const u of [.39,x-dw/2-.15,x+dw/2+.15,W-.39]) {
    board(k,u,0,.059,.239,3.026,.155,c,{skip:"nb"});
    for (const y of [0,2.81]) board(k,u,y,.092,.285,.201,.18,c);
    board(k,u,2.944,.127,.35,.081,.19,c);
    board(k,u,.28,.144,.146,2.48,.022,mul(c,.91),{fine:true});
  }
  board(k,W/2,3.012,.063,W-.37,.76,.179,c);
  const widthOfPanel = Math.min(W-.85,o.width??Math.max(3.2,name.length*.398))/2+.11;
  for (const t of [.43,W-.43,W/2-widthOfPanel,W/2+widthOfPanel]) board(k,t,3.083,.165,.135,.634,.041,c);
  for (const y of [3.02,3.707]) board(k,W/2,y,.13,W-.26,.073,.198,c);
  const width = Math.min(W-.85,o.width??Math.max(3.2,name.length*.398));
  sign(k,x,3.083,width,.627,name,bg,o.fg,.208);
  for (const t of width>5?[-.385,0,.385]:[-.32,.32]) wallLamp(k,x+t*width,3.838);
  if (o.stripe) for (const [a,b] of [[.39,W-.39]]) awning(k,(a+b)/2,b-a,3.03,o.stripe);
  return holes;
}

// Split cedar seen from below. Keep the butts at the rake boards and
// sink each course under the next. The cedar surface repeats every 14 rows.
function shakes(k:Kit,x:number,y:number,z:number,w:number,rise:number,run:number) {
  const count=Math.round(Math.hypot(run,rise)/.21);
  const rows:V3[][]=[], shade:number[]=[], uvs:number[]=[];
  const row=(i:number,lap:number,drop:number,light:number)=>{
    const points:V3[]=[];
    for(let j=0;j<=3;j++){
      // Slightly irregular exposures break up the long parallel lines from the sea.
      const u=j/3, wear=((i*7+j*3)%13)/12-.5;
      const t=i-lap, f=(t+(i===0||i===count?0:wear*.19))/count;
      points.push([x+w*u,y+rise*f-drop,z-run*f]);
      uvs.push(w*u*.83,.16*t);
      shade.push(light+wear*.13);
    }
    rows.push(points);
  };
  row(0,0,0,1.08);
  for(let i=1;i<=count;i++){
    const wear=(i*17%11)/10;
    // Low contrast at the lip keeps a subpixel row from flashing at sea level.
    row(i,.085,.014+wear*.004,.83+wear*.08);
    row(i,0,0,1.01+wear*.08);
  }
  k.grid("cedar",rows,{uvs,shade,lm:4});
}

/** Ridge along x. The two rake boards cover the ends of the shingles. */
export function gable(k: Kit,w: number,d: number,eaves: number,rise: number,o: {roof?:"slate"|"cedar"|"shakes"; mat?: Siding; paint?: string; over?: number; porch?: number}={}) {
  const x = o.over??.27, run=d/2, slope=rise/run, mat=o.mat??"clapboard", c=hex(o.paint??P.white);
  for (const s of both) {
    const over = s===1 ? o.porch??x : x;
    k.at(s===1?0:w,eaves,s===1?0:-d,s===1?0:Math.PI,()=>{
      const y = -over*slope, a = run+over, b = rise-y;
      if (o.roof==="shakes") shakes(k,-x,y+.12,over,w+2*x,b,a);
      else k.rect(o.roof??"slate",[-x,y+.12,over],[w+2*x,0,0],[0,b,-a],{lm:4});
      k.rect("trim",[-x,y,over],[w+2*x,0,0],[0,b,-a],{tint:white,lm:2,flip:true});
      k.rect("trim",[-x,y,over],[w+2*x,0,0],[0,.12,0],{tint:white,lm:4});
      for (const t of both) k.rect("trim",[t===1?w+x:-x,y,over],[0,b,-a],[0,.12,0],{tint:white,flip:t<0,lm:4});
      k.poly(mat,[w,0,0],[0,0,-1],[0,1,0],[[0,0],[d,0],[run,rise]],[],{tint:mat==="clapboard"?c:natural,lm:4});
    });
  }
  k.box("trim",w/2,eaves+rise+.067,-run,w+2*x+.034,.091,.18,{tint:hex("#41454a"),lm:2,skip:""});
}
export function chimney(k: Kit,x: number,y: number,z: number,h=2.2,w=.74) {
  k.box("redbrick",x,y,z,w,h,.63,{lm:4});
  for (const v of [h-.22,h-.125]) k.box("redbrick",x,y+v,z,w+.112,.072,.75,{lm:4,skip:""});
  k.box("hammered",x,y+h,z,w+.11,.075,.75,{lm:3,skip:""});
  k.box("steel",x,y+h+.075,z,w-.19,.005,.38,{tint:hex("#161614"),lm:1});
}
/** Post positions also set the gaps that people walk through. */
export function porch(k: Kit,w: number,posts: number[],h=2.85,d=2.05,floor=.1) {
  k.box("hammered",w/2,0,d*.57,w+.6,floor,d*1.18,{lm:6,bevel:.01,skip:"nb"});
  for(const x of posts) {
    k.box("trim",x,floor,d,.24,.71,.24,{tint:white,lm:4});
    k.lathe("trim",x,floor+.71,d,[[.13,0],[.127,.059],[.086,.1],[.106,.18],[.093,.27],[.067,.31],[.071,h-floor-1.11],[.112,h-floor-1.05],[.092,h-floor-1.01],[.125,h-floor-.89]],10,{tint:white,lm:4,rot:true});
    k.box("trim",x,h-.18,d,.27,.18,.27,{tint:white,lm:3,skip:""});
    for(const s of both) if(x+s>0 && x+s<w) k.tube("trim",[[x,h-.51,d],[x+s*.2,h-.19,d],[x+s*.49,h,d]],.04,5,{tint:white,lm:3});
  }
  k.box("trim",w/2,h,d,w+.52,.16,.27,{tint:white,lm:4,skip:""});
}
export function picketFence(k: Kit,w: number,h=.89) {
  const n = Math.round(w/.158), m = Math.ceil(w/2);
  for (const y of [.205,h-.24]) k.box("trim",w/2,y,-.035,w,.082,.07,{tint:white,lm:3,skip:""});
  for (let i=0;i<n;i++) {
    const x=(i+.5)*w/n;
    if(Math.abs(x-w/m*Math.round(x*m/w))<.106) continue;
    k.box("trim",x,.055,.018,.088,h-.145,.036,{tint:white,lm:3,skip:"t",rot:true});
    for (const s of both) {
      k.poly("trim",[x,h-.09,.018+s*.018],[s,0,0],[0,1,0],[[-.044,0],[.044,0],[0,.09]],[],{tint:white,lm:2});
      k.rect("trim",[x+.044*s,h-.09,.018+s*.018],[0,0,-s*.036],[-s*.044,.09,0],{tint:white,lm:2});
    }
  }
  for(let i=0;i<=m;i++) {
    k.box("trim",w*i/m,0,0,.127,h+.065,.127,{tint:white,lm:3,rot:true});
    k.box("trim",w*i/m,h+.065,0,.168,.064,.168,{tint:white,lm:3,skip:"",bevel:.015});
  }
}
